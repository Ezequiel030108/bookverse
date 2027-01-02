/* ============================================================
   BOOKVERSE — LIGAR O INSTAGRAM NO CLAUDE (painel do admin)
   ------------------------------------------------------------
   Minha conta → Novidades → "Instagram no Claude". Manda a chave da
   Meta para o servidor (/api/instagram) e mostra o endereço secreto.
   ============================================================ */
(function () {
  "use strict";
  const caixa = document.getElementById("ig-caixa"); if (!caixa) return;
  const $ = id => document.getElementById(id);
  const dica = $("ig-dica"), campo = $("ig-chave"), link = $("ig-endereco"), pronto = $("ig-pronto");
  const dizer = (t, tipo) => { dica.textContent = t; dica.hidden = !t; dica.classList.toggle("erro", tipo === "erro"); dica.classList.toggle("ok", tipo === "ok"); };

  async function pedir(corpo) {
    const token = await Auth.idToken().catch(() => null);
    const r = await fetch("/api/instagram", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + (token || "") }, body: JSON.stringify(corpo) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || "Não deu certo agora. Tente de novo.");
    return d;
  }
  function pintar(d) {
    $("ig-ligado").hidden = !d.conectado;
    $("ig-novo").hidden = $("ig-sair").hidden = !d.conectado;
    if (d.conectado) $("ig-ligado").textContent = "Conectado: @" + d.usuario + (d.login === "unificado" ? " (login novo da Meta)" : "");
  }
  async function fazer(botao, corpo, aviso) {
    botao.disabled = true; dizer("Um instante…");
    try {
      const d = await pedir(corpo);
      pintar(d);
      pronto.hidden = !d.url; link.value = d.url || "";
      dizer(d.mantido ? "Chave trocada. O endereço no Claude continua o mesmo: não precisa mexer lá." : aviso, "ok"); return true;
    } catch (e) { dizer(e.message, "erro"); return false; } finally { botao.disabled = false; }
  }
  caixa.addEventListener("toggle", async () => {
    if (!caixa.open || caixa.dataset.visto) return;
    caixa.dataset.visto = "1";
    try { pintar(await pedir({ acao: "situacao" })); } catch (e) { caixa.dataset.visto = ""; dizer(e.message, "erro"); }
  });
  $("ig-ligar").addEventListener("click", async e => {
    if (!campo.value.trim()) { dizer("Cole a chave que a Meta mostrou.", "erro"); campo.focus(); return; }
    if (await fazer(e.currentTarget, { acao: "conectar", token: campo.value }, "Conectado. Agora copie o endereço abaixo.")) campo.value = "";
  });
  $("ig-novo").addEventListener("click", e => {
    if (confirm("O endereço atual para de funcionar. Criar outro?")) fazer(e.currentTarget, { acao: "novo-endereco" }, "Endereço novo criado. Troque no Claude.");
  });
  $("ig-sair").addEventListener("click", e => {
    if (confirm("O Claude deixa de mexer no Instagram. Desconectar?")) fazer(e.currentTarget, { acao: "desconectar" }, "Desconectado.");
  });
  $("ig-copiar").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(link.value); dizer("Endereço copiado.", "ok"); } catch (e) { link.focus(); link.select(); dizer("Segure no endereço e toque em Copiar."); }
  });
})();
