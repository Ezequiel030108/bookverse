/* Entra entre o js/livros.js e o resto do site. O texto, o preço e o estado são
   os do site; aqui só muda a imagem:
     - a vitrine mostra a capa oficial da mesma edição (prototipo/capas/);
     - as fotos do exemplar da loja vão para "Fotos do exemplar", que já existe
       na janela do livro.
   Campos: r = largura/altura, e = espessura/altura, cor = cor da lombada,
   caixa = é um box, verso/lombada/tampo = 1 quando existe a foto real.
   Entram só os livros que estavam à venda no site em 01/01/2027. */
(function () {
  const MODELOS = {
    "box-cronicas-de-gelo-e-fogo-pocket": {"r":0.97,"e":0.66,"cor":"#2b2a30","caixa":1,"lombada":1,"tampo":1},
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
  // Fotos do box que o Ezequiel pediu para tirar (livros espalhados e a da perna).
  const FORA = /box-cronicas-de-gelo-e-fogo-pocket(-1|-5)?\.jpg$/;
  const meus = LIVROS.filter(l => {
    const id = String(l.imagem || "").replace(/^img\/|\.\w+$/g, ""), m = MODELOS[id];
    if (!m) return false;
    const fotos = (Array.isArray(l.fotos) && l.fotos.length ? l.fotos : [l.imagem]).filter(f => !FORA.test(f));
    const c = "prototipo/capas/" + id;
    l.fotos = fotos;
    l.imagem = c + ".webp";
    l.m3d = Object.assign({ frente: c + ".webp" }, m, { verso: m.verso && c + "-verso.webp", lombada: m.lombada && c + "-lombada.webp", tampo: m.tampo && c + "-tampo.webp" });
    return true;
  });
  LIVROS.splice(0, LIVROS.length, ...meus);
})();
