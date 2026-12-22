/* Capa mestre para Shopping; a vitrine e a IA usam miniaturas. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.CapaLivro = api;
})(typeof globalThis === "object" ? globalThis : this, function () {
  const MIN = 500;
  const MAX_LADO = 1800;
  const LIMITE_DATA_URL = 400000; // margem para os demais campos do documento Firestore
  function dimensoes(w, h) {
    if (!Number.isInteger(w) || !Number.isInteger(h) || Math.min(w, h) < MIN)
      throw new Error("A foto deve ter pelo menos 500 × 500 px. Escolha o original ou tire outra foto da capa.");
    const escala = Math.min(1, 600 / Math.min(w, h), MAX_LADO / Math.max(w, h));
    const width = Math.round(w * escala), height = Math.round(h * escala);
    if (Math.min(width, height) < MIN)
      throw new Error("A foto é estreita demais. Fotografe a capa inteira, sem distorcer.");
    return { width, height };
  }
  function codificar(img, criarCanvas) {
    const d = dimensoes(img.naturalWidth || img.width, img.naturalHeight || img.height);
    const cv = criarCanvas();
    cv.width = d.width; cv.height = d.height;
    const ctx = cv.getContext("2d");
    // Evita fundo preto para fotos PNG com transparência.
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, d.width, d.height);
    ctx.drawImage(img, 0, 0, d.width, d.height);
    for (const q of [0.85, 0.78, 0.68, 0.58, 0.48]) {
      const url = cv.toDataURL("image/jpeg", q);
      if (/^data:image\/jpeg;base64,/.test(url) && url.length <= LIMITE_DATA_URL)
        return { url, width: d.width, height: d.height };
    }
    throw new Error("A foto ficou grande demais. Escolha outra foto mais simples da mesma capa.");
  }
  return { dimensoes, codificar, MIN, LIMITE_DATA_URL };
});
