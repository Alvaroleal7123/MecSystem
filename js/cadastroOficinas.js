import { supabase } from "./supabaseCliente.js";

const formCadastro = document.getElementById("formCadastroOficina");

const campoEmail = document.getElementById("emailOficina");
const campoSenha = document.getElementById("senhaOficina");
const campoConfirmarSenha = document.getElementById("confirmarSenha");

const campoOficina = document.getElementById("nomeOficina");
const campoProprietario = document.getElementById("proprietario");
const campoUsuario = document.getElementById("nomeUsuario");

const mensagem = document.getElementById("mensagem");
const botaoCadastrar = document.getElementById("btnCadastrarOficina");

const boasVindas = document.getElementById("boasVindas");
const confirmacaoCadastro = document.getElementById("confirmacaoCadastro");
const emailConfirmacao = document.getElementById("emailConfirmacao");
const botaoIrLogin = document.getElementById("btnIrLogin");

const CHAVE_RASCUNHO = "mecsystem_cadastro_oficina";

// Recuperar dados salvos anteriormente
const rascunho = localStorage.getItem(CHAVE_RASCUNHO);

if (rascunho) {
  try {
    const dados = JSON.parse(rascunho);

    campoEmail.value = dados.email || "";
    campoOficina.value = dados.nomeOficina || "";
    campoProprietario.value = dados.proprietario || "";
    campoUsuario.value = dados.nomeUsuario || "";
  } catch (error) {
    console.error("Erro ao recuperar cadastro:", error);
  }
}

// Salvar os dados não sensíveis
function salvarRascunho(dados) {
  localStorage.setItem(
    CHAVE_RASCUNHO,
    JSON.stringify(dados)
  );
}

// Mostrar tela de confirmação
function mostrarConfirmacao(email) {
  formCadastro.style.display = "none";
  boasVindas.style.display = "none";
  mensagem.textContent = "";

  emailConfirmacao.textContent = email;

  confirmacaoCadastro.style.display = "block";
}

// Ir para a tela de login
botaoIrLogin.addEventListener("click", () => {
  window.location.href = "./login.html";
});

// Criar a oficina vinculada ao usuário autenticado
async function criarOficina() {
  const nomeOficina = campoOficina.value.trim();
  const proprietario = campoProprietario.value.trim();
  const nomeUsuario = campoUsuario.value.trim();

  const { data, error } = await supabase.rpc(
    "criar_oficina_inicial",
    {
      p_nome_oficina: nomeOficina,
      p_proprietario: proprietario,
      p_nome_usuario: nomeUsuario,
    }
  );

  if (error) {
    throw error;
  }

  if (!data) {
    throw new Error(
      "A oficina não retornou um identificador."
    );
  }

  localStorage.removeItem(CHAVE_RASCUNHO);

  mensagem.textContent = "Oficina cadastrada com sucesso!";
  mensagem.className = "mensagem sucesso";

  window.location.href = "./index.html";
}

// Enviar formulário
formCadastro.addEventListener("submit", async (event) => {
  event.preventDefault();

  mensagem.textContent = "";
  mensagem.className = "mensagem";

  const email = campoEmail.value.trim();
  const senha = campoSenha.value;
  const confirmarSenha = campoConfirmarSenha.value;

  const nomeOficina = campoOficina.value.trim();
  const proprietario = campoProprietario.value.trim();
  const nomeUsuario = campoUsuario.value.trim();

  if (
    !email ||
    !senha ||
    !confirmarSenha ||
    !nomeOficina ||
    !proprietario ||
    !nomeUsuario
  ) {
    mensagem.textContent = "Preencha todos os campos.";
    mensagem.classList.add("erro");
    return;
  }

  if (senha.length < 6) {
    mensagem.textContent =
      "A senha deve ter pelo menos 6 caracteres.";

    mensagem.classList.add("erro");
    return;
  }

  if (senha !== confirmarSenha) {
    mensagem.textContent = "As senhas não coincidem.";
    mensagem.classList.add("erro");
    return;
  }

  botaoCadastrar.disabled = true;
  botaoCadastrar.textContent = "Cadastrando...";

  const dadosCadastro = {
    email,
    nomeOficina,
    proprietario,
    nomeUsuario,
  };

  salvarRascunho(dadosCadastro);

  try {
    // Verificar se existe uma sessão ativa
    const { data: dadosSessao, error: erroSessao } =
      await supabase.auth.getSession();

    if (erroSessao) {
      throw erroSessao;
    }

    const usuario = dadosSessao.session?.user;

    // Se já estiver autenticado, cadastrar somente a oficina
    if (usuario) {
      await criarOficina();
      return;
    }

    // Criar uma nova conta
    const { data, error } = await supabase.auth.signUp({
      email,
      password: senha,
    });

    if (error) {
      throw error;
    }

    // Se não houver sessão, aguardar confirmação de e-mail
    if (!data.session) {
      mostrarConfirmacao(email);
      return;
    }

    // Se houver sessão, criar a oficina
    await criarOficina();

  } catch (error) {
    console.error("Erro ao cadastrar oficina:", error);

    mensagem.textContent =
      error.message || "Não foi possível cadastrar a oficina.";

    mensagem.className = "mensagem erro";

    botaoCadastrar.disabled = false;
    botaoCadastrar.textContent = "Cadastrar oficina";
  }
});