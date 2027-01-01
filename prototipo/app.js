/* BookVerse, protótipo 2027: liga a página aos livros.
   Nada aqui conversa com o banco da loja: carrinho, curtidas e comentários
   ficam só neste aparelho (localStorage). */
(function () {
  "use strict";
  const $ = id => document.getElementById(id);
  const LIVROS = window.LIVROS_PROTO, porId = new Map(LIVROS.map(l => [l.id, l]));
  const esc = t => String(t).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
  const real = v => "R$ " + v.toLocaleString("pt-BR", v % 1 ? { minimumFractionDigits: 2 } : {});
  const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const capa = l => `capas/${l.id}.webp`;
  /* As fotos são as mesmas do site (pasta img/, campo "fotos" da galeria).
     Como lá, pede a versão WebP e, se ela ainda não existir, usa o JPG. */
  const SITE = "../";
  const fotos = l => l.fotos.map(f => SITE + f);
  const src = f => { const w = f.replace(/^(\.\.\/)?(img\/.+)\.(jpe?g|png)$/i, "$1$2.webp"); return `src="${esc(w)}"` + (w !== f ? ` data-orig="${esc(f)}"` : ""); };
  document.addEventListener("error", e => { const i = e.target; if (i.tagName === "IMG" && i.dataset.orig) { i.src = i.dataset.orig; delete i.dataset.orig; } }, true);
  const ehVideo = s => /\.(mp4|webm)$/.test(s);
  const ESTRELA = "M43.7 13.3Q48.2 5.7 53 13.7L58.3 22.7Q63.1 30.7 72 32.4L82 34.5Q91 36.2 85.9 43.5L80.2 51.7Q75.1 59 76.4 68.2L77.8 78.6Q79.1 87.8 70 83.5L59.7 78.6Q50.5 74.2 42.6 78.2L33.6 82.6Q25.6 86.5 26.6 76.7L27.7 65.7Q28.6 55.9 21 48.8L12.4 40.8Q4.7 33.7 14.1 32.4L24.7 30.9Q34.1 29.5 38.6 21.9Z";
  const ESTRELA_GORDA = "M41.8 9.5Q48.3 1.8 55.6 9.1L61.3 14.7Q68.6 21.9 78.7 26.4L86.5 29.8Q96.5 34.2 90.4 43.3L85.7 50.5Q79.5 59.6 78.9 69.8L78.5 77.7Q77.9 87.8 68.3 85.4L60.8 83.5Q51.3 81.1 40.1 83.7L31.3 85.8Q20.1 88.4 20.2 78.4L20.3 70.6Q20.5 60.5 14.4 50.5L9.7 42.6Q3.6 32.6 13.1 29.2L20.6 26.6Q30.1 23.2 36.7 15.5Z";
  $("estrela-preco").setAttribute("d", ESTRELA_GORDA);

  /* ---------- o que fica guardado neste aparelho ---------- */
  let mem = { gostos: [], coments: {}, carrinho: [] };
  try { mem = Object.assign(mem, JSON.parse(localStorage.getItem("bv-prototipo") || "{}")); } catch (e) {}
  const guardar = () => { try { localStorage.setItem("bv-prototipo", JSON.stringify(mem)); } catch (e) {} };

  let tAviso;
  function aviso(t) { const a = $("aviso"); a.textContent = t; a.classList.add("sim"); clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove("sim"), 2600); }

  /* ---------- camadas: o "voltar" do celular fecha a de cima ---------- */
  const pilha = [], pagina = [document.querySelector(".topo"), $("inicio"), document.querySelector(".rodape")];
  let orbita = null;
  function arrumar() {
    const tem = pilha.length > 0;
    document.documentElement.style.overflow = tem ? "hidden" : "";
    pagina.forEach(e => { e.inert = tem; });
    pilha.forEach((c, i) => { c.el.inert = i < pilha.length - 1; });
    if (orbita) orbita.pausar("camada", tem);
  }
  function marcarHistorico() { try { if (!(history.state && history.state.bv)) history.pushState({ bv: 1 }, ""); } catch (e) {} }
  function abrir(id, aoFechar) {
    const el = $(id); if (pilha.some(c => c.el === el)) return;
    pilha.push({ el, foco: document.activeElement, aoFechar });
    el.hidden = false; arrumar(); marcarHistorico();
    const f = el.querySelector(".feed,.fechar"); if (f) f.focus({ preventScroll: true });
  }
  function fechar() {
    const c = pilha.pop(); if (!c) return;
    c.el.hidden = true; c.el.inert = false; arrumar();
    if (c.aoFechar) c.aoFechar();
    if (c.foco && c.foco.isConnected) c.foco.focus({ preventScroll: true });
  }
  addEventListener("popstate", () => { if (pilha.length) { fechar(); if (pilha.length) marcarHistorico(); } });
  addEventListener("keydown", e => { if (e.key === "Escape" && pilha.length) fechar(); });
  document.addEventListener("click", e => { if (e.target.closest("[data-fechar]")) fechar(); });

  /* ---------- órbita ---------- */
  const g = (...n) => l => n.includes(l.genero);
  const ABAS = [
    ["Destaques", ["box-cronicas-de-gelo-e-fogo-pocket", "o-morro-dos-ventos-uivantes", "sherlock-holmes-vol-2", "a-historia-do-universo", "a-volta-ao-mundo-em-80-dias", "o-guardiao-do-tempo", "fahrenheit-451", "o-curioso-caso-de-benjamin-button"].map(i => porId.get(i))],
    ["Clássicos", LIVROS.filter(g("Clássicos da Literatura"))],
    ["Romance", LIVROS.filter(g("Romance & Literatura"))],
    ["Autoajuda e negócios", LIVROS.filter(g("Autoajuda & Desenvolvimento Pessoal", "Finanças & Negócios"))],
    ["Ciência e filosofia", LIVROS.filter(g("Ciência & Curiosidades", "Filosofia"))]
  ];
  let atual = null, deVerso = false;
  function mostrarFicha(l) {
    if (!l || l === atual) return;
    atual = l; deVerso = false; $("virar").textContent = "Virar e ler o verso";
    $("o-titulo").textContent = l.titulo; $("o-autor").textContent = l.autor; $("o-preco").textContent = real(l.preco);
    const p = document.querySelector(".preco"); p.classList.remove("troca"); void p.offsetWidth; p.classList.add("troca");
  }
  function trocarAba(i) {
    [...$("abas").children].forEach((b, j) => b.setAttribute("aria-pressed", i === j));
    orbita.definir(ABAS[i][1], 0);
  }
  ABAS.forEach(([nome], i) => {
    const b = document.createElement("button"); b.type = "button"; b.textContent = nome; b.setAttribute("aria-pressed", i === 0);
    b.onclick = () => { trocarAba(i); b.scrollIntoView({ inline: "center", block: "nearest", behavior: calmo ? "auto" : "smooth" }); };
    $("abas").appendChild(b);
  });

  /* Aparelho sem 3D: mostra a capa parada, com os mesmos botões. */
  function orbitaSimples() {
    const im = $("sem3d"); let ls = [], i = 0;
    $("tela").hidden = true; im.hidden = false; $("dica").hidden = true; $("virar").hidden = true;
    const ver = () => { im.src = capa(ls[i]); im.alt = "Capa de " + ls[i].titulo; mostrarFicha(ls[i]); };
    return { definir(l, k) { ls = l; i = k || 0; ver(); }, ir(d) { i = (i + d + ls.length) % ls.length; ver(); }, virar() {}, pausar() {}, refazer() {} };
  }
  let fantasma = null;
  function ligarOrbita() {
    try {
      orbita = new window.BV3D.Orbita($("tela"), {
        capa, estrela: ESTRELA, rolagem: () => scrollY,
        fantasma: () => fantasma,
        aoMudar: mostrarFicha, aoAbrir: abrirLivro, aoArrastar: () => $("dica").classList.add("foi")
      });
    } catch (e) { orbita = orbitaSimples(); }
    trocarAba(0); arrumar();
  }
  $("antes").onclick = () => orbita && orbita.ir(-1);
  $("depois").onclick = () => orbita && orbita.ir(1);
  $("abrir").onclick = () => atual && abrirLivro(atual);
  $("virar").onclick = () => { if (!orbita) return; deVerso = !deVerso; orbita.virar(); $("virar").textContent = deVerso ? "Voltar para a capa" : "Virar e ler o verso"; $("dica").classList.add("foi"); };
  $("palco").addEventListener("keydown", e => {
    if (e.target !== $("palco") || !orbita) return;
    if (e.key === "ArrowRight") { orbita.ir(1); e.preventDefault(); }
    if (e.key === "ArrowLeft") { orbita.ir(-1); e.preventDefault(); }
    if (e.key === "Enter") abrirLivro(atual);
  });

  /* ---------- menu do livro, com galeria ---------- */
  let noMenu = null;
  function abrirLivro(l) {
    noMenu = l;
    const fs = fotos(l).concat(l.caixa ? [] : [capa(l)]);
    $("l-fotos").innerHTML = fs.map((f, i) => `<img ${src(f)} alt="${esc(l.titulo)}, foto ${i + 1}"${i ? ' loading="lazy"' : ""} draggable="false">`).join("");
    $("l-minis").innerHTML = fs.map((f, i) => `<button type="button" aria-label="Ver foto ${i + 1}"><img ${src(f)} alt="" loading="lazy"></button>`).join("");
    $("l-titulo").textContent = l.titulo; $("l-autor").textContent = l.autor; $("l-sinopse").textContent = l.sinopse;
    $("l-estado").textContent = l.estado; $("l-estado").classList.toggle("grifado", /grif/i.test(l.estado)); $("l-preco").textContent = real(l.preco);
    botaoCarrinho();
    abrir("c-livro");
    $("c-livro").querySelector(".rola").scrollTop = 0; $("l-fotos").scrollLeft = 0; contarFotos();
  }
  function contarFotos() {
    const f = $("l-fotos"), n = f.children.length, i = Math.min(n - 1, Math.round(f.scrollLeft / (f.clientWidth || 1)));
    $("l-cont").textContent = `${i + 1} de ${n}`;
    [...$("l-minis").children].forEach((b, j) => b.setAttribute("aria-current", i === j));
  }
  const irFoto = i => $("l-fotos").scrollTo({ left: i * $("l-fotos").clientWidth, behavior: calmo ? "auto" : "smooth" });
  $("l-fotos").addEventListener("scroll", contarFotos, { passive: true });
  $("l-minis").onclick = e => { const b = e.target.closest("button"); if (b) irFoto([...$("l-minis").children].indexOf(b)); };
  $("l-fotos").addEventListener("keydown", e => {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (d) { e.preventDefault(); irFoto(Math.round($("l-fotos").scrollLeft / $("l-fotos").clientWidth) + d); }
  });

  /* ---------- carrinho (de mentira) ---------- */
  function botaoCarrinho() { if (noMenu) $("l-por").textContent = mem.carrinho.includes(noMenu.id) ? "Ver o carrinho" : "Pôr no carrinho"; }
  function desenharCarrinho() {
    mem.carrinho = mem.carrinho.filter(i => porId.has(i));
    const ls = mem.carrinho.map(i => porId.get(i));
    $("conta").textContent = ls.length; $("conta").hidden = !ls.length;
    $("lista-carrinho").innerHTML = ls.length ? ls.map(l => `<div class="item"><img src="${esc(capa(l))}" alt=""><div><b>${esc(l.titulo)}</b><span>${real(l.preco)}</span></div><button type="button" data-tirar="${esc(l.id)}" aria-label="Tirar ${esc(l.titulo)}">Tirar</button></div>`).join("") : '<p class="vazio">Ainda não tem nada aqui. Escolha um livro na estante e toque em “Pôr no carrinho”.</p>';
    $("total").textContent = real(ls.reduce((s, l) => s + l.preco, 0)); $("finalizar").disabled = !ls.length;
    $("finalizar").parentElement.hidden = !ls.length; botaoCarrinho(); guardar();
  }
  $("l-por").onclick = () => {
    if (mem.carrinho.includes(noMenu.id)) { abrir("c-carrinho"); return; }
    mem.carrinho.push(noMenu.id); desenharCarrinho(); aviso("Está no seu carrinho");
  };
  $("lista-carrinho").onclick = e => { const b = e.target.closest("[data-tirar]"); if (b) { mem.carrinho = mem.carrinho.filter(i => i !== b.dataset.tirar); desenharCarrinho(); } };
  $("ir-carrinho").onclick = () => abrir("c-carrinho");
  $("finalizar").onclick = () => aviso("No protótipo a compra para aqui");

  /* ---------- folhear: feed vertical sem fim ----------
     Só os posts perto do que está na tela existem de verdade; os outros
     são caixas vazias. Assim dá para rolar sem fim sem pesar. */
  const feed = $("feed"), posts = [];
  let vivo = -1, olho = null;
  const CORACAO = '<svg viewBox="0 0 24 24"><path d="M12.2 20.2C7.3 16.6 3.6 13.3 3.7 9.1c.1-2.9 2.1-4.7 4.4-4.7 1.8 0 3.2 1 4 2.8.9-1.9 2.4-2.9 4.2-2.8 2.4.1 4.1 2 4.1 4.7-.1 4.2-3.7 7.7-8.2 11.1Z"/></svg>';
  const BALAO = '<svg viewBox="0 0 24 24"><path d="M12.2 4.3c5-.1 8.4 2.9 8.4 7 0 4.2-3.6 7.1-8.5 7-1.1 0-2.1-.1-3-.4L4.8 20l1.2-3.7c-1.6-1.3-2.5-3-2.5-5 0-4 3.7-6.9 8.7-7Z"/></svg>';
  function sortear(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function maisPosts(primeiro) {
    let lote = sortear(LIVROS);
    if (primeiro) lote = [primeiro].concat(lote.filter(l => l !== primeiro));
    else if (posts.length && lote[0] === posts[posts.length - 1].l) lote.push(lote.shift());
    lote.forEach(l => { const el = document.createElement("article"); el.className = "post"; el.dataset.i = posts.length; el.setAttribute("aria-label", l.titulo); posts.push({ l, el, cheio: false }); feed.appendChild(el); olho && olho.observe(el); });
  }
  function encher(p) {
    if (p.cheio) return; p.cheio = true;
    const l = p.l, qs = fotos(l).map(f => ehVideo(f) ? `<div class="quadro"><video src="${esc(f)}" muted loop playsinline preload="metadata"></video></div>` : `<div class="quadro"><img class="foto" ${src(f)} alt="Foto de ${esc(l.titulo)}" draggable="false"></div>`);
    if (!l.caixa) qs.push(`<div class="quadro capa" style="--c:${l.cor}"><img src="${esc(capa(l))}" alt="Capa de ${esc(l.titulo)}" draggable="false"></div>`);
    qs.push(`<div class="quadro texto"><p>${esc(l.sinopse)}</p></div>`);
    p.n = qs.length; p.q = -1;
    p.el.innerHTML = `<div class="tempo">${"<i></i>".repeat(p.n)}</div><div class="fotos">${qs.join("")}</div>
      <div class="legenda"><h3>${esc(l.titulo)}</h3><p>${esc(l.autor)}</p><button class="botao" type="button" data-ver>Ver por ${real(l.preco)}</button></div>
      <div class="acoes"><button type="button" data-gostar>${CORACAO}<span></span></button><button type="button" data-comentar>${BALAO}<span></span></button></div>`;
    const fs = p.fs = p.el.querySelector(".fotos");
    fs.addEventListener("scroll", () => quadroAtual(p), { passive: true });
    fs.addEventListener("pointerdown", () => p.el.classList.add("manual"), { passive: true });
    numeros(p); quadroAtual(p);
  }
  function esvaziar(p) { if (p.cheio) { p.cheio = false; p.el.innerHTML = ""; p.el.classList.remove("manual", "vivo"); } }
  function quadroAtual(p) {
    const i = Math.min(p.n - 1, Math.max(0, Math.round(p.fs.scrollLeft / (p.fs.clientWidth || 1))));
    if (i === p.q) return; p.q = i;
    [...p.el.querySelector(".tempo").children].forEach((t, j) => { t.className = j < i ? "foi" : j === i ? "agora" : ""; });
    [...p.fs.children].forEach((q, j) => q.classList.toggle("agora", j === i));
    tocarVideo(p);
  }
  function tocarVideo(p) { p.el.querySelectorAll("video").forEach(v => { const sim = p.el.classList.contains("vivo") && v.parentElement.classList.contains("agora"); sim ? v.play().catch(() => {}) : v.pause(); }); }
  function numeros(p) {
    const gostei = mem.gostos.includes(p.l.id), b = p.el.querySelector("[data-gostar]"), n = (mem.coments[p.l.id] || []).length;
    b.classList.toggle("gostou", gostei); b.setAttribute("aria-pressed", gostei); b.querySelector("span").textContent = gostei ? "Curtiu" : "Curtir";
    p.el.querySelector("[data-comentar] span").textContent = n ? n + " coment." : "Comentar";
  }
  function viver(i) {
    if (i === vivo) return; vivo = i;
    posts.forEach((p, j) => { const d = Math.abs(j - i); if (d <= 1) encher(p); else if (d > 3) esvaziar(p); if (p.cheio) { p.el.classList.toggle("vivo", j === i); if (calmo) p.el.classList.add("manual"); tocarVideo(p); } });
    if (i > posts.length - 5) maisPosts();
  }
  function abrirFeed(l) {
    feed.innerHTML = ""; posts.length = 0; vivo = -1;
    abrir("c-feed", () => { olho && olho.disconnect(); olho = null; feed.innerHTML = ""; posts.length = 0; });
    olho = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && e.intersectionRatio > 0.55) viver(+e.target.dataset.i); }), { root: feed, threshold: [0.56, 0.9] });
    maisPosts(l); feed.scrollTop = 0; viver(0);
  }
  feed.addEventListener("animationend", e => {
    if (e.animationName !== "enche" || calmo) return;
    const p = posts[+e.target.closest(".post").dataset.i]; if (!p || !p.cheio || p.el.classList.contains("manual")) return;
    p.fs.scrollTo({ left: ((p.q + 1) % p.n) * p.fs.clientWidth, behavior: p.q + 1 < p.n ? "smooth" : "auto" });
  });
  function gostar(p, so) {
    const t = mem.gostos.includes(p.l.id); if (t && so) return;
    mem.gostos = t ? mem.gostos.filter(i => i !== p.l.id) : mem.gostos.concat(p.l.id); guardar(); posts.forEach(x => x.cheio && x.l === p.l && numeros(x));
  }
  let ult = { t: 0, i: null };
  feed.addEventListener("click", e => {
    const el = e.target.closest(".post"); if (!el) return; const p = posts[+el.dataset.i];
    if (e.target.closest("[data-ver]")) return abrirLivro(p.l);
    if (e.target.closest("[data-gostar]")) return gostar(p);
    if (e.target.closest("[data-comentar]")) return abrirComent(p);
    if (e.timeStamp - ult.t < 330 && ult.i === p) {            // dois toques: curtir
      gostar(p, true); ult.t = 0;
      const r = el.getBoundingClientRect(), s = document.createElement("div");
      s.innerHTML = `<svg class="salto" viewBox="0 0 100 100" style="left:${e.clientX - r.left}px;top:${e.clientY - r.top}px"><path d="${ESTRELA_GORDA}"/></svg>`;
      const v = s.firstChild; el.appendChild(v); setTimeout(() => v.remove(), 900);
    } else ult = { t: e.timeStamp, i: p };
  });
  feed.addEventListener("keydown", e => {
    const d = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0, p = posts[vivo];
    if (d && posts[vivo + d]) { e.preventDefault(); posts[vivo + d].el.scrollIntoView({ behavior: calmo ? "auto" : "smooth" }); }
    const h = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (h && p && p.cheio) { e.preventDefault(); p.el.classList.add("manual"); p.fs.scrollTo({ left: (p.q + h) * p.fs.clientWidth, behavior: calmo ? "auto" : "smooth" }); }
  });

  /* ---------- comentários (de mentira) ---------- */
  let postComent = null;
  function desenharComents() {
    const c = mem.coments[postComent.l.id] || [];
    $("lista-coment").innerHTML = c.length ? c.map(t => `<div class="coment"><b>Você</b>${esc(t)}</div>`).join("") : '<p class="vazio">Ninguém comentou ainda. Se você já leu, conte o que achou.</p>';
  }
  function abrirComent(p) { postComent = p; p.el.classList.add("manual"); desenharComents(); abrir("c-coment"); }
  $("f-coment").onsubmit = e => {
    e.preventDefault(); const i = $("novo-coment"), t = i.value.trim(); if (!t) return i.focus();
    (mem.coments[postComent.l.id] = mem.coments[postComent.l.id] || []).push(t); guardar(); i.value = ""; desenharComents();
    posts.forEach(x => x.cheio && x.l === postComent.l && numeros(x)); $("lista-coment").scrollTop = 1e6;
  };

  $("previas").innerHTML = ["box-cronicas-de-gelo-e-fogo-pocket", "oliver-twist", "a-historia-do-universo", "o-xango-de-baker-street", "marketing-4-0"].filter(i => porId.has(i)).map(i => { const l = porId.get(i); return `<button type="button" data-id="${i}"><img ${src(fotos(l)[0])} alt="" loading="lazy"><span>${esc(l.titulo)}</span></button>`; }).join("");
  $("previas").onclick = e => { const b = e.target.closest("button"); if (b) abrirFeed(porId.get(b.dataset.id)); };
  $("abrir-feed").onclick = () => abrirFeed(porId.get("box-cronicas-de-gelo-e-fogo-pocket"));

  /* ---------- estante ---------- */
  const semAcento = t => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const ORDEM = ["Clássicos da Literatura", "Romance & Literatura", "Autoajuda & Desenvolvimento Pessoal", "Finanças & Negócios", "Ciência & Curiosidades", "Filosofia"];
  const NOMES = { "Clássicos da Literatura": "Clássicos", "Romance & Literatura": "Romance e literatura", "Autoajuda & Desenvolvimento Pessoal": "Autoajuda", "Finanças & Negócios": "Dinheiro e negócios", "Ciência & Curiosidades": "Ciência", "Filosofia": "Filosofia" };
  function cartao(l) {
    const h = l.caixa ? 150 : 190, w = Math.round(h * l.r), e = Math.round(h * l.e);
    return `<button class="lv" type="button" data-id="${esc(l.id)}" style="--w:${w}px;--e:${e}px;--c:${l.cor}"><span class="lv3"${l.caixa ? ' style="height:150px;margin-top:40px"' : ""}><i class="lomb"></i>${l.caixa ? "" : '<i class="pag"></i>'}<img src="${esc(capa(l))}" alt="" loading="lazy" draggable="false"></span><b>${esc(l.titulo)}</b><em>${real(l.preco)}</em></button>`;
  }
  function desenharEstante(q) {
    q = semAcento(q || "").trim();
    const ls = LIVROS.filter(l => !q || semAcento([l.titulo, l.autor, l.genero].join(" ")).includes(q));
    $("fileiras").innerHTML = ORDEM.map(o => { const d = ls.filter(l => l.genero === o); return d.length ? `<section class="fileira"><h3>${NOMES[o]} <small>${d.length} ${d.length > 1 ? "livros" : "livro"}</small></h3><div class="prat"><div class="trilho">${d.map(cartao).join("")}</div></div></section>` : ""; }).join("");
    $("nada").hidden = ls.length > 0;
    document.querySelectorAll(".trilho").forEach(t => { let r = 0; const f = () => { r = 0; inclinar(t); }; t.addEventListener("scroll", () => { if (!r) r = requestAnimationFrame(f); }, { passive: true }); inclinar(t); });
  }
  /* Cada livro vira conforme passa na tela: à esquerda mostra a lombada,
     à direita, as páginas. */
  function inclinar(t) {
    const r = t.getBoundingClientRect(), W = r.width || 1;
    const m = [...t.children].map(c => (c.offsetLeft - t.scrollLeft + c.offsetWidth / 2) / W - 0.5);
    [...t.children].forEach((c, i) => { if (m[i] > -0.9 && m[i] < 0.9) c.style.setProperty("--g", Math.max(-30, Math.min(50, 14 - m[i] * 62)).toFixed(1)); });
  }
  $("fileiras").onclick = e => { const b = e.target.closest(".lv"); if (b) abrirLivro(porId.get(b.dataset.id)); };
  let tb; $("busca").addEventListener("input", e => { clearTimeout(tb); tb = setTimeout(() => desenharEstante(e.target.value), 130); });
  $("ir-busca").onclick = () => { $("estante").scrollIntoView({ behavior: "auto" }); $("busca").focus({ preventScroll: true }); };
  addEventListener("resize", () => document.querySelectorAll(".trilho").forEach(inclinar));

  /* ---------- céu e topo ---------- */
  const [c1, c2] = document.querySelectorAll(".ceu i"), topo = document.querySelector(".topo"); let rr = 0;
  addEventListener("scroll", () => { if (!rr) rr = requestAnimationFrame(() => { rr = 0; const y = scrollY; topo.classList.toggle("rolou", y > 8); if (!calmo) { c1.style.transform = `translate3d(0,${-(y * 0.05 % 330)}px,0)`; c2.style.transform = `translate3d(0,${-(y * 0.13 % 320)}px,0)`; } }); }, { passive: true });

  /* ---------- comparar letras ---------- */
  document.querySelector(".letras").onclick = e => {
    const b = e.target.closest("button"); if (!b) return;
    document.documentElement.classList.toggle("letra-hoje", b.dataset.letra === "hoje");
    document.querySelectorAll(".letras button").forEach(x => x.setAttribute("aria-pressed", x === b));
    (document.fonts ? Promise.all([document.fonts.load("600 20px Inter"), document.fonts.load("700 20px 'Playfair Display'")]) : Promise.resolve()).catch(() => {}).then(() => orbita && orbita.refazer());
    scrollTo({ top: 0, behavior: calmo ? "auto" : "smooth" });
  };

  desenharEstante(""); desenharCarrinho(); mostrarFicha(ABAS[0][1][0]);
  // as letras entram no verso e na lombada do 3D: espera por elas, mas não muito
  const letras = document.fonts ? Promise.all(["600 40px Literata", "400 40px Literata", "italic 400 40px Literata"].map(f => document.fonts.load(f))) : Promise.resolve();
  const desenho = window.BV3D.carregarFoto("arte/fantasma.webp").then(i => { fantasma = i; });
  Promise.race([Promise.all([letras, desenho]).catch(() => {}), new Promise(r => setTimeout(r, 1800))]).then(ligarOrbita);
})();
