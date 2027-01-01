/* O WhatsApp da loja está escrito em mais de um lugar (js/config.js, as
   páginas de texto e o servidor, que assina os e-mails). Aqui a gente
   confere que todos apontam para o MESMO número. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { RAIZ } = require("./ajuda");

const WHATS = "5583999423395", NA_TELA = "(83) 99942-3395";
const ler = f => fs.readFileSync(path.join(RAIZ, f), "utf8");

test("o WhatsApp da loja é o mesmo no site, nas páginas e nos e-mails", () => {
  const janela = {};
  new Function("window", ler("js/config.js"))(janela);
  assert.equal(janela.LOJA_CONFIG.whatsapp, WHATS);

  delete process.env.LOJA_WHATSAPP;
  const { dadosLoja } = require(path.join(RAIZ, "functions/api/_loja.js"));
  assert.equal(dadosLoja({ headers: {} }).whatsapp, WHATS);

  for (const p of ["devolucao.html", "privacidade.html", "sobre.html"]) {
    assert.ok(ler(p).includes(`href="https://wa.me/${WHATS}" target="_blank" rel="noopener">${NA_TELA}</a>`), p);
  }
  for (const p of fs.readdirSync(RAIZ).filter(f => f.endsWith(".html"))) {
    for (const m of ler(p).matchAll(/wa\.me\/(\d+)/g)) assert.equal(m[1], WHATS, p);
  }
});
