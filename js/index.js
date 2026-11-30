import { supabase } from "./supabaseCliente.js";

// Elementos da página
const nomeOficinaElemento = document.getElementById("nomeOficina");
const nomeUsuarioElemento = document.getElementById("nomeUsuario");

// Verificar usuário autenticado
const {
  data: { user },
  error: erroLogin,
} = await supabase.auth.getUser();

if (erroLogin || !user) {
  window.location.href = "./login.html";
}

// Buscar dados do usuário e sua oficina
async function carregarDadosOficina() {
  try {
    // Buscar perfil do usuário
    const { data: usuario, error: erroUsuario } = await supabase
      .from("usuarios")
      .select("nome, oficina_id")
      .eq("id", user.id)
      .single();

    if (erroUsuario) {
      throw erroUsuario;
    }

    if (!usuario || !usuario.oficina_id) {
      window.location.href = "./cadastro-oficina.html";
      return;
    }

    // Buscar dados da oficina
    const { data: oficina, error: erroOficina } = await supabase
      .from("oficinas")
      .select("nome")
      .eq("id", usuario.oficina_id)
      .single();

    if (erroOficina) {
      throw erroOficina;
    }

    // Mostrar informações na página
    nomeOficinaElemento.textContent = oficina.nome;
    nomeUsuarioElemento.textContent = `Usuário: ${usuario.nome}`;

    console.log("MecSystem: dados carregados com sucesso!");
  } catch (error) {
    console.error("Erro ao carregar dados da oficina:", error);

    nomeOficinaElemento.textContent = "Erro ao carregar oficina";
  }
}

// Executar carregamento
if (user) {
  await carregarDadosOficina();
}
