/* Folhear: uma postagem por livro. Para cima e para baixo troca de livro; para o
   lado vem o carrossel: o livro em 3D, a história (posts.js) e as fotos reais.
   Curtidas e comentários ficam só neste aparelho (localStorage). */
(function () {
  "use strict";
  const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches, raiz = document.documentElement, porId = new Map(LIVROS.map(l => [idLivro(l), l]));
  let mem = { gostos: [], coments: {} };
  try { mem = Object.assign(mem, JSON.parse(localStorage.getItem("bv-prototipo") || "{}")); } catch (e) {}
  const guardar = () => { try { localStorage.setItem("bv-prototipo", JSON.stringify(mem)); } catch (e) {} };
  const foto = f => { const w = Util.imagemWebp(f); return `src="${esc(w)}"` + (w !== f ? ` data-orig="${esc(f)}"` : ""); };
  const svg = (d, x) => `<svg viewBox="0 0 24 24" aria-hidden="true"${x || ""}><path d="${d}"/></svg>`;
  const CORACAO = "M12 20.5S3.5 15.4 3.5 9.3A4.8 4.8 0 0 1 12 6.4a4.8 4.8 0 0 1 8.5 2.9c0 6.1-8.5 11.2-8.5 11.2Z", BALAO = "M12 4c5 0 8.8 3.2 8.8 7.3s-3.8 7.3-8.8 7.3c-1 0-2-.1-2.900-.4L4.500 20.500l1.200-3.900a6.800 6.800 0 0 1-2.500-5.300C3.200 7.200 7 4 12 4Z";
  const ESQ = "m15 5-7 7 7 7", DIR = "m9 5 7 7-7 7", XIS = "M6 6l12 12M18 6 6 18";
  const texto = l => (window.POSTS || {})[l.imagem.replace(/^.*\/|\.webp$/g, "")] || { g: l.titulo, h: [], f: "" };

  const caixa = document.createElement("div");
  const folha = (id, titulo) => `<div class="camada folha-fundo" id="${id}" role="dialog" aria-modal="true" aria-labelledby="t-${id}" hidden>
      <section class="folha"><header><h2 id="t-${id}">${titulo}</h2><button type="button" data-fechar-folha aria-label="Fechar">${svg(XIS)}</button></header><div class="folha-rola"></div></section></div>`;
  caixa.innerHTML = `<div class="camada" id="c-feed" role="dialog" aria-modal="true" aria-label="Folhear" hidden>
      <div class="feed" tabindex="0"></div><button class="feed-voltar" type="button" aria-label="Voltar para a loja">${svg(ESQ)}</button></div>` + folha("c-sobre", "Sobre o livro") + folha("c-coment", "Comentários");
  const [cFeed, cSobre, cComent] = [...caixa.children]; document.body.append(cFeed, cSobre, cComent);
  cComent.querySelector(".folha").insertAdjacentHTML("beforeend", `<form><input maxlength="200" placeholder="O que achou desse livro?" aria-label="Seu comentário" autocomplete="off" enterkeyhint="send"><button class="hero-btn" type="submit">Comentar</button></form>`);
  const feed = cFeed.querySelector(".feed"), lista = cComent.querySelector(".folha-rola"), campo = cComent.querySelector("input");

  /* ---------- posts: só os próximos da tela existem de verdade ---------- */
  const posts = []; let vivo = -1, olho = null;
  function mais(primeiro) {
    let lote = embaralhar(LIVROS);
    if (primeiro) lote = [primeiro].concat(lote.filter(l => l !== primeiro));
    else if (posts.length && lote[0] === posts[posts.length - 1].l) lote.push(lote.shift());
    lote.forEach(l => { const el = document.createElement("article"); el.className = "post"; el.dataset.i = posts.length; el.setAttribute("aria-label", l.titulo); posts.push({ l, el }); feed.appendChild(el); olho.observe(el); });
  }
  function telas(l) {
    const t = texto(l), capa = `style="--capa:url('${new URL(l.imagem, document.baseURI).href}');--cor:${l.m3d.cor}"`;
    return [`<div class="quadro abre" ${capa}><div class="palco3d"></div><p class="gancho">${esc(t.g)}</p></div>`]
      .concat(t.h.map((h, i) => `<div class="quadro conta ${i % 2 ? "de-baixo" : "de-cima"}" ${capa}><p>${esc(h)}</p></div>`))
      .concat(l.fotos.map((f, i) => `<div class="quadro foto"><img ${foto(f)} alt="Foto ${i + 1} de ${esc(l.titulo)}" draggable="false"><span>O nosso: ${esc(l.estado)}</span></div>`))
      .concat(t.f ? [`<div class="quadro fim" ${capa}><img src="${esc(l.imagem)}" alt=""><p>${esc(t.f)}</p><button class="hero-btn" type="button" data-sobre>Ler a descrição</button></div>`] : []);
  }
  function encher(p) {
    if (p.cheio) return; p.cheio = true; const l = p.l, qs = telas(l); p.n = qs.length; p.q = -1;
    p.el.innerHTML = `<header><img src="img/logo-96.webp" alt=""><div><b>BookVerse</b><small>${esc(l.genero || "Livros")}</small></div></header>
      <div class="tela"><div class="fotos">${qs.join("")}</div>
        <span class="conta-telas"></span><button class="lado ant" type="button" data-lado="-1" aria-label="Tela anterior">${svg(ESQ)}</button><button class="lado prox" type="button" data-lado="1" aria-label="Próxima tela">${svg(DIR)}</button></div>
      <div class="pe"><div class="acoes"><button type="button" data-gostar>${svg(CORACAO)}<span></span></button><button type="button" data-comentar>${svg(BALAO)}<span></span></button><div class="pontos">${"<i></i>".repeat(p.n)}</div></div>
        <h3>${esc(l.titulo)}</h3>
        <button class="resumo" type="button" data-sobre><span>${esc(l.sinopse || "")}</span><b>Ler tudo</b></button>
        <div class="produto"><button class="p-ver" type="button" data-ver aria-label="Ver detalhes: ${esc(l.titulo)}"><strong>${esc(l.preco)}</strong><small>${esc(l.estado)}</small></button>
        <button class="p-levar" type="button" data-levar></button></div></div>`;
    p.fs = p.el.querySelector(".fotos"); p.palco = p.el.querySelector(".palco3d"); BV3D.por(p.palco, l);
    p.fs.addEventListener("scroll", () => quadroAtual(p), { passive: true });
    numeros(p); quadroAtual(p);
  }
  function esvaziar(p) { if (p.cheio) { p.cheio = false; BV3D.tirar(p.palco); p.el.innerHTML = ""; p.el.classList.remove("vivo"); } }
  function quadroAtual(p) {
    const i = Math.min(p.n - 1, Math.max(0, Math.round(p.fs.scrollLeft / (p.fs.clientWidth || 1)))); if (i === p.q) return; p.q = i;
    [...p.el.querySelector(".pontos").children].forEach((t, j) => t.classList.toggle("sim", j === i));
    p.el.querySelector(".conta-telas").textContent = `${i + 1}/${p.n}`;
    p.el.querySelector(".ant").hidden = i === 0; p.el.querySelector(".prox").hidden = i === p.n - 1;
  }
  const noCarrinho = l => Carrinho.resolver().itens.some(i => i.id === idLivro(l));
  function numeros(p) {
    const id = idLivro(p.l), sim = mem.gostos.includes(id), b = p.el.querySelector("[data-gostar]"), n = (mem.coments[id] || []).length;
    b.classList.toggle("gostou", sim); b.setAttribute("aria-pressed", sim); b.querySelector("span").textContent = sim ? "Curtiu" : "Curtir";
    p.el.querySelector("[data-comentar] span").textContent = n ? n + (n > 1 ? " comentários" : " comentário") : "Comentar";
    p.el.querySelector("[data-levar]").textContent = noCarrinho(p.l) ? "Ver carrinho" : "Adicionar";
  }
  const atualizar = () => posts.forEach(x => x.cheio && numeros(x));
  document.addEventListener("carrinho:mudou", atualizar);
  function viver(i) {
    if (i === vivo) return; vivo = i;
    posts.forEach((p, j) => { const d = Math.abs(j - i); if (d <= 1) encher(p); else if (d > 2) esvaziar(p); if (p.cheio) { p.el.classList.toggle("vivo", j === i); if (d && p.fs.scrollLeft) p.fs.scrollTo({ left: 0, behavior: "instant" }); } });
    if (i > posts.length - 5) mais();
  }
  /* Na primeira vez, o carrossel dá uma espiada para o lado para mostrar que tem mais. */
  function espiar() {
    if (calmo || mem.viu) return; mem.viu = 1; guardar();
    setTimeout(() => { const p = posts[0]; if (!p || !p.cheio || p.fs.scrollLeft) return; [...p.fs.children].slice(0, 2).forEach(q => q.animate([{ transform: "none" }, { transform: "translateX(-64px)", offset: .45 }, { transform: "none" }], { duration: 1100, easing: "ease-in-out" })); }, 1400);
  }

  /* ---------- abrir e fechar (o "voltar" do celular fecha a de cima) ---------- */
  const marcar = () => { try { if (!(history.state && history.state.bv)) history.pushState({ bv: 1 }, ""); } catch (e) {} };
  const livroAberto = () => !document.getElementById("modal").hidden, folhaAberta = () => [cComent, cSobre].find(f => !f.hidden);
  function abrir(l) {
    feed.innerHTML = ""; posts.length = 0; vivo = -1; cFeed.hidden = false; raiz.classList.add("feed-aberto"); marcar();
    olho = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && e.intersectionRatio > .55) viver(+e.target.dataset.i); }), { root: feed, threshold: [.56, .9] });
    mais(l); feed.scrollTop = 0; viver(0); feed.focus({ preventScroll: true }); BV3D.acordar(); espiar();
  }
  function fechar() {
    const f = folhaAberta(); if (f) { f.hidden = true; feed.focus({ preventScroll: true }); return; }
    olho.disconnect(); cFeed.hidden = true; posts.forEach(esvaziar); feed.innerHTML = ""; posts.length = 0; raiz.classList.remove("feed-aberto"); BV3D.acordar();
  }
  cFeed.querySelector(".feed-voltar").onclick = fechar;
  [cSobre, cComent].forEach(f => f.addEventListener("click", e => { if (e.target === f || e.target.closest("[data-fechar-folha]")) fechar(); }));
  addEventListener("popstate", () => { if (cFeed.hidden) return; if (livroAberto()) fecharModal(); else fechar(); if (!cFeed.hidden) marcar(); });
  addEventListener("keydown", e => {
    if (cFeed.hidden || livroAberto()) return;
    if (e.key === "Escape") return fechar();
    if (folhaAberta()) return; const p = posts[vivo];
    const v = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0, h = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (v && posts[vivo + v]) { e.preventDefault(); posts[vivo + v].el.scrollIntoView({ behavior: calmo ? "auto" : "smooth" }); }
    if (h && p) { e.preventDefault(); lado(p, h); }
  });
  // teclado do celular: a folha de comentários fica acima dele
  if (window.visualViewport) { const v = visualViewport, f = () => { cComent.style.height = v.height + "px"; cComent.style.top = v.offsetTop + "px"; }; v.addEventListener("resize", f); v.addEventListener("scroll", f); }

  /* ---------- gestos ---------- */
  const lado = (p, d) => p.fs.scrollTo({ left: (p.q + d) * p.fs.clientWidth, behavior: calmo ? "auto" : "smooth" });
  function gostar(l, so) {
    const id = idLivro(l), t = mem.gostos.includes(id); if (t && so) return;
    mem.gostos = t ? mem.gostos.filter(i => i !== id) : mem.gostos.concat(id); guardar(); atualizar();
  }
  function sobre(l) {
    cSobre.querySelector(".folha-rola").innerHTML = `<div class="sobre-topo"><img src="${esc(l.imagem)}" alt=""><div><h3>${esc(l.titulo)}</h3><p>${esc(l.autor)}</p><strong>${esc(l.preco)}</strong></div></div>
      <p class="sobre-texto">${esc(l.sinopse || "")}</p><p class="sobre-estado"><b>Estado</b> ${esc(l.estado)}</p><button class="hero-btn" type="button">Ver detalhes e comprar</button>`;
    cSobre.querySelector(".hero-btn").onclick = () => { cSobre.hidden = true; abrirModal(l); };
    cSobre.hidden = false; cSobre.querySelector(".folha-rola").scrollTop = 0;
  }
  let ult = { t: 0, p: null }, comentando = null;
  feed.addEventListener("click", e => {
    const el = e.target.closest(".post"); if (!el) return; const p = posts[+el.dataset.i], l = p.l, no = s => e.target.closest(s);
    if (no("[data-lado]")) return lado(p, +no("[data-lado]").dataset.lado);
    if (no("[data-ver]")) return abrirModal(l);
    if (no("[data-sobre]")) return sobre(l);
    if (no("[data-levar]")) { if (noCarrinho(l)) return abrirCarrinho(); Carrinho.add(l, 1); return lojaToast("Está no carrinho"); }
    if (no("[data-gostar]")) return gostar(l);
    if (no("[data-comentar]")) { comentando = l; desenhar(); cComent.hidden = false; return; }
    if (!no(".tela")) return;
    if (e.timeStamp - ult.t < 330 && ult.p === p) {          // dois toques: curtir
      gostar(l, true); ult.t = 0; const t = no(".tela"), r = t.getBoundingClientRect();
      t.insertAdjacentHTML("beforeend", svg(CORACAO, ` class="salto" style="left:${e.clientX - r.left}px;top:${e.clientY - r.top}px"`)); const v = t.lastElementChild; setTimeout(() => v.remove(), 900);
    } else ult = { t: e.timeStamp, p };
  });
  function desenhar() {
    const c = mem.coments[idLivro(comentando)] || [];
    lista.innerHTML = c.length ? c.map((t, i) => `<div class="coment"><p><b>Você</b>${esc(t)}</p><button type="button" data-apagar="${i}">Apagar</button></div>`).join("") : "<p>Ninguém comentou ainda. Se você já leu, conte o que achou.</p>";
  }
  lista.onclick = e => { const b = e.target.closest("[data-apagar]"); if (b) { mem.coments[idLivro(comentando)].splice(+b.dataset.apagar, 1); guardar(); desenhar(); atualizar(); } };
  cComent.querySelector("form").onsubmit = e => {
    e.preventDefault(); const t = campo.value.trim(), id = idLivro(comentando); if (!t) return campo.focus();
    (mem.coments[id] = mem.coments[id] || []).push(t); guardar(); campo.value = ""; desenhar(); atualizar(); lista.scrollTop = 1e6;
  };

  /* ---------- o botão da página: fotos da loja trocando rápido ----------
     Uma coluna por vez, seis trocas por segundo ao todo: chama a atenção, mas
     cada pedaço da tela pisca menos de três vezes por segundo, que é o limite
     seguro para quem tem epilepsia. Cada troca só mostra uma foto já carregada. */
  const botao = document.getElementById("folhear"), fotos = botao.firstElementChild, colunas = innerWidth < 640 ? 3 : 5, cada = 4;
  const amostra = embaralhar(LIVROS).slice(0, colunas * cada), vez = Array(colunas).fill(0);
  const mini = l => "prototipo/fotos/" + l.fotos[0].replace(/^.*\/|\.\w+$/g, "") + ".webp";

  /* ---------- as fotos soltas: arrasta, joga para o lado, toca para abrir ---------- */
  const mesa = document.getElementById("mesa"), larga = innerWidth >= 640;
  // onde cada foto para: % da largura, % da altura, inclinação
  const lugares = larga ? [[11, 6, -9], [29, 30, 6], [46, 2, -4], [63, 32, 9], [81, 4, 5], [13, 50, 7], [47, 48, -8], [85, 46, -6]] : [[19, 2, -9], [52, 7, 5], [82, 0, 10], [20, 49, 7], [51, 53, -6], [81, 46, -11]];
  const soltas = embaralhar(LIVROS).slice(0, lugares.length); let cima = 10;
  function espalhar() {
    mesa.innerHTML = soltas.map((l, i) => `<button class="solta" type="button" aria-label="Ver ${esc(l.titulo)}" style="--x:${lugares[i][0]}%;--y:${lugares[i][1]}%;--t:${3.4 + i * .37}s;--d:${-i * 1.3}s"><span><img src="${esc(mini(l))}" alt="" decoding="async"></span></button>`).join("");
    [...mesa.children].forEach((el, i) => {
      let x = 0, y = 0, g = lugares[i][2], p = null, moveu = false;
      const por = () => { el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) rotate(${g.toFixed(1)}deg)`; };
      // começam empilhadas no meio e se espalham quando a pessoa chega nelas
      if (!calmo) { const W = mesa.clientWidth, H = mesa.clientHeight; el.style.transition = "none"; el.style.transform = `translate3d(${W * (.5 - lugares[i][0] / 100)}px,${H * (.26 - lugares[i][1] / 100)}px,0) rotate(${g * 2}deg)`; void el.offsetWidth; el.style.transition = ""; }
      por();
      // não deixa a foto sair da mesa: o meio dela fica sempre dentro
      const segurar = () => { const W = mesa.clientWidth, H = mesa.clientHeight, a = el.offsetLeft + el.offsetWidth / 2, b = el.offsetTop + el.offsetHeight / 2; x = Math.min(W - 24 - a, Math.max(24 - a, x)); y = Math.min(H - 50 - b, Math.max(50 - b, y)); };
      el.addEventListener("pointerdown", e => { p = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, t: e.timeStamp, vx: 0, vy: 0 }; moveu = false; });
      el.addEventListener("pointermove", e => {
        if (!p || p.id !== e.pointerId) return;
        if (!moveu) { if (Math.hypot(e.clientX - p.x0, e.clientY - p.y0) < 7) return; moveu = true; el.setPointerCapture(e.pointerId); el.classList.add("pega"); el.style.zIndex = ++cima; }
        const dx = e.clientX - p.x, dy = e.clientY - p.y, h = Math.max(4, e.timeStamp - p.t);
        x += dx; y += dy; g += dx * .05; p.vx = p.vx * .5 + dx / h * .5; p.vy = p.vy * .5 + dy / h * .5; p.x = e.clientX; p.y = e.clientY; p.t = e.timeStamp; por();
      });
      const largar = e => { if (!p) return; const v = e.timeStamp - p.t > 90 ? 0 : 190; el.classList.remove("pega"); if (moveu) { x += p.vx * v; y += p.vy * v; g = Math.max(-22, Math.min(22, g + p.vx * v * .06)); segurar(); por(); } p = null; };
      el.addEventListener("pointerup", largar); el.addEventListener("pointercancel", largar);
      el.onclick = () => { if (moveu) { moveu = false; return; } abrir(soltas[i]); };
    });
  }
  new IntersectionObserver(es => { const ver = es[es.length - 1].intersectionRatio > .25; if (ver && !mesa.children.length) espalhar(); mesa.classList.toggle("viva", ver); }, { threshold: [0, .3] }).observe(mesa);

  let relogio = 0, c = 0, carregou = false;
  function trocar() {
    const imgs = fotos.children[c].children, prox = (vez[c] + 1) % imgs.length;
    if (imgs[prox].complete && imgs[prox].naturalWidth) { imgs[vez[c]].className = ""; imgs[prox].className = "sim"; vez[c] = prox; }
    c = (c + 1) % colunas;
  }
  new IntersectionObserver(es => {
    const ver = es[es.length - 1].isIntersecting; clearInterval(relogio);
    if (ver && !carregou) { carregou = true; fotos.innerHTML = vez.map((_, i) => "<i>" + amostra.slice(i * cada, i * cada + cada).map((l, j) => `<img src="${esc(mini(l))}" alt="" decoding="async"${j ? "" : ' class="sim"'}>`).join("") + "</i>").join(""); }
    if (ver && !calmo) relogio = setInterval(() => { if (cFeed.hidden && !document.hidden) trocar(); }, 170);
  }, { rootMargin: "120px" }).observe(botao);
  // abre no livro que estava debaixo do dedo
  botao.onclick = e => { const r = botao.getBoundingClientRect(), i = e.clientX ? Math.min(colunas - 1, Math.max(0, Math.floor((e.clientX - r.left) / r.width * colunas))) : 0; abrir(amostra[i * cada + vez[i]]); };
})();
