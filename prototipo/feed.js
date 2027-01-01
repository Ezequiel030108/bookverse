/* Folhear: vídeos curtos, um por livro. Passa sozinho; para cima vem o próximo.
   O vídeo é montado na hora com as fotos reais, o livro em 3D e o texto de posts.js.
   Curtidas e comentários ficam só neste aparelho (localStorage). */
(function () {
  "use strict";
  const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches, raiz = document.documentElement;
  let mem = { gostos: [], coments: {} };
  try { mem = Object.assign(mem, JSON.parse(localStorage.getItem("bv-prototipo") || "{}")); } catch (e) {}
  const guardar = () => { try { localStorage.setItem("bv-prototipo", JSON.stringify(mem)); } catch (e) {} };
  const foto = f => { const w = Util.imagemWebp(f); return `src="${esc(w)}"` + (w !== f ? ` data-orig="${esc(f)}"` : ""); };
  const svg = (d, x) => `<svg viewBox="0 0 24 24" aria-hidden="true"${x || ""}><path d="${d}"/></svg>`;
  const CORACAO = "M12 20.5S3.5 15.4 3.5 9.3A4.8 4.8 0 0 1 12 6.4a4.8 4.8 0 0 1 8.5 2.9c0 6.1-8.5 11.2-8.5 11.2Z", BALAO = "M12 4c5 0 8.8 3.2 8.8 7.3s-3.8 7.3-8.8 7.3c-1 0-2-.1-2.900-.4L4.500 20.500l1.200-3.900a6.800 6.800 0 0 1-2.500-5.300C3.200 7.200 7 4 12 4Z";
  const ESQ = "m15 5-7 7 7 7", XIS = "M6 6l12 12M18 6 6 18", ENVIAR = "M21 3 10.500 13.500M21 3l-6.500 18-4-7.500L3 9.500 21 3Z";
  const texto = l => (window.POSTS || {})[l.imagem.replace(/^.*\/|\.webp$/g, "")] || { g: l.titulo, h: [], f: "" };

  const caixa = document.createElement("div");
  caixa.innerHTML = `<div class="camada" id="c-feed" role="dialog" aria-modal="true" aria-label="Folhear" hidden>
      <div class="feed" tabindex="0"></div><button class="feed-voltar" type="button" aria-label="Voltar para a loja">${svg(ESQ)}</button></div>
    <div class="camada folha-fundo" id="c-coment" role="dialog" aria-modal="true" aria-labelledby="t-coment" hidden>
      <section class="folha"><header><h2 id="t-coment">Comentários</h2><button type="button" data-fechar-folha aria-label="Fechar">${svg(XIS)}</button></header><div class="folha-rola"></div>
      <form><input maxlength="200" placeholder="O que achou desse livro?" aria-label="Seu comentário" autocomplete="off" enterkeyhint="send"><button class="hero-btn" type="submit">Comentar</button></form></section></div>`;
  const [cFeed, cComent] = [...caixa.children]; document.body.append(cFeed, cComent);
  const feed = cFeed.querySelector(".feed"), lista = cComent.querySelector(".folha-rola"), campo = cComent.querySelector("input");

  /* ---------- o roteiro: cada fala entra na sua hora, e o texto manda na cena ---------- */
  function partir(t) {                                    // até 70 letras, cortando onde a pessoa respira
    const MAX = 70, falas = [], solta = /^(a|o|as|os|um|uma|e|ou|de|do|da|dos|das|em|no|na|nos|nas|ao|à|que|se|com|por|para|é|não|mais|ele|ela|onde|sem|até|seu|sua)$/i;
    (t.match(/.+?[.!?]+["”]?(?=\s|$)|.+$/g) || [t]).forEach(frase => {
      let ps = frase.trim().split(/\s+/);
      while (ps.join(" ").length > MAX) {
        const resto = ps.join(" ").length, alvo = resto / Math.ceil(resto / MAX);
        let melhor = 1, nota = 1e9, tam = -1;
        for (let n = 1; n < ps.length; n++) {
          tam += ps[n - 1].length + 1; if (tam > MAX) break;
          const x = Math.abs(tam - alvo) - (/[;:]$/.test(ps[n - 1]) ? 36 : /,$/.test(ps[n - 1]) ? 22 : 0) + (solta.test(ps[n - 1]) ? 30 : 0) + (resto - tam < 14 ? 40 : 0) + (tam < 16 ? 40 : 0);
          if (x < nota) { nota = x; melhor = n; }
        }
        falas.push(ps.slice(0, melhor).join(" ")); ps = ps.slice(melhor);
      }
      const f = ps.join(" "), u = falas[falas.length - 1];
      if (u && /[.!?]["”]?$/.test(u) && (u + " " + f).length <= 46) falas[falas.length - 1] = u + " " + f; else falas.push(f);
    });
    return falas;
  }
  function roteiro(l) {
    const t = texto(l), blocos = [[t.g, "foto"]].concat(t.h.map((h, i) => [h, i % 2 ? "perto" : "livro"]), t.f ? [[t.f, "livro"]] : []);
    let fim = 0;
    return blocos.flatMap(([tx, cena], i) => (i ? partir(tx) : [tx]).map(fala => { const de = fim; fim += Math.max(1.9, 1 + fala.length * .052) + (i ? 0 : .7); return { de, ate: fim, fala, cena, bloco: i, ultimo: i > 0 && i === blocos.length - 1 }; }));
  }

  /* ---------- posts: só os próximos da tela existem de verdade ---------- */
  const posts = []; let vivo = -1, olho = null;
  function mais(primeiro) {
    let lote = embaralhar(LIVROS);
    if (primeiro) lote = [primeiro].concat(lote.filter(l => l !== primeiro));
    else if (posts.length && lote[0] === posts[posts.length - 1].l) lote.push(lote.shift());
    lote.forEach(l => { const el = document.createElement("article"); el.className = "post"; el.dataset.i = posts.length; el.setAttribute("aria-label", l.titulo); posts.push({ l, el }); feed.appendChild(el); olho.observe(el); });
  }
  function encher(p) {
    if (p.cheio) return; p.cheio = true; const l = p.l; p.falas = roteiro(l); p.dura = p.falas[p.falas.length - 1].ate; p.t = 0; p.n = -1; p.pausa = calmo;
    p.el.innerHTML = `<div class="cena foto sim"><img class="chapa" ${foto(l.fotos[0])} alt="Foto de ${esc(l.titulo)}" draggable="false"></div>
      <div class="cena livro palco3d" style="--cor:${l.m3d.cor}"></div>
      <div class="cena perto"><img class="chapa" ${foto(l.fotos[1] || l.fotos[0])} alt="" draggable="false"></div>
      <div class="sombra"></div><p class="fala"><span></span></p>${svg("M7 4v16l13-8Z", ' class="pausa"')}
      <div class="lateral"><button type="button" data-gostar>${svg(CORACAO)}<span></span></button><button type="button" data-comentar>${svg(BALAO)}<span></span></button><button type="button" data-enviar>${svg(ENVIAR)}<span>Enviar</span></button></div>
      <div class="baixo-post"><div class="quem"><img src="img/logo-96.webp" alt="">BookVerse</div>
        <h3><span>${esc(l.titulo)}</span><small>${esc(l.autor)}</small></h3>
        <button class="legenda" type="button" aria-expanded="false"><span>${esc(l.sinopse || "")}</span><b>mais</b></button>
        <div class="compra"><button class="p-ver" type="button" data-ver aria-label="Ver detalhes: ${esc(l.titulo)}"><img src="${esc(l.imagem)}" alt=""><span><strong>${esc(l.preco)}</strong><small>${esc(l.estado)}</small></span></button>
        <button class="p-levar" type="button" data-levar></button></div></div>
      <div class="tempo"><i></i></div>`;
    p.palco = p.el.querySelector(".palco3d"); p.fala = p.el.querySelector(".fala"); p.barra = p.el.querySelector(".tempo i"); BV3D.por(p.palco, l);
    numeros(p); tocar(p, 0);
  }
  function esvaziar(p) { if (p.cheio) { p.cheio = false; BV3D.tirar(p.palco); p.el.innerHTML = ""; p.el.className = "post"; } }
  /* Um passo do vídeo. Só mexe na página quando a fala ou a cena mudam. */
  function tocar(p, dt) {
    p.t += dt; if (p.t >= p.dura) { p.t = 0; p.n = -1; }
    const n = p.falas.findIndex(f => p.t < f.ate), f = p.falas[n];
    if (n !== p.n) {
      const antes = p.falas[p.n]; p.n = n;
      p.fala.firstChild.textContent = f.fala; p.fala.classList.toggle("gancho", !f.bloco);
      if (!antes || antes.cena !== f.cena) ["foto", "livro", "perto"].forEach(c => p.el.querySelector(".cena." + c).classList.toggle("sim", c === f.cena));
    }
    if (f.cena === "livro") {                             // o livro vai virando; no fim mostra o verso, se houver foto dele
      const ini = p.falas.find(x => x.bloco === f.bloco).de, fim = p.falas.filter(x => x.bloco === f.bloco).pop().ate, k = (p.t - ini) / (fim - ini);
      BV3D.cena(p.palco, true, f.ultimo ? (p.l.m3d.verso && k < .62 ? 166 : 0) : -44 + k * 62);
    } else BV3D.cena(p.palco, false, -44);
    p.barra.style.transform = `scaleX(${(p.t / p.dura).toFixed(4)})`;
  }
  let ultimo = 0, girando = false;
  function girar(t) {
    if (cFeed.hidden) { girando = false; return; }
    const p = posts[vivo], dt = Math.min(.1, (t - ultimo) / 1000); ultimo = t;
    if (p && p.cheio) {
      const para = p.pausa || p.el.classList.contains("lendo") || livroAberto() || !cComent.hidden;
      if (para !== p.para) { p.para = para; p.el.classList.toggle("parado", para); }
      if (!para) tocar(p, dt);
    }
    requestAnimationFrame(girar);
  }
  const noCarrinho = l => Carrinho.resolver().itens.some(i => i.id === idLivro(l));
  function numeros(p) {
    const id = idLivro(p.l), sim = mem.gostos.includes(id), b = p.el.querySelector("[data-gostar]"), n = (mem.coments[id] || []).length;
    b.classList.toggle("gostou", sim); b.setAttribute("aria-pressed", sim); b.querySelector("span").textContent = sim ? "Curtiu" : "Curtir";
    const c = p.el.querySelector("[data-comentar]"); c.setAttribute("aria-label", "Comentários"); c.querySelector("span").textContent = n || "Comentar";
    p.el.querySelector("[data-levar]").textContent = noCarrinho(p.l) ? "Ver carrinho" : "Adicionar";
  }
  const atualizar = () => posts.forEach(x => x.cheio && numeros(x));
  document.addEventListener("carrinho:mudou", atualizar);
  const ler = (p, sim) => { p.el.classList.toggle("lendo", sim); const b = p.el.querySelector(".legenda"); b.setAttribute("aria-expanded", sim); b.lastElementChild.textContent = sim ? "menos" : "mais"; if (!sim) b.firstElementChild.scrollTop = 0; };
  const pausar = (p, sim) => { p.pausa = sim; p.el.classList.toggle("pausado", sim); };
  function viver(i) {
    if (i === vivo) return; const velho = posts[vivo]; vivo = i;
    posts.forEach((p, j) => { const d = Math.abs(j - i); if (d <= 1) encher(p); else if (d > 2) esvaziar(p); });
    if (velho && velho.cheio) { velho.t = 0; velho.n = -1; ler(velho, false); pausar(velho, calmo); tocar(velho, 0); velho.el.classList.add("parado"); velho.para = true; }
    if (i > posts.length - 5) mais();
  }

  /* ---------- abrir e fechar (o "voltar" do celular fecha a de cima) ---------- */
  const marcar = () => { try { if (!(history.state && history.state.bv)) history.pushState({ bv: 1 }, ""); } catch (e) {} };
  const livroAberto = () => !document.getElementById("modal").hidden, folhaAberta = () => cComent.hidden ? null : cComent;
  function abrir(l) {
    feed.innerHTML = ""; posts.length = 0; vivo = -1; cFeed.hidden = false; raiz.classList.add("feed-aberto"); marcar();
    olho = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && e.intersectionRatio > .55) viver(+e.target.dataset.i); }), { root: feed, threshold: [.56, .9] });
    mais(l); feed.scrollTop = 0; viver(0); feed.focus({ preventScroll: true }); BV3D.acordar();
    if (!girando) { girando = true; ultimo = performance.now(); requestAnimationFrame(girar); }
  }
  function fechar() {
    const q = posts[vivo]; if (!folhaAberta() && q && q.el.classList.contains("lendo")) return ler(q, false);
    const f = folhaAberta(); if (f) { f.hidden = true; feed.focus({ preventScroll: true }); return; }
    olho.disconnect(); cFeed.hidden = true; posts.forEach(esvaziar); feed.innerHTML = ""; posts.length = 0; raiz.classList.remove("feed-aberto"); BV3D.acordar();
  }
  cFeed.querySelector(".feed-voltar").onclick = fechar;
  cComent.addEventListener("click", e => { if (e.target === cComent || e.target.closest("[data-fechar-folha]")) fechar(); });
  addEventListener("popstate", () => { if (cFeed.hidden) return; if (livroAberto()) fecharModal(); else fechar(); if (!cFeed.hidden) marcar(); });
  addEventListener("keydown", e => {
    if (cFeed.hidden || livroAberto()) return;
    if (e.key === "Escape") return fechar();
    if (folhaAberta()) return; const p = posts[vivo], v = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
    if (v && posts[vivo + v]) { e.preventDefault(); posts[vivo + v].el.scrollIntoView({ behavior: calmo ? "auto" : "smooth" }); }
    if (e.key === " " && p && e.target === feed) { e.preventDefault(); pausar(p, !p.pausa); }
  });
  // teclado do celular: a folha de comentários fica acima dele
  if (window.visualViewport) { const v = visualViewport, f = () => { cComent.style.height = v.height + "px"; cComent.style.top = v.offsetTop + "px"; }; v.addEventListener("resize", f); v.addEventListener("scroll", f); }

  /* ---------- gestos ---------- */
  function gostar(l, so) {
    const id = idLivro(l), t = mem.gostos.includes(id); if (t && so) return;
    mem.gostos = t ? mem.gostos.filter(i => i !== id) : mem.gostos.concat(id); guardar(); atualizar();
  }
  let ult = { t: 0, p: null }, espera = 0, comentando = null;
  feed.addEventListener("click", e => {
    const el = e.target.closest(".post"); if (!el) return; const p = posts[+el.dataset.i], l = p.l, no = s => e.target.closest(s);
    if (no("[data-ver]")) return abrirModal(l);
    if (no("[data-levar]")) { if (noCarrinho(l)) return abrirCarrinho(); Carrinho.add(l, 1); return lojaToast("Está no carrinho"); }
    if (no("[data-gostar]")) return gostar(l);
    if (no("[data-enviar]")) return compartilharLivro(l);
    if (no("[data-comentar]")) { comentando = l; desenhar(); cComent.hidden = false; return; }
    const lendo = el.classList.contains("lendo");
    if (no(".legenda")) return ler(p, !lendo);
    if (lendo) return ler(p, false);
    if (no(".compra")) return;
    if (e.timeStamp - ult.t < 300 && ult.p === p) {          // dois toques: curtir
      clearTimeout(espera); gostar(l, true); ult.t = 0; const r = el.getBoundingClientRect();
      el.insertAdjacentHTML("beforeend", svg(CORACAO, ` class="salto" style="left:${e.clientX - r.left}px;top:${e.clientY - r.top}px"`)); const v = el.lastElementChild; setTimeout(() => v.remove(), 900);
    } else { ult = { t: e.timeStamp, p }; espera = setTimeout(() => pausar(p, !p.pausa), 300); }      // um toque: pausa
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
