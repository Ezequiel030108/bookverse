/* Instagram da loja: só admin conecta, só o endereço secreto usa, e a
   chave de acesso nunca sai do servidor. O Instagram é um simulador.
   O login unificado (graph.facebook.com) tem testes próprios, em
   instagram-unificado.test.js. */
const { test, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const http = require("http");
const T = require("./ajuda");

const CHAVE = "IGAA" + "x".repeat(60);
let srv, site, painel, mcp, chamadas, admin;

before(async () => {
  site = await T.servirSite();
  srv = http.createServer((req, res) => {
    let b = ""; req.on("data", c => { b += c; }); req.on("end", () => {
      const u = new URL(req.url, "http://x"), p = u.pathname.replace("/v27.0", "");
      chamadas.push({ m: req.method, p, q: Object.fromEntries(u.searchParams), b: b ? JSON.parse(b) : null, auth: req.headers.authorization });
      const r = (d, s) => { res.statusCode = s || 200; res.setHeader("content-type", "application/json"); res.end(JSON.stringify(d)); };
      if (p === "/refresh_access_token") return r({ access_token: CHAVE + "novo", expires_in: 5183944 });
      if (p === "/me") return r({ user_id: "178", username: "loja" });
      if (p === "/178/media" && req.method === "POST") return r({ id: "9" + chamadas.length });
      if (p === "/178/media_publish") return r({ id: "555" });
      if (p === "/178/messages") return r({ error: { code: 10, message: "fora da janela" } }, 400);
      if (/^\/9\d+$/.test(p)) return r({ status_code: "FINISHED" });
      if (p === "/555") return r({ permalink: "https://instagram.test/p/1" });
      r({ success: true });
    });
  });
  await new Promise(ok => srv.listen(0, "127.0.0.1", ok));
  process.env.INSTAGRAM_API_URL = "http://127.0.0.1:" + srv.address().port;
  painel = T.api("instagram"); mcp = T.api("instagram-mcp");
  admin = await T.entrarOuCriar("cauantista@gmail.com");
});
after(() => { srv.close(); site.close(); });
beforeEach(async () => { chamadas = []; await T.limparBanco(); });

const ligar = async () => (await T.chamar(painel, { corpo: { acao: "conectar", token: CHAVE }, token: admin.token })).corpo.url.split("/").pop();
const pedir = (chave, method, params) => T.chamar(mcp, { query: { chave }, corpo: { jsonrpc: "2.0", id: 1, method, params } });
const usar = async (chave, name, args) => (await pedir(chave, "tools/call", { name, arguments: args })).corpo.result;

test("só administrador conecta", async () => {
  const cliente = await T.entrarOuCriar("cliente-ig@teste.com");
  for (const token of [undefined, cliente.token]) assert.equal((await T.chamar(painel, { corpo: { acao: "conectar", token: CHAVE }, token })).status, 401);
  assert.equal((await T.banco().collection("segredos").doc("instagram").get()).exists, false);
});

test("o endereço secreto abre, o errado e o trocado não, e a chave não vaza", async () => {
  const k = await ligar();
  const lista = await pedir(k, "tools/list");
  assert.ok(lista.corpo.result.tools.length >= 12);
  assert.ok(!JSON.stringify(lista.corpo).includes(CHAVE));
  for (const ruim of ["", "a".repeat(64), undefined]) assert.equal((await pedir(ruim, "tools/list")).status, 404);
  const s = await T.chamar(painel, { corpo: { acao: "situacao" }, token: admin.token });
  assert.deepEqual(s.corpo, { conectado: true, usuario: "loja", login: "instagram" });
  const n = await T.chamar(painel, { corpo: { acao: "novo-endereco" }, token: admin.token });
  assert.equal((await pedir(k, "ping")).status, 404);
  assert.equal((await pedir(n.corpo.url.split("/").pop(), "ping")).status, 200);
  await T.chamar(painel, { corpo: { acao: "desconectar" }, token: admin.token });
  assert.equal((await pedir(n.corpo.url.split("/").pop(), "ping")).status, 404);
});

test("conversa do protocolo", async () => {
  const k = await ligar();
  const i = (await pedir(k, "initialize", { protocolVersion: "2025-03-26" })).corpo.result;
  assert.equal(i.protocolVersion, "2025-03-26");
  assert.equal((await T.chamar(mcp, { query: { chave: k }, corpo: { jsonrpc: "2.0", method: "notifications/initialized" } })).status, 202);
  assert.equal((await pedir(k, "nada")).corpo.error.code, -32601);
  assert.equal((await pedir(k, "tools/call", { name: "constructor" })).corpo.error.code, -32602);
  assert.equal((await T.chamar(mcp, { metodo: "GET", query: { chave: k } })).status, 405);
});

test("publica uma foto da loja em JPEG", async () => {
  const k = await ligar();
  const r = await usar(k, "publicar", { tipo: "foto", imagens: ["https://www.bookverse.com.br/img/capas/vidas-secas.webp"], legenda: "Oi" });
  assert.deepEqual(JSON.parse(r.content[0].text), { publicado: true, publicacao_id: "555", link: "https://instagram.test/p/1" });
  const peca = chamadas.find(c => c.p === "/178/media");
  assert.ok(peca.b.image_url.startsWith(process.env.SITE_URL + "/api/imagem-campanha?id=ig"));
  assert.equal(peca.auth, "Bearer " + CHAVE);
  const g = await T.chamar(T.api("imagem-campanha"), { metodo: "GET", query: { id: peca.b.image_url.split("=")[1] } });
  assert.equal(g.corpo.subarray(0, 2).toString("hex"), "ffd8");
});

test("carrossel, entrada errada e recusa do Instagram", async () => {
  const k = await ligar(), img = "https://outro.test/a.jpg";
  assert.ok(!(await usar(k, "publicar", { tipo: "carrossel", imagens: [img, img] })).isError);
  assert.equal(chamadas.filter(c => c.p === "/178/media_publish").length, 1);
  chamadas = [];
  for (const a of [{ tipo: "foto", imagens: [] }, { tipo: "foto", imagens: ["http://127.0.0.1/x"] }, { tipo: "reel" }, {}]) assert.equal((await usar(k, "publicar", a)).isError, true);
  assert.equal(chamadas.length, 0);
  const r = await usar(k, "enviar_mensagem", { pessoa_id: "123", texto: "Oi" });
  assert.equal(r.isError, true); assert.match(r.content[0].text, /fora da janela/);
});

test("renova a chave antiga sozinho", async () => {
  const k = await ligar();
  await T.banco().collection("segredos").doc("instagram").update({ desde: Date.now() - 8 * 86400000 });
  await usar(k, "perfil", {});
  assert.equal(chamadas.at(-1).auth, "Bearer " + CHAVE + "novo");
  assert.equal((await T.banco().collection("segredos").doc("instagram").get()).data().token, CHAVE + "novo");
});
