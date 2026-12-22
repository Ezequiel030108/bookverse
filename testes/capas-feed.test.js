const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const crypto = require("node:crypto");
function carregar(nome, mocks) {
  const m = {exports:{}};
  new Function("require", "module", fs.readFileSync(__dirname + "/../functions/api/" + nome, "utf8"))(id => {
    if (!(id in mocks)) throw new Error(id); return mocks[id];
  }, m);
  return m.exports;
}
function resposta() { return { headers:{}, setHeader(k,v){this.headers[k]=v}, end(v){this.body=v}, status(n){this.statusCode=n;return this},json(v){this.body=v} }; }
test("feed Shopping usa hash da capa dinâmica; estáticas, Meta e estoque não mudam", async () => {
  const foto = "data:image/jpeg;base64,AA==";
  const livros = [
    {id:"dinamico",titulo:"Dinâmico",imagem:foto,preco:"R$ 25,00",estoque:1},
    {id:"estatico",titulo:"Estático",imagem:"img/exemplo.jpg",preco:"R$ 20,00",estoque:1},
    {id:"vendido",titulo:"Vendido",imagem:foto,preco:"R$ 20,00",estoque:1}
  ];
  const handler = carregar("feed.js", {
    "./_catalogo":{ carregarLivros:async()=>livros, carregarDisponibilidade:async()=>new Map([["vendido",1]]), idLivro:l=>l.id, baseDoRequest:()=> "https://bookverse.com.br", promocaoAtual:()=>null },
    "./catalogo":{impressaoDigital:()=> "abc"}
  });
  const g=resposta(); await handler({query:{}},g);
  assert.match(g.body,/img-livro\?id=dinamico&amp;v=abc/);
  assert.match(g.body,/https:\/\/bookverse.com.br\/img\/exemplo.jpg/);
  assert.doesNotMatch(g.body,/Vendido/);
  const m=resposta();await handler({query:{destino:"meta"}},m);
  assert.match(m.body,/img-livro\?id=dinamico<\/g:image_link>/);
  assert.doesNotMatch(m.body,/amp;v=abc/);
});
test("endpoint JPEG não reprocessa mestre; vitrine pede WebP com limite sem ampliar", async () => {
  let opt, calls=0;
  const sharp=()=>({ rotate(){return this},resize(v){ opt=v;return this},webp(){return this},toBuffer(){calls++;return Buffer.from("miniatura")} });
  const foto="data:image/jpeg;base64,"+Buffer.from("original").toString("base64");
  const handler=carregar("img-livro.js",{
    "./_catalogo":{livroDoAdmin:async()=>({imagem:foto}),acharLivro:async()=>null},
    "./catalogo":{impressaoDigital:()=> "abc"}, sharp
  });
  const a=resposta(); await handler({query:{id:"x",v:"abc"}},a);
  assert.equal(a.body.toString(),"original"); assert.equal(calls,0); assert.equal(a.headers["Content-Type"],"image/jpeg");
  const b=resposta(); await handler({query:{id:"x",v:"abc",f:"webp"}},b);
  assert.equal(b.body.toString(),"miniatura"); assert.equal(b.headers["Content-Type"],"image/webp");
  assert.deepEqual(opt,{width:520,height:520,fit:"inside",withoutEnlargement:true});
});

test("normalização de metadados não altera o webhook do checkout", () => {
  const seguranca = carregar("_seguranca.js", {});
  const catalogo = carregar("_catalogo.js", { vm: require("node:vm"), "./_seguranca": seguranca });
  const req = host => ({headers:{host}});
  assert.equal(seguranca.baseConfiavel(req("www.bookverse.com.br")), "https://www.bookverse.com.br");
  assert.equal(catalogo.baseDoRequest(req("www.bookverse.com.br")), "https://bookverse.com.br");
  assert.equal(catalogo.baseDoRequest(req("bookverse.com.br")), "https://bookverse.com.br");
  assert.equal(catalogo.baseDoRequest(req("localhost:5000")), "http://localhost:5000");
});
