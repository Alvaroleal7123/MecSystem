import { supabase } from "./supabaseCliente.js";

const botaoSair = document.getElementById("btnSair");

if (botaoSair) {
  botaoSair.addEventListener("click", async (event) => {
    event.preventDefault();

    botaoSair.textContent = "Saindo...";

    const { error } = await supabase.auth.signOut();

    if (error) {
      console.error("Erro ao sair:", error);
      alert("Não foi possível sair da conta.");
      botaoSair.textContent = "Sair";
      return;
    }

    window.location.href = "./login.html";
  });
}
