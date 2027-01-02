/* ============================================================
   BOOKVERSE — CAPAS DOS LIVROS EM 3D
   ------------------------------------------------------------
   Diz qual capa oficial cada livro usa na vitrine. A foto real do
   exemplar continua valendo: ela aparece em "Fotos do exemplar", no
   Folhear, no Google e no WhatsApp.

   A chave é o id do livro (o fim do link dele: /livro/ESTE-PEDACO).
     capa    = nome do arquivo em img/capas/ (sem .webp)
     r       = largura dividida pela altura da capa
     e       = grossura dividida pela altura
     cor     = cor da lombada
     verso, lombada, tampo = 1 quando existe a foto real desse lado
               (img/capas/<capa>-verso.webp e assim por diante)
     caixa   = 1 quando é um box
     semFoto = 1 quando a imagem do cadastro não é foto do exemplar

   Livro que não está aqui funciona do mesmo jeito: flutua com a foto
   dele mesmo. Só entra imagem real da mesma edição, nada inventado.
   ============================================================ */
window.Capas3D = (function () {
  const MODELOS = {
    "box-as-cronicas-de-gelo-e-fogo-edicao-de-colecionador-pocket-5-livros-george-r-r-martin": {"capa":"box-cronicas-de-gelo-e-fogo-pocket", "r":0.97, "e":0.66, "cor":"#2b2a30", "caixa":1, "lombada":1, "tampo":1},
    "o-curioso-caso-de-benjamin-button-f-scott-fitzgerald": {"capa":"o-curioso-caso-de-benjamin-button", "r":0.683, "e":0.13, "cor":"#040405"},
    "como-evitar-preocupacoes-e-comecar-a-viver-dale-carnegie": {"capa":"como-evitar-preocupacoes", "r":0.696, "e":0.13, "cor":"#ef3741"},
    "a-politica-aristoteles": {"capa":"aristoteles-a-politica", "r":0.674, "e":0.13, "cor":"#00437a", "verso":1},
    "a-estrada-do-futuro-bill-gates": {"capa":"a-estrada-do-futuro", "r":0.695, "e":0.15, "cor":"#45525b"},
    "a-batalha-do-apocalipse-eduardo-spohr": {"capa":"a-batalha-do-apocalipse", "r":0.703, "e":0.2, "cor":"#3a647e", "verso":1},
    "as-aventuras-de-sherlock-holmes-vol-2-arthur-conan-doyle": {"capa":"sherlock-holmes-vol-2", "r":0.64, "e":0.09, "cor":"#bd843b", "lombada":1},
    "as-aventuras-de-sherlock-holmes-vol-3-arthur-conan-doyle": {"capa":"sherlock-holmes-vol-3", "r":0.64, "e":0.09, "cor":"#bd833b", "lombada":1},
    "quem-pensa-enriquece-napoleon-hill": {"capa":"quem-pensa-enriquece", "r":0.667, "e":0.17, "cor":"#1c1612"},
    "marketing-4-0-philip-kotler": {"capa":"marketing-4-0", "r":0.691, "e":0.13, "cor":"#232326"},
    "como-fazer-amigos-e-influenciar-pessoas-dale-carnegie": {"capa":"como-fazer-amigos", "r":0.696, "e":0.13, "cor":"#081f6d"},
    "o-poder-do-subconsciente-dr-joseph-murphy": {"capa":"o-poder-do-subconsciente", "r":0.673, "e":0.13, "cor":"#f2f1f4", "verso":1},
    "quer-levanta-e-pega-junior-q9": {"capa":"quer-levanta-e-pega", "r":0.669, "e":0.08, "cor":"#c7c8c2"},
    "a-historia-do-universo-para-quem-tem-pressa-colin-stuart": {"capa":"a-historia-do-universo", "r":0.667, "e":0.11, "cor":"#f0f0f0", "verso":1},
    "oliver-twist-charles-dickens": {"capa":"oliver-twist", "r":0.695, "e":0.13, "cor":"#002647"},
    "o-morro-dos-ventos-uivantes-emily-bronte": {"capa":"o-morro-dos-ventos-uivantes", "r":0.696, "e":0.15, "cor":"#79b2a9", "verso":1},
    "fahrenheit-451-ray-bradbury": {"capa":"fahrenheit-451", "r":0.647, "e":0.13, "cor":"#ef3125", "verso":1},
    "a-volta-ao-mundo-em-80-dias-julio-verne": {"capa":"a-volta-ao-mundo-em-80-dias", "r":0.682, "e":0.13, "cor":"#206b6a"},
    "o-xango-de-baker-street-jo-soares": {"capa":"o-xango-de-baker-street", "r":0.667, "e":0.16, "cor":"#413483"},
    "o-guardiao-do-tempo-mitch-albom": {"capa":"o-guardiao-do-tempo", "r":0.667, "e":0.13, "cor":"#d6d66c"},
    "memorias-quase-postumas-de-machado-de-assis-alvaro-cardoso-gomes": {"capa":"memorias-quase-postumas-machado", "r":0.75, "e":0.13, "cor":"#84673f", "verso":1},
    "paredes-da-memoria-tiago-marinho": {"capa":"paredes-da-memoria", "r":0.665, "e":0.08, "cor":"#82666f"},
    "box-a-divina-comedia-dante-alighieri": {"capa":"box-a-divina-comedia", "r":0.681, "e":0.187, "cor":"#050505", "caixa":1, "lombada":1},
    "contos-de-fadas-de-andersen-vol-1-hans-christian-andersen": {"capa":"contos-de-fadas-de-andersen-vol-1", "r":0.692, "e":0.06, "cor":"#1c2a7c"},
    "contos-de-fadas-de-andersen-vol-2-hans-christian-andersen": {"capa":"contos-de-fadas-de-andersen-vol-2", "r":0.696, "e":0.06, "cor":"#7c1016"},
    "a-cabana-william-p-young": {"capa":"a-cabana", "r":0.696, "e":0.13, "cor":"#0f2536"},
    "a-garota-do-lago-charlie-donlea": {"capa":"a-garota-do-lago", "r":0.682, "e":0.13, "cor":"#6ca8bc"},
    "alice-no-pais-das-maravilhas-lewis-garroll": {"capa":"alice-no-pais-das-maravilhas", "r":0.696, "e":0.13, "cor":"#333749"},
    "assim-falava-zaratustra-friedrich-nietzsche": {"capa":"assim-falava-zaratustra", "r":0.696, "e":0.13, "cor":"#2d4f9e", "semFoto":1},
    "ate-que-o-natal-nos-separe-catherine-walsh": {"capa":"ate-que-o-natal-nos-separe", "r":0.696, "e":0.13, "cor":"#2bc3e8"},
    "carmilla-a-vampira-de-karnstein-sheridan-le-fanu": {"capa":"carmilla-a-vampira-de-karnstein", "r":0.669, "e":0.13, "cor":"#b03527"},
    "classicos-de-todos-os-tempos-charles-perrault": {"capa":"classicos-de-todos-os-tempos", "r":0.685, "e":0.09, "cor":"#6b7067"},
    "deadpool-meus-queridos-presidentes-brian-posehn": {"capa":"deadpool-meus-queridos-presidentes", "r":0.638, "e":0.09, "cor":"#83d2f6"},
    "felinos-macabros-edgar-allan-poe-h-p-lovecraft-arthur-conan-donfe-james-bomker-torm": {"capa":"felinos-macabros", "r":0.648, "e":0.13, "cor":"#73544a"},
    "five-nights-at-freddy-s-pavores-de-fazbear-3-hora-de-acordar-scott-cawthon-elley-cooper-andrea-waggener": {"capa":"five-nights-at-freddy-s-pavores-de-fazbear-3-hora-de-acordar", "r":0.651, "e":0.13, "cor":"#1e2124"},
    "guardia-de-historias-sally-page": {"capa":"guardia-de-historias", "r":0.685, "e":0.13, "cor":"#525d4b"},
    "imitacao-de-cristo-tomas-de-kempis": {"capa":"imitacao-de-cristo", "r":0.733, "e":0.09, "cor":"#c06d56"},
    "imperfeitos-christina-lauren": {"capa":"imperfeitos", "r":0.696, "e":0.13, "cor":"#a6c730"},
    "linhas-edificantes-geraldo-medeiros-jr": {"capa":"linhas-edificantes", "r":0.665, "e":0.09, "cor":"#70473c"},
    "lucky-marissa-stepley": {"capa":"lucky", "r":0.689, "e":0.13, "cor":"#4a1450"},
    "mequinho-o-xadrez-de-um-grande-mestre-henrique-mecking": {"capa":"mequinho-o-xadrez-de-um-grande-mestre", "r":0.677, "e":0.13, "cor":"#bdbfa9"},
    "mushishi-vol-1-yuki-urushibara": {"capa":"mushishi-vol-1", "r":0.714, "e":0.09, "cor":"#cccfae"},
    "my-hero-academia-kohei-horikoshi": {"capa":"my-hero-academia", "r":0.653, "e":0.09, "cor":"#af771c"},
    "nem-te-conto-emily-henry": {"capa":"nem-te-conto", "r":0.689, "e":0.13, "cor":"#4f5fc1"},
    "o-bom-pastor-c-s-forester": {"capa":"o-bom-pastor", "r":0.674, "e":0.13, "cor":"#023457"},
    "o-codigo-da-vinci-dan-brown": {"capa":"o-codigo-da-vinci", "r":0.696, "e":0.17, "cor":"#a60d1e"},
    "o-conde-de-monte-cristo-hq-alexandre-dumas": {"capa":"o-conde-de-monte-cristo-hq", "r":0.69, "e":0.09, "cor":"#495d73"},
    "o-jardim-secreto-frances-hodgson-burnett": {"capa":"o-jardim-secreto", "r":0.692, "e":0.13, "cor":"#222117"},
    "o-maravilhoso-magico-de-oz-lyman-frank-baum": {"capa":"o-maravilhoso-magico-de-oz", "r":0.685, "e":0.13, "cor":"#7ab501"},
    "o-milagre-da-manha-hal-erod": {"capa":"o-milagre-da-manha", "r":0.669, "e":0.13, "cor":"#d5e395"},
    "os-sete-ultimos-meses-de-anne-frank-willy-lindwer": {"capa":"os-sete-ultimos-meses-de-anne-frank", "r":0.667, "e":0.13, "cor":"#c6bcae"},
    "passaporte-2030-guilherme-fiuza": {"capa":"passaporte-2030", "r":0.692, "e":0.13, "cor":"#25211d"},
    "percy-jackson-e-os-olimpianos-o-ladrao-de-raios-rick-riordan": {"capa":"percy-jackson-e-os-olimpianos-o-ladrao-de-raios", "r":0.652, "e":0.17, "cor":"#a0a290"},
    "princesas-mortas-nao-se-apaixonam-raissa-selvaticci": {"capa":"princesas-mortas-nao-se-apaixonam", "r":0.685, "e":0.13, "cor":"#161616"},
    "puta-livro-bom-jason-mott": {"capa":"puta-livro-bom", "r":0.689, "e":0.13, "cor":"#e4ae4b"},
    "relacionamentos-descomplicados-geraldo-medeiros-jr": {"capa":"relacionamentos-descomplicados", "r":0.663, "e":0.09, "cor":"#bec4ce"},
    "sinais-existenciais-segredos-revelados-por-deus-geraldo-medeiros-jr": {"capa":"sinais-existenciais-segredos-revelados-por-deus", "r":0.673, "e":0.09, "cor":"#62b3ca"},
    "sob-o-ceu-acucarado-seanan-mcguire": {"capa":"sob-o-ceu-acucarado", "r":0.651, "e":0.13, "cor":"#4b9fc6"},
    "soliloquios-da-imortalidade-da-alma-santo-agostinho": {"capa":"soliloquios-da-imortalidade-da-alma", "r":0.598, "e":0.09, "cor":"#d5cdc4"},
    "uma-vida-e-tanto-emily-henry": {"capa":"uma-vida-e-tanto", "r":0.689, "e":0.13, "cor":"#e76a25"},
    "uma-vida-pequena-habya-yanaghara": {"capa":"uma-vida-pequena", "r":0.672, "e":0.22, "cor":"#5a6374"},
    "verity-coolen-hoover": {"capa":"verity", "r":0.674, "e":0.13, "cor":"#030d09"},
    "vidas-secas-graciliano-ramos": {"capa":"vidas-secas", "r":0.67, "e":0.13, "cor":"#90423f"}
  };
  const pasta = "img/capas/";
  /* O modelo do livro, pelo id. Sem capa oficial: a foto vira um cartão. */
  function de(id) {
    const m = Object.prototype.hasOwnProperty.call(MODELOS, id) ? MODELOS[id] : null;
    if (!m) return { foto: 1, r: .7, e: .022, cor: "#2b1c6b" };
    const c = pasta + m.capa;
    return { r: m.r, e: m.e, cor: m.cor, caixa: m.caixa, semFoto: m.semFoto, frente: c + ".webp", mini: "img/mini/" + m.capa + ".webp",
      verso: m.verso && c + "-verso.webp", lombada: m.lombada && c + "-lombada.webp", tampo: m.tampo && c + "-tampo.webp" };
  }
  return { de };
})();
