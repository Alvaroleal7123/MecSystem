import { supabase } from "./supabaseCliente.js";

// Elementos da página
const campoCliente = document.getElementById("clienteOrcamento");
const campoVeiculo = document.getElementById("veiculoOrcamento");

const nomeServico = document.getElementById("nomeServico");
const quantidadeServico = document.getElementById("quantidadeServico");
const valorServico = document.getElementById("valorServico");

const btnAdicionarServico = document.getElementById("btnAdicionarServico");
const btnAbrirServicos = document.getElementById("btnAbrirServicos");
const btnSalvarOrcamento = document.getElementById("btnSalvarOrcamento");

const areaAdicionarServico = document.getElementById("areaAdicionarServico");
const listaItens = document.getElementById("itensOrcamento");
const valorTotal = document.getElementById("valorTotal");
const mensagem = document.getElementById("mensagemOrcamento");

let oficinaId = null;
let itens = [];

// Formatar valores em reais
function formatarMoeda(valor) {
  return Number(valor).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

// Data atual no formato YYYY-MM-DD
function dataAtual() {
  const hoje = new Date();
  const ano = hoje.getFullYear();
  const mes = String(hoje.getMonth() + 1).padStart(2, "0");
  const dia = String(hoje.getDate()).padStart(2, "0");

  return `${ano}-${mes}-${dia}`;
}

// Data de validade: 7 dias após a criação
function calcularValidade() {
  const data = new Date();
  data.setDate(data.getDate() + 7);

  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, "0");
  const dia = String(data.getDate()).padStart(2, "0");

  return `${ano}-${mes}-${dia}`;
}

// Verificar usuário conectado
const {
  data: { user },
  error: erroLogin,
} = await supabase.auth.getUser();

if (erroLogin || !user) {
  window.location.href = "./login.html";
} else {
  await iniciarOrcamento(user);
}

// Inicializar página
async function iniciarOrcamento(user) {
  try {
    const { data: usuario, error } = await supabase
      .from("usuarios")
      .select("oficina_id")
      .eq("id", user.id)
      .single();

    if (error) throw error;

    oficinaId = usuario.oficina_id;

    await carregarClientes();
  } catch (error) {
    console.error("Erro ao iniciar orçamento:", error);
    mensagem.textContent = "Não foi possível carregar os dados da oficina.";
  }
}

// Carregar clientes
async function carregarClientes() {
  const { data, error } = await supabase
    .from("clientes")
    .select("id, nome, cpf_cnpj, celular")
    .eq("oficina_id", oficinaId)
    .order("nome");

  if (error) throw error;

  campoCliente.innerHTML = '<option value="">Selecione um cliente</option>';

  data.forEach((cliente) => {
    const opcao = document.createElement("option");
    opcao.value = cliente.id;
    opcao.textContent = cliente.nome;
    campoCliente.appendChild(opcao);
  });
}

// Carregar veículos do cliente selecionado
campoCliente.addEventListener("change", carregarVeiculos);

async function carregarVeiculos() {
  const clienteId = campoCliente.value;

  campoVeiculo.innerHTML = '<option value="">Carregando veículos...</option>';
  campoVeiculo.disabled = true;

  if (!clienteId) {
    campoVeiculo.innerHTML =
      '<option value="">Selecione primeiro o cliente</option>';
    return;
  }

  try {
    const { data, error } = await supabase
      .from("veiculos")
      .select("id, placa, marca, modelo, ano")
      .eq("oficina_id", oficinaId)
      .eq("cliente_id", clienteId);

    if (error) throw error;

    campoVeiculo.innerHTML = '<option value="">Selecione um veículo</option>';

    data.forEach((veiculo) => {
      const opcao = document.createElement("option");
      opcao.value = veiculo.id;
      opcao.textContent = `${veiculo.placa} - ${veiculo.marca} ${veiculo.modelo}`;
      campoVeiculo.appendChild(opcao);
    });

    campoVeiculo.disabled = false;

    if (data.length === 0) {
      campoVeiculo.innerHTML =
        '<option value="">Este cliente não possui veículos</option>';
    }
  } catch (error) {
    console.error("Erro ao carregar veículos:", error);
    campoVeiculo.innerHTML =
      '<option value="">Erro ao carregar veículos</option>';
  }
}

// Abrir e fechar área de serviços
btnAbrirServicos.addEventListener("click", () => {
  areaAdicionarServico.style.display =
    areaAdicionarServico.style.display === "none" ? "block" : "none";
});

// Adicionar serviço ou peça
btnAdicionarServico.addEventListener("click", () => {
  const descricao = nomeServico.value.trim();
  const quantidade = Number(quantidadeServico.value);
  const valorUnitario = Number(valorServico.value);

  if (!descricao) {
    alert("Digite a descrição do serviço ou peça.");
    return;
  }

  if (!Number.isFinite(quantidade) || quantidade <= 0) {
    alert("Informe uma quantidade válida.");
    return;
  }

  if (!Number.isFinite(valorUnitario) || valorUnitario < 0) {
    alert("Informe um valor unitário válido.");
    return;
  }

  const subtotal = quantidade * valorUnitario;

  itens.push({
    descricao,
    quantidade,
    valor_unitario: valorUnitario,
    subtotal,
  });

  nomeServico.value = "";
  quantidadeServico.value = "1";
  valorServico.value = "";

  atualizarLista();

  nomeServico.focus();
});

// Atualizar lista e total
function atualizarLista() {
  listaItens.innerHTML = "";

  if (itens.length === 0) {
    listaItens.innerHTML =
      '<p class="mensagem-vazia">Os serviços adicionados aparecerão aqui.</p>';
    valorTotal.textContent = formatarMoeda(0);
    return;
  }

  itens.forEach((item, indice) => {
    const cartao = document.createElement("div");
    cartao.className = "item-orcamento";

    const descricao = document.createElement("strong");
    descricao.textContent = item.descricao;

    const detalhes = document.createElement("p");
    detalhes.textContent = `${item.quantidade} x ${formatarMoeda(item.valor_unitario)}`;

    const subtotal = document.createElement("p");
    subtotal.textContent = `Subtotal: ${formatarMoeda(item.subtotal)}`;

    const botaoRemover = document.createElement("button");
    botaoRemover.type = "button";
    botaoRemover.textContent = "Remover";

    botaoRemover.addEventListener("click", () => {
      itens.splice(indice, 1);
      atualizarLista();
    });

    cartao.appendChild(descricao);
    cartao.appendChild(detalhes);
    cartao.appendChild(subtotal);
    cartao.appendChild(botaoRemover);

    listaItens.appendChild(cartao);
  });

  const total = itens.reduce((soma, item) => soma + item.subtotal, 0);

  valorTotal.textContent = formatarMoeda(total);
}

// Salvar orçamento
btnSalvarOrcamento.addEventListener("click", salvarOrcamento);

async function salvarOrcamento() {
  const clienteId = campoCliente.value;
  const veiculoId = campoVeiculo.value;

  mensagem.textContent = "";

  if (!clienteId) {
    mensagem.textContent = "Selecione um cliente.";
    return;
  }

  if (!veiculoId) {
    mensagem.textContent = "Selecione um veículo.";
    return;
  }

  if (itens.length === 0) {
    mensagem.textContent = "Adicione pelo menos um serviço ou peça.";
    return;
  }

  btnSalvarOrcamento.disabled = true;
  btnSalvarOrcamento.textContent = "Salvando...";

  try {
    // Calcular total
    const total = itens.reduce((soma, item) => soma + item.subtotal, 0);

    // Salvar orçamento
    const { data: orcamento, error: erroOrcamento } = await supabase
      .from("orcamentos")
      .insert({
        oficina_id: oficinaId,
        cliente_id: clienteId,
        veiculo_id: veiculoId,
        status: "pendente",
        data_orcamento: dataAtual(),
        validade: calcularValidade(),
        total: total,
      })
      .select("id, numero")
      .single();

    if (erroOrcamento) throw erroOrcamento;

    // Preparar itens do orçamento
    const itensParaSalvar = itens.map((item) => ({
      oficina_id: oficinaId,
      orcamento_id: orcamento.id,
      descricao: item.descricao,
      quantidade: item.quantidade,
      valor_unitario: item.valor_unitario,
      subtotal: item.subtotal,
    }));

    // Salvar itens
    const { error: erroItens } = await supabase
      .from("itens_orcamento")
      .insert(itensParaSalvar);

    if (erroItens) {
      console.error("Orçamento criado, mas houve erro nos itens:", erroItens);
      throw new Error(
        "O orçamento foi criado, mas não foi possível salvar seus itens. Avise antes de tentar novamente.",
      );
    }

    mensagem.textContent = `Orçamento nº ${orcamento.numero} salvo com sucesso!`;

    mensagem.className = "mensagem sucesso";

    // Limpar formulário
    itens = [];
    atualizarLista();

    campoCliente.value = "";
    campoVeiculo.innerHTML =
      '<option value="">Selecione primeiro o cliente</option>';
    campoVeiculo.disabled = true;
  } catch (error) {
    console.error("Erro ao salvar orçamento:", error);
    mensagem.textContent =
      error.message || "Não foi possível salvar o orçamento.";
    mensagem.className = "mensagem erro";
  } finally {
    btnSalvarOrcamento.disabled = false;
    btnSalvarOrcamento.textContent = "Salvar orçamento";
  }
}
