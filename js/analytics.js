/* ============================================================
   BOOKVERSE — MÉTRICAS (Google Analytics 4 + Google Ads)
   ------------------------------------------------------------
   Liga o site ao Google Analytics (relatórios de visitas, livros
   mais vistos, funil de compra) e ao Google Ads (acompanhamento de
   conversões, conversões otimizadas e público de remarketing). Usa
   o mesmo "gtag.js" do Google para os dois.

   👉 VOCÊ NÃO PRECISA MEXER AQUI. Basta preencher os IDs no bloco
      "analytics" do arquivo js/config.js. Enquanto os IDs ficarem
      vazios, as métricas ficam DESLIGADAS e o site funciona normal
      (nenhum script do Google é carregado).

   Passo a passo para pegar os IDs: veja o arquivo METRICAS.md.
   ============================================================ */
window.Analytics = (function () {

  const CFG = (window.LOJA_CONFIG && window.LOJA_CONFIG.analytics) || {};
  const GA_ID       = String(CFG.measurementId || "").trim();        // GA4: "G-XXXXXXXXXX"
  const ADS_ID      = String(CFG.googleAdsId || "").trim();          // Google Ads: "AW-XXXXXXXXXX"
  const ADS_COMPRA   = String(CFG.conversaoCompraLabel || "").trim();  // Compra:   "AW-XXXXXXXXXX/rótulo"
  const ADS_CONTATO  = String(CFG.conversaoContatoLabel || "").trim(); // Contato:  "AW-XXXXXXXXXX/rótulo"
  const ADS_CARRINHO = String(CFG.conversaoCarrinhoLabel || "").trim();// Add carrinho: "AW-XXXXXXXXXX/rótulo"
  const ADS_CHECKOUT = String(CFG.conversaoCheckoutLabel || "").trim();// Início checkout: "AW-XXXXXXXXXX/rótulo"

  const PIXEL_ID = String(CFG.metaPixelId || "").trim();          // Meta Pixel: "1234567890123456"

  const moeda = (window.LOJA_CONFIG && window.LOJA_CONFIG.moeda && window.LOJA_CONFIG.moeda.codigo) || "BRL";
  const gtagOn  = !!(GA_ID || ADS_ID);   // Google ligado?
  const pixelOn = !!PIXEL_ID;            // Meta (Instagram/Facebook) ligado?
  const ligado  = gtagOn || pixelOn;

  // Medição/publicidade opcionais: só inicializar após aceitação explícita.
  // Uma escolha nova não recupera nem envia eventos anteriores.
  const CHAVE_CONSENTIMENTO = "bookverse_consentimento_metricas_v1";
  const ESPERA_SEM_TOQUE_MS = 6000;
  function lerEscolha() {
    try {
      const valor = window.localStorage.getItem(CHAVE_CONSENTIMENTO);
      return valor === "sim" || valor === "nao" ? valor : null;
    } catch (e) { return null; }
  }
  let escolha = lerEscolha();
  let revogadoNestaPagina = false;
  const permitido = () => ligado && escolha === "sim" && !revogadoNestaPagina;
  let iniciado = false;

  function quandoLiberado(fn) {
    let feito = false;
    const eventos = ["pointerdown", "touchstart", "keydown", "scroll"];
    const ir = () => {
      if (feito || !permitido()) return;
      feito = true;
      eventos.forEach(ev => window.removeEventListener(ev, ir, true));
      fn();
    };
    eventos.forEach(ev => window.addEventListener(ev, ir, { capture: true, passive: true }));
    const relogio = () => setTimeout(ir, ESPERA_SEM_TOQUE_MS);
    if (document.readyState === "complete") relogio();
    else window.addEventListener("load", relogio, { once: true });
  }
  function carregarScript(src, antesDe) {
    if (!permitido()) return;
    const s = document.createElement("script");
    s.async = true;
    s.src = src;
    if (antesDe && antesDe.parentNode) antesDe.parentNode.insertBefore(s, antesDe);
    else document.head.appendChild(s);
  }

  function iniciarMetricas() {
    if (iniciado || !permitido()) return;
    iniciado = true;
    if (gtagOn) {
      window.dataLayer = window.dataLayer || [];
      if (!window.gtag) window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag("js", new Date());
      if (GA_ID) window.gtag("config", GA_ID);
      if (ADS_ID) window.gtag("config", ADS_ID);
      const idBase = GA_ID || ADS_ID;
      quandoLiberado(() => carregarScript("https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(idBase)));
    }
    if (pixelOn) {
      (function (f, b, e, v, n) {
        if (f.fbq) return;
        n = f.fbq = function () {
          n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
        };
        if (!f._fbq) f._fbq = n;
        n.push = n; n.loaded = true; n.version = "2.0"; n.queue = [];
        quandoLiberado(() => carregarScript(v, b.getElementsByTagName(e)[0]));
      })(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
      window.fbq("init", PIXEL_ID);
      window.fbq("track", "PageView");
    }
  }

  function desativarMetricas() {
    if (!iniciado || revogadoNestaPagina) return;
    revogadoNestaPagina = true;
    // Desativa as tags instaladas sem recarregar e perder dados do checkout.
    // Eventos novos não são incluídos na fila. Se o visitante aceitar de novo,
    // a medição só recomeça na próxima página.
    if (GA_ID) window["ga-disable-" + GA_ID] = true;
    if (ADS_ID) window["ga-disable-" + ADS_ID] = true;
    try { if (window.gtag) window.gtag("consent", "update", {
      analytics_storage: "denied", ad_storage: "denied",
      ad_user_data: "denied", ad_personalization: "denied"
    }); } catch (e) {}
    try { if (window.fbq) window.fbq("consent", "revoke"); } catch (e) {}
  }

  function registrarEscolha(valor) {
    escolha = valor;
    try { window.localStorage.setItem(CHAVE_CONSENTIMENTO, escolha); } catch (e) {}
    if (escolha !== "sim") desativarMetricas();
    else if (permitido()) iniciarMetricas();
  }

  function montarPreferencias() {
    if (!ligado || !document.body) return;
    const estilos = document.createElement("style");
    estilos.textContent = `
      #bv-consentimento { position:fixed; left:12px; right:12px; bottom:12px;
        max-width:550px; margin:auto; z-index:10000; padding:16px;
        background:#fff; color:#171329; border:1px solid #d8d4e5;
        border-radius:12px; box-shadow:0 4px 25px #0003;
        max-height:80vh; overflow:auto; font:inherit; font-size:14px; }
      #bv-consentimento[hidden] { display:none; }
      #bv-consentimento p { margin:6px 0 12px; line-height:1.45; }
      #bv-consentimento a { color:#36256c; text-decoration:underline; }
      #bv-consentimento .bv-consent-acoes { display:flex; flex-wrap:wrap; gap:8px; }
      #bv-consentimento button { flex:1; min-height:44px; min-width:120px;
        color:#171329; background:#f8f6fc; border:1px solid #504478;
        border-radius:8px; cursor:pointer; padding:8px 12px; font:inherit; font-weight:600; }
      #bv-consentimento button:focus-visible, #bv-consent-preferencias:focus-visible { outline:3px solid #745cc9; outline-offset:3px; }
      #bv-consent-preferencias { background:none; color:inherit; font:inherit;
        border:0; text-decoration:underline; cursor:pointer; padding:4px 8px; }
    `;
    document.head.appendChild(estilos);

    const painel = document.createElement("section");
    painel.id = "bv-consentimento";
    painel.setAttribute("aria-labelledby", "bv-consent-titulo");
    painel.hidden = escolha !== null;
    painel.innerHTML = '<strong id="bv-consent-titulo">Preferências de privacidade</strong>' +
      '<p>O site usa recursos essenciais para funcionar. Com sua autorização, usamos também Google Analytics, Google Ads e Meta para medir a loja e a publicidade. Você pode recusar sem perder o acesso à loja. Ao aceitar novamente após recusar, a medição poderá recomeçar na próxima página. <a href="/privacidade.html">Saiba mais</a>.</p>' +
      '<div class="bv-consent-acoes"><button type="button" data-escolha="nao">Recusar opcionais</button>' +
      '<button type="button" data-escolha="sim">Aceitar opcionais</button></div>';
    document.body.appendChild(painel);
    const botao = document.createElement("button");
    botao.type = "button";
    botao.id = "bv-consent-preferencias";
    botao.textContent = "Preferências de privacidade";
    botao.setAttribute("aria-controls", painel.id);
    botao.setAttribute("aria-expanded", String(!painel.hidden));
    const rodape = document.querySelector(".rodape-links") || document.querySelector("footer") || document.body;
    rodape.appendChild(botao);
    botao.addEventListener("click", () => {
      painel.hidden = !painel.hidden;
      botao.setAttribute("aria-expanded", String(!painel.hidden));
      if (!painel.hidden) painel.querySelector("button").focus();
    });
    painel.querySelectorAll("button[data-escolha]").forEach(b => {
      b.addEventListener("click", () => {
        const devolverFoco = document.activeElement === b;
        painel.hidden = true;
        botao.setAttribute("aria-expanded", "false");
        if (devolverFoco) botao.focus({ preventScroll: true });
        registrarEscolha(b.dataset.escolha);
      });
    });
  }
  if (permitido()) iniciarMetricas();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", montarPreferencias, { once: true });
  } else montarPreferencias();

  window.addEventListener("storage", e => {
    if (e.key !== CHAVE_CONSENTIMENTO || e.newValue === escolha) return;
    escolha = lerEscolha();
    if (escolha !== "sim") desativarMetricas();
    else if (permitido()) iniciarMetricas();
  });

  // Dispara um evento no Meta Pixel (só se o pixel estiver ligado).
  function metaEvento(nome, params) {
    if (!pixelOn || !permitido()) return;
    try { window.fbq("track", nome, params || {}); } catch (e) {}
  }
  // Campos de conteúdo (produto) que o Meta usa p/ catálogo e remarketing.
  function metaConteudo(itens, valor) {
    const its = itens || [];
    return {
      content_type: "product",
      content_ids: its.map(function (i) { return String(i.item_id || i.id || ""); }),
      contents: its.map(function (i) { return { id: String(i.item_id || i.id || ""), quantity: i.quantity || 1 }; }),
      value: Number(valor || 0) || 0,
      currency: moeda
    };
  }

  /* ---------- Ajudantes ---------- */

  // Preço unitário (número) de um livro, já com a promoção aplicada.
  function precoDe(livro) {
    try {
      if (window.Precos && window.Precos.precoUnitario) {
        return Number(window.Precos.precoUnitario(livro, 1)) || 0;
      }
    } catch (e) {}
    return 0;
  }

  // Transforma um livro em um item no formato de e-commerce do GA4.
  // Encurta o id para <=50 chars EXATAMENTE como o feed do catálogo
  // (functions/api/feed.js: idParaFeed), para o content_id do Pixel/GA4 casar
  // 100% com o g:id do produto (taxa de correspondência do catálogo do Meta e
  // remarketing dinâmico do Google).
  function hashCurtoId(s) {
    let h = 5381;
    for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
    return h.toString(36);
  }
  function idParaCatalogo(id) {
    id = String(id || "");
    if (id.length <= 50) return id;
    const sufixo = "-" + hashCurtoId(id);
    return id.slice(0, 50 - sufixo.length) + sufixo;
  }

  function itemDeLivro(livro, qty, preco) {
    const idBruto = (window.idLivro ? window.idLivro(livro) : "") || livro.id || livro.titulo || "";
    const id = idParaCatalogo(idBruto);
    return {
      item_id: String(id),
      item_name: livro.titulo || "",
      item_brand: livro.autor || "",
      item_category: livro.genero || "",
      item_variant: livro.condicao || "",
      price: Number(preco != null ? preco : precoDe(livro)) || 0,
      quantity: qty || 1
    };
  }

  // Linhas resolvidas do carrinho/pedido -> itens do GA4.
  function itensDeLinhas(linhas) {
    return (linhas || []).map(function (l, i) {
      const it = itemDeLivro(l.livro || l, l.qty, l.precoUnit);
      it.index = i;
      return it;
    });
  }

  // Telefone brasileiro no formato internacional E.164 exigido pelas
  // conversões otimizadas do Google (ex.: "+5583999998888").
  function telefoneE164(tel) {
    let d = String(tel || "").replace(/\D/g, "");
    if (!d) return "";
    if ((d.length === 12 || d.length === 13) && d.indexOf("55") === 0) d = d.slice(2);
    return "+55" + d;
  }

  // Monta os dados do cliente para as CONVERSÕES OTIMIZADAS (enhanced
  // conversions). O próprio gtag criptografa (hash SHA-256) esses dados
  // no navegador antes de enviar — o Google recebe só o hash, nunca o
  // e-mail/telefone em texto puro. Isso faz o Google casar mais vendas
  // com os cliques nos anúncios.
  function dadosDoCliente(cliente) {
    if (!cliente) return null;
    const ud = {};
    const email = String(cliente.email || "").trim().toLowerCase();
    const fone = telefoneE164(cliente.telefone);
    if (email) ud.email = email;
    if (fone) ud.phone_number = fone;

    const nome = String(cliente.nome || "").trim();
    if (nome) {
      const partes = nome.split(/\s+/);
      ud.address = {
        first_name: partes[0] || "",
        last_name: partes.length > 1 ? partes.slice(1).join(" ") : ""
      };
    }
    return (email || fone) ? ud : null;
  }

  function evento(nome, params) {
    if (!gtagOn || !permitido()) return;
    try { window.gtag("event", nome, params || {}); } catch (e) {}
  }

  /* ---------- API pública ---------- */
  const API = {
    get ligado() { return permitido(); },

    // Evento genérico (use se quiser medir algo específico).
    evento: evento,

    // Cliente abriu a página de um livro.
    verItem: function (livro) {
      if (!livro) return;
      const it = itemDeLivro(livro, 1);
      evento("view_item", { currency: moeda, value: it.price, items: [it] });
      metaEvento("ViewContent", Object.assign(metaConteudo([it], it.price), { content_name: it.item_name }));
    },

    // Cliente adicionou um livro ao carrinho.
    adicionarCarrinho: function (livro, qty) {
      if (!livro) return;
      const it = itemDeLivro(livro, qty || 1);
      const valor = it.price * it.quantity;
      evento("add_to_cart", { currency: moeda, value: valor, items: [it] });
      if (ADS_CARRINHO) evento("conversion", { send_to: ADS_CARRINHO, value: valor, currency: moeda });
      metaEvento("AddToCart", metaConteudo([it], valor));
    },

    // Cliente pesquisou algo.
    busca: function (termo) {
      termo = String(termo || "").trim();
      if (termo) { evento("search", { search_term: termo }); metaEvento("Search", { search_string: termo }); }
    },

    // Cliente começou o checkout (abriu a página com itens).
    iniciarCheckout: function (resumo) {
      if (!resumo || resumo.vazio) return;
      const valor = Number(resumo.subtotal || 0) || 0;
      const itens = itensDeLinhas(resumo.itens);
      evento("begin_checkout", { currency: moeda, value: valor, items: itens });
      if (ADS_CHECKOUT) evento("conversion", { send_to: ADS_CHECKOUT, value: valor, currency: moeda });
      metaEvento("InitiateCheckout", Object.assign(metaConteudo(itens, valor), {
        num_items: itens.reduce(function (s, i) { return s + (i.quantity || 1); }, 0)
      }));
    },

    // Cliente clicou para falar pelo WhatsApp / Instagram Direct (lead).
    contato: function (canal) {
      evento("generate_lead", { method: canal || "whatsapp" });
      if (ADS_CONTATO) evento("conversion", { send_to: ADS_CONTATO });
      metaEvento("Lead", { content_name: canal || "whatsapp" });
    },

    // Compra concluída. Dispara o "purchase" do GA4 E a conversão do
    // Google Ads (com conversões otimizadas, se vier o cliente).
    // pedido  = { codigo, total, subtotal, frete, itens: [linhas resolvidas] }.
    // cliente = { nome, email, telefone } (opcional; ativa as conversões otimizadas).
    compra: function (pedido, cliente) {
      if (!pedido) return;
      const valor = Number(pedido.total != null ? pedido.total : pedido.subtotal) || 0;
      const itens = itensDeLinhas(pedido.itens);

      // Conversões otimizadas: informa os dados do cliente ANTES da conversão.
      if (ADS_ID && permitido()) {
        const ud = dadosDoCliente(cliente);
        if (ud) { try { window.gtag("set", "user_data", ud); } catch (e) {} }
      }

      evento("purchase", {
        transaction_id: pedido.codigo || "",
        currency: moeda,
        value: valor,
        shipping: Number(pedido.frete || 0) || 0,
        items: itens
      });

      // Conversão específica do Google Ads (só se o rótulo estiver configurado).
      if (ADS_COMPRA) {
        evento("conversion", {
          send_to: ADS_COMPRA,
          transaction_id: pedido.codigo || "",
          value: valor,
          currency: moeda
        });
      }

      metaEvento("Purchase", metaConteudo(itens, valor));
    }
  };

  // Detecta automaticamente cliques em links de contato (WhatsApp ou
  // Instagram Direct) em qualquer página e conta como "lead". Assim não
  // é preciso instrumentar cada botão individualmente.
  if (ligado && document.addEventListener) {
    document.addEventListener("click", function (e) {
      const alvo = e.target;
      const a = (alvo && alvo.closest) ? alvo.closest("a[href]") : null;
      if (!a) return;
      const href = a.getAttribute("href") || "";
      if (/wa\.me|api\.whatsapp\.com|whatsapp:/i.test(href)) API.contato("whatsapp");
      else if (/ig\.me/i.test(href)) API.contato("instagram");
    }, true);
  }

  return API;
})();
