/* Os livros vêm do js/livros.js do site (título, preço, estado, sinopse e
   fotos: uma fonte só). Aqui fica o que o 3D precisa saber a mais, pelo
   nome do arquivo da capa:
     r     -> largura da capa dividida pela altura
     e     -> espessura dividida pela altura (estimada pela foto)
     cor   -> cor da lombada, tirada da borda da própria capa
     caixa -> é um box, e não um livro
     nome  -> título curto para telas pequenas
     verso, lombada -> 1 quando existe a foto real em capas/<id>-verso.webp
              ou capas/<id>-lombada.webp. Sem ela o 3D não mostra o verso.
   Entram só os livros que estavam à venda no site em 01/01/2027. */
(function () {
  const MODELOS = {
    "box-cronicas-de-gelo-e-fogo-pocket": {"r":0.95,"e":0.66,"cor":"#25242a","caixa":1,"nome":"Box As Crônicas de Gelo e Fogo"},
    "o-curioso-caso-de-benjamin-button": {"r":0.683,"e":0.13,"cor":"#040405"},
    "como-evitar-preocupacoes": {"r":0.696,"e":0.13,"cor":"#ef3741"},
    "aristoteles-a-politica": {"r":0.674,"e":0.13,"cor":"#00437a","verso":1},
    "a-estrada-do-futuro": {"r":0.695,"e":0.15,"cor":"#45525b"},
    "a-batalha-do-apocalipse": {"r":0.703,"e":0.2,"cor":"#3a647e","verso":1},
    "sherlock-holmes-vol-2": {"r":0.640,"e":0.09,"cor":"#bd843b","lombada":1},
    "sherlock-holmes-vol-3": {"r":0.640,"e":0.09,"cor":"#bd833b","lombada":1},
    "quem-pensa-enriquece": {"r":0.667,"e":0.17,"cor":"#1c1612"},
    "marketing-4-0": {"r":0.691,"e":0.13,"cor":"#232326"},
    "como-fazer-amigos": {"r":0.696,"e":0.13,"cor":"#081f6d"},
    "o-poder-do-subconsciente": {"r":0.673,"e":0.13,"cor":"#f2f1f4","verso":1},
    "quer-levanta-e-pega": {"r":0.669,"e":0.08,"cor":"#c7c8c2"},
    "a-historia-do-universo": {"r":0.667,"e":0.11,"cor":"#f0f0f0","verso":1},
    "oliver-twist": {"r":0.695,"e":0.13,"cor":"#002647"},
    "o-morro-dos-ventos-uivantes": {"r":0.696,"e":0.15,"cor":"#79b2a9","verso":1},
    "fahrenheit-451": {"r":0.647,"e":0.13,"cor":"#ef3125","verso":1},
    "a-volta-ao-mundo-em-80-dias": {"r":0.682,"e":0.13,"cor":"#206b6a"},
    "o-xango-de-baker-street": {"r":0.667,"e":0.16,"cor":"#413483"},
    "o-guardiao-do-tempo": {"r":0.667,"e":0.13,"cor":"#d6d66c"},
    "memorias-quase-postumas-machado": {"r":0.75,"e":0.13,"cor":"#84673f","verso":1},
    "paredes-da-memoria": {"r":0.665,"e":0.08,"cor":"#82666f"}
  };
  // Duas fotos do box que o Ezequiel pediu para tirar (livros espalhados e a da perna).
  const FORA = /box-cronicas-de-gelo-e-fogo-pocket(-1|-5)?\.jpg$/;
  const numero = p => parseFloat(String(p).replace(/[^\d,]/g, "").replace(",", "."));
  window.LIVROS_PROTO = LIVROS.map(l => {
    const id = String(l.imagem || "").replace(/^img\/|\.\w+$/g, ""), m = MODELOS[id];
    return m && {
      id, titulo: m.nome || l.titulo.replace(" – Vol.", ", vol."), autor: l.autor, genero: l.genero, preco: numero(l.preco),
      estado: l.estado, sinopse: l.sinopse, data: l.dataAdicao || "", r: m.r, e: m.e, cor: m.cor, caixa: m.caixa,
      verso: m.verso && `capas/${id}-verso.webp`, lombada: m.lombada && `capas/${id}-lombada.webp`,
      // mesmo campo "fotos" da galeria do site; sem ele, a foto da loja
      fotos: (Array.isArray(l.fotos) && l.fotos.length ? l.fotos : [l.imagem]).filter(f => !FORA.test(f))
    };
  }).filter(Boolean).sort((a, b) => b.data.localeCompare(a.data));
})();
