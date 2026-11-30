import { supabase } from "./supabaseCliente.js";

const listaOrcamentos = document.getElementById("listaOrcamentos");
const mensagem = document.getElementById("mensagemConsulta");

let oficinaId = null;

function formatarMoeda(valor) {
  return Number(valor || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function formatarData(data) {
  if (!data) return "-";

  const [ano, mes, dia] = data.split("-");
  return `${dia}/${mes}/${ano}`;
}

// Verificar usuário conectado
const {
  data: { user },
  error: erroLogin,
} = await supabase.auth.getUser();

if (erroLogin || !user) {
  window.location.href = "./login.html";
} else {
  await iniciar();
}

async function iniciar() {
  try {
    const { data: usuario, error } = await supabase
      .from("usuarios")
      .select("oficina_id")
      .eq("id", user.id)
      .single();

    if (error) throw error;

    oficinaId = usuario.oficina_id;

    await carregarOrcamentos();
  } catch (error) {
    console.error(error);
    mensagem.textContent = "Erro ao carregar os orçamentos.";
  }
}

// Buscar orçamentos
async function carregarOrcamentos() {
  listaOrcamentos.textContent = "Carregando...";

  const { data, error } = await supabase
    .from("orcamentos")
    .select(
      `
            id,
            numero,
            status,
            data_orcamento,
            validade,
            total,
            clientes (nome, celular),
            veiculos (placa, marca, modelo)
        `,
    )
    .eq("oficina_id", oficinaId)
    .order("numero", { ascending: false });

  if (error) throw error;

  listaOrcamentos.innerHTML = "";

  if (!data || data.length === 0) {
    listaOrcamentos.textContent = "Nenhum orçamento cadastrado.";
    return;
  }

  for (const orcamento of data) {
    const cartao = document.createElement("div");
    cartao.className = "card-orcamento";

    const titulo = document.createElement("h3");
    titulo.textContent = `Orçamento nº ${orcamento.numero}`;

    const cliente = document.createElement("p");
    cliente.textContent = `Cliente: ${orcamento.clientes?.nome || "Não informado"}`;

    const veiculo = document.createElement("p");
    veiculo.textContent = `Veículo: ${orcamento.veiculos?.placa || ""} - ${orcamento.veiculos?.marca || ""} ${orcamento.veiculos?.modelo || ""}`;

    const data = document.createElement("p");
    data.textContent = `Data: ${formatarData(orcamento.data_orcamento)}`;

    const total = document.createElement("p");
    total.textContent = `Total: ${formatarMoeda(orcamento.total)}`;

    const status = document.createElement("p");
    status.textContent = `Status: ${orcamento.status}`;

    const seletorStatus = document.createElement("select");

    ["pendente", "aprovado", "recusado"].forEach((opcao) => {
      const option = document.createElement("option");
      option.value = opcao;
      option.textContent = opcao.charAt(0).toUpperCase() + opcao.slice(1);

      if (orcamento.status === opcao) {
        option.selected = true;
      }

      seletorStatus.appendChild(option);
    });

    const btnStatus = document.createElement("button");
    btnStatus.type = "button";
    btnStatus.textContent = "Atualizar status";

    btnStatus.addEventListener("click", async () => {
      await atualizarStatus(orcamento.id, seletorStatus.value);
    });

    const btnDetalhes = document.createElement("button");
    btnDetalhes.type = "button";
    btnDetalhes.textContent = "Ver serviços";
    // Botão imprimir / PDF
    const btnImprimir = document.createElement("button");
    btnImprimir.type = "button";
    btnImprimir.textContent = "Imprimir / PDF";

    btnImprimir.addEventListener("click", () => {
      document.querySelectorAll(".card-orcamento").forEach((card) => {
        card.classList.remove("imprimindo");
      });

      cartao.classList.add("imprimindo");

      window.print();
    });

    // Botão WhatsApp
    const btnWhatsApp = document.createElement("button");
    btnWhatsApp.type = "button";
    btnWhatsApp.textContent = "Enviar pelo WhatsApp";

    btnWhatsApp.addEventListener("click", async () => {
      await enviarWhatsApp(orcamento);
    });
    const areaDetalhes = document.createElement("div");
    areaDetalhes.style.display = "none";

    btnDetalhes.addEventListener("click", async () => {
      if (areaDetalhes.style.display === "none") {
        await carregarItens(orcamento.id, areaDetalhes);
        areaDetalhes.style.display = "block";
        btnDetalhes.textContent = "Ocultar serviços";
      } else {
        areaDetalhes.style.display = "none";
        btnDetalhes.textContent = "Ver serviços";
      }
    });

    cartao.appendChild(titulo);
    cartao.appendChild(cliente);
    cartao.appendChild(veiculo);
    cartao.appendChild(data);
    cartao.appendChild(total);
    cartao.appendChild(status);
    cartao.appendChild(seletorStatus);
    cartao.appendChild(btnStatus);
    cartao.appendChild(btnDetalhes);
    cartao.appendChild(btnImprimir);
    cartao.appendChild(btnWhatsApp);
    cartao.appendChild(areaDetalhes);
    listaOrcamentos.appendChild(cartao);
  }
}

// Buscar serviços do orçamento
async function carregarItens(orcamentoId, area) {
  area.textContent = "Carregando serviços...";

  const { data, error } = await supabase
    .from("itens_orcamento")
    .select("descricao, quantidade, valor_unitario, subtotal")
    .eq("orcamento_id", orcamentoId)
    .eq("oficina_id", oficinaId);

  if (error) {
    console.error(error);
    area.textContent = "Erro ao carregar serviços.";
    return;
  }

  area.innerHTML = "";

  if (!data || data.length === 0) {
    area.textContent = "Nenhum serviço encontrado.";
    return;
  }

  data.forEach((item) => {
    const linha = document.createElement("p");

    linha.textContent = `${item.descricao} | ${item.quantidade} x ${formatarMoeda(item.valor_unitario)} = ${formatarMoeda(item.subtotal)}`;

    area.appendChild(linha);
  });
}

// Atualizar status
async function atualizarStatus(orcamentoId, novoStatus) {
  mensagem.textContent = "";

  const { error } = await supabase
    .from("orcamentos")
    .update({ status: novoStatus })
    .eq("id", orcamentoId)
    .eq("oficina_id", oficinaId);

  if (error) {
    console.error(error);
    mensagem.textContent = "Erro ao atualizar status.";
    return;
  }

  mensagem.textContent = "Status atualizado com sucesso!";
  await carregarOrcamentos();
}
async function enviarWhatsApp(orcamento) {
  const telefone = orcamento.clientes?.celular;

  if (!telefone) {
    alert("Este cliente não possui celular cadastrado.");
    return;
  }

  try {
    const { data: itens, error } = await supabase
      .from("itens_orcamento")
      .select("descricao, quantidade, valor_unitario, subtotal")
      .eq("orcamento_id", orcamento.id)
      .eq("oficina_id", oficinaId);

    if (error) throw error;

    const nomeCliente = orcamento.clientes?.nome || "Cliente";
    const veiculo = orcamento.veiculos
      ? `${orcamento.veiculos.marca} ${orcamento.veiculos.modelo} - ${orcamento.veiculos.placa}`
      : "Não informado";

    let mensagemWhatsApp =
      `Olá, ${nomeCliente}!\n\n` +
      `Segue o orçamento nº ${orcamento.numero}.\n\n` +
      `Veículo: ${veiculo}\n` +
      `Data: ${formatarData(orcamento.data_orcamento)}\n\n` +
      `SERVIÇOS E PEÇAS:\n`;

    itens.forEach((item) => {
      mensagemWhatsApp +=
        `\n- ${item.descricao}\n` +
        `  Quantidade: ${item.quantidade}\n` +
        `  Valor unitário: ${formatarMoeda(item.valor_unitario)}\n` +
        `  Subtotal: ${formatarMoeda(item.subtotal)}\n`;
    });

    mensagemWhatsApp +=
      `\nTOTAL: ${formatarMoeda(orcamento.total)}\n\n` +
      `Status: ${orcamento.status}\n\n` +
      `Agradecemos a preferência!`;

    const numero = telefone.replace(/\D/g, "");
    const numeroWhatsApp = numero.startsWith("55") ? numero : `55${numero}`;

    const url = `https://wa.me/${numeroWhatsApp}?text=${encodeURIComponent(mensagemWhatsApp)}`;

    window.open(url, "_blank");
  } catch (error) {
    console.error("Erro ao preparar WhatsApp:", error);
    alert("Não foi possível preparar a mensagem.");
  }
}
