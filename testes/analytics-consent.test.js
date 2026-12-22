const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const executar = new Function("window","document","setTimeout",fs.readFileSync(path.join(__dirname,"../js/analytics.js"),"utf8"));

function criarPagina(inicial, configuracao = {measurementId:"G-TEST",googleAdsId:"AW-TEST",metaPixelId:"123",conversaoCompraLabel:"AW-TEST/label"}) {
  const elementos = Object.create(null), scripts = [], timers = [], listeners = {};
  let preferencia = inicial;
  function el(tag) {
    const node = { tag, hidden:false, children:[], dataset:{}, handlers:{},
      setAttribute(){}, appendChild(e){this.children.push(e);if(e.id) elementos[e.id]=e;if(e.tag==="script") scripts.push(e.src);},
      addEventListener(k,f){this.handlers[k]=f;}, focus(){}, querySelector(){return this.botoes[0];},
      querySelectorAll(){return this.botoes;},
      set innerHTML(v){this.html=v;this.botoes=["nao","sim"].map(x=>{const b=el("button");b.dataset.escolha=x;return b;});}
    };
    return node;
  }
  const document = {readyState:"complete",body:el("body"),head:el("head"),createElement:el,querySelector(){return null;},addEventListener(){},getElementsByTagName(){return [];}};
  const window = {LOJA_CONFIG:{analytics:configuracao},localStorage:{getItem(){return preferencia;},setItem(k,v){preferencia=v;}},
    addEventListener(k,f){(listeners[k] ||= []).push(f);},removeEventListener(k,f){listeners[k]=listeners[k].filter(x=>x!==f);}};
  executar(window,document,f=>timers.push(f));
  function escolher(v){elementos["bv-consentimento"].botoes.find(b=>b.dataset.escolha===v).handlers.click();}
  function interagir(){for(const fn of [...(listeners.pointerdown||[])])fn();for(const fn of timers.splice(0))fn();}
  return {window,scripts,escolher,interagir,elementos,get preferencia(){return preferencia;}};
}

test("sem escolha: nada enviado ou enfileirado, incluindo compras",()=>{
  const p=criarPagina(null);
  p.window.Analytics.compra({codigo:"123",itens:[]},{email:"teste@example.com"});
  p.window.Analytics.busca("livros");
  p.interagir();
  assert.equal(p.window.Analytics.ligado,false);
  assert.equal(p.window.dataLayer,undefined);
  assert.equal(p.window.fbq,undefined);
  assert.deepEqual(p.scripts,[]);
});
test("recusa persiste sem carregar tags",()=>{
  const p=criarPagina(null);p.escolher("nao");p.interagir();
  assert.equal(p.preferencia,"nao");
  p.window.Analytics.contato("whatsapp");
  assert.deepEqual(p.scripts,[]);
  assert.equal(p.window.dataLayer,undefined);
  assert.equal(criarPagina("nao").elementos["bv-consentimento"].hidden,true);
});
test("aceitação começa apenas dessa escolha em diante e carrega as tags",()=>{
  const p=criarPagina(null);
  p.window.Analytics.busca("antes");p.escolher("sim");p.window.Analytics.busca("depois");
  p.interagir();
  assert.equal(p.preferencia,"sim");
  assert.equal(p.window.Analytics.ligado,true);
  assert.equal(p.scripts.length,2);
  assert.ok(p.scripts.some(u=>u.includes("googletagmanager")));
  assert.ok(p.scripts.some(u=>u.includes("facebook.net")));
  assert.ok(!JSON.stringify(p.window.dataLayer).includes("antes"));
  assert.ok(JSON.stringify(p.window.dataLayer).includes("depois"));
});
test("revogação para novos eventos sem afetar checkout ou recarregar",()=>{
  const p=criarPagina("sim");p.interagir();p.escolher("nao");
  const ga=p.window.dataLayer.length,fb=p.window.fbq.queue.length;
  p.window.Analytics.compra({codigo:"id",itens:[]},{email:"teste@example.com"});
  p.window.Analytics.busca("depois da recusa");
  assert.equal(p.window.Analytics.ligado,false);
  assert.equal(p.window["ga-disable-G-TEST"],true);
  assert.equal(p.window.dataLayer.length,ga);
  assert.equal(p.window.fbq.queue.length,fb);
  p.escolher("sim");p.window.Analytics.busca("aguardar");
  assert.equal(p.window.Analytics.ligado,false);
  assert.equal(criarPagina("sim").window.Analytics.ligado,true);
});
test("revogação antes da carga impede scripts agendados",()=>{
  const p=criarPagina("sim");p.escolher("nao");p.interagir();
  assert.deepEqual(p.scripts,[]);
});
test("IDs ausentes não carregam tags nem preferência opcional",()=>{
  const p=criarPagina(null,{});p.interagir();assert.equal(p.window.Analytics.ligado,false);assert.deepEqual(p.scripts,[]);assert.equal(p.elementos["bv-consentimento"],undefined);
});
