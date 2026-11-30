import { supabase } from "./supabaseCliente.js";

const formCadastro = document.getElementById("formCadastroOficina");

const campoOficina = document.getElementById("nomeOficina");
const campoProprietario = document.getElementById("proprietario");
const campoUsuario = document.getElementById("nomeUsuario");

const mensagem = document.getElementById("mensagem");
const botaoCadastrar = document.getElementById("btnCadastrarOficina");

// Verificar autenticação
const {
  data: { user },
  error: erroUsuario,
} = await supabase.auth.getUser();

if (erroUsuario || !user) {
  window.location.href = "./login.html";
}

// Cadastrar oficina
formCadastro.addEventListener("submit", async (event) => {
  event.preventDefault();

  mensagem.textContent = "";
  mensagem.className = "mensagem";

  const nomeOficina = campoOficina.value.trim();
  const proprietario = campoProprietario.value.trim();
  const nomeUsuario = campoUsuario.value.trim();

  if (!nomeOficina || !proprietario || !nomeUsuario) {
    mensagem.textContent = "Preencha todos os campos.";
    mensagem.classList.add("erro");
    return;
  }

  botaoCadastrar.disabled = true;
  botaoCadastrar.textContent = "Cadastrando...";

  try {
    const { data, error } = await supabase.rpc("criar_oficina_inicial", {
      p_nome_oficina: nomeOficina,
      p_proprietario: proprietario,
      p_nome_usuario: nomeUsuario,
    });

    if (error) {
      throw error;
    }

    if (!data) {
      throw new Error("A oficina não retornou um identificador.");
    }

    mensagem.textContent = "Oficina cadastrada com sucesso!";
    mensagem.classList.add("sucesso");

    window.location.href = "./index.html";
  } catch (error) {
    console.error("Erro ao cadastrar oficina:", error);

    mensagem.textContent =
      error.message || "Não foi possível cadastrar a oficina.";

    mensagem.classList.add("erro");

    botaoCadastrar.disabled = false;
    botaoCadastrar.textContent = "Cadastrar oficina";
  }
});
