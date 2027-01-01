/* Folhear: feed vertical sem fim. Cada livro chega girando em 3D; para o lado,
   as fotos reais do exemplar.
   Curtidas e comentários ficam só neste aparelho (localStorage). */
(function () {
  "use strict";
  const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches, porId = new Map(LIVROS.map(l => [idLivro(l), l]));
  let mem = { gostos: [], coments: {} };
  try { mem = Object.assign(mem, JSON.parse(localStorage.getItem("bv-prototipo") || "{}")); } catch (e) {}
  const guardar = () => { try { localStorage.setItem("bv-prototipo", JSON.stringify(mem)); } catch (e) {} };
  const foto = f => { const w = Util.imagemWebp(f); return `src="${esc(w)}"` + (w !== f ? ` data-orig="${esc(f)}"` : ""); };
  const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const CORACAO = svg("M12 20.5S3.5 15.4 3.5 9.3A4.8 4.8 0 0 1 12 6.4a4.8 4.8 0 0 1 8.5 2.9c0 6.1-8.5 11.2-8.5 11.2Z");
  const BALAO = svg("M12 4c5 0 8.800 3.200 8.800 7.300s-3.800 7.300-8.800 7.300c-1 0-2-.1-2.900-.4L4.500 20.500l1.200-3.900a6.800 6.800 0 0 1-2.500-5.300C3.200 7.200 7 4 12 4Z");

  const caixa = document.createElement("div");
  caixa.innerHTML = `<div class="camada" id="c-feed" role="dialog" aria-modal="true" aria-label="Folhear" hidden>
      <div class="feed" tabindex="0"></div>
      <button class="feed-voltar" type="button" aria-label="Voltar para a loja"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m15 5-7 7 7 7"/></svg></button>
    </div>
    <div class="camada" id="c-coment" role="dialog" aria-modal="true" aria-labelledby="t-coment" hidden>
      <section class="coment-caixa"><h2 id="t-coment">Comentários</h2><div class="coment-lista"></div>
      <form><input maxlength="200" placeholder="O que achou desse livro?" aria-label="Seu comentário" autocomplete="off"><button class="hero-btn" type="submit">Comentar</button></form></section>
    </div>`;
  const cFeed = caixa.children[0], cComent = caixa.children[1]; document.body.append(cFeed, cComent);
  const feed = cFeed.querySelector(".feed"), lista = cComent.querySelector(".coment-lista"), campo = cComent.querySelector("input");

  /* ---------- posts: só os próximos da tela existem de verdade ---------- */
  const posts = []; let vivo = -1, olho = null;
  function mais(primeiro) {
    let lote = embaralhar(LIVROS);
    if (primeiro) lote = [primeiro].concat(lote.filter(l => l !== primeiro));
    else if (posts.length && lote[0] === posts[posts.length - 1].l) lote.push(lote.shift());
    lote.forEach(l => { const el = document.createElement("article"); el.className = "post"; el.dataset.i = posts.length; el.setAttribute("aria-label", l.titulo); posts.push({ l, el }); feed.appendChild(el); olho.observe(el); });
  }
  function encher(p) {
    if (p.cheio) return; p.cheio = true; const l = p.l;
    const qs = ['<div class="quadro ceu"><div class="palco3d"></div></div>'].concat(l.fotos.map((f, i) => `<div class="quadro"><img ${foto(f)} alt="Foto ${i + 1} de ${esc(l.titulo)}" draggable="false"></div>`));
    p.n = qs.length; p.q = -1;
    p.el.innerHTML = `<div class="tempo">${"<i></i>".repeat(p.n)}</div><div class="fotos">${qs.join("")}</div>
      <div class="legenda"><h3>${esc(l.titulo)}</h3><p>${esc(l.autor)}</p>${l.sinopse ? `<p class="sobre">${esc(l.sinopse)}</p>` : ""}
        <div class="produto"><button class="p-ver" type="button" data-ver aria-label="Ver detalhes: ${esc(l.titulo)}"><img src="${esc(l.imagem)}" alt=""><span><small>${l.condicao === "novo" ? "Novo" : "Usado"} · ver detalhes</small><strong>${esc(l.preco)}</strong></span></button>
        <button class="p-levar" type="button" data-levar>Adicionar</button></div></div>
      <div class="lados"><button type="button" data-gostar>${CORACAO}<span></span></button><button type="button" data-comentar>${BALAO}<span></span></button></div>`;
    p.fs = p.el.querySelector(".fotos"); p.palco = p.el.querySelector(".palco3d"); BV3D.por(p.palco, l);
    p.fs.addEventListener("scroll", () => quadroAtual(p), { passive: true });
    p.fs.addEventListener("pointerdown", () => p.el.classList.add("manual"), { passive: true });
    numeros(p); quadroAtual(p);
  }
  function esvaziar(p) { if (p.cheio) { p.cheio = false; BV3D.tirar(p.palco); p.el.innerHTML = ""; p.el.classList.remove("manual", "vivo"); } }
  function quadroAtual(p) {
    const i = Math.min(p.n - 1, Math.max(0, Math.round(p.fs.scrollLeft / (p.fs.clientWidth || 1)))); if (i === p.q) return; p.q = i;
    [...p.el.querySelector(".tempo").children].forEach((t, j) => { t.className = j < i ? "foi" : j === i ? "agora" : ""; });
    [...p.fs.children].forEach((q, j) => q.classList.toggle("agora", j === i));
  }
  function numeros(p) {
    const id = idLivro(p.l), sim = mem.gostos.includes(id), b = p.el.querySelector("[data-gostar]"), n = (mem.coments[id] || []).length;
    b.classList.toggle("gostou", sim); b.setAttribute("aria-pressed", sim); b.querySelector("span").textContent = sim ? "Curtiu" : "Curtir";
    p.el.querySelector("[data-comentar] span").textContent = n ? n + " coment." : "Comentar";
  }
  const atualizar = l => posts.forEach(x => x.cheio && x.l === l && numeros(x));
  function viver(i) {
    if (i === vivo) return; vivo = i;
    posts.forEach((p, j) => { const d = Math.abs(j - i); if (d <= 1) encher(p); else if (d > 3) esvaziar(p); if (p.cheio) { p.el.classList.toggle("vivo", j === i); if (calmo) p.el.classList.add("manual"); } });
    if (i > posts.length - 5) mais();
  }

  /* ---------- abrir e fechar (o "voltar" do celular fecha a de cima) ---------- */
  const trava = s => { document.documentElement.classList.toggle("feed-aberto", s); BV3D.acordar(); document.documentElement.style.overflow = document.body.style.overflow = s ? "hidden" : ""; };
  const marcar = () => { try { if (!(history.state && history.state.bv)) history.pushState({ bv: 1 }, ""); } catch (e) {} };
  function abrir(l) {
    feed.innerHTML = ""; posts.length = 0; vivo = -1; cFeed.hidden = false; trava(true); marcar();
    olho = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && e.intersectionRatio > .55) viver(+e.target.dataset.i); }), { root: feed, threshold: [.56, .9] });
    mais(l); feed.scrollTop = 0; viver(0); feed.focus({ preventScroll: true });
  }
  function fechar() {
    if (!cComent.hidden) { cComent.hidden = true; return; }
    if (olho) olho.disconnect(); cFeed.hidden = true; posts.forEach(esvaziar); feed.innerHTML = ""; posts.length = 0; trava(false);
  }
  cFeed.querySelector(".feed-voltar").onclick = fechar;
  cComent.onclick = e => { if (e.target === cComent) fechar(); };
  const livroAberto = () => !document.getElementById("modal").hidden;
  addEventListener("keydown", e => { if (e.key === "Escape" && !cFeed.hidden && !livroAberto()) fechar(); });
  addEventListener("popstate", () => { if (cFeed.hidden) return; if (livroAberto()) fecharModal(); else fechar(); if (!cFeed.hidden) { trava(true); marcar(); } });

  /* ---------- gestos ---------- */
  feed.addEventListener("animationend", e => {
    if (e.animationName !== "enche" || calmo) return;
    const p = posts[+e.target.closest(".post").dataset.i]; if (!p || !p.cheio || p.el.classList.contains("manual")) return;
    p.fs.scrollTo({ left: ((p.q + 1) % p.n) * p.fs.clientWidth, behavior: p.q + 1 < p.n ? "smooth" : "auto" });
  });
  function gostar(l, so) {
    const id = idLivro(l), t = mem.gostos.includes(id); if (t && so) return;
    mem.gostos = t ? mem.gostos.filter(i => i !== id) : mem.gostos.concat(id); guardar(); atualizar(l);
  }
  let ult = { t: 0, p: null }, comentando = null;
  feed.addEventListener("click", e => {
    const el = e.target.closest(".post"); if (!el) return; const p = posts[+el.dataset.i], l = p.l;
    if (e.target.closest("[data-ver]")) return abrirModal(l);
    if (e.target.closest("[data-levar]")) { Carrinho.add(l, 1); return lojaToast("Está no carrinho"); }
    if (e.target.closest("[data-gostar]")) return gostar(l);
    if (e.target.closest("[data-comentar]")) { comentando = l; el.classList.add("manual"); desenhar(); cComent.hidden = false; return; }
    if (e.timeStamp - ult.t < 330 && ult.p === p) {          // dois toques: curtir
      gostar(l, true); ult.t = 0; const r = el.getBoundingClientRect(), s = document.createElement("div");
      s.innerHTML = `<svg class="salto" viewBox="0 0 24 24" style="left:${e.clientX - r.left}px;top:${e.clientY - r.top}px"><path d="M12 20.5S3.5 15.4 3.5 9.3A4.8 4.8 0 0 1 12 6.4a4.8 4.8 0 0 1 8.5 2.9c0 6.1-8.5 11.2-8.5 11.2Z"/></svg>`;
      const v = s.firstChild; el.appendChild(v); setTimeout(() => v.remove(), 900);
    } else ult = { t: e.timeStamp, p };
  });
  function desenhar() {
    const c = mem.coments[idLivro(comentando)] || [];
    lista.innerHTML = c.length ? c.map(t => `<p><b>Você</b>${esc(t)}</p>`).join("") : "<p>Ninguém comentou ainda. Se você já leu, conte o que achou.</p>";
  }
  cComent.querySelector("form").onsubmit = e => {
    e.preventDefault(); const t = campo.value.trim(), id = idLivro(comentando); if (!t) return campo.focus();
    (mem.coments[id] = mem.coments[id] || []).push(t); guardar(); campo.value = ""; desenhar(); atualizar(comentando); lista.scrollTop = 1e6;
  };

  /* ---------- a janelinha na página: o feed rolando sozinho ---------- */
  const janela = document.getElementById("folhear-janela"), fita = janela.querySelector(".fita"), titulo = janela.querySelector("b");
  const box = LIVROS.find(l => l.m3d.caixa), amostra = embaralhar(LIVROS.filter(l => l !== box)).slice(0, 6); amostra.splice(1, 0, box);
  fita.innerHTML = amostra.concat(amostra[0]).map(l => `<img ${foto(l.fotos[0])} alt="" loading="lazy">`).join("");
  let k = 0, naTela = false; titulo.textContent = amostra[0].titulo;
  new IntersectionObserver(e => { naTela = e[0].isIntersecting; }).observe(janela);
  const ir = (i, anda) => { fita.style.transition = anda ? "" : "none"; fita.style.transform = `translateY(${-i * 100}%)`; };
  if (!calmo) setInterval(() => {
    if (!naTela || !cFeed.hidden) return;
    if (k === amostra.length) { k = 0; ir(0, false); void fita.offsetHeight; }
    ir(++k, true); setTimeout(() => { titulo.textContent = amostra[k % amostra.length].titulo; }, 520);
  }, 3600);
  document.querySelectorAll("[data-folhear]").forEach(b => { b.onclick = () => abrir(amostra[k % amostra.length]); });
})();
