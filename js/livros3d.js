/* ============================================================
   BOOKVERSE — LIVROS EM 3D
   ------------------------------------------------------------
   Transforma as capas que o js/main.js desenha em livros que flutuam:
   as novidades em órbita, as fileiras e a janela do livro.
   Qual capa cada livro usa fica em js/capas3d.js. Não precisa mexer aqui.
   ============================================================ */
(function () {
  "use strict";
  const parado = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const entre = (v, a, b) => Math.max(a, Math.min(b, v));
  const sorte = (a, b) => a + Math.random() * (b - a);
  const BASE = 28;                       // ângulo de descanso na janela do livro
  const modal = document.querySelector("#modal .modal-capa");
  const livros = new Map();              // vaga (o lugar da capa no site) -> estado do livro
  const visivel = new IntersectionObserver(es => es.forEach(e => {
    const b = livros.get(e.target); if (b) { b.ver = e.isIntersecting; b.x = null; b.d.classList.toggle("perto", b.ver); }
    acordar();
  }), { rootMargin: "60px" });

  const modelo = l => Capas3D.de(idLivro(l));
  /* A mesma capa que a loja desenha (oficial, foto ou a letra inicial). */
  const capa = l => { const t = document.createElement("template"); t.innerHTML = capaHTML(l, false).trim(); return t.content.firstElementChild; };

  /* ---------- o livro: seis faces; foto real onde existe ---------- */
  const fundo = u => `url("${new URL(u, document.baseURI).href}")`;
  let par = 0;
  function criar(m, img) {
    const d = document.createElement("div");
    const tipo = m.caixa ? " caixa" : m.foto ? " foto" : "";
    d.className = "livro3d" + tipo;
    d.style.setProperty("--cor", m.cor);
    if (m.lombada) d.style.setProperty("--img", fundo(m.lombada));
    if (m.tampo) d.style.setProperty("--tampo", fundo(m.tampo));
    d.innerHTML = (m.verso ? `<img class="costas" src="${m.verso}" alt="" loading="lazy">` : '<i class="costas"></i>') +
      '<i class="lomb"></i><i class="pag"></i><i class="cima"></i><i class="baixo"></i>';
    img.draggable = false; img.classList.add("frente"); d.appendChild(img);
    const lado = par++ % 2 ? 1 : -1, mola = v => ({ v, d: 0 });
    // cada livro tem jeito próprio: inclinação, altura, ritmo e "peso" diferentes
    return { d, m, tipo, ry: mola(0), rx: mola(0), rz: mola(0), y: mola(0), es: mola(1), giro: 0, x: null, yy: 0, toque: null, ver: false,
      tomba: lado * sorte(4, 9), sobe: lado * sorte(.02, .055), vira: sorte(-12, 12),
      f1: sorte(0, 6.3), f2: sorte(0, 6.3), t1: sorte(1300, 2000), t2: sorte(2100, 3300), k: sorte(.0022, .0038), a: sorte(.5, .65) };
  }
  function tamanho(b, alto) {
    const s = b.d.style; b.alto = alto;
    s.setProperty("--a", alto.toFixed(1) + "px"); s.setProperty("--l", (alto * b.m.r).toFixed(1) + "px"); s.setProperty("--e", (alto * b.m.e).toFixed(1) + "px");
  }
  /* Mola lenta, de coisa pesada e sem gravidade: k = força, z = amortecimento (1 = não passa do ponto). */
  function puxar(m, alvo, k, z, n) { const a = 1 - 2 * z * Math.sqrt(k); while (n-- > 0) { m.d = m.d * a + (alvo - m.v) * k; m.v += m.d; } return m.v; }
  function pintar(b, alvo, n) {
    if (b.toque) { alvo.ry += b.toque.x * 60; alvo.rx += b.toque.y * -34; alvo.y -= 8; alvo.es *= 1.07; }
    // do box só há foto da frente, da lateral esquerda e do tampo: nunca mostra o resto
    if (b.m.caixa) alvo.ry = entre(b.naJanela ? alvo.ry : Math.abs(alvo.ry), b.naJanela ? 0 : 20, 80);
    const k = b.k, a = b.a;
    if (b.arrasta) { b.ry.v = alvo.ry; b.ry.d = 0; } else puxar(b.ry, alvo.ry, k, a, n);
    puxar(b.rx, alvo.rx, k, a, n); puxar(b.rz, alvo.rz, k * .7, a * .85, n); puxar(b.y, alvo.y, k, a, n); puxar(b.es, alvo.es, .005, .9, n);
    const ry = b.m.caixa && !b.naJanela ? Math.max(2, b.ry.v) : b.ry.v;
    // só existem na tela os lados que dá para ver agora
    const g = Math.abs(volta(ry * Math.PI / 180)) * 57.3, lados = (Math.sin(ry * Math.PI / 180) < -.3 ? " sem-esq" : Math.sin(ry * Math.PI / 180) > .3 ? " sem-dir" : "") + (g < 65 ? " sem-costas" : "");
    if (lados !== b.lados) { b.lados = lados; b.d.className = "livro3d perto" + b.tipo + lados; }
    b.d.style.transform = `translateY(${b.y.v.toFixed(2)}px) scale(${b.es.v.toFixed(3)}) rotateZ(${b.rz.v.toFixed(2)}deg) rotateX(${b.rx.v.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
  }

  /* ---------- fileiras e janela: a capa chapada vira o livro ---------- */
  function montar(vaga) {
    const img = vaga.querySelector("[data-livro]");
    if (!img || vaga.querySelector(".livro3d")) return;
    const b = criar(Capas3D.de(img.dataset.livro), img); b.chao = document.createElement("i"); b.chao.className = "chao";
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

  /* Celular mais simples: se os quadros atrasam, passa para o modo leve (metade dos
     quadros, sempre no mesmo ritmo, e sem os enfeites caros). A velocidade não muda. */
  let leve = false, soma = 0, conta = 0, pula = false;
  function medirRitmo(d) {
    if (leve || d > 200 || performance.now() < 4000) return;   // no começo ainda está carregando
    soma += d;
    if (++conta === 50) { if (soma / conta > 21) { leve = true; document.documentElement.classList.add("leve"); } soma = conta = 0; }
  }
  const coberto = () => !document.getElementById("modal").hidden || !document.getElementById("carrinho-drawer").hidden;
  let rodando = false, antes = 0, sobra = 0, bruto = 0;
  function acordar() { if (!rodando) { rodando = true; antes = bruto = 0; requestAnimationFrame(quadro); } }
  function quadro(t) {
    if (bruto) medirRitmo(t - bruto); bruto = t;
    if (leve && (pula = !pula)) { requestAnimationFrame(quadro); return; }
    const dt = antes ? Math.min(t - antes, 80) : 16.7; antes = t; sobra += dt;
    const n = Math.floor(sobra / 8.33); sobra -= n * 8.33;       // mesma velocidade em tela de 60 ou 120 Hz
    const tapado = coberto(), vivos = [], meio = innerWidth / 2, vai = parado ? 0 : 1;
    const noFeed = document.documentElement.classList.contains("feed-aberto");
    livros.forEach((b, v) => { if (b.ver && (b.naJanela || (!tapado && (b.noFeed ? b.ligado : !noFeed)))) vivos.push([b, v.getBoundingClientRect()]); });   // lê tudo antes de escrever
    vivos.forEach(([b, r]) => {
      const q = 16.7 / dt, dx = b.x === null ? 0 : (r.left - b.x) * q, dy = b.x === null ? 0 : (r.top - b.yy) * q; b.x = r.left; b.yy = r.top;
      const o1 = Math.sin(t / b.t1 + b.f1) * vai, o2 = Math.sin(t / b.t2 + b.f2) * vai, H = r.height;
      if (b.naJanela) pintar(b, { ry: BASE + b.giro + (b.arrasta ? 0 : o2 * 7), rx: 0, rz: o1 * 1.8, y: o1 * 7, es: 1 }, n);
      else if (b.noFeed) {
        // v: 0 com o livro na tela, ±1 um post abaixo ou acima. Ele entra girando com a rolagem.
        const v = entre(r.top / innerHeight, -1, 1);
        pintar(b, { ry: 16 + o2 * 12 + b.vez + v * 60, rx: o1 * 5 + v * -14, rz: o1 * 3 + v * b.tomba * 2, y: o1 * 13, es: 1 - Math.abs(v) * .15 }, n);
      } else {
        // f: -1 à esquerda, 0 no centro, 1 à direita. No centro o livro se alinha;
        // dos lados um olha para o outro, cada um tombado do seu jeito.
        const f = entre((r.left + r.width / 2 - meio) / (r.width * .95), -1.25, 1.25), fora = Math.min(1, Math.abs(f));
        pintar(b, {
          ry: -f * 40 + fora * (b.vira + o2 * 13) + (1 - fora) * o2 * 9 + entre(dx * 1.5, -34, 34),
          rx: o2 * (2.5 + fora * 2.5) + entre(dy * -.6, -14, 14),
          rz: fora * (b.tomba + o1 * 7) + (1 - fora) * o1 * 2.8 + entre(dx * .6, -17, 17),
          y: H * (fora * b.sobe - .048 + o1 * .056),
          es: 1.04 - fora * .12
        }, n);
      }
      if (b.chao) b.chao.style.transform = `scale(${entre(.92 + b.y.v / H * 2.2, .5, 1.1).toFixed(3)})`;
    });
    if (orb.ver && !noFeed && !tapado) orbitar(t, dt, n);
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

  /* ---------- usado pelo feed (feed.js) ---------- */
  window.BV3D = {
    por(vaga, l) {
      const b = criar(modelo(l), capa(l)); b.noFeed = true; b.vez = 0; b.ligado = false; b.ry.v = -60; vaga.appendChild(b.d); livros.set(vaga, b);
      tamanho(b, Math.min(vaga.clientHeight * .42, vaga.clientWidth * .6 / b.m.r / (b.m.caixa ? 1.25 : 1))); visivel.observe(vaga);
    },
    // o vídeo diz quando o livro aparece e para que lado ele vira
    cena(vaga, ligado, vez) { const b = livros.get(vaga); if (!b) return; b.ligado = ligado; b.vez = vez; if (ligado) acordar(); },
    tirar(vaga) { visivel.unobserve(vaga); livros.delete(vaga); }, acordar
  };

  /* ---------- novidades em órbita ---------- */
  const palco = document.getElementById("orbita"), roda = palco.querySelector(".orbita-livros"), tela = palco.querySelector("canvas"), ctx = tela.getContext("2d");
  const ficha = document.getElementById("orbita-ficha"), VOLTA = Math.PI * 2;
  const orb = { ls: [], g: 0, w: 0, deriva: -1, folga: 1, destino: null, chegou: 0, frente: -1, ver: false, W: 0, H: 0, torta: .13, alta: .58 };
  const poeira = Array.from({ length: 84 }, () => ({ a: sorte(0, VOLTA), r: sorte(.72, 1.34), h: sorte(-.05, .05), v: sorte(.012, .05), t: sorte(.5, 1.7), f: sorte(0, 6) }));
  /* Câmera um pouco acima da órbita, que é levemente torta. */
  function projetar(a, raio, alt) {
    const R = orb.R * raio, X = Math.sin(a) * R, Z = Math.cos(a) * R, s = orb.P / (orb.P + orb.R - Z);
    return { x: orb.W / 2 + X * s, y: orb.H * (.61 - orb.alta + orb.alta * s) - X * s * orb.torta + (alt || 0) * orb.H * s, s };
  }
  function medirOrbita() {
    const W = palco.clientWidth, H = palco.clientHeight; if (!W) return;
    orb.W = W; orb.H = H; orb.R = Math.min(W * .56, H * 1.25); orb.P = orb.R * 1.7;
    const dpr = Math.min(devicePixelRatio || 1, 1.5); tela.width = W * dpr; tela.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    orb.ls.forEach(o => { const a = o.b.m.caixa ? H * .4 : H * .56; tamanho(o.b, a); o.el.style.width = a * o.b.m.r + "px"; o.el.style.height = a + "px"; o.el.style.margin = `${-a / 2}px 0 0 ${-a * o.b.m.r / 2}px`; });
  }
  const passo = () => VOLTA / (orb.ls.length || 1);
  const volta = a => a - Math.round(a / VOLTA) * VOLTA;               // ângulo entre -180° e 180°
  function irPara(i) { const alvo = -i * passo(), g = orb.destino === null ? orb.g : orb.destino; orb.destino = alvo + Math.round((g - alvo) / VOLTA) * VOLTA; orb.chegou = 0; acordar(); }
  function orbitar(t, dt, n) {
    const h = dt / 1000, vai = parado ? 0 : 1;
    if (!orb.pega) {
      if (orb.destino !== null) {                            // seta, bolinha ou toque: vai sem pressa e assenta
        for (let i = 0; i < 4; i++) { orb.w += ((orb.destino - orb.g) * 3.2 - orb.w * 3.4) * h / 4; orb.g += orb.w * h / 4; }
        if (Math.abs(orb.destino - orb.g) < .012 && Math.abs(orb.w) < .02) orb.chegou += dt;
        if (orb.chegou > 2600 && vai) { orb.destino = null; orb.folga = 0; }
      } else {
        // À deriva: o embalo do dedo vai se perdendo até sobrar só a corrente, que
        // segue para o lado do último gesto e demora mais quando um livro está de frente.
        orb.folga = Math.min(1, orb.folga + h / 3.5);
        const meio = Math.sin((orb.g / passo()) * Math.PI), corrente = vai * orb.deriva * .12 * (.26 + .9 * meio * meio) * orb.folga;
        orb.w += (corrente - orb.w) * (1 - Math.exp(-h / (Math.abs(orb.w) > .4 ? .75 : 1.3)));
        orb.g += orb.w * h;
      }
    }
    // a câmera também flutua: a órbita respira e inclina bem devagar
    orb.torta = .125 + Math.sin(t / 5200) * .035 * vai; orb.alta = .58 + Math.sin(t / 7100) * .03 * vai;
    desenharCeu(t, vai);
    let melhor = -2, qual = 0; const embalo = entre(orb.w, -3, 3), P = passo();
    orb.ls.forEach((o, i) => {
      const a = o.a0 + orb.g, c = Math.cos(a), s = Math.sin(a), b = o.b, tras = (1 - c) / 2;
      const o1 = Math.sin(t / b.t1 + b.f1) * vai, o2 = Math.sin(t / b.t2 + b.f2) * vai, o3 = Math.sin(t / (b.t1 * 1.7) + b.f2) * vai;
      const p = projetar(a, 1 + tras * b.raio, b.sobe * .9 * tras);
      if (c > melhor) { melhor = c; qual = i; }
      // endireita aos poucos conforme chega à frente, sem encaixe
      const fora = Math.min(1, tras * 2.4), solto = fora * fora * (3 - 2 * fora);
      pintar(b, { ry: -s * 46 + solto * b.vira + o2 * (10 + solto * 9) + embalo * 9, rx: o3 * (6 + solto * 5),
        rz: solto * b.tomba * 1.3 + o1 * (3.8 + solto * 5) + embalo * 3, y: orb.H * o3 * .042, es: 1 }, n);
      o.el.style.transform = `translate3d(${(p.x + o2 * 10 * p.s).toFixed(1)}px,${p.y.toFixed(1)}px,0) scale(${p.s.toFixed(3)})`;
      const z = Math.round((c + 1) * 50) + 1, luz = Math.round((.42 + .58 * Math.pow((c + 1) / 2, .8)) * 10) / 10;
      if (o.z !== z) o.el.style.zIndex = o.z = z;
      if (o.luz !== luz) { o.luz = luz; o.el.style.filter = leve || luz > .97 ? "none" : `brightness(${luz})`; }
    });
    // o nome troca de uma vez quando outro livro assume a frente (com uma folga, para não ficar indo e voltando)
    if (qual !== orb.frente && orb.ls.length) {
      const k = volta(orb.ls[qual].a0 + orb.g) / P;
      if (orb.frente < 0 || Math.abs(k) < .46) trocarNome(qual, k < 0 ? -1 : 1);
    }
  }
  /* Rápido mesmo com a órbita lenta: um sai por um lado, o outro entra pelo outro. */
  function trocarNome(i, lado) {
    const sai = orb.ls[orb.frente], entra = orb.ls[i]; orb.frente = i;
    [...heroPontosEl.children].forEach((p, j) => p.classList.toggle("ativo", j === i));
    orb.ls.forEach(o => { o.nome.inert = o !== entra; });
    if (sai) { sai.nome.style.setProperty("--x", -lado * 70 + "px"); sai.nome.classList.remove("sim"); }
    const n = entra.nome; n.style.transition = "none"; n.style.setProperty("--x", lado * 70 + "px"); void n.offsetWidth; n.style.transition = ""; n.classList.add("sim");
  }
  function desenharCeu(t, vai) {
    ctx.clearRect(0, 0, orb.W, orb.H);
    [[.78, .13], [1, .34], [1.27, .12]].forEach(([r, op]) => {
      ctx.lineWidth = r === 1 ? 1.3 : 1;
      let q = projetar(0, r);
      for (let i = 0; i < 12; i++) {            // 12 trechos, cada um com a sua transparência
        ctx.strokeStyle = `rgba(184,158,255,${(op * (.35 + .65 * (Math.cos((i + .5) / 12 * VOLTA) + 1) / 2)).toFixed(3)})`; ctx.beginPath(); ctx.moveTo(q.x, q.y);
        for (let j = 1; j <= 5; j++) { q = projetar((i + j / 5) / 12 * VOLTA, r); ctx.lineTo(q.x, q.y); }
        ctx.stroke();
      }
    });
    ctx.fillStyle = "#fff";
    poeira.forEach(e => {
      const a = e.a + orb.g - t / 1000 * e.v * vai, p = projetar(a, e.r, e.h), op = (.35 + .55 * Math.abs(Math.sin(t / 900 + e.f))) * (.3 + .7 * (Math.cos(a) + 1) / 2);
      const T = e.t * p.s; ctx.globalAlpha = op; ctx.beginPath(); ctx.arc(p.x, p.y, T, 0, VOLTA); ctx.fill();
    });
    ctx.globalAlpha = 1;
  }
  /* O site chama montarHero com as novidades; aqui elas entram em órbita. */
  window.agendarAuto = function () {};
  window.irParaHero = function (i) { if (orb.ls.length) { const k = orb.destino === null ? Math.max(0, orb.frente) : Math.round(-orb.destino / passo()); irPara(k + (i > heroIndice ? 1 : -1)); } };
  let assinatura = "";
  window.montarHero = function (ls, temSemana) {
    hero.hidden = !ls.length; heroPalco.innerHTML = ""; heroNav.style.visibility = ls.length < 2 ? "hidden" : "";
    if (temSemana !== undefined) { heroTitulo.textContent = temSemana ? "Novidades da Semana" : "Livros Novos"; heroEyebrow.textContent = temSemana ? "Acabou de chegar" : "Da nossa estante"; }
    const nova = JSON.stringify(ls.map(l => [idLivro(l), l.titulo, l.autor, l.imagem, precoHeroHTML(l)])); heroLista = ls; if (nova === assinatura || !ls.length) { medirOrbita(); return; }
    assinatura = nova; roda.innerHTML = ficha.innerHTML = heroPontosEl.innerHTML = ""; orb.frente = -1; orb.destino = null; orb.folga = 1;
    orb.g = parado ? 0 : 1.5; orb.w = parado ? 0 : -1.55;       // já chega em movimento e vai perdendo o embalo
    orb.ls = ls.map((l, i) => {
      const el = document.createElement("div");
      el.className = "astro"; el.tabIndex = 0; el.setAttribute("role", "button"); el.setAttribute("aria-label", l.titulo);
      const b = criar(modelo(l), capa(l)); el.appendChild(b.d); roda.appendChild(el);
      b.k = sorte(.0009, .0016); b.a = sorte(.7, .9); b.raio = sorte(-.07, .1);
      const nome = document.createElement("div"); nome.className = "orbita-nome";
      nome.innerHTML = `<div class="titulo"><h3 class="hero-livro-titulo">${esc(l.titulo)}</h3></div><p class="hero-livro-autor">${esc(l.autor)}</p>
        <div class="hero-acoes">${precoHeroHTML(l)}<button class="hero-btn" type="button">Ver detalhes</button></div>`;
      nome.querySelector("button").onclick = () => abrirModal(l); ficha.appendChild(nome);
      const abrir = () => { if (i === orb.frente) abrirModal(l); else irPara(i); };
      el.onclick = abrir; el.onkeydown = e => { if (e.key === "Enter") abrir(); };
      const pt = document.createElement("button"); pt.type = "button"; pt.className = "hero-ponto"; pt.setAttribute("aria-label", "Ver " + l.titulo); pt.onclick = () => irPara(i); heroPontosEl.appendChild(pt);
      return { l, b, el, nome, a0: i / ls.length * VOLTA };
    });
    medirOrbita(); acordar();
  };
  /* O dedo empurra a órbita (no livro ou no nome); ao soltar, ela segue no embalo. */
  const area = palco.parentElement;
  area.addEventListener("pointerdown", e => { orb.pega = { x: e.clientX, x0: e.clientX, t: e.timeStamp, id: e.pointerId }; orb.mexeu = false; orb.w = 0; });
  area.addEventListener("pointermove", e => {
    const p = orb.pega; if (!p || p.id !== e.pointerId) return;
    if (!orb.mexeu) { if (Math.abs(e.clientX - p.x0) < 7) return; orb.mexeu = true; orb.destino = null; p.x = e.clientX; p.t = e.timeStamp; area.setPointerCapture(e.pointerId); return; }
    const d = (e.clientX - p.x) / orb.R * .85, h = Math.max(4, e.timeStamp - p.t) / 1000;
    orb.g += d; orb.w = orb.w * .65 + d / h * .35; p.x = e.clientX; p.t = e.timeStamp;
  });
  const largarOrbita = e => {
    const p = orb.pega; if (!p) return; orb.pega = null; if (!orb.mexeu) return;
    if (e.timeStamp - p.t > 110) orb.w = 0;
    orb.w = entre(orb.w, -3.4, 3.4); orb.folga = Math.abs(orb.w) > .3 ? 1 : 0; if (Math.abs(orb.w) > .1) orb.deriva = Math.sign(orb.w);
  };
  area.addEventListener("pointerup", largarOrbita); area.addEventListener("pointercancel", largarOrbita);
  area.addEventListener("click", e => { if (orb.mexeu) { e.stopPropagation(); e.preventDefault(); orb.mexeu = false; } }, true);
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
  naJanela();       // link direto de um livro: a janela pode ter aberto antes deste arquivo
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
  window.BV3D.pronto = true;
})();
