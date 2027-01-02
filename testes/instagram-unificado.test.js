/* Instagram da loja com o login unificado da Meta: outro servidor
   (graph.facebook.com), chave de usuário do sistema e o ID da conta no
   lugar de "me". Confere também a troca entre os dois logins, nos dois
   sentidos. Os dois servidores da Meta são simuladores. */
const { test, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const http = require("http");
const T = require("./ajuda");

const ANTIGA = "IGAA" + "x".repeat(60), NOVA = "EAA" + "y".repeat(200), CONTA = "17841400000000001";
let insta, face, site, painel, mcp, admin, chamadas, contas, contaAntiga;

/* Um servidor da Meta de mentira: só aceita a chave do próprio login. */
function simular(nome, chave, responder) {
  const srv = http.createServer((req, res) => {
    let b = ""; req.on("data", c => { b += c; }); req.on("end", () => {
      const u = new URL(req.url, "http://x"), p = u.pathname.replace("/v27.0", "");
      const c = { nome, m: req.method, p, q: Object.fromEntries(u.searchParams), b: b ? JSON.parse(b) : null };
      chamadas.push(c);
      const ok = req.headers.authorization === "Bearer " + chave || c.q.access_token === chave;
      const r = ok ? responder(c) : null;
      res.statusCode = r ? 200 : 400; res.setHeader("content-type", "application/json");
      res.end(JSON.stringify(r || { error: ok ? { code: 100, message: "Objeto desconhecido: " + p } : { code: 190, message: "Invalid OAuth access token" } }));
    });
  });
  return new Promise(ok => srv.listen(0, "127.0.0.1", () => ok(srv)));
}
/* O que os dois respondem igual, sempre pelo ID da conta. */
function comum(c) {
  if (c.p === "/" + CONTA) return { id: CONTA, username: "mybookverse.pb", media_count: 8 };
  if (c.p === (c.nome === "face" ? `/${CONTA}` : "/me") + "/conversations") return { data: [{ id: "conversa1" }], paging: { cursors: { after: "abc" }, next: "https://graph.test/x?access_token=" + (c.nome === "face" ? NOVA : ANTIGA) } };
  if (c.p === `/${CONTA}/messages`) return { recipient_id: "123", message_id: "m1" };
  if (c.p === `/${CONTA}/insights` || c.p === "/555/insights") return { data: [] };
  if (c.p === `/${CONTA}/media`) return c.m === "POST" ? { id: "999" } : { data: [] };
  if (c.p === `/${CONTA}/media_publish`) return { id: "555" };
  if (c.p === "/999") return { status_code: "FINISHED" };
  if (c.p === "/555") return { permalink: "https://instagram.test/p/1", success: true };
  if (["/555/comments", "/777/replies", "/777", "/conversa1"].includes(c.p)) return { success: true, data: [] };
  return null;
}

before(async () => {
  site = await T.servirSite();
  insta = await simular("insta", ANTIGA, c => c.p === "/me" ? { user_id: contaAntiga, username: "mybookverse.pb" }
    : c.p === "/refresh_access_token" ? { access_token: ANTIGA } : comum(c));
  face = await simular("face", NOVA, c => c.p === "/me" ? { id: "usuario-do-sistema" }
    : c.p === "/me/assigned_instagram_accounts" ? { data: contas } : comum(c));
  process.env.INSTAGRAM_API_URL = "http://127.0.0.1:" + insta.address().port;
  process.env.FACEBOOK_API_URL = "http://127.0.0.1:" + face.address().port;
  painel = T.api("instagram"); mcp = T.api("instagram-mcp");
  admin = await T.entrarOuCriar("cauantista@gmail.com");
});
after(() => { for (const s of [insta, face, site]) s.close(); });
beforeEach(async () => {
  chamadas = []; contaAntiga = CONTA;
  contas = [{ id: "111", username: "outra_conta" }, { id: CONTA, username: "mybookverse.pb" }];
  await T.limparBanco();
});

const doc = () => T.banco().collection("segredos").doc("instagram");
const ligar = token => T.chamar(painel, { corpo: { acao: "conectar", token }, token: admin.token });
const chaveDe = r => r.corpo.url.split("/").pop();
const pedir = (chave, method, params) => T.chamar(mcp, { query: { chave }, corpo: { jsonrpc: "2.0", id: 1, method, params } });
const usar = async (chave, name, args) => (await pedir(chave, "tools/call", { name, arguments: args || {} })).corpo.result;

test("conecta a chave unificada e acha a conta da loja entre várias", async () => {
  const r = await ligar(NOVA);
  assert.equal(r.status, 200, JSON.stringify(r.corpo));
  assert.equal(r.corpo.login, "unificado"); assert.equal(r.corpo.usuario, "mybookverse.pb");
  const d = (await doc().get()).data();
  assert.equal(d.login, "unificado"); assert.equal(d.conta, CONTA);
  assert.ok(!JSON.stringify(r.corpo).includes(NOVA));
});

test("chave que não alcança a conta da loja é recusada e nada é gravado", async () => {
  contas = [{ id: "111", username: "outra_conta" }];
  const r = await ligar(NOVA);
  assert.equal(r.status, 400); assert.match(r.corpo.error, /não alcança o @mybookverse\.pb/);
  assert.equal((await ligar("IG" + "z".repeat(60))).status, 400);
  assert.equal((await doc().get()).exists, false);
});

for (const [nome, chave, servidor] of [["antigo", ANTIGA, "insta"], ["unificado", NOVA, "face"]]) {
  test("login " + nome + ": todas as ferramentas usam o servidor e o caminho certos", async () => {
    const k = chaveDe(await ligar(chave));
    chamadas = [];
    const img = "https://outro.test/a.jpg";
    const usos = [["perfil"], ["publicacoes"], ["publicar", { tipo: "foto", imagens: [img] }], ["terminar_publicacao", { preparo_id: "999" }],
      ["comentarios", { publicacao_id: "555" }], ["responder_comentario", { comentario_id: "777", texto: "Oi" }], ["moderar_comentario", { comentario_id: "777", acao: "esconder" }],
      ["abrir_ou_fechar_comentarios", { publicacao_id: "555", aceitar: true }], ["conversas"], ["mensagens", { conversa_id: "conversa1" }],
      ["enviar_mensagem", { pessoa_id: "123", texto: "Oi" }], ["enviar_mensagem", { pessoa_id: "123", imagem: img }], ["numeros"], ["numeros", { publicacao_id: "555" }]];
    const todas = (await pedir(k, "tools/list")).corpo.result.tools.map(t => t.name);
    assert.deepEqual([...new Set(usos.map(u => u[0]))].sort(), todas.sort());
    for (const [f, a] of usos) {
      const r = await usar(k, f, a);
      assert.ok(!r.isError, f + ": " + r.content[0].text);
      assert.ok(!r.content[0].text.includes(chave), f + " não mostra a chave");
    }
    assert.ok(chamadas.every(c => c.nome === servidor));
    // no unificado, "me" é o usuário do sistema: nenhuma ferramenta pode usar
    assert.equal(chamadas.some(c => /^\/me(\/|$)/.test(c.p)), nome === "antigo");
    assert.deepEqual(JSON.parse((await usar(k, "conversas")).content[0].text), { data: [{ id: "conversa1" }], paging: { tem_mais: true } });
    const perfil = chamadas.find(c => c.p === (nome === "antigo" ? "/me" : "/" + CONTA)).q.fields;
    assert.equal(/account_type|user_id/.test(perfil), nome === "antigo");
  });
}

test("a chave unificada não é renovada; a antiga, sem o campo login, continua sendo", async () => {
  const k = chaveDe(await ligar(NOVA));
  await doc().update({ desde: Date.now() - 90 * 86400000 });
  chamadas = [];
  assert.ok(!(await usar(k, "perfil")).isError);
  assert.ok(!chamadas.some(c => c.p === "/refresh_access_token"));
  // como está gravado hoje na loja: sem "login"
  const { login, ...semLogin } = (await doc().get()).data();
  await doc().set(Object.assign(semLogin, { token: ANTIGA }));
  chamadas = [];
  assert.ok(!(await usar(k, "perfil")).isError);
  assert.ok(chamadas.some(c => c.nome === "insta" && c.p === "/refresh_access_token"));
  assert.ok(chamadas.every(c => c.nome === "insta"));
});

test("trocar a chave da mesma conta mantém o endereço, na ida e na volta", async () => {
  const k = chaveDe(await ligar(ANTIGA));
  for (const [chave, login] of [[NOVA, "unificado"], [ANTIGA, "instagram"]]) {
    const r = await ligar(chave);
    assert.deepEqual(r.corpo, { conectado: true, usuario: "mybookverse.pb", login, mantido: true });
    assert.ok(!(await usar(k, "perfil")).isError);
    assert.equal((await doc().get()).data().login, login);
  }
  // uma chave recusada não desliga o que já funcionava
  assert.equal((await ligar("EAA" + "q".repeat(80))).status, 400);
  assert.ok(!(await usar(k, "perfil")).isError);
});

test("conta diferente ganha endereço novo e o antigo para", async () => {
  contaAntiga = "222";
  const k = chaveDe(await ligar(ANTIGA));
  const r = await ligar(NOVA);
  assert.ok(r.corpo.url); assert.ok(!r.corpo.mantido);
  assert.equal((await pedir(k, "ping")).status, 404);
  assert.equal((await pedir(chaveDe(r), "ping")).status, 200);
});
