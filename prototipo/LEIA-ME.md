# Protótipo 2027 do site

Página separada para testar o visual novo no celular. Não muda nada na loja: o
carrinho, as curtidas e os comentários ficam só no aparelho de quem abre.

- `index.html`, `estilo.css`, `app.js`: a página.
- `orbita.js`: os livros em 3D (WebGL puro, sem biblioteca).
- `dados.js`: proporção, espessura e cor de cada livro para o 3D. Título, preço,
  estado, sinopse e fotos vêm do `js/livros.js`, com o mesmo campo `fotos` da
  galeria do site.
- `capas/`: a capa reta, recortada das fotos da loja. A lombada e o verso são
  desenhados na hora com a cor da capa e a sinopse, porque não há foto deles.
  Onde a mão cobria a capa, o pedaço foi preenchido: o ideal é trocar por uma
  foto do livro de frente, sem a mão.

Para ver no computador: `npx serve .` na raiz e abrir `/prototipo/`.
