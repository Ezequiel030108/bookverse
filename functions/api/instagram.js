/* ============================================================
   BOOKVERSE — API: LIGAR O INSTAGRAM (painel do admin)
   ------------------------------------------------------------
   POST /api/instagram   (só admin)
     { acao: "situacao" }                → { conectado, usuario, login }
     { acao: "conectar", token: "..." }  → o mesmo, mais "url" (conta nova)
                                           ou "mantido" (só trocou a chave)
     { acao: "novo-endereco" }           → o mesmo, mais "url"
     { acao: "desconectar" }             → { conectado: false }

   "url" é o endereço secreto que se cola no Claude. Quem tem esse
   endereço mexe no Instagram da loja: ele só aparece uma vez, e
   "novo-endereco" faz o antigo parar de funcionar.
   ============================================================ */
const { aplicarHeaders, exigirAdmin } = require("./_seguranca");
const ig = require("./_instagram");

module.exports = async (req, res) => {
  aplicarHeaders(res);
  if (req.method !== "POST") { res.status(405).json({ error: "Método não permitido." }); return; }
  if (!(await exigirAdmin(req, res))) return;
  let b = req.body;
  if (typeof b === "string") { try { b = JSON.parse(b); } catch (e) { b = {}; } }
  b = b || {};
  try {
    if (b.acao === "situacao") return void res.status(200).json(await ig.situacao());
    if (b.acao === "conectar") return void res.status(200).json(await ig.conectar(b.token));
    if (b.acao === "novo-endereco") return void res.status(200).json(await ig.novoEndereco());
    if (b.acao === "desconectar") { await ig.desconectar(); return void res.status(200).json({ conectado: false }); }
    res.status(400).json({ error: "Ação desconhecida." });
  } catch (e) {
    if (e instanceof ig.ErroInstagram) { res.status(400).json({ error: e.message }); return; }
    console.error("[instagram] Falha no painel:", e);
    res.status(500).json({ error: "Não deu certo agora. Tente de novo." });
  }
};
