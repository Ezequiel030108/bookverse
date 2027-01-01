const { test } = require("node:test");
const assert = require("node:assert/strict");
const { dimensoes, codificar, LIMITE_DATA_URL } = require("../js/capa-livro");
test("capas em retrato/paisagem ficam acima de 500 sem ampliação", () => {
  assert.deepEqual(dimensoes(1200,1800), {width:600,height:900});
  assert.deepEqual(dimensoes(1800,1200), {width:900,height:600});
  assert.deepEqual(dimensoes(500,700), {width:500,height:700});
  assert.throws(() => dimensoes(234,520), /500/);
  assert.throws(() => dimensoes(500,2000), /estreita/);
});
test("compressão limita bytes sem perder resolução mínima", () => {
  let tentativa = 0, draw = 0;
  const cv = { getContext: () => ({ fillRect() {}, drawImage(){draw++;} }), toDataURL(){ return "data:image/jpeg;base64," + "A".repeat(++tentativa === 1 ? LIMITE_DATA_URL : 30); } };
  const result = codificar({width:1200,height:1800}, () => cv);
  assert.equal(result.width,600); assert.equal(result.height,900);
  assert.equal(draw,1); assert.equal(tentativa,2);
  assert.ok(result.url.length <= LIMITE_DATA_URL);
  cv.toDataURL = () => "data:image/jpeg;base64," + "A".repeat(LIMITE_DATA_URL);
  assert.throws(() => codificar({width:1200,height:1800}, () => cv), /grande demais/);
});
