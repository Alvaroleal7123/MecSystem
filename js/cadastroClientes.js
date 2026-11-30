import { supabase } from "./supabaseCliente.js";

const formulario = document.getElementById("formCadastroCliente");

const nome = document.getElementById("nomeCliente");
const cpf = document.getElementById("cpfCnpj");
const celular = document.getElementById("celularCliente");
const email = document.getElementById("emailCliente");

const mensagem = document.getElementById("mensagemCadastro");
const botao = document.getElementById("btnCadastrarCliente");

// Verificar usuário autenticado
const {
  data: { user },
  error: erroLogin,
} = await supabase.auth.getUser();

if (erroLogin || !user) {
  window.location.href = "./login.html";
} else {
  formulario.addEventListener("submit", async (event) => {
    event.preventDefault();

    mensagem.textContent = "";
    mensagem.className = "mensagem";

    botao.disabled = true;
    botao.textContent = "Cadastrando...";

    try {
      // Buscar a oficina do usuário
      const { data: usuario, error: erroUsuario } = await supabase
        .from("usuarios")
        .select("oficina_id")
        .eq("id", user.id)
        .single();

      if (erroUsuario) {
        throw erroUsuario;
      }

      if (!usuario || !usuario.oficina_id) {
        throw new Error("Não foi encontrada uma oficina vinculada ao usuário.");
      }

      // Salvar cliente no banco
      const { error: erroCadastro } = await supabase.from("clientes").insert({
        oficina_id: usuario.oficina_id,
        nome: nome.value.trim(),
        cpf_cnpj: cpf.value.trim() || null,
        celular: celular.value.trim() || null,
        email: email.value.trim() || null,
      });

      if (erroCadastro) {
        throw erroCadastro;
      }

      mensagem.textContent = "Cliente cadastrado com sucesso!";
      mensagem.classList.add("sucesso");

      formulario.reset();
    } catch (error) {
      console.error("Erro ao cadastrar cliente:", error);

      mensagem.textContent =
        error.message || "Não foi possível cadastrar o cliente.";

      mensagem.classList.add("erro");
    } finally {
      botao.disabled = false;
      botao.textContent = "Cadastrar Cliente";
    }
  });
}
