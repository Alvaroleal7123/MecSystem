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

// Elementos da validação de senha
const requisitosSenha = document.getElementById("requisitosSenha");
const barraForcaSenha = document.getElementById("barraForcaSenha");
const textoForcaSenha = document.getElementById("textoForcaSenha");
const statusConfirmarSenha = document.getElementById("statusConfirmarSenha");

const reqTamanho = document.getElementById("reqTamanho");
const reqMaiuscula = document.getElementById("reqMaiuscula");
const reqMinuscula = document.getElementById("reqMinuscula");
const reqNumero = document.getElementById("reqNumero");
const reqEspecial = document.getElementById("reqEspecial");

const CHAVE_RASCUNHO = "mecsystem_cadastro_oficina";

let usuarioAutenticado = null;
let carregandoCadastro = true;
let falhaInicializacao = false;

// ==========================================
// EXIBIR MENSAGENS
// ==========================================

function mostrarMensagem(texto, tipo = "erro") {
  mensagem.textContent = texto;
  mensagem.className = `mensagem ${tipo}`;
}

// ==========================================
// TRADUZIR ERROS
// ==========================================

function traduzirErro(error, mensagemPadrao) {
  const texto = String(error?.message || "").toLowerCase();
  const codigo = error?.code || "";

  if (
    codigo === "weak_password" ||
    texto.includes("password should contain") ||
    texto.includes("password should be") ||
    texto.includes("password is too weak")
  ) {
    return (
      "A senha deve conter pelo menos 12 caracteres, " +
      "uma letra maiúscula, uma letra minúscula, " +
      "um número e um caractere especial."
    );
  }

  if (
    codigo === "user_already_exists" ||
    codigo === "email_exists" ||
    texto.includes("already registered")
  ) {
    return (
      "Não foi possível criar uma nova conta. " +
      "Se você já possui cadastro, acesse a página de login."
    );
  }

  if (
    codigo === "email_address_invalid" ||
    texto.includes("invalid email") ||
    texto.includes("email address is invalid")
  ) {
    return "Informe um endereço de e-mail válido.";
  }

  if (
    codigo === "over_email_send_rate_limit" ||
    codigo === "over_request_rate_limit" ||
    error?.status === 429 ||
    texto.includes("rate limit") ||
    texto.includes("too many requests")
  ) {
    return (
      "Muitas tentativas realizadas. " +
      "Aguarde alguns minutos e tente novamente."
    );
  }

  if (
    codigo === "email_not_confirmed" ||
    texto.includes("email not confirmed")
  ) {
    return "Confirme seu e-mail antes de continuar.";
  }

  if (
    texto.includes("failed to fetch") ||
    texto.includes("network") ||
    texto.includes("fetch error")
  ) {
    return (
      "Não foi possível conectar ao servidor. " +
      "Verifique sua conexão com a internet."
    );
  }

  if (
    codigo === "signup_disabled" ||
    texto.includes("signups not allowed")
  ) {
    return "O cadastro de novas contas está temporariamente indisponível.";
  }

  if (
    codigo === "session_not_found" ||
    codigo === "refresh_token_not_found" ||
    codigo === "bad_jwt"
  ) {
    return "Sua sessão expirou. Atualize a página ou entre novamente.";
  }

  if (error?.message === "Preencha todos os dados da oficina.") {
    return error.message;
  }

  return mensagemPadrao || "Ocorreu um erro. Tente novamente.";
}

// ==========================================
// VALIDAR REQUISITOS DE SENHA
// ==========================================

function verificarRequisitos(senha) {
  return {
    tamanho: senha.length >= 12,
    maiuscula: /[A-Z]/.test(senha),
    minuscula: /[a-z]/.test(senha),
    numero: /[0-9]/.test(senha),
    especial: /[!@#$%^&*()_+\-=[\]{};:'",.<>/?\\|`~]/.test(senha),
  };
}

function senhaValida() {
  const requisitos = verificarRequisitos(campoSenha.value);

  return Object.values(requisitos).every(Boolean);
}

// ==========================================
// CONTROLAR BOTÃO DE CADASTRO
// ==========================================

function atualizarBotao() {
  if (carregandoCadastro || falhaInicializacao) {
    botaoCadastrar.disabled = true;
    return;
  }

  if (usuarioAutenticado) {
    botaoCadastrar.disabled = false;
    return;
  }

  botaoCadastrar.disabled =
    !senhaValida() ||
    campoSenha.value !== campoConfirmarSenha.value;
}

function controlarBotao(carregando) {
  carregandoCadastro = carregando;

  botaoCadastrar.textContent = carregando
    ? "Cadastrando..."
    : usuarioAutenticado
      ? "Concluir cadastro"
      : "Cadastrar oficina";

  atualizarBotao();
}

// ==========================================
// ATUALIZAR INDICADORES DE SENHA
// ==========================================

function atualizarRequisitosSenha() {
  if (usuarioAutenticado) {
    atualizarBotao();
    return;
  }

  const senha = campoSenha.value;
  const requisitos = verificarRequisitos(senha);

  reqTamanho.classList.toggle("valido", requisitos.tamanho);
  reqMaiuscula.classList.toggle("valido", requisitos.maiuscula);
  reqMinuscula.classList.toggle("valido", requisitos.minuscula);
  reqNumero.classList.toggle("valido", requisitos.numero);
  reqEspecial.classList.toggle("valido", requisitos.especial);

  const quantidade = Object.values(requisitos).filter(Boolean).length;

  barraForcaSenha.style.width = `${quantidade * 20}%`;

  if (!senha) {
    barraForcaSenha.style.background = "#e2e8f0";
    textoForcaSenha.textContent = "Aguardando senha";
    textoForcaSenha.style.color = "#667085";
  } else if (quantidade <= 2) {
    barraForcaSenha.style.background = "#dc3545";
    textoForcaSenha.textContent = "Requisitos atendidos parcialmente";
    textoForcaSenha.style.color = "#c62828";
  } else if (quantidade === 3) {
    barraForcaSenha.style.background = "#f39c12";
    textoForcaSenha.textContent = "Faltam dois requisitos";
    textoForcaSenha.style.color = "#a65d00";
  } else if (quantidade === 4) {
    barraForcaSenha.style.background = "#3498db";
    textoForcaSenha.textContent = "Falta um requisito";
    textoForcaSenha.style.color = "#247bb5";
  } else {
    barraForcaSenha.style.background = "#28a745";
    textoForcaSenha.textContent = "Todos os requisitos atendidos";
    textoForcaSenha.style.color = "#218838";
  }

  atualizarConfirmacaoSenha();
}

// ==========================================
// VALIDAR CONFIRMAÇÃO DE SENHA
// ==========================================

function atualizarConfirmacaoSenha() {
  const senha = campoSenha.value;
  const confirmarSenha = campoConfirmarSenha.value;

  statusConfirmarSenha.className = "";

  if (!confirmarSenha) {
    statusConfirmarSenha.textContent = "";
  } else if (senha === confirmarSenha) {
    statusConfirmarSenha.textContent = "✓ As senhas coincidem.";
    statusConfirmarSenha.classList.add("valido");
  } else {
    statusConfirmarSenha.textContent = "As senhas não coincidem.";
    statusConfirmarSenha.classList.add("invalido");
  }

  atualizarBotao();
}

campoSenha.addEventListener("input", atualizarRequisitosSenha);
campoSenha.addEventListener("change", atualizarRequisitosSenha);

campoConfirmarSenha.addEventListener(
  "input",
  atualizarConfirmacaoSenha
);

campoConfirmarSenha.addEventListener(
  "change",
  atualizarConfirmacaoSenha
);

// ==========================================
// MOSTRAR E OCULTAR SENHAS
// ==========================================

const iconeOlho = `
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.8"
    aria-hidden="true"
  >
    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/>
    <circle cx="12" cy="12" r="3"/>
  </svg>
`;

const iconeOlhoFechado = `
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.8"
    stroke-linecap="round"
    aria-hidden="true"
  >
    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/>
    <circle cx="12" cy="12" r="3"/>
    <path d="M3 3l18 18"/>
  </svg>
`;

document.querySelectorAll(".alternar-senha").forEach((botao) => {
  botao.addEventListener("click", () => {
    const campo = document.getElementById(botao.dataset.alvo);

    const mostrar = campo.type === "password";

    campo.type = mostrar ? "text" : "password";

    botao.innerHTML = mostrar
      ? iconeOlhoFechado
      : iconeOlho;

    const descricao =
      campo.id === "confirmarSenha"
        ? "confirmação de senha"
        : "senha";

    botao.setAttribute(
      "aria-label",
      `${mostrar ? "Ocultar" : "Mostrar"} ${descricao}`
    );

    botao.setAttribute("aria-pressed", String(mostrar));
  });
});

// ==========================================
// RECUPERAR RASCUNHO
// ==========================================

function recuperarRascunho(email) {
  try {
    const dados = JSON.parse(
      localStorage.getItem(CHAVE_RASCUNHO) || "null"
    );

    if (
      dados &&
      dados.email?.toLowerCase() === email?.toLowerCase()
    ) {
      return dados;
    }
  } catch {
    console.warn("Não foi possível recuperar o rascunho.");
  }

  return {};
}

// ==========================================
// SALVAR RASCUNHO SEM SENHA
// ==========================================

function salvarRascunho(dados) {
  try {
    localStorage.setItem(
      CHAVE_RASCUNHO,
      JSON.stringify(dados)
    );
  } catch {
    console.warn("Não foi possível salvar o rascunho local.");
  }
}

function limparRascunho() {
  try {
    localStorage.removeItem(CHAVE_RASCUNHO);
  } catch {
    console.warn("Não foi possível remover o rascunho local.");
  }
}

// ==========================================
// MOSTRAR CONFIRMAÇÃO DE E-MAIL
// ==========================================

function mostrarConfirmacao(email) {
  campoSenha.value = "";
  campoConfirmarSenha.value = "";

  campoSenha.type = "password";
  campoConfirmarSenha.type = "password";

  formCadastro.style.display = "none";
  boasVindas.style.display = "none";

  mensagem.textContent = "";
  emailConfirmacao.textContent = email;

  confirmacaoCadastro.style.display = "block";
}

// ==========================================
// IR PARA O LOGIN
// ==========================================

botaoIrLogin.addEventListener("click", () => {
  window.location.href = "./login.html";
});

// ==========================================
// VERIFICAR SE O USUÁRIO JÁ POSSUI OFICINA
// ==========================================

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

// ==========================================
// CRIAR OFICINA
// ==========================================

async function criarOficina() {
  const nomeOficina = campoOficina.value.trim();
  const proprietario = campoProprietario.value.trim();
  const nomeUsuario = campoUsuario.value.trim();

  if (!nomeOficina || !proprietario || !nomeUsuario) {
    throw new Error("Preencha todos os dados da oficina.");
  }

  const { data, error } = await supabase.rpc(
    "criar_oficina_inicial",
    {
      p_nome_oficina: nomeOficina,
      p_proprietario: proprietario,
      p_nome_usuario: nomeUsuario,
    }
  );

  if (error) {
    // Verificar se a oficina já foi criada
    // por outra aba ou tentativa anterior.

    if (
      usuarioAutenticado &&
      (await verificarOficina(usuarioAutenticado))
    ) {
      limparRascunho();
      window.location.replace("./index.html");
      return;
    }

    throw error;
  }

  if (!data) {
    throw new Error("A oficina não retornou um identificador.");
  }

  limparRascunho();

  mostrarMensagem(
    "Oficina cadastrada com sucesso!",
    "sucesso"
  );

  window.location.replace("./index.html");
}

// ==========================================
// PREPARAR CADASTRO AUTENTICADO
// ==========================================

function prepararCadastroAutenticado(user) {
  usuarioAutenticado = user;

  campoEmail.value = user.email || "";
  campoEmail.readOnly = true;

  // Não solicitar novamente a senha.

  campoSenha.required = false;
  campoConfirmarSenha.required = false;

  campoSenha.value = "";
  campoConfirmarSenha.value = "";

  campoSenha.disabled = true;
  campoConfirmarSenha.disabled = true;

  campoSenha.closest(".campo-formulario").style.display = "none";

  campoConfirmarSenha.closest(
    ".campo-formulario"
  ).style.display = "none";

  requisitosSenha.style.display = "none";

  const metadados = user.user_metadata || {};
  const rascunho = recuperarRascunho(user.email);

  campoOficina.value =
    metadados.nomeOficina ||
    rascunho.nomeOficina ||
    "";

  campoProprietario.value =
    metadados.proprietario ||
    rascunho.proprietario ||
    "";

  campoUsuario.value =
    metadados.nomeUsuario ||
    rascunho.nomeUsuario ||
    "";

  boasVindas.querySelector("h2").textContent =
    "Conclua seu cadastro!";

  boasVindas.querySelector("p").textContent =
    "Confirme os dados da sua oficina para acessar o MecSystem.";

  botaoCadastrar.textContent = "Concluir cadastro";

  atualizarBotao();
}

// ==========================================
// INICIALIZAR PÁGINA
// ==========================================

async function inicializar() {
  controlarBotao(true);

  try {
    const { data: sessao, error: erroSessao } =
      await supabase.auth.getSession();

    if (erroSessao) {
      throw erroSessao;
    }

    // Usuário ainda não autenticado.

    if (!sessao.session) {
      return;
    }

    const { data, error } =
      await supabase.auth.getUser();

    if (error) {
      throw error;
    }

    if (!data.user) {
      return;
    }

    usuarioAutenticado = data.user;

    // Se já possui oficina, acessar o sistema.

    if (await verificarOficina(usuarioAutenticado)) {
      window.location.replace("./index.html");
      return;
    }

    prepararCadastroAutenticado(usuarioAutenticado);

    const metadados =
      usuarioAutenticado.user_metadata || {};

    // Concluir automaticamente novos cadastros
    // que possuem os dados nos metadados.

    if (
      typeof metadados.nomeOficina === "string" &&
      metadados.nomeOficina.trim() &&
      typeof metadados.proprietario === "string" &&
      metadados.proprietario.trim() &&
      typeof metadados.nomeUsuario === "string" &&
      metadados.nomeUsuario.trim()
    ) {
      await criarOficina();
    }
  } catch (error) {
    falhaInicializacao = true;

    console.error(
      "Erro ao inicializar cadastro:",
      error?.code || error?.status || "Erro inesperado"
    );

    mostrarMensagem(
      traduzirErro(
        error,
        "Não foi possível verificar seu cadastro. Atualize a página."
      )
    );
  } finally {
    controlarBotao(false);
    atualizarRequisitosSenha();
  }
}

// ==========================================
// ENVIAR FORMULÁRIO
// ==========================================

formCadastro.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (carregandoCadastro || falhaInicializacao) {
    return;
  }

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

  // Validar senha somente para novas contas.

  if (!usuarioAutenticado) {
    if (!senhaValida()) {
      mostrarMensagem(
        "A senha precisa atender a todos os requisitos de segurança."
      );

      return;
    }

    if (senha !== confirmarSenha) {
      mostrarMensagem("As senhas não coincidem.");
      return;
    }
  }

  controlarBotao(true);

  try {
    // Usuário já autenticado.

    if (usuarioAutenticado) {
      await criarOficina();
      return;
    }

    // Guardar dados cadastrais sem senha.

    salvarRascunho({
      email,
      nomeOficina,
      proprietario,
      nomeUsuario,
    });

    // Criar nova conta.

    const { data, error } = await supabase.auth.signUp({
      email,
      password: senha,

      options: {
        emailRedirectTo: new URL(
          "./cadastro-oficina.html",
          window.location.href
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

    // Aguardar confirmação do e-mail.

    if (!data.session) {
      mostrarConfirmacao(email);
      return;
    }

    // Caso exista uma sessão imediata.

    usuarioAutenticado = data.user;

    if (!usuarioAutenticado) {
      throw new Error("Não foi possível identificar o usuário.");
    }

    await criarOficina();

  } catch (error) {
    console.error(
      "Erro ao cadastrar oficina:",
      error?.code || error?.status || "Erro inesperado"
    );

    mostrarMensagem(
      traduzirErro(
        error,
        "Não foi possível cadastrar a oficina. Tente novamente."
      )
    );
  } finally {
    controlarBotao(false);
  }
});

// ==========================================
// INICIAR PÁGINA
// ==========================================

await inicializar();