/* Os livros vêm do js/livros.js do site (título, preço, estado, sinopse e
   fotos: uma fonte só). Aqui fica o que o 3D precisa saber a mais, pelo
   nome do arquivo da capa:
     r     -> largura da capa dividida pela altura
     e     -> espessura dividida pela altura (estimada pela foto)
     cor   -> cor da lombada, tirada da borda da própria capa
     caixa -> é um box, e não um livro
     nome  -> título curto para telas pequenas
   Entram só os livros que estavam à venda no site em 01/01/2027. */
(function () {
  const MODELOS = {
    "box-cronicas-de-gelo-e-fogo-pocket": {"r":0.95,"e":0.66,"cor":"#25242a","caixa":1,"nome":"Box As Crônicas de Gelo e Fogo"},
    "o-curioso-caso-de-benjamin-button": {"r":0.651,"e":0.13,"cor":"#60697b"},
    "como-evitar-preocupacoes": {"r":0.688,"e":0.13,"cor":"#d71f33"},
    "aristoteles-a-politica": {"r":0.661,"e":0.13,"cor":"#204485"},
    "a-estrada-do-futuro": {"r":0.695,"e":0.15,"cor":"#45525b"},
    "a-batalha-do-apocalipse": {"r":0.685,"e":0.2,"cor":"#2b5c86"},
    "sherlock-holmes-vol-2": {"r":0.626,"e":0.09,"cor":"#a15c05"},
    "sherlock-holmes-vol-3": {"r":0.624,"e":0.09,"cor":"#9f5802"},
    "quem-pensa-enriquece": {"r":0.637,"e":0.17,"cor":"#403835"},
    "marketing-4-0": {"r":0.691,"e":0.13,"cor":"#232326"},
    "como-fazer-amigos": {"r":0.699,"e":0.13,"cor":"#282b4d"},
    "o-poder-do-subconsciente": {"r":0.663,"e":0.13,"cor":"#aca79e"},
    "quer-levanta-e-pega": {"r":0.669,"e":0.08,"cor":"#c7c8c2"},
    "a-historia-do-universo": {"r":0.677,"e":0.11,"cor":"#c4c5bf"},
    "oliver-twist": {"r":0.682,"e":0.13,"cor":"#2a3442"},
    "o-morro-dos-ventos-uivantes": {"r":0.674,"e":0.15,"cor":"#589286"},
    "fahrenheit-451": {"r":0.66,"e":0.13,"cor":"#c93738"},
    "a-volta-ao-mundo-em-80-dias": {"r":0.699,"e":0.13,"cor":"#2c5652"},
    "o-xango-de-baker-street": {"r":0.664,"e":0.16,"cor":"#515997"},
    "o-guardiao-do-tempo": {"r":0.664,"e":0.13,"cor":"#c8c15f"},
    "memorias-quase-postumas-machado": {"r":0.75,"e":0.13,"cor":"#84673f"},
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
      // mesmo campo "fotos" da galeria do site; sem ele, a foto da loja
      fotos: (Array.isArray(l.fotos) && l.fotos.length ? l.fotos : [l.imagem]).filter(f => !FORA.test(f))
    };
  }).filter(Boolean).sort((a, b) => b.data.localeCompare(a.data));
})();
