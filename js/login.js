import { supabase } from "./supabaseCliente.js";

const formLogin = document.getElementById("formLogin");
const campoEmail = document.getElementById("email");
const campoSenha = document.getElementById("senha");
const botaoMostrar = document.getElementById("mostrarSenha");
const botaoEntrar = document.getElementById("btnEntrar");
const botaoEsqueciSenha = document.getElementById("btnEsqueciSenha");
const mensagem = document.getElementById("mensagem");

function exibirMensagem(texto, tipo = "") {
  mensagem.textContent = texto;
  mensagem.className = `mensagem ${tipo}`;
}

// Mostrar ou ocultar senha
botaoMostrar.addEventListener("click", () => {
  if (campoSenha.type === "password") {
    campoSenha.type = "text";
    botaoMostrar.textContent = "Ocultar";
  } else {
    campoSenha.type = "password";
    botaoMostrar.textContent = "Mostrar";
  }
});

// Verificar se o usuário possui oficina cadastrada
async function verificarOficina(user) {
  const { data: perfil, error } = await supabase
    .from("usuarios")
    .select("oficina_id")
    .eq("id", user.id)
    .maybeSingle();

  if (error) {
    console.error("Erro ao verificar oficina:", error);

    exibirMensagem(
      "Não foi possível verificar seu cadastro. Tente novamente.",
      "erro"
    );

    botaoEntrar.disabled = false;
    botaoEntrar.textContent = "Entrar";

    return;
  }

  if (!perfil || !perfil.oficina_id) {
    window.location.href = "./cadastro-oficina.html";
  } else {
    window.location.href = "./index.html";
  }
}

// Recuperação de senha
botaoEsqueciSenha.addEventListener("click", async () => {
  const email = campoEmail.value.trim();

  if (!email || !campoEmail.checkValidity()) {
    exibirMensagem(
      "Informe um e-mail válido para recuperar sua senha.",
      "erro"
    );

    campoEmail.focus();
    return;
  }

  botaoEsqueciSenha.disabled = true;
  botaoEntrar.disabled = true;

  exibirMensagem("Enviando solicitação de recuperação...");

  try {
    const { error } = await supabase.auth.resetPasswordForEmail(
      email,
      {
        redirectTo: new URL(
          "./redefinir-senha.html",
          window.location.href
        ).href,
      }
    );

    if (error) {
      if (error.status === 429) {
        exibirMensagem(
          "Aguarde alguns instantes antes de solicitar outro e-mail.",
          "erro"
        );
      } else {
        exibirMensagem(
          "Não foi possível enviar a solicitação. Tente novamente.",
          "erro"
        );
      }

      return;
    }

    exibirMensagem(
      "Se o e-mail estiver cadastrado, você receberá um link para redefinir sua senha. Verifique também a caixa de spam.",
      "sucesso"
    );
  } catch {
    exibirMensagem(
      "Erro de conexão. Tente novamente.",
      "erro"
    );
  } finally {
    botaoEsqueciSenha.disabled = false;
    botaoEntrar.disabled = false;
  }
});

// Verificar se já existe uma sessão
const { data: sessao, error: erroSessao } =
  await supabase.auth.getSession();

if (erroSessao) {
  console.error("Erro ao verificar sessão:", erroSessao);
}

if (sessao.session) {
  await verificarOficina(sessao.session.user);
}

// Realizar login
formLogin.addEventListener("submit", async (event) => {
  event.preventDefault();

  exibirMensagem("");

  const email = campoEmail.value.trim();
  const senha = campoSenha.value;

  if (!email || !campoEmail.checkValidity() || !senha) {
    exibirMensagem(
      "Informe seu e-mail e sua senha.",
      "erro"
    );

    return;
  }

  botaoEntrar.disabled = true;
  botaoEsqueciSenha.disabled = true;
  botaoEntrar.textContent = "Entrando...";

  try {
    const { data, error } =
      await supabase.auth.signInWithPassword({
        email,
        password: senha,
      });

    if (error) {
      exibirMensagem("E-mail ou senha inválidos.", "erro");
      return;
    }

    await verificarOficina(data.user);
  } catch {
    exibirMensagem(
      "Não foi possível conectar ao sistema.",
      "erro"
    );
  } finally {
    botaoEntrar.disabled = false;
    botaoEsqueciSenha.disabled = false;
    botaoEntrar.textContent = "Entrar";
  }
});