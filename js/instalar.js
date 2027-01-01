/* ============================================================
   BOOKVERSE — "ADICIONAR À TELA INICIAL"
   ------------------------------------------------------------
   Um aviso pequeno, uma vez, para quem quer o site como aplicativo.
   - Android (Chrome, Edge, Samsung): o botão abre o pedido do próprio
     celular.
   - iPhone: a Apple não deixa o site abrir esse pedido, então o aviso
     ensina o caminho.
   Não aparece para quem já instalou, nem dentro do Instagram/Facebook
   (lá o celular não permite). Quem fecha só vê de novo em 30 dias.
   ============================================================ */
(function () {
  "use strict";
  const CHAVE = "bookverse_instalar_v1", DIAS = 30, ESPERA = 8000;
  const instalado = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  const ua = navigator.userAgent, dentroDeApp = /Instagram|FBAN|FBAV|FB_IAB/i.test(ua);
  const iphone = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const celular = matchMedia("(pointer: coarse)").matches;
  let pedido = null, aviso = null, passou = false, volta = 0;

  const guardar = v => { try { localStorage.setItem(CHAVE, String(v)); } catch (e) {} };
  function podeMostrar() {
    let v = 0; try { v = Number(localStorage.getItem(CHAVE)) || 0; } catch (e) { return false; }
    return celular && !instalado && !dentroDeApp && Date.now() > v;
  }
  const fechar = dias => { guardar(Date.now() + dias * 86400000); if (aviso) { aviso.remove(); aviso = null; } };
  /* Com um livro, o carrinho ou o Folhear abertos, espera a pessoa voltar. */
  const ocupado = () => ["modal", "carrinho-drawer", "c-feed", "aviso-conta"].some(id => { const e = document.getElementById(id); return e && !e.hidden; });

  function mostrar() {
    if (aviso || !passou || !podeMostrar() || !(pedido || iphone)) return;
    // só depois de rolar a página: no topo ele cobriria o botão de compra
    if (ocupado() || document.hidden || scrollY < 320) { clearTimeout(volta); volta = setTimeout(mostrar, 1500); return; }
    aviso = document.createElement("aside");
    aviso.className = "instalar"; aviso.setAttribute("aria-label", "Adicionar à tela inicial");
    aviso.innerHTML = '<img src="img/icone-180.png" alt="" width="46" height="46"><p><b>BookVerse na tela inicial</b>' +
      (pedido ? "<span>Abra a loja com um toque.</span></p><button class=\"instalar-sim\" type=\"button\">Adicionar</button>"
        : '<span>Toque em Compartilhar <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3.500M8 7l4-4 4 4M7 10.500H5.500v10h13v-10H17"/></svg> e escolha “Adicionar à Tela de Início”.</span></p>') +
      '<button class="instalar-nao" type="button" aria-label="Fechar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>';
    document.body.appendChild(aviso);
    aviso.querySelector(".instalar-nao").onclick = () => fechar(DIAS);
    const sim = aviso.querySelector(".instalar-sim");
    if (sim) sim.onclick = async () => {
      const p = pedido; pedido = null; fechar(DIAS); if (!p) return;
      try { await p.prompt(); } catch (e) {}
    };
  }
  addEventListener("beforeinstallprompt", e => { if (!podeMostrar()) return; e.preventDefault(); pedido = e; mostrar(); });
  addEventListener("appinstalled", () => fechar(3650));
  setTimeout(() => { passou = true; mostrar(); }, ESPERA);
})();
