import { supabase } from "./supabaseCliente.js";

// Elementos da página
const nomeOficinaElemento = document.getElementById("nomeOficina");
const nomeUsuarioElemento = document.getElementById("nomeUsuario");

// Carregar dados do usuário e da oficina
async function carregarDadosOficina() {
  try {
    // Verificar usuário autenticado
    const {
      data: { user },
      error: erroLogin,
    } = await supabase.auth.getUser();

    // Se não estiver autenticado, voltar ao login
    if (erroLogin || !user) {
      window.location.replace("./login.html");
      return;
    }

    // Buscar perfil do usuário
    const { data: usuario, error: erroUsuario } = await supabase
      .from("usuarios")
      .select("nome, oficina_id")
      .eq("id", user.id)
      .maybeSingle();

    if (erroUsuario) {
      throw erroUsuario;
    }

    // Se não possuir oficina, concluir cadastro
    if (!usuario || !usuario.oficina_id) {
      window.location.replace("./cadastro-oficina.html");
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

    // Mostrar nome da oficina
    if (nomeOficinaElemento) {
      nomeOficinaElemento.textContent = oficina.nome;
    }

    // Mostrar nome do usuário
    if (nomeUsuarioElemento) {
      nomeUsuarioElemento.textContent = `Usuário: ${usuario.nome}`;
    }

    console.log("MecSystem: dados carregados com sucesso!");
  } catch (error) {
    console.error("Erro ao carregar dados da oficina:", error);

    if (nomeOficinaElemento) {
      nomeOficinaElemento.textContent = "Erro ao carregar oficina";
    }
  }
}

// Executar carregamento
await carregarDadosOficina();
