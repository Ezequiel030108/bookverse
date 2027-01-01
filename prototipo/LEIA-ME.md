# Protótipo 2027 do site

Usa as cores, as letras, o cabeçalho, a busca, o carrinho e a janela do livro do
site no ar (`css/style.css`, `js/main.js`, `js/loja.js`). Não muda nada na loja.

- `index.html`: cópia da do site, sem login, medição nem leitura do Firebase.
- `dados.js`: troca a imagem da vitrine pela capa oficial e manda as fotos do
  exemplar para "Fotos do exemplar", na janela do livro.
- `app.js`: os livros em 3D. As novidades ficam à deriva numa órbita: o dedo dá o
  embalo e ele vai se perdendo; o nome embaixo troca rápido. Nas
  fileiras o livro do centro se alinha e os vizinhos ficam tombados, um virado
  para o outro. Na janela do livro dá para girar arrastando.
  Para mudar o ritmo da órbita: o `.12` em `corrente`, na função `orbitar`.
- `ceu.js`: o fundo. Nuvem estelar, mais estrelas e três planetas bem pequenos,
  brancos e chapados, como símbolos. É
  desenhado uma vez só e desliza um pouco com a rolagem da página.
- `feed.js`: "Folhear", o feed de postagens. Cada livro é um carrossel: o livro
  em 3D com um gancho, a história em duas telas, as fotos reais e para quem é.
  Curtidas e comentários ficam só no aparelho de quem abre.
- Entrada do Folhear (fim do `feed.js`): as fotos soltas ("Pode mexer"), que a
  pessoa arrasta, e o botão com as fotos passando rápido. As duas usam `fotos/`,
  miniaturas feitas das fotos reais da loja.
- Modo leve: se os quadros atrasam, `app.js` põe a classe `leve` no site, que
  passa a desenhar metade dos quadros e desliga os enfeites caros.
- `posts.js`: os textos das postagens, um por livro, escritos com IA. Livro sem
  texto aqui aparece só com a capa e as fotos.
- `estilo.css`: só o que muda em relação ao site.
- `capas/`: `<id>.webp` é a capa; `<id>-verso.webp` e `<id>-lombada.webp` são
  opcionais (marque `verso` ou `lombada` no `dados.js`). Só entra imagem real da
  mesma edição: nada de texto inventado. Sem lombada, fica a cor lisa.
  O box usa as fotos da loja: frente, lateral esquerda e tampo (`-tampo.webp`);
  a lateral direita e o fundo não têm foto, por isso ele não gira até lá.
  As capas oficiais vieram da Amazon, pelo ISBN. Ainda usam recorte da foto da
  loja: box As Crônicas de Gelo e Fogo, A Estrada do Futuro, Marketing 4.0,
  Memórias Quase Póstumas, Paredes da Memória e Quer? Levanta e Pega!

Para ver no computador: `npx serve .` na raiz e abrir `/prototipo/`.
