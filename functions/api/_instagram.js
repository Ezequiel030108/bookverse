/* ============================================================
   BOOKVERSE — INSTAGRAM (API oficial da Meta)
   ------------------------------------------------------------
   Aceita os dois tipos de chave da Meta. O tipo fica no campo "login":

   • "instagram" (o padrão, de antes): Instagram API with Instagram
     Login, em graph.instagram.com. A chave vale 60 dias e é renovada
     sozinha quando é usada e já tem mais de 7 dias.
   • "unificado": Instagram API with Unified Login, em
     graph.facebook.com, com a chave de um usuário do sistema. Essa
     não se renova por aqui, e "me" é o usuário do sistema, não a conta
     do Instagram: por isso tudo usa o ID da conta. O ID é o mesmo nos
     dois logins.

   A chave de acesso fica em segredos/instagram, no banco. As regras
   do Firestore não abrem essa coleção para navegador nenhum, nem para
   os administradores: só o servidor lê. Ela nunca volta numa resposta.

   Os endereços daqui usam o *.web.app: o www redireciona para o domínio
   sem www, e redirecionamento quebra a chamada do conector.
   ============================================================ */

const crypto = require("crypto");
const dados = require("./_dados");
const { siteInterno, sitePublico, hostDaLoja } = require("./_seguranca");
const { dadosLoja } = require("./_loja");

const VERSAO = "v27.0";
const DIA = 24 * 60 * 60 * 1000;

// Nos testes, o Instagram é um simulador na própria máquina.
function base(login) {
  const teste = process.env.FIRESTORE_EMULATOR_HOST ? process.env : {};
  return login === "unificado" ? teste.FACEBOOK_API_URL || "https://graph.facebook.com"
    : teste.INSTAGRAM_API_URL || "https://graph.instagram.com";
}
const doc = () => dados.banco().collection("segredos").doc("instagram");
const resumo = t => crypto.createHash("sha256").update(String(t)).digest("hex");

/* Erro com texto que pode ser mostrado a quem pediu. */
class ErroInstagram extends Error {}

async function requisitar(url, opcoes) {
  let r, d;
  try {
    r = await fetch(url, Object.assign({ signal: AbortSignal.timeout(25000) }, opcoes));
    d = await r.json();
  } catch (e) {
    throw new ErroInstagram("O Instagram não respondeu. Se era uma publicação ou mensagem, confira no aplicativo antes de tentar de novo.");
  }
  if (!r.ok || (d && d.error)) {
    const e = (d && d.error) || {};
    if (e.code === 190) throw new ErroInstagram("A chave do Instagram venceu ou foi cancelada. Gere outra na Meta e conecte de novo no painel da loja.");
    throw new ErroInstagram("O Instagram recusou: " + String(e.error_user_msg || e.message || "erro " + r.status).slice(0, 400));
  }
  return d;
}

/* "c" é a conexão: { token, login, conta }. */
async function perguntar(c, caminho, params) {
  const u = new URL(base(c.login) + "/" + VERSAO + "/" + caminho);
  Object.entries(params || {}).forEach(([k, v]) => { if (v !== undefined && v !== "") u.searchParams.set(k, v); });
  return requisitar(u, { headers: { authorization: "Bearer " + c.token } });
}
async function enviar(c, caminho, corpo, metodo) {
  return requisitar(base(c.login) + "/" + VERSAO + "/" + caminho, {
    method: metodo || "POST",
    headers: { authorization: "Bearer " + c.token, "content-type": "application/json" },
    body: corpo ? JSON.stringify(corpo) : undefined
  });
}

/* ---------- Conexão ---------- */
async function contaDoInstagram(token) {
  const d = await perguntar({ token, login: "instagram" }, "me", { fields: "user_id,username,account_type" });
  const u = Array.isArray(d.data) ? d.data[0] : d;
  if (!u || !u.user_id) throw new ErroInstagram("Essa chave não trouxe a conta do Instagram. Confira se copiou inteira.");
  return { login: "instagram", conta: String(u.user_id), usuario: String(u.username || "") };
}
/* No login unificado, a mesma chave pode alcançar várias contas: vale a da loja. */
async function contaUnificada(token) {
  const loja = String(dadosLoja({ headers: {} }).instagram).replace(/^@/, "").toLowerCase();
  const d = await perguntar({ token, login: "unificado" }, "me/assigned_instagram_accounts", { fields: "id,username", limit: 100 });
  const u = (Array.isArray(d.data) ? d.data : []).find(x => x && x.id && String(x.username || "").toLowerCase() === loja);
  if (!u) throw new ErroInstagram("Essa chave não alcança o @" + loja + ". Na Meta, dê ao usuário do sistema acesso à conta do Instagram da loja e gere a chave de novo.");
  return { login: "unificado", conta: String(u.id), usuario: String(u.username) };
}
async function quemSou(token) {
  try { return await contaDoInstagram(token); }
  catch (primeiro) {
    if (!(primeiro instanceof ErroInstagram)) throw primeiro;
    try { return await contaUnificada(token); }
    // As chaves do Instagram começam com "IG": o aviso que interessa é o do login delas.
    catch (segundo) { throw /^IG/.test(token) ? primeiro : segundo; }
  }
}

/* Guarda a chave e cria o endereço secreto do MCP. Do endereço só fica a
   impressão digital: ele aparece uma vez, na hora de conectar. Se a conta
   já estava ligada, troca só a chave, e o endereço do Claude continua o
   mesmo (para trocar o endereço existe o novoEndereco). */
async function conectar(token) {
  token = String(token || "").trim();
  if (!/^[\w-]{40,4000}$/.test(token)) throw new ErroInstagram("Essa chave não parece completa. Copie de novo na Meta.");
  const u = await quemSou(token);
  const chave = crypto.randomBytes(32).toString("hex");
  const mantido = await dados.banco().runTransaction(async t => {
    const a = (await t.get(doc())).data();
    const mesma = !!(a && a.chave && a.conta === u.conta);
    t.set(doc(), { token, login: u.login, conta: u.conta, usuario: u.usuario, desde: Date.now(), chave: mesma ? a.chave : resumo(chave) });
    return mesma;
  });
  const r = { conectado: true, usuario: u.usuario, login: u.login };
  return mantido ? Object.assign(r, { mantido }) : Object.assign(r, { url: siteInterno() + "/api/instagram-mcp/" + chave });
}
async function novoEndereco() {
  const chave = crypto.randomBytes(32).toString("hex");
  const d = await doc().get();
  if (!d.exists) throw new ErroInstagram("Conecte o Instagram primeiro.");
  await doc().update({ chave: resumo(chave) });
  return { conectado: true, usuario: d.data().usuario, login: d.data().login || "instagram", url: siteInterno() + "/api/instagram-mcp/" + chave };
}
async function situacao() {
  const d = await doc().get();
  return d.exists ? { conectado: true, usuario: d.data().usuario, login: d.data().login || "instagram" } : { conectado: false };
}
const desconectar = () => doc().delete();

/* Confere o endereço secreto e devolve { token, login, conta, usuario }, ou null. */
async function abrir(chave) {
  if (!/^[0-9a-f]{64}$/.test(String(chave || ""))) return null;
  const d = await doc().get();
  const s = d.exists ? d.data() : null;
  if (!s || !s.chave) return null;
  if (!crypto.timingSafeEqual(Buffer.from(resumo(chave)), Buffer.from(s.chave))) return null;
  const login = s.login === "unificado" ? "unificado" : "instagram";
  if (login === "instagram" && Date.now() - Number(s.desde || 0) > 7 * DIA) {
    try {
      const u = new URL(base(login) + "/refresh_access_token");
      u.searchParams.set("grant_type", "ig_refresh_token");
      u.searchParams.set("access_token", s.token);
      const n = await requisitar(u);
      if (n.access_token) {
        // só troca se ninguém reconectou no meio do caminho
        await dados.banco().runTransaction(async t => {
          const a = await t.get(doc());
          if (a.exists && a.data().token === s.token) t.update(doc(), { token: n.access_token, desde: Date.now() });
        });
        s.token = n.access_token;
      }
    } catch (e) {
      console.warn("[instagram] Não deu para renovar a chave agora:", e.message);
    }
  }
  return { token: s.token, login, conta: s.conta, usuario: s.usuario };
}

/* O sharp só é carregado na hora de converter. Se ele falhar, falha só a
   publicação de imagem: a função da loja (pedidos, Pix) abre normalmente. */
function carregarSharp() {
  try { return require("sharp"); }
  catch (e) {
    console.error("Instagram: o sharp não carregou:", e && e.message);
    throw new ErroInstagram("O conversor de imagens da loja está fora do ar. Nada foi publicado.");
  }
}

/* ---------- Imagens ----------
   O Instagram só aceita JPEG, entre 4:5 e 1.91:1 no feed. As fotos da
   loja são WebP e em pé: aqui elas viram JPEG com uma margem na cor do
   site. Só endereços da própria loja são baixados pelo servidor. */
async function prepararImagem(endereco, story) {
  let u;
  try { u = new URL(endereco, sitePublico()); } catch (e) { throw new ErroInstagram("Endereço de imagem inválido: " + String(endereco).slice(0, 120)); }
  if (u.protocol !== "https:") throw new ErroInstagram("A imagem precisa de um endereço https.");
  if (!hostDaLoja(u.host)) return u.href;
  let bruto;
  try {
    const r = await fetch(siteInterno() + u.pathname + u.search, { signal: AbortSignal.timeout(15000), redirect: "error" });
    if (!r.ok) throw new Error(String(r.status));
    bruto = Buffer.from(await r.arrayBuffer());
  } catch (e) { throw new ErroInstagram("Não achei essa imagem na loja: " + u.pathname); }
  const sharp = carregarSharp();
  let jpg;
  try {
    const foto = sharp(bruto).rotate(), m = await foto.metadata();
    const virada = (m.orientation || 1) >= 5, w = virada ? m.height : m.width, h = virada ? m.width : m.height;
    const margem = { fit: "contain", background: "#1a0f4a" };
    const passo = story ? foto.resize(1080, 1920, margem)
      : w / h < .8 ? foto.resize(1080, 1350, margem)
      : w / h > 1.91 ? foto.resize(1080, 566, margem)
      : foto.resize({ width: 1080, withoutEnlargement: true });
    for (const quality of [88, 75, 60]) {
      jpg = await passo.clone().flatten({ background: "#1a0f4a" }).jpeg({ quality }).toBuffer();
      if (jpg.length < 680 * 1024) break;
    }
  } catch (e) { throw new ErroInstagram("Esse arquivo não é uma imagem que dê para usar: " + u.pathname); }
  if (jpg.length >= 700 * 1024) throw new ErroInstagram("A imagem ficou pesada demais: " + u.pathname);
  const id = "ig" + resumo(jpg).slice(0, 24);
  await dados.banco().collection("imagens").doc(id).set({ dados: jpg.toString("base64"), tipo: "image/jpeg", bytes: jpg.length, enviadaPor: "instagram", criadoEm: dados.agora() });
  return siteInterno() + "/api/imagem-campanha?id=" + id;
}

module.exports = { ErroInstagram, perguntar, enviar, conectar, novoEndereco, situacao, desconectar, abrir, prepararImagem };
