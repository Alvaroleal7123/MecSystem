import { supabase } from "./supabaseCliente.js";
import { adicionarHistorico } from "./historicoServicos.js";

const campoBusca = document.getElementById("campoBusca");
const botaoBuscar = document.getElementById("btnBuscar");
const resultadoBusca = document.getElementById("resultadoBusca");

let oficinaId = null;

// Verificar usuário conectado
const {
  data: { user },
  error: erroLogin,
} = await supabase.auth.getUser();

if (erroLogin || !user) {
  window.location.href = "./login.html";
} else {
  await carregarOficina();
}

// Identificar a oficina do usuário
async function carregarOficina() {
  const { data: usuario, error } = await supabase
    .from("usuarios")
    .select("oficina_id")
    .eq("id", user.id)
    .single();

  if (error || !usuario) {
    console.error("Erro ao identificar oficina:", error);
    resultadoBusca.textContent = "Não foi possível identificar sua oficina.";
    return;
  }

  oficinaId = usuario.oficina_id;
}

// Realizar pesquisa
botaoBuscar.addEventListener("click", buscarRegistros);

campoBusca.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    buscarRegistros();
  }
});

async function buscarRegistros() {
  const termo = campoBusca.value.trim();

  if (!termo) {
    resultadoBusca.textContent =
      "Digite o nome, CPF/CNPJ ou placa para pesquisar.";
    return;
  }

  if (!oficinaId) {
    resultadoBusca.textContent =
      "Não foi possível carregar os dados da oficina.";
    return;
  }

  botaoBuscar.disabled = true;
  botaoBuscar.textContent = "Buscando...";

  resultadoBusca.innerHTML = "<p>Pesquisando...</p>";

  try {
    // Buscar clientes pelo nome
    const { data: clientesNome, error: erroNome } = await supabase
      .from("clientes")
      .select("id, nome, cpf_cnpj, celular, email")
      .eq("oficina_id", oficinaId)
      .ilike("nome", `%${termo}%`);

    if (erroNome) throw erroNome;

    // Buscar clientes pelo CPF/CNPJ
    const documento = termo.replace(/\D/g, "");

    let clientesDocumento = [];

    if (documento.length > 0) {
      const { data, error: erroDocumento } = await supabase
        .from("clientes")
        .select("id, nome, cpf_cnpj, celular, email")
        .eq("oficina_id", oficinaId)
        .ilike("cpf_cnpj", `%${documento}%`);

      if (erroDocumento) throw erroDocumento;

      clientesDocumento = data || [];
    }

    // Buscar veículos pela placa
    const placaBusca = termo.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();

    const { data: todosVeiculos, error: erroPlaca } = await supabase
      .from("veiculos")
      .select("id, cliente_id, placa, marca, modelo, ano, cor")
      .eq("oficina_id", oficinaId);

    if (erroPlaca) throw erroPlaca;

    const veiculosPlaca = (todosVeiculos || []).filter((veiculo) => {
      const placaCadastrada = veiculo.placa
        .replace(/[^a-zA-Z0-9]/g, "")
        .toUpperCase();

      return placaCadastrada.includes(placaBusca);
    });

    // Juntar clientes encontrados sem repetir
    let clientesEncontrados = [
      ...(clientesNome || []),
      ...(clientesDocumento || []),
    ];

    // Eliminar clientes repetidos
    const clientesUnicos = new Map();

    clientesEncontrados.forEach((cliente) => {
      clientesUnicos.set(cliente.id, cliente);
    });

    clientesEncontrados = [...clientesUnicos.values()];

    // Se encontrou pela placa, considerar somente os donos das placas
    if (veiculosPlaca.length > 0) {
      const idsClientesPlaca = [
        ...new Set(veiculosPlaca.map((veiculo) => veiculo.cliente_id)),
      ];

      const { data: clientesPlaca, error: erroClientesPlaca } = await supabase
        .from("clientes")
        .select("id, nome, cpf_cnpj, celular, email")
        .eq("oficina_id", oficinaId)
        .in("id", idsClientesPlaca);

      if (erroClientesPlaca) throw erroClientesPlaca;

      clientesEncontrados = clientesPlaca || [];
    }
    // Incluir clientes encontrados pela placa
    const idsVeiculos = (veiculosPlaca || []).map(
      (veiculo) => veiculo.cliente_id,
    );

    const idsClientes = [
      ...new Set([...clientesUnicos.keys(), ...idsVeiculos]),
    ];

    // Verificar se encontrou algum cliente
    if (idsClientes.length === 0) {
      resultadoBusca.innerHTML = "<p>Nenhum cliente ou veículo encontrado.</p>";
      return;
    }

    // Buscar dados dos clientes
    const { data: clientesVinculados, error: erroClientes } = await supabase
      .from("clientes")
      .select("id, nome, cpf_cnpj, celular, email")
      .eq("oficina_id", oficinaId)
      .in("id", idsClientes);

    if (erroClientes) throw erroClientes;

    // Buscar veículos dos clientes encontrados
    const { data: veiculos, error: erroVeiculos } = await supabase
      .from("veiculos")
      .select("id, cliente_id, placa, marca, modelo, ano, cor")
      .eq("oficina_id", oficinaId)
      .in("cliente_id", idsClientes);

    if (erroVeiculos) throw erroVeiculos;

    // Limpar resultados anteriores
    resultadoBusca.innerHTML = "";

    const titulo = document.createElement("h3");
    titulo.textContent = `Resultado da busca: ${clientesVinculados.length} cliente(s)`;

    resultadoBusca.appendChild(titulo);

    // Mostrar cada cliente e seus veículos
    for (const cliente of clientesVinculados) {
      const bloco = document.createElement("div");
      bloco.className = "resultado-cliente";

      const nome = document.createElement("h3");
      nome.textContent = cliente.nome;
      bloco.appendChild(nome);

      const celular = document.createElement("p");
      celular.textContent = `Celular: ${cliente.celular || "Não informado"}`;
      bloco.appendChild(celular);

      const documentoCliente = document.createElement("p");
      documentoCliente.textContent = `CPF/CNPJ: ${cliente.cpf_cnpj || "Não informado"}`;
      bloco.appendChild(documentoCliente);

      const email = document.createElement("p");
      email.textContent = `E-mail: ${cliente.email || "Não informado"}`;
      bloco.appendChild(email);

      const tituloVeiculos = document.createElement("h4");
      tituloVeiculos.textContent = "Veículos cadastrados";
      bloco.appendChild(tituloVeiculos);

      const veiculosCliente = veiculos.filter(
        (veiculo) => veiculo.cliente_id === cliente.id,
      );

      if (veiculosCliente.length === 0) {
        const semVeiculos = document.createElement("p");
        semVeiculos.textContent =
          "Este cliente ainda não possui veículos cadastrados.";

        bloco.appendChild(semVeiculos);
      }

      // Mostrar veículos e adicionar histórico
      for (const veiculo of veiculosCliente) {
        const item = document.createElement("div");
        item.className = "veiculo-item";

        const dados = document.createElement("p");
        dados.textContent = `${veiculo.placa} - ${veiculo.marca} ${veiculo.modelo}`;

        item.appendChild(dados);

        const detalhes = document.createElement("p");
        detalhes.textContent = `Ano: ${veiculo.ano || "Não informado"} | Cor: ${veiculo.cor || "Não informada"}`;

        item.appendChild(detalhes);

        // Adicionar o cartão do veículo ao cliente
        bloco.appendChild(item);

        // Adicionar histórico de serviços dentro do veículo
        await adicionarHistorico(item, cliente, veiculo, oficinaId);
      }

      resultadoBusca.appendChild(bloco);
    }
  } catch (error) {
    console.error("Erro na busca:", error);

    resultadoBusca.textContent =
      "Ocorreu um erro ao pesquisar. Confira o console para mais detalhes.";
  } finally {
    botaoBuscar.disabled = false;
    botaoBuscar.textContent = "Buscar";
  }
}
