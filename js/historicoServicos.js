import { supabase } from "./supabaseCliente.js";

// Adicionar área de histórico dentro do cartão do veículo
export async function adicionarHistorico(
  container,
  cliente,
  veiculo,
  oficinaId,
) {
  const area = document.createElement("div");
  area.className = "area-historico";

  const titulo = document.createElement("h4");
  titulo.textContent = "Histórico de serviços";
  area.appendChild(titulo);

  const botaoAdicionar = document.createElement("button");
  botaoAdicionar.type = "button";
  botaoAdicionar.textContent = "+ Adicionar serviço";
  area.appendChild(botaoAdicionar);

  const formulario = document.createElement("form");
  formulario.className = "form-historico";
  formulario.style.display = "none";

  formulario.innerHTML = `
        <input
            type="text"
            id="descricaoServico"
            placeholder="Descrição do serviço"
            required
        >

        <input
            type="number"
            id="valorServico"
            placeholder="Valor do serviço (R$)"
            min="0"
            step="0.01"
        >

        <label>Data do serviço:</label>
        <input type="date" id="dataServico">

        <textarea
            id="observacoesServico"
            placeholder="Observações"
            rows="3"
        ></textarea>

        <p class="mensagem" id="mensagemHistorico"></p>

        <button type="submit" id="btnSalvarServico">
            Salvar serviço
        </button>
    `;

  area.appendChild(formulario);

  const listaHistorico = document.createElement("div");
  listaHistorico.className = "lista-historico";
  area.appendChild(listaHistorico);

  container.appendChild(area);

  // Mostrar ou esconder formulário
  botaoAdicionar.addEventListener("click", () => {
    formulario.style.display =
      formulario.style.display === "none" ? "flex" : "none";
  });

  // Carregar histórico do veículo
  async function carregarHistorico() {
    listaHistorico.innerHTML = "<p>Carregando histórico...</p>";

    const { data, error } = await supabase
      .from("historico_servicos")
      .select("id, descricao, valor, data_servico, observacoes")
      .eq("oficina_id", oficinaId)
      .eq("veiculo_id", veiculo.id)
      .order("data_servico", { ascending: false });

    if (error) {
      console.error("Erro ao carregar histórico:", error);
      listaHistorico.textContent = "Não foi possível carregar o histórico.";
      return;
    }

    listaHistorico.innerHTML = "";

    if (!data || data.length === 0) {
      listaHistorico.textContent =
        "Nenhum serviço registrado para este veículo.";
      return;
    }

    data.forEach((servico) => {
      const cartao = document.createElement("div");
      cartao.className = "servico-historico";

      const descricao = document.createElement("strong");
      descricao.textContent = servico.descricao;
      cartao.appendChild(descricao);

      const dataServico = document.createElement("p");

      if (servico.data_servico) {
        const partes = servico.data_servico.split("-");
        dataServico.textContent = `Data: ${partes[2]}/${partes[1]}/${partes[0]}`;
      } else {
        dataServico.textContent = "Data não informada";
      }

      cartao.appendChild(dataServico);

      const valor = document.createElement("p");
      valor.textContent =
        servico.valor !== null
          ? `Valor: ${Number(servico.valor).toLocaleString("pt-BR", {
              style: "currency",
              currency: "BRL",
            })}`
          : "Valor não informado";

      cartao.appendChild(valor);

      if (servico.observacoes) {
        const observacoes = document.createElement("p");
        observacoes.textContent = `Observações: ${servico.observacoes}`;
        cartao.appendChild(observacoes);
      }

      listaHistorico.appendChild(cartao);
    });
  }

  // Salvar novo serviço
  formulario.addEventListener("submit", async (event) => {
    event.preventDefault();

    const descricao = formulario
      .querySelector("#descricaoServico")
      .value.trim();
    const valorTexto = formulario.querySelector("#valorServico").value;
    const data = formulario.querySelector("#dataServico").value;
    const observacoes = formulario
      .querySelector("#observacoesServico")
      .value.trim();

    const botaoSalvar = formulario.querySelector("#btnSalvarServico");
    const mensagem = formulario.querySelector("#mensagemHistorico");

    mensagem.textContent = "";
    botaoSalvar.disabled = true;
    botaoSalvar.textContent = "Salvando...";

    try {
      const { error } = await supabase.from("historico_servicos").insert({
        oficina_id: oficinaId,
        cliente_id: cliente.id,
        veiculo_id: veiculo.id,
        descricao: descricao,
        valor: valorTexto !== "" ? Number(valorTexto) : null,
        data_servico: data || null,
        observacoes: observacoes || null,
      });

      if (error) throw error;

      mensagem.textContent = "Serviço registrado com sucesso!";
      mensagem.className = "mensagem sucesso";

      formulario.reset();

      await carregarHistorico();

      formulario.style.display = "none";
    } catch (error) {
      console.error("Erro ao salvar serviço:", error);

      mensagem.textContent =
        error.message || "Não foi possível salvar o serviço.";

      mensagem.className = "mensagem erro";
    } finally {
      botaoSalvar.disabled = false;
      botaoSalvar.textContent = "Salvar serviço";
    }
  });

  await carregarHistorico();
}
