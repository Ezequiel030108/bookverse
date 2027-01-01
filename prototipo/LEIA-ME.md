# Protótipo 2027 do site

Página separada para testar o visual novo no celular. Não muda nada na loja: o
carrinho, as curtidas e os comentários ficam só no aparelho de quem abre.

- `index.html`, `estilo.css`, `app.js`: a página. Letras e cores são as do site
  de hoje (Playfair Display, Inter, roxo, lavanda e dourado).
- `orbita.js`: os livros em 3D, o planeta e os anéis (WebGL puro, sem biblioteca).
  Cada gênero é um planeta, e os livros dele orbitam em volta.
- `arte/universo/`: nebulosa, planetas e horizonte, feitos por
  `scripts/gerar-universo.py`.
- `dados.js`: proporção, espessura e cor de cada livro para o 3D. Título, preço,
  estado, sinopse e fotos vêm do `js/livros.js`, com o mesmo campo `fotos` da
  galeria do site.
- `capas/`: imagens do 3D. `<id>.webp` é a capa; `<id>-verso.webp` e
  `<id>-lombada.webp` são opcionais (marque `verso:1` ou `lombada:1` no
  `dados.js`). Só entra imagem real da mesma edição: nada de texto inventado.
  Sem verso, o livro não vira de costas; sem lombada, fica a cor lisa.
  As capas oficiais vieram da Amazon, pelo ISBN. Ainda usam recorte da foto da
  loja: box As Crônicas de Gelo e Fogo, A Estrada do Futuro, Marketing 4.0,
  Memórias Quase Póstumas, Paredes da Memória e Quer? Levanta e Pega!
- As fotos dos exemplares usados aparecem ao tocar no livro e no Folhear.

Para ver no computador: `npx serve .` na raiz e abrir `/prototipo/`.
