import { supabase } from "./supabaseCliente.js";

const formLogin = document.getElementById("formLogin");
const campoEmail = document.getElementById("email");
const campoSenha = document.getElementById("senha");
const botaoMostrar = document.getElementById("mostrarSenha");
const botaoEntrar = document.getElementById("btnEntrar");
const mensagem = document.getElementById("mensagem");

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

    mensagem.textContent =
      "Não foi possível verificar seu cadastro. Tente novamente.";

    mensagem.className = "mensagem erro";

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

// Verificar se já existe uma sessão
const { data: sessao, error: erroSessao } = await supabase.auth.getSession();

if (erroSessao) {
  console.error("Erro ao verificar sessão:", erroSessao);
}

if (sessao.session) {
  await verificarOficina(sessao.session.user);
}

// Realizar login
formLogin.addEventListener("submit", async (event) => {
  event.preventDefault();

  mensagem.textContent = "";
  mensagem.className = "mensagem";

  botaoEntrar.disabled = true;
  botaoEntrar.textContent = "Entrando...";

  const email = campoEmail.value.trim();
  const senha = campoSenha.value;

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password: senha,
  });

  if (error) {
    mensagem.textContent = "E-mail ou senha inválidos.";
    mensagem.classList.add("erro");

    console.error("Erro no login:", error);

    botaoEntrar.disabled = false;
    botaoEntrar.textContent = "Entrar";

    return;
  }

  await verificarOficina(data.user);
});
