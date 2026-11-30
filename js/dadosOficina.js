import { supabase } from "./supabaseCliente.js";

async function carregarDadosOficina() {
  const elementosNome = document.querySelectorAll(
    ".nome-oficina, #nomeOficina",
  );

  const elementoUsuario = document.getElementById("nomeUsuario");

  try {
    const {
      data: { user },
      error: erroLogin,
    } = await supabase.auth.getUser();

    if (erroLogin || !user) {
      window.location.href = "./login.html";
      return;
    }

    const { data: usuario, error: erroUsuario } = await supabase
      .from("usuarios")
      .select("nome, oficina_id")
      .eq("id", user.id)
      .single();

    if (erroUsuario) throw erroUsuario;

    if (!usuario || !usuario.oficina_id) {
      window.location.href = "./cadastro-oficina.html";
      return;
    }

    const { data: oficina, error: erroOficina } = await supabase
      .from("oficinas")
      .select("nome")
      .eq("id", usuario.oficina_id)
      .single();

    if (erroOficina) throw erroOficina;

    elementosNome.forEach((elemento) => {
      elemento.textContent = oficina.nome;
    });

    if (elementoUsuario) {
      elementoUsuario.textContent = `Usuário: ${usuario.nome}`;
    }
  } catch (error) {
    console.error("Erro ao carregar dados da oficina:", error);

    elementosNome.forEach((elemento) => {
      elemento.textContent = "Erro ao carregar oficina";
    });
  }
}

carregarDadosOficina();
