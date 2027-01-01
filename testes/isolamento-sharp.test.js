/* Se a biblioteca de imagens (sharp) não carregar no servidor, só o que
   converte imagem pode falhar: pedidos, Pix e as outras rotas continuam.
   Aqui o sharp é quebrado de propósito ANTES de abrir o servidor inteiro
   (functions/index.js). O node --test roda cada arquivo em um processo
   separado, então isso não afeta os outros testes. */
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const http = require("http");
const path = require("path");
const Module = require("module");
const T = require("./ajuda");

const CHAVE = "IGAA" + "x".repeat(60);
const FOTO = "https://www.bookverse.com.br/img/capas/vidas-secas.webp";
const carregar = Module._load;
let quebrado = true, tentativas = 0, publicados = 0, site, mp, insta, servidor, raiz, cliente, admin;

Module._load = function (nome, ...resto) {
  if (nome === "sharp" && quebrado) { tentativas++; throw new Error("sharp quebrado de propósito"); }
  return carregar.call(this, nome, ...resto);
};

before(async () => {
  site = await T.servirSite();
  mp = await T.simularMercadoPago();
  T.capturarEmails();
  insta = http.createServer((req, res) => {
    const p = req.url.split("?")[0];
    if (p.endsWith("/media_publish")) publicados++;
    res.setHeader("content-type", "application/json");
    req.resume().on("end", () => res.end(JSON.stringify({ id: "555", user_id: "178", username: "loja", status_code: "FINISHED" })));
  });
  await new Promise(ok => insta.listen(0, "127.0.0.1", ok));
  process.env.INSTAGRAM_API_URL = "http://127.0.0.1:" + insta.address().port;
  await T.limparBanco();
  cliente = await T.criarConta("sharp" + Date.now() + "@teste.com");
  admin = await T.entrarOuCriar("cauantista@gmail.com");

  // O servidor inteiro, como a produção abre. Com o sharp quebrado.
  const { api } = require(path.join(T.RAIZ, "functions/index.js"));
  const express = require(path.join(T.RAIZ, "functions/node_modules/express"));
  const app = express(); app.use(express.json()); app.use((q, r) => api(q, r));
  servidor = app.listen(0, "127.0.0.1");
  await new Promise(ok => servidor.once("listening", ok));
  raiz = "http://127.0.0.1:" + servidor.address().port;
});
after(() => { Module._load = carregar; for (const s of [servidor, insta, site]) if (s) s.close(); if (mp) mp.fechar(); });

const pedir = async (caminho, { corpo, token } = {}) => {
  const r = await fetch(raiz + caminho, {
    method: corpo ? "POST" : "GET",
    headers: Object.assign({ "content-type": "application/json" }, token ? { authorization: "Bearer " + token } : {}),
    body: corpo && JSON.stringify(corpo)
  });
  return { status: r.status, corpo: await r.json().catch(() => null) };
};

test("o servidor abre sem carregar o sharp", () => {
  assert.equal(tentativas, 0);
});

test("pedido com Pix e confirmação do pagamento funcionam", async () => {
  const r = await pedir("/api/pedido", { token: cliente.token, corpo: {
    itens: [{ id: "1984-george-orwell", qty: 1 }], pagamento: "pix", entrega: "combinar", presente: false, presenteMsg: "",
    cliente: { nome: "Ana Teste", email: "ana@teste.com", telefone: "(83) 99999-0000", instagram: "anateste" },
    endereco: "", observacoes: "", origem: "", totalVisto: 30
  } });
  assert.equal(r.status, 200, JSON.stringify(r.corpo));
  assert.ok(r.corpo.qr_code);
  mp.aprovar(r.corpo.pagamentoId);
  const s = await pedir("/api/status-pix?id=" + r.corpo.pagamentoId, { token: cliente.token });
  assert.equal(s.status, 200, JSON.stringify(s.corpo));
  const p = await T.banco().collection("users").doc(cliente.uid).collection("pedidos").doc(r.corpo.codigo).get();
  assert.equal(p.data().status, "pago");
  assert.equal((await pedir("/api/catalogo")).status, 200);
});

test("no Instagram só a conversão de imagem falha, com aviso claro, e volta sozinha", async () => {
  const l = await pedir("/api/instagram", { token: admin.token, corpo: { acao: "conectar", token: CHAVE } });
  assert.equal(l.status, 200, JSON.stringify(l.corpo));
  const mcp = new URL(l.corpo.url).pathname;
  const usar = async (name, args) => (await pedir(mcp, { corpo: { jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } } })).corpo.result;

  assert.ok(!(await usar("perfil", {})).isError);
  const r = await usar("publicar", { tipo: "foto", imagens: [FOTO], legenda: "Oi" });
  assert.equal(r.isError, true);
  assert.match(r.content[0].text, /conversor de imagens/);
  assert.equal(tentativas, 1);
  assert.equal(publicados, 0);

  quebrado = false;
  const ok = await usar("publicar", { tipo: "foto", imagens: [FOTO], legenda: "Oi" });
  assert.ok(!ok.isError, ok.content[0].text);
  assert.equal(publicados, 1);
});
