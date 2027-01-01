/* Protótipo: o site é o de sempre (js/main.js desenha tudo). Aqui entram só os
   livros em 3D e avisos no lugar do que depende do servidor (conta, pagamento). */
(function () {
  "use strict";
  const porCapa = new Map(LIVROS.map(l => [l.imagem, l]));
  const parado = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const entre = (v, a, b) => Math.max(a, Math.min(b, v));
  const BASE = 28;                       // ângulo de descanso: mostra a lombada
  const modal = document.querySelector("#modal .modal-capa");
  const livros = new Map();              // vaga (o lugar da capa no site) -> estado do livro
  const visivel = new IntersectionObserver(es => es.forEach(e => {
    const b = livros.get(e.target); if (b) { b.ver = e.isIntersecting; b.x = null; }
    acordar();
  }), { rootMargin: "60px" });

  /* ---------- troca a capa chapada pelo livro ---------- */
  function montar(vaga) {
    const img = vaga.querySelector("img");
    if (!img || vaga.querySelector(".livro3d")) return;
    const l = porCapa.get(img.getAttribute("src")), m = l && l.m3d; if (!m) return;
    const d = document.createElement("div"), chao = document.createElement("i");
    d.className = "livro3d" + (m.caixa ? " caixa" : ""); chao.className = "chao";
    d.style.setProperty("--cor", m.cor);
    if (m.lombada) d.style.setProperty("--img", `url("${new URL(m.lombada, document.baseURI).href}")`);
    d.innerHTML = (m.verso ? `<img class="costas" src="${m.verso}" alt="" loading="lazy">` : '<i class="costas"></i>') +
      '<i class="lomb"></i><i class="pag"></i><i class="cima"></i><i class="baixo"></i>';
    img.draggable = false; d.appendChild(img);
    vaga.prepend(chao, d); vaga.classList.add("vaga3d");
    livros.set(vaga, { d, chao, m, ry: BASE, rx: 0, vy: 0, alto: 0, giro: 0, fase: Math.random() * 6.3, x: null, y: 0, toque: null, ver: false });
    medir(vaga); visivel.observe(vaga);
  }
  function medir(vaga) {
    const b = livros.get(vaga), W = vaga.offsetWidth, H = vaga.offsetHeight; if (!b || !W) return;
    const a = Math.min(H * .93, W * .97 / (b.m.r * .88 + b.m.e * .47)), s = b.d.style;
    s.setProperty("--a", a.toFixed(1) + "px"); s.setProperty("--l", (a * b.m.r).toFixed(1) + "px"); s.setProperty("--e", (a * b.m.e).toFixed(1) + "px");
  }
  function procurar() {
    document.querySelectorAll("#catalogo .card-livro .capa, #hero-palco .hero-slide:not(.hero-esqueleto) .hero-capa-wrap").forEach(montar);
    livros.forEach((b, v) => { if (!v.contains(b.d)) { visivel.unobserve(v); livros.delete(v); } });
  }
  const olho = new MutationObserver(procurar);
  olho.observe(document.getElementById("catalogo"), { childList: true, subtree: true });
  olho.observe(document.getElementById("hero-palco"), { childList: true });
  addEventListener("resize", () => livros.forEach((b, v) => medir(v)));

  /* ---------- movimento: flutua, acompanha a fileira e reage ao dedo ---------- */
  let rodando = false;
  function acordar() { if (!rodando) { rodando = true; requestAnimationFrame(quadro); } }
  function quadro(t) {
    const vivos = [];
    livros.forEach((b, v) => { if (b.ver) vivos.push([b, v.getBoundingClientRect()]); });   // lê tudo antes de escrever
    const larg = innerWidth;
    vivos.forEach(([b, r]) => {
      const dx = b.x === null ? 0 : r.left - b.x, dy = b.x === null ? 0 : r.top - b.y; b.x = r.left; b.y = r.top;
      let ry, rx = 0, alto = 0;
      if (b.naJanela) { ry = BASE + b.giro; if (!b.arrasta && !parado) ry += Math.sin(t / 1900) * 7; }
      else {
        // o ângulo muda conforme o livro atravessa a tela, e o puxão da fileira embala
        ry = BASE - entre((r.left + r.width / 2) / larg - .5, -.7, .7) * 26 + entre(dx * 2.6, -46, 34);
        rx = entre(dy * -.7, -12, 12);
        if (!parado) ry += Math.sin(t / 2300 + b.fase) * 5;
      }
      if (b.toque) { ry += b.toque.x * 52; rx += b.toque.y * -30; alto = 1; }
      // mola: passa um pouco do ponto e volta
      b.vy = (b.vy + (ry - b.ry) * .055) * .8; b.ry += b.arrasta ? ry - b.ry : b.vy;
      b.rx += (rx - b.rx) * .13; b.alto += (alto - b.alto) * .15;
      const boia = parado ? 0 : Math.sin(t / 950 + b.fase), h = r.height * .024;
      b.d.style.transform = `translateY(${(boia * h - b.alto * 5).toFixed(2)}px) scale(${(1 + b.alto * .07).toFixed(3)}) rotateX(${b.rx.toFixed(2)}deg) rotateY(${b.ry.toFixed(2)}deg)`;
      b.chao.style.transform = `scale(${(.92 + boia * .08 - b.alto * .12).toFixed(3)})`;
    });
    if (vivos.length) requestAnimationFrame(quadro); else rodando = false;
  }
  let tocado = null;
  function soltar() { if (tocado) tocado.toque = null; tocado = null; }
  function tocar(e) {
    const v = e.target.closest && e.target.closest(".card-livro, .hero-capa-wrap");
    const vaga = v && (v.matches(".vaga3d") ? v : v.querySelector(".vaga3d")), b = vaga && livros.get(vaga);
    if (b !== tocado) soltar();
    if (!b) return;
    const r = vaga.getBoundingClientRect();
    tocado = b; b.toque = { x: entre((e.clientX - r.left) / r.width - .5, -.5, .5), y: entre((e.clientY - r.top) / r.height - .5, -.5, .5) };
  }
  document.addEventListener("pointerdown", tocar, { passive: true });
  document.addEventListener("pointermove", tocar, { passive: true });
  ["pointerup", "pointercancel"].forEach(n => document.addEventListener(n, e => { if (n === "pointercancel" || e.pointerType !== "mouse") soltar(); }));
  document.documentElement.addEventListener("pointerleave", soltar);

  /* ---------- janela do livro: gira arrastando ---------- */
  const dica = document.createElement("p");
  dica.className = "gira-dica"; dica.innerHTML = '<span>Arraste para girar</span><button type="button">Ver o verso</button>';
  modal.insertAdjacentElement("afterend", dica);
  const botao = dica.querySelector("button");
  const noVerso = b => Math.cos((BASE + b.giro) * Math.PI / 180) < 0;
  const rotulo = b => { botao.textContent = noVerso(b) ? "Ver a capa" : "Ver o verso"; };
  function naJanela() {
    if (modal.querySelector(".livro3d")) return;
    livros.delete(modal); modal.classList.remove("vaga3d"); montar(modal);
    const b = livros.get(modal); dica.hidden = !b; if (!b) return;
    b.naJanela = true; b.ver = true; b.ry = -30;       // entra girando
    botao.hidden = !b.m.verso; rotulo(b); acordar();
    requestAnimationFrame(() => medir(modal));
  }
  new MutationObserver(naJanela).observe(modal, { childList: true });
  let pega = null, arrastou = false;
  modal.addEventListener("pointerdown", e => { const b = livros.get(modal); if (b) { pega = { b, x: e.clientX, giro: b.giro, id: e.pointerId }; arrastou = false; } });
  modal.addEventListener("pointermove", e => {
    if (!pega || pega.id !== e.pointerId) return;
    const dx = e.clientX - pega.x, b = pega.b;
    if (!arrastou && Math.abs(dx) < 6) return;
    if (!arrastou) { arrastou = true; b.arrasta = true; modal.setPointerCapture(e.pointerId); modal.classList.add("girando"); }
    b.giro = pega.giro + dx * .85;
    if (!b.m.verso) b.giro = entre(b.giro, -95, 50);   // sem foto do verso, não vira de costas
  });
  const largar = () => { if (pega) { pega.b.arrasta = false; pega.b.vy = 0; rotulo(pega.b); } pega = null; modal.classList.remove("girando"); };
  modal.addEventListener("pointerup", largar); modal.addEventListener("pointercancel", largar);
  modal.addEventListener("click", e => { if (arrastou) { e.stopPropagation(); e.preventDefault(); arrastou = false; } }, true);
  botao.onclick = () => { const b = livros.get(modal); if (!b) return; const v = Math.round(b.giro / 360) * 360; b.giro = noVerso(b) ? v : v - 180 - BASE - 12; rotulo(b); };
  procurar();

  /* ---------- o que precisa do servidor só avisa ---------- */
  document.addEventListener("click", e => {
    const a = e.target.closest("a[href]"), b = e.target.closest("#modal-comprar,#modal-compartilhar");
    if (!b && (!a || /^https?:/.test(a.getAttribute("href")))) return;
    e.preventDefault(); e.stopPropagation();
    if (a && a.classList.contains("marca")) return scrollTo({ top: 0, behavior: "smooth" });
    window.lojaToast && window.lojaToast("Isso não funciona no protótipo");
  }, true);
})();
