/* Protótipo: carrinho, busca, janela do livro e preços são os do site (js/).
   Aqui entram os livros em 3D: a órbita das novidades, as fileiras e a janela. */
(function () {
  "use strict";
  const porCapa = new Map(LIVROS.map(l => [l.imagem, l]));
  const parado = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const entre = (v, a, b) => Math.max(a, Math.min(b, v));
  const sorte = (a, b) => a + Math.random() * (b - a);
  const BASE = 28;                       // ângulo de descanso na janela do livro
  const modal = document.querySelector("#modal .modal-capa");
  const livros = new Map();              // vaga (o lugar da capa no site) -> estado do livro
  const visivel = new IntersectionObserver(es => es.forEach(e => {
    const b = livros.get(e.target); if (b) { b.ver = e.isIntersecting; b.x = null; }
    acordar();
  }), { rootMargin: "60px" });

  /* ---------- o livro: seis faces; foto real onde existe ---------- */
  const fundo = u => `url("${new URL(u, document.baseURI).href}")`;
  let par = 0;
  function criar(m, img) {
    const d = document.createElement("div");
    d.className = "livro3d" + (m.caixa ? " caixa" : "");
    d.style.setProperty("--cor", m.cor);
    if (m.lombada) d.style.setProperty("--img", fundo(m.lombada));
    if (m.tampo) d.style.setProperty("--tampo", fundo(m.tampo));
    d.innerHTML = (m.verso ? `<img class="costas" src="${m.verso}" alt="" loading="lazy">` : '<i class="costas"></i>') +
      '<i class="lomb"></i><i class="pag"></i><i class="cima"></i><i class="baixo"></i>';
    img.draggable = false; d.appendChild(img);
    const lado = par++ % 2 ? 1 : -1, mola = v => ({ v, d: 0 });
    // cada livro tem jeito próprio: inclinação, altura, ritmo e "peso" diferentes
    return { d, m, ry: mola(0), rx: mola(0), rz: mola(0), y: mola(0), es: mola(1), giro: 0, x: null, yy: 0, toque: null, ver: false,
      tomba: lado * sorte(4, 9), sobe: lado * sorte(.02, .055), vira: sorte(-12, 12),
      f1: sorte(0, 6.3), f2: sorte(0, 6.3), t1: sorte(1000, 1600), t2: sorte(1500, 2500), k: sorte(.028, .05), a: sorte(.88, .92) };
  }
  function tamanho(b, alto) {
    const s = b.d.style; b.alto = alto;
    s.setProperty("--a", alto.toFixed(1) + "px"); s.setProperty("--l", (alto * b.m.r).toFixed(1) + "px"); s.setProperty("--e", (alto * b.m.e).toFixed(1) + "px");
  }
  /* mola com atrito: passa do ponto, volta e assenta */
  function puxar(m, alvo, k, a, n) { while (n-- > 0) { m.d = (m.d + (alvo - m.v) * k) * a; m.v += m.d; } return m.v; }
  function pintar(b, alvo, n) {
    if (b.toque) { alvo.ry += b.toque.x * 60; alvo.rx += b.toque.y * -34; alvo.y -= 8; alvo.es *= 1.07; }
    // do box só há foto da frente, da lateral esquerda e do tampo: nunca mostra o resto
    if (b.m.caixa) alvo.ry = entre(b.naJanela ? alvo.ry : Math.abs(alvo.ry), b.naJanela ? 0 : 20, 80);
    const k = b.k, a = b.a;
    if (b.arrasta) { b.ry.v = alvo.ry; b.ry.d = 0; } else puxar(b.ry, alvo.ry, k, a, n);
    puxar(b.rx, alvo.rx, k, a, n); puxar(b.rz, alvo.rz, k * .8, a + .02, n); puxar(b.y, alvo.y, k, a, n); puxar(b.es, alvo.es, .06, .8, n);
    const ry = b.m.caixa && !b.naJanela ? Math.max(2, b.ry.v) : b.ry.v;
    b.d.style.transform = `translateY(${b.y.v.toFixed(2)}px) scale(${b.es.v.toFixed(3)}) rotateZ(${b.rz.v.toFixed(2)}deg) rotateX(${b.rx.v.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
  }

  /* ---------- fileiras e janela: a capa chapada vira o livro ---------- */
  function montar(vaga) {
    const img = vaga.querySelector("img");
    if (!img || vaga.querySelector(".livro3d")) return;
    const l = porCapa.get(img.getAttribute("src")); if (!l) return;
    const b = criar(l.m3d, img); b.chao = document.createElement("i"); b.chao.className = "chao";
    vaga.prepend(b.chao, b.d); vaga.classList.add("vaga3d");
    livros.set(vaga, b); medir(vaga); visivel.observe(vaga);
  }
  function medir(vaga) {
    const b = livros.get(vaga), W = vaga.offsetWidth, H = vaga.offsetHeight;
    if (b && W) tamanho(b, Math.min(H * .92, W * .97 / (b.m.r * .88 + b.m.e * .47)));
  }
  function procurar() {
    document.querySelectorAll("#catalogo .card-livro .capa").forEach(montar);
    livros.forEach((b, v) => { if (!v.contains(b.d)) { visivel.unobserve(v); livros.delete(v); } });
    // no celular a fileira abre no segundo livro, com um vizinho de cada lado
    document.querySelectorAll("#catalogo .fileira-trilho:not([data-pronto])").forEach(t => {
      t.dataset.pronto = 1; const c = t.children[t.children.length > 2 ? 1 : 0];
      if (c && innerWidth < 640) t.scrollLeft = c.offsetLeft + c.offsetWidth / 2 - t.clientWidth / 2;
    });
  }
  new MutationObserver(procurar).observe(document.getElementById("catalogo"), { childList: true, subtree: true });

  let rodando = false, antes = 0, sobra = 0;
  function acordar() { if (!rodando) { rodando = true; antes = 0; requestAnimationFrame(quadro); } }
  function quadro(t) {
    const dt = antes ? Math.min(t - antes, 50) : 16.7; antes = t; sobra += dt;
    const n = Math.floor(sobra / 8.33); sobra -= n * 8.33;       // mesma velocidade em tela de 60 ou 120 Hz
    const vivos = [], meio = innerWidth / 2, vai = parado ? 0 : 1;
    livros.forEach((b, v) => { if (b.ver) vivos.push([b, v.getBoundingClientRect()]); });   // lê tudo antes de escrever
    vivos.forEach(([b, r]) => {
      const q = 16.7 / dt, dx = b.x === null ? 0 : (r.left - b.x) * q, dy = b.x === null ? 0 : (r.top - b.yy) * q; b.x = r.left; b.yy = r.top;
      const o1 = Math.sin(t / b.t1 + b.f1) * vai, o2 = Math.sin(t / b.t2 + b.f2) * vai, H = r.height;
      if (b.naJanela) pintar(b, { ry: BASE + b.giro + (b.arrasta ? 0 : o2 * 7), rx: 0, rz: o1 * 1.2, y: o1 * 4, es: 1 }, n);
      else {
        // f: -1 à esquerda, 0 no centro, 1 à direita. No centro o livro se alinha;
        // dos lados um olha para o outro, cada um tombado do seu jeito.
        const f = entre((r.left + r.width / 2 - meio) / (r.width * .95), -1.25, 1.25), fora = Math.min(1, Math.abs(f));
        pintar(b, {
          ry: -f * 40 + fora * (b.vira + o2 * 11) + (1 - fora) * o2 * 5 + entre(dx * 1.1, -26, 26),
          rx: o1 * 3 * fora + entre(dy * -.6, -14, 14),
          rz: fora * (b.tomba + o1 * 4.5) + (1 - fora) * o1 * 1.2 + entre(dx * .45, -13, 13),
          y: H * (fora * b.sobe + o1 * (.02 + fora * .016)),
          es: 1.04 - fora * .12
        }, n);
      }
      b.chao.style.transform = `scale(${entre(.92 + b.y.v / H * 2.2, .5, 1.1).toFixed(3)})`;
    });
    if (orb.ver) { orbitar(t, dt, n); }
    if (vivos.length || orb.ver) requestAnimationFrame(quadro); else rodando = false;
  }

  let tocado = null;
  function soltar() { if (tocado) tocado.toque = null; tocado = null; }
  function tocar(e) {
    const c = e.target.closest && e.target.closest(".card-livro"), vaga = c && c.querySelector(".vaga3d"), b = vaga && livros.get(vaga);
    if (b !== tocado) soltar();
    if (!b) return;
    const r = vaga.getBoundingClientRect();
    tocado = b; b.toque = { x: entre((e.clientX - r.left) / r.width - .5, -.5, .5), y: entre((e.clientY - r.top) / r.height - .5, -.5, .5) };
  }
  document.addEventListener("pointerdown", tocar, { passive: true });
  document.addEventListener("pointermove", tocar, { passive: true });
  ["pointerup", "pointercancel"].forEach(n => document.addEventListener(n, e => { if (n === "pointercancel" || e.pointerType !== "mouse") soltar(); }));
  document.documentElement.addEventListener("pointerleave", soltar);

  /* ---------- novidades em órbita ---------- */
  const palco = document.getElementById("orbita"), roda = palco.querySelector(".orbita-livros"), tela = palco.querySelector("canvas"), ctx = tela.getContext("2d");
  const ficha = document.getElementById("orbita-ficha"), VOLTA = Math.PI * 2;
  const orb = { ls: [], g: 0, destino: null, solto: 0, frente: -1, ver: false, W: 0, H: 0, vel: 0 };
  const poeira = Array.from({ length: 130 }, () => ({ a: sorte(0, VOLTA), r: sorte(.72, 1.34), h: sorte(-.05, .05), v: sorte(.03, .11), t: sorte(.5, 1.7), c: Math.random() < .35 ? "255,217,102" : "216,202,255", f: sorte(0, 6) }));
  /* Câmera um pouco acima da órbita, que é levemente torta. */
  function projetar(a, raio, alt) {
    const R = orb.R * raio, X = Math.sin(a) * R, Z = Math.cos(a) * R, s = orb.P / (orb.P + orb.R - Z);
    return { x: orb.W / 2 + X * s, y: orb.H * (.03 + .58 * s) - X * s * .13 + (alt || 0) * orb.H * s, s };
  }
  function medirOrbita() {
    const W = palco.clientWidth, H = palco.clientHeight; if (!W) return;
    orb.W = W; orb.H = H; orb.R = Math.min(W * .56, H * 1.25); orb.P = orb.R * 1.7;
    const dpr = Math.min(devicePixelRatio || 1, 2); tela.width = W * dpr; tela.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    orb.ls.forEach(o => { const a = o.b.m.caixa ? H * .4 : H * .56; tamanho(o.b, a); o.el.style.width = a * o.b.m.r + "px"; o.el.style.height = a + "px"; o.el.style.margin = `${-a / 2}px 0 0 ${-a * o.b.m.r / 2}px`; });
  }
  function mostrar(i) {
    orb.frente = i; const l = orb.ls[i].l;
    ficha.innerHTML = `<h3 class="hero-livro-titulo">${esc(l.titulo)}</h3><p class="hero-livro-autor">${esc(l.autor)}</p>
      <div class="hero-acoes">${precoHeroHTML(l)}<button class="hero-btn" type="button">Ver detalhes</button></div>`;
    ficha.querySelector("button").onclick = () => abrirModal(l);
    [...heroPontosEl.children].forEach((p, j) => p.classList.toggle("ativo", j === i));
  }
  const passo = () => VOLTA / (orb.ls.length || 1);
  const perto = g => Math.round(g / passo()) * passo();
  function irPara(i) { const alvo = -i * passo(), g = orb.destino === null ? orb.g : orb.destino; orb.destino = alvo + Math.round((g - alvo) / VOLTA) * VOLTA; orb.solto = performance.now(); acordar(); }
  function orbitar(t, dt, n) {
    const g0 = orb.g;
    if (!orb.pega) {
      if (orb.destino !== null) {
        orb.g += (orb.destino - orb.g) * (1 - Math.exp(-dt / 210));
        if (t - orb.solto > 4200 && !parado) orb.destino = null;
      } else if (!parado) {                                  // gira sozinha, demorando um pouco em cada livro
        const d = (orb.g - perto(orb.g)) / passo() * 2;
        orb.g -= dt / 1000 * (.13 + .5 * d * d);
      }
    }
    const giro = entre((orb.g - g0) / dt * 1000, -6, 6), vai = parado ? 0 : 1;
    desenharCeu(t, vai);
    let melhor = -2, qual = 0;
    orb.ls.forEach((o, i) => {
      const a = o.a0 + orb.g, c = Math.cos(a), s = Math.sin(a), p = projetar(a, 1), b = o.b;
      if (c > melhor) { melhor = c; qual = i; }
      const fora = Math.min(1, Math.abs(s) * 1.25 + (c < 0 ? 1 : 0)), o1 = Math.sin(t / b.t1 + b.f1) * vai, o2 = Math.sin(t / b.t2 + b.f2) * vai;
      pintar(b, { ry: -s * 50 + fora * (b.vira + o2 * 9) + (1 - fora) * o2 * 7 + giro * 5, rx: o1 * 3,
        rz: fora * (b.tomba * 1.2 + o1 * 5) + (1 - fora) * o1 * 1.6 + giro * 2, y: orb.H * (fora * b.sobe * .8 + o1 * .018), es: 1 }, n);
      o.el.style.transform = `translate3d(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px,0) scale(${p.s.toFixed(3)})`;
      const z = Math.round((c + 1) * 50) + 1, luz = Math.round((.5 + .5 * Math.pow((c + 1) / 2, .8)) * 20) / 20;
      if (o.z !== z) o.el.style.zIndex = o.z = z;
      if (o.luz !== luz) { o.luz = luz; o.el.style.filter = luz > .97 ? "none" : `brightness(${luz})`; }
    });
    if (qual !== orb.frente && orb.ls.length) mostrar(qual);
  }
  function desenharCeu(t, vai) {
    ctx.clearRect(0, 0, orb.W, orb.H);
    [[.78, .13], [1, .34], [1.27, .12]].forEach(([r, op]) => {
      ctx.lineWidth = r === 1 ? 1.3 : 1;
      let q = projetar(0, r);
      for (let i = 1; i <= 72; i++) { const a = i / 72 * VOLTA, p = projetar(a, r); ctx.strokeStyle = `rgba(184,158,255,${(op * (.35 + .65 * (Math.cos(a) + 1) / 2)).toFixed(3)})`; ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(p.x, p.y); ctx.stroke(); q = p; }
    });
    poeira.forEach(e => {
      const a = e.a + orb.g - t / 1000 * e.v * vai, p = projetar(a, e.r, e.h), op = (.35 + .55 * Math.abs(Math.sin(t / 900 + e.f))) * (.3 + .7 * (Math.cos(a) + 1) / 2);
      ctx.fillStyle = `rgba(${e.c},${op.toFixed(2)})`; ctx.beginPath(); ctx.arc(p.x, p.y, e.t * p.s, 0, VOLTA); ctx.fill();
    });
  }
  /* O site chama montarHero com as novidades; aqui elas entram em órbita. */
  window.agendarAuto = function () {};
  window.irParaHero = function (i) { if (orb.ls.length) { const k = orb.destino === null ? orb.frente : Math.round(-orb.destino / passo()); irPara(k + (i > heroIndice ? 1 : -1)); } };
  let assinatura = "";
  window.montarHero = function (ls, temSemana) {
    hero.hidden = !ls.length; heroPalco.innerHTML = "";
    if (temSemana !== undefined) { heroTitulo.textContent = temSemana ? "Novidades da Semana" : "Livros Novos"; heroEyebrow.textContent = temSemana ? "Acabou de chegar" : "Da nossa estante"; }
    const nova = ls.map(idLivro).join(); if (nova === assinatura || !ls.length) { medirOrbita(); return; }
    assinatura = nova; roda.innerHTML = ""; heroPontosEl.innerHTML = ""; orb.g = 0; orb.destino = 0; orb.solto = performance.now(); orb.frente = -1;
    orb.ls = ls.map((l, i) => {
      const el = document.createElement("div"), img = new Image(); img.src = l.imagem; img.alt = "Capa de " + l.titulo;
      el.className = "astro"; el.tabIndex = 0; el.setAttribute("role", "button"); el.setAttribute("aria-label", l.titulo);
      const b = criar(l.m3d, img); el.appendChild(b.d); roda.appendChild(el);
      const abrir = () => { if (i === orb.frente) abrirModal(l); else irPara(i); };
      el.onclick = () => { if (!orb.mexeu) abrir(); }; el.onkeydown = e => { if (e.key === "Enter") abrir(); };
      const pt = document.createElement("button"); pt.type = "button"; pt.className = "hero-ponto"; pt.setAttribute("aria-label", "Ver " + l.titulo); pt.onclick = () => irPara(i); heroPontosEl.appendChild(pt);
      return { l, b, el, a0: i / ls.length * VOLTA };
    });
    medirOrbita(); mostrar(0); acordar();
  };
  palco.addEventListener("pointerdown", e => { orb.pega = { x: e.clientX, x0: e.clientX, t: e.timeStamp, v: 0, id: e.pointerId }; orb.mexeu = false; });
  palco.addEventListener("pointermove", e => {
    const p = orb.pega; if (!p || p.id !== e.pointerId) return;
    if (!orb.mexeu && Math.abs(e.clientX - p.x0) < 7) return;
    if (!orb.mexeu) { orb.mexeu = true; palco.setPointerCapture(e.pointerId); }
    const d = (e.clientX - p.x) / orb.R * 1.05, dt = Math.max(1, e.timeStamp - p.t);
    orb.g += d; p.v = p.v * .6 + d / dt * .4; p.x = e.clientX; p.t = e.timeStamp;
  });
  const largarOrbita = e => { const p = orb.pega; if (!p) return; orb.pega = null; if (orb.mexeu) { orb.destino = perto(orb.g + (e.timeStamp - p.t < 90 ? entre(p.v * 330, -2.6, 2.6) : 0)); orb.solto = performance.now(); } };
  palco.addEventListener("pointerup", largarOrbita); palco.addEventListener("pointercancel", largarOrbita);
  new IntersectionObserver(es => { orb.ver = es[es.length - 1].isIntersecting; acordar(); }).observe(palco);
  addEventListener("resize", () => { livros.forEach((b, v) => medir(v)); medirOrbita(); });
  if (heroLista.length) montarHero(heroLista);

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
    b.naJanela = true; b.ver = true; b.ry.v = b.m.caixa ? 75 : -30;       // entra girando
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
    // sem foto daquele lado, não deixa virar até ele
    if (!b.m.verso) b.giro = entre(b.giro, b.m.caixa ? -BASE : -95, 50);
  });
  const largar = () => { if (pega) { pega.b.arrasta = false; pega.b.ry.d = 0; rotulo(pega.b); } pega = null; modal.classList.remove("girando"); };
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
