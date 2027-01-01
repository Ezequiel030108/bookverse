# Protótipo 2027 do site

O visual é o do site no ar: a página é uma cópia da `index.html` e usa os mesmos
`css/style.css`, `js/main.js`, `js/loja.js` e companhia. Não muda nada na loja.

- `index.html`: cópia da do site, sem login, medição nem leitura do Firebase.
- `dados.js`: troca a imagem da vitrine pela capa oficial e manda as fotos do
  exemplar para "Fotos do exemplar", na janela do livro.
- `estilo.css` e `app.js`: os livros em 3D. No carrossel e nas fileiras eles
  flutuam, giram conforme a fileira desliza e inclinam para onde o dedo toca. Na
  janela do livro dá para girar arrastando; quem tem foto do verso gira inteiro.
- `capas/`: `<id>.webp` é a capa; `<id>-verso.webp` e `<id>-lombada.webp` são
  opcionais (marque `verso` ou `lombada` no `dados.js`). Só entra imagem real da
  mesma edição: nada de texto inventado. Sem lombada, fica a cor lisa.
  As capas oficiais vieram da Amazon, pelo ISBN. Ainda usam recorte da foto da
  loja: box As Crônicas de Gelo e Fogo, A Estrada do Futuro, Marketing 4.0,
  Memórias Quase Póstumas, Paredes da Memória e Quer? Levanta e Pega!

Para ver no computador: `npx serve .` na raiz e abrir `/prototipo/`.
