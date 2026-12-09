import { supabase } from "./supabaseCliente.js";

const form = document.getElementById("formRedefinirSenha");
const novaSenha = document.getElementById("novaSenha");
const confirmarSenha = document.getElementById("confirmarSenha");
const botaoAlterar = document.getElementById("btnAlterarSenha");
const mensagem = document.getElementById("mensagem");

const barra = document.getElementById("barraForcaSenha");
const textoForca = document.getElementById("textoForcaSenha");
const statusConfirmacao = document.getElementById(
  "statusConfirmarSenha"
);

let usuarioRecuperacao = null;
let carregando = false;

function exibirMensagem(texto, tipo = "") {
  mensagem.textContent = texto;
  mensagem.className = `mensagem ${tipo}`;
}

// Mostrar e ocultar senhas
document.querySelectorAll(".mostrar-senha").forEach((botao) => {
  botao.addEventListener("click", () => {
    const campo = document.getElementById(botao.dataset.campo);
    const mostrar = campo.type === "password";

    campo.type = mostrar ? "text" : "password";

    botao.setAttribute(
      "aria-label",
      mostrar ? "Ocultar senha" : "Mostrar senha"
    );

    botao.setAttribute("aria-pressed", String(mostrar));

    botao.innerHTML = mostrar
      ? `<svg viewBox="0 0 24 24" fill="none"
           stroke="currentColor" stroke-width="2">
           <path d="M3 3l18 18"/>
           <path d="M10.5 10.5a2 2 0 0 0 3 3"/>
           <path d="M6 6C3.5 8 2 12 2 12s3.5 7 10 7c2 0 4-.7 5.5-1.5"/>
           <path d="M10 5h2c6.5 0 10 7 10 7s-1 2-3 4"/>
         </svg>`
      : `<svg viewBox="0 0 24 24" fill="none"
           stroke="currentColor" stroke-width="2">
           <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/>
           <circle cx="12" cy="12" r="3"/>
         </svg>`;
  });
});

// Verificar requisitos da senha
function verificarRequisitos() {
  const senha = novaSenha.value;

  return {
    reqTamanho: senha.length >= 12,
    reqMaiuscula: /[A-Z]/.test(senha),
    reqMinuscula: /[a-z]/.test(senha),
    reqNumero: /[0-9]/.test(senha),
    reqEspecial: /[!@#$%^&*()_+\-=[\]{};:'",.<>/?\\|`~]/.test(senha),
  };
}

// Atualizar interface
function atualizarValidacao() {
  const requisitos = verificarRequisitos();

  Object.entries(requisitos).forEach(([id, valido]) => {
    document.getElementById(id).classList.toggle("valido", valido);
  });

  const atendidos = Object.values(requisitos).filter(Boolean).length;

  barra.style.width = `${atendidos * 20}%`;

  if (atendidos <= 2) {
    barra.style.background = "#dc2626";
  } else if (atendidos <= 4) {
    barra.style.background = "#f59e0b";
  } else {
    barra.style.background = "#16a34a";
  }

  textoForca.textContent =
    atendidos === 5
      ? "Todos os requisitos atendidos"
      : `${atendidos} de 5 requisitos atendidos`;

  const senhasIguais =
    novaSenha.value !== "" &&
    novaSenha.value === confirmarSenha.value;

  if (!confirmarSenha.value) {
    statusConfirmacao.textContent = "";
  } else if (senhasIguais) {
    statusConfirmacao.textContent = "✓ As senhas coincidem";
    statusConfirmacao.className = "sucesso";
  } else {
    statusConfirmacao.textContent = "As senhas não coincidem";
    statusConfirmacao.className = "erro";
  }

  botaoAlterar.disabled =
    !usuarioRecuperacao ||
    carregando ||
    atendidos !== 5 ||
    !senhasIguais;
}

novaSenha.addEventListener("input", atualizarValidacao);
confirmarSenha.addEventListener("input", atualizarValidacao);

// Verificar evento de recuperação do Supabase
supabase.auth.onAuthStateChange((event, session) => {
  if (event === "PASSWORD_RECOVERY" && session?.user) {
    usuarioRecuperacao = session.user.id;

    form.hidden = false;
    exibirMensagem("");
    atualizarValidacao();
  }

  if (
    event === "SIGNED_OUT" ||
    (session?.user &&
      usuarioRecuperacao &&
      session.user.id !== usuarioRecuperacao)
  ) {
    usuarioRecuperacao = null;
    form.hidden = true;
    atualizarValidacao();
  }
});

// Aguardar a inicialização da autenticação
try {
  const { error } = await supabase.auth.getSession();

  if (error || !usuarioRecuperacao) {
    exibirMensagem(
      "Link de recuperação inválido ou expirado. Solicite um novo link na página de login.",
      "erro"
    );
  }
} catch {
  exibirMensagem(
    "Não foi possível verificar o link de recuperação.",
    "erro"
  );
}

// Alterar senha
form.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!usuarioRecuperacao || carregando) {
    return;
  }

  const requisitos = verificarRequisitos();

  if (
    !Object.values(requisitos).every(Boolean) ||
    novaSenha.value !== confirmarSenha.value
  ) {
    exibirMensagem(
      "Verifique os requisitos e a confirmação da senha.",
      "erro"
    );
    return;
  }

  carregando = true;
  atualizarValidacao();
  botaoAlterar.textContent = "Alterando senha...";

  let senhaAlterada = false;

  try {
    const { data, error: erroUsuario } =
      await supabase.auth.getUser();

    if (
      erroUsuario ||
      !data.user ||
      data.user.id !== usuarioRecuperacao
    ) {
      usuarioRecuperacao = null;
      form.hidden = true;

      exibirMensagem(
        "Sessão inválida. Solicite um novo link.",
        "erro"
      );

      return;
    }

    const { error } = await supabase.auth.updateUser({
      password: novaSenha.value,
    });

    if (error) {
      if (error.code === "same_password") {
        exibirMensagem(
          "Escolha uma senha diferente da senha anterior.",
          "erro"
        );
      } else if (error.code === "weak_password") {
        exibirMensagem(
          "A senha não atende aos requisitos de segurança.",
          "erro"
        );
      } else {
        exibirMensagem(
          "Não foi possível alterar a senha. Solicite um novo link se necessário.",
          "erro"
        );
      }

      return;
    }

    senhaAlterada = true;
    usuarioRecuperacao = null;

    novaSenha.value = "";
    confirmarSenha.value = "";
    form.hidden = true;

    exibirMensagem(
      "Senha alterada com sucesso! Encerrando a sessão...",
      "sucesso"
    );

    const { error: erroLogout } =
      await supabase.auth.signOut({ scope: "global" });

    if (erroLogout) {
      exibirMensagem(
        "Senha alterada, mas não foi possível encerrar todas as sessões. Saia da conta antes de entrar novamente.",
        "erro"
      );
      return;
    }

    exibirMensagem(
      "Senha alterada com sucesso! Redirecionando para o login...",
      "sucesso"
    );

    setTimeout(() => {
      window.location.replace("./login.html");
    }, 2000);
  } catch {
    exibirMensagem(
      senhaAlterada
        ? "Senha alterada. Não foi possível concluir o encerramento da sessão."
        : "Erro de conexão. Tente novamente.",
      "erro"
    );
  } finally {
    carregando = false;
    botaoAlterar.textContent = "Alterar senha";
    atualizarValidacao();
  }
});