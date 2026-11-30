import { supabase } from "./supabaseCliente.js";

const formulario = document.getElementById("formCadastroVeiculo");

const campoCliente = document.getElementById("clienteVeiculo");
const campoPlaca = document.getElementById("placaVeiculo");
const campoMarca = document.getElementById("marcaVeiculo");
const campoModelo = document.getElementById("modeloVeiculo");
const campoAno = document.getElementById("anoVeiculo");
const campoCor = document.getElementById("corVeiculo");

const mensagem = document.getElementById("mensagemVeiculo");
const botao = document.getElementById("btnCadastrarVeiculo");

let oficinaId = null;

// Verificar usuário autenticado
const {
  data: { user },
  error: erroLogin,
} = await supabase.auth.getUser();

if (erroLogin || !user) {
  window.location.href = "./login.html";
} else {
  await carregarClientes();
}

// Buscar oficina e clientes
async function carregarClientes() {
  try {
    const { data: usuario, error: erroUsuario } = await supabase
      .from("usuarios")
      .select("oficina_id")
      .eq("id", user.id)
      .single();

    if (erroUsuario) throw erroUsuario;

    oficinaId = usuario.oficina_id;

    const { data: clientes, error: erroClientes } = await supabase
      .from("clientes")
      .select("id, nome")
      .eq("oficina_id", oficinaId)
      .order("nome");

    if (erroClientes) throw erroClientes;

    campoCliente.innerHTML = '<option value="">Selecione o cliente</option>';

    clientes.forEach((cliente) => {
      const opcao = document.createElement("option");

      opcao.value = cliente.id;
      opcao.textContent = cliente.nome;

      campoCliente.appendChild(opcao);
    });

    if (clientes.length === 0) {
      mensagem.textContent =
        "Cadastre um cliente antes de cadastrar um veículo.";

      mensagem.classList.add("erro");
    }
  } catch (error) {
    console.error("Erro ao carregar clientes:", error);

    mensagem.textContent = "Não foi possível carregar os clientes.";

    mensagem.classList.add("erro");
  }
}

// Cadastrar veículo
formulario.addEventListener("submit", async (event) => {
  event.preventDefault();

  mensagem.textContent = "";
  mensagem.className = "mensagem";

  botao.disabled = true;
  botao.textContent = "Cadastrando...";

  try {
    const ano = campoAno.value.trim();

    const { error } = await supabase.from("veiculos").insert({
      oficina_id: oficinaId,
      cliente_id: campoCliente.value,
      placa: campoPlaca.value.trim().toUpperCase(),
      marca: campoMarca.value.trim(),
      modelo: campoModelo.value.trim(),
      ano: ano ? Number(ano) : null,
      cor: campoCor.value.trim() || null,
    });

    if (error) throw error;

    mensagem.textContent = "Veículo cadastrado com sucesso!";

    mensagem.classList.add("sucesso");

    formulario.reset();
  } catch (error) {
    console.error("Erro ao cadastrar veículo:", error);

    mensagem.textContent =
      error.message || "Não foi possível cadastrar o veículo.";

    mensagem.classList.add("erro");
  } finally {
    botao.disabled = false;
    botao.textContent = "Cadastrar Veículo";
  }
});
