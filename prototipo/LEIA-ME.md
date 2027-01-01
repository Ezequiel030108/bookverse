# Protótipo 2027 do site

Usa as cores, as letras, o cabeçalho, a busca, o carrinho e a janela do livro do
site no ar (`css/style.css`, `js/main.js`, `js/loja.js`). Não muda nada na loja.

- `index.html`: cópia da do site, sem login, medição nem leitura do Firebase.
- `dados.js`: troca a imagem da vitrine pela capa oficial e manda as fotos do
  exemplar para "Fotos do exemplar", na janela do livro.
- `app.js`: os livros em 3D. As novidades ficam à deriva numa órbita: o dedo dá o
  embalo, ele vai se perdendo, e o nome de cada livro anda junto com ele. Nas
  fileiras o livro do centro se alinha e os vizinhos ficam tombados, um virado
  para o outro. Na janela do livro dá para girar arrastando.
  Para mudar o ritmo da órbita: o `.12` em `corrente`, na função `orbitar`.
- `feed.js`: "Folhear", o feed vertical. Cada livro chega girando em 3D e, para o
  lado, vêm as fotos reais. Curtidas e comentários ficam só no aparelho.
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
