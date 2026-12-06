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

let usuarioAutenticado = null;

// Exibir mensagens
function mostrarMensagem(texto, tipo = "erro") {
  mensagem.textContent = texto;
  mensagem.className = `mensagem ${tipo}`;
}

// Controlar botão de cadastro
function controlarBotao(carregando) {
  botaoCadastrar.disabled = carregando;
  botaoCadastrar.textContent = carregando
    ? "Cadastrando..."
    : usuarioAutenticado
      ? "Concluir cadastro"
      : "Cadastrar oficina";
}

// Recuperar rascunho
function recuperarRascunho(email) {
  try {
    const dados = JSON.parse(localStorage.getItem(CHAVE_RASCUNHO) || "null");

    if (dados && dados.email?.toLowerCase() === email?.toLowerCase()) {
      return dados;
    }
  } catch (error) {
    console.error("Erro ao recuperar cadastro:", error);
  }

  return {};
}

// Salvar rascunho sem senha
function salvarRascunho(dados) {
  localStorage.setItem(CHAVE_RASCUNHO, JSON.stringify(dados));
}

// Mostrar confirmação de e-mail
function mostrarConfirmacao(email) {
  formCadastro.style.display = "none";
  boasVindas.style.display = "none";

  mensagem.textContent = "";
  emailConfirmacao.textContent = email;

  confirmacaoCadastro.style.display = "block";
}

// Ir para o login
botaoIrLogin.addEventListener("click", () => {
  window.location.href = "./login.html";
});

// Verificar se o usuário já possui oficina
async function verificarOficina(user) {
  const { data, error } = await supabase
    .from("usuarios")
    .select("oficina_id")
    .eq("id", user.id)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return Boolean(data?.oficina_id);
}

// Criar oficina
async function criarOficina() {
  const nomeOficina = campoOficina.value.trim();
  const proprietario = campoProprietario.value.trim();
  const nomeUsuario = campoUsuario.value.trim();

  if (!nomeOficina || !proprietario || !nomeUsuario) {
    throw new Error("Preencha todos os dados da oficina.");
  }

  const { data, error } = await supabase.rpc("criar_oficina_inicial", {
    p_nome_oficina: nomeOficina,
    p_proprietario: proprietario,
    p_nome_usuario: nomeUsuario,
  });

  if (error) {
    // Verificar se a oficina já foi criada
    // por outra aba ou tentativa anterior
    if (usuarioAutenticado && (await verificarOficina(usuarioAutenticado))) {
      window.location.replace("./index.html");
      return;
    }

    throw error;
  }

  if (!data) {
    throw new Error("A oficina não retornou um identificador.");
  }

  localStorage.removeItem(CHAVE_RASCUNHO);

  mostrarMensagem("Oficina cadastrada com sucesso!", "sucesso");

  window.location.replace("./index.html");
}

// Preparar formulário para usuário autenticado
function prepararCadastroAutenticado(user) {
  usuarioAutenticado = user;

  campoEmail.value = user.email || "";
  campoEmail.readOnly = true;

  // Não solicitar novamente a senha
  campoSenha.required = false;
  campoConfirmarSenha.required = false;

  campoSenha.value = "";
  campoConfirmarSenha.value = "";

  campoSenha.closest(".campo-formulario").style.display = "none";

  campoConfirmarSenha.closest(".campo-formulario").style.display = "none";

  const metadados = user.user_metadata || {};
  const rascunho = recuperarRascunho(user.email);

  campoOficina.value = metadados.nomeOficina || rascunho.nomeOficina || "";

  campoProprietario.value =
    metadados.proprietario || rascunho.proprietario || "";

  campoUsuario.value = metadados.nomeUsuario || rascunho.nomeUsuario || "";

  boasVindas.querySelector("h2").textContent = "Conclua seu cadastro!";

  boasVindas.querySelector("p").textContent =
    "Confirme os dados da sua oficina para acessar o MecSystem.";

  botaoCadastrar.textContent = "Concluir cadastro";
}

// Inicializar página
async function inicializar() {
  controlarBotao(true);

  try {
    const { data: sessao, error: erroSessao } =
      await supabase.auth.getSession();

    if (erroSessao) {
      throw erroSessao;
    }

    // Usuário ainda não autenticado
    if (!sessao.session) {
      return;
    }

    const { data, error } = await supabase.auth.getUser();

    if (error) {
      throw error;
    }

    if (!data.user) {
      return;
    }

    usuarioAutenticado = data.user;

    // Se já possui oficina, acessar o sistema
    if (await verificarOficina(usuarioAutenticado)) {
      window.location.replace("./index.html");
      return;
    }

    prepararCadastroAutenticado(usuarioAutenticado);

    const metadados = usuarioAutenticado.user_metadata || {};

    // Concluir automaticamente novos cadastros
    // que possuem os dados nos metadados
    if (
      metadados.nomeOficina?.trim() &&
      metadados.proprietario?.trim() &&
      metadados.nomeUsuario?.trim()
    ) {
      await criarOficina();
    }
  } catch (error) {
    console.error("Erro ao inicializar cadastro:", error);

    mostrarMensagem(
      error.message || "Não foi possível verificar seu cadastro.",
    );
  } finally {
    controlarBotao(false);
  }
}

// Enviar formulário
formCadastro.addEventListener("submit", async (event) => {
  event.preventDefault();

  mensagem.textContent = "";
  mensagem.className = "mensagem";

  const email = campoEmail.value.trim().toLowerCase();
  const senha = campoSenha.value;
  const confirmarSenha = campoConfirmarSenha.value;

  const nomeOficina = campoOficina.value.trim();
  const proprietario = campoProprietario.value.trim();
  const nomeUsuario = campoUsuario.value.trim();

  if (!email || !nomeOficina || !proprietario || !nomeUsuario) {
    mostrarMensagem("Preencha todos os campos.");
    return;
  }

  // Validar senha somente para novas contas
  if (!usuarioAutenticado) {
    if (senha.length < 6) {
      mostrarMensagem("A senha deve ter pelo menos 6 caracteres.");
      return;
    }

    if (senha !== confirmarSenha) {
      mostrarMensagem("As senhas não coincidem.");
      return;
    }
  }

  controlarBotao(true);

  try {
    // Usuário já autenticado
    if (usuarioAutenticado) {
      await criarOficina();
      return;
    }

    // Guardar dados cadastrais sem senha
    salvarRascunho({
      email,
      nomeOficina,
      proprietario,
      nomeUsuario,
    });

    // Criar nova conta
    const { data, error } = await supabase.auth.signUp({
      email,
      password: senha,

      options: {
        emailRedirectTo: new URL(
          "./cadastro-oficina.html",
          window.location.href,
        ).href,

        data: {
          nomeOficina,
          proprietario,
          nomeUsuario,
        },
      },
    });

    if (error) {
      throw error;
    }

    // Aguardar confirmação do e-mail
    if (!data.session) {
      mostrarConfirmacao(email);
      return;
    }

    // Caso exista uma sessão imediata
    usuarioAutenticado = data.user;

    await criarOficina();
  } catch (error) {
    console.error("Erro ao cadastrar oficina:", error);

    mostrarMensagem(error.message || "Não foi possível cadastrar a oficina.");
  } finally {
    controlarBotao(false);
  }
});

// Iniciar página
await inicializar();
