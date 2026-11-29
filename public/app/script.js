const redirectByRole = () => {
  const role = sessionStorage.getItem("CARGO");

  if (role == 1) return;

  window.location.href = "./noc/";
};

// ---------- Textos dos botões de informação ----------

const infoGraficos = {
  totalDistribuicaoComponentes: {
    titulo: "Total de Alertas e Distribuição nos Componentes",
    texto: "Consolida o total de alertas do mês frente à meta operacional (menos que o total de alertas do mês anterior) e mostra a proporção por componente (CPU, RAM, Disco, Download e Upload). Use este painel para avaliar rapidamente a saúde geral do ambiente no mês e identificar qual recurso de hardware ou rede concentra mais gargalos, priorizando manutenções ou upgrades preventivos."
  },
  comparacaoUltimoMes: {
    titulo: "Comparação da Quantidade de Alertas com o Último Mês",
    texto: "Compara o volume diário de alertas do mês atual (laranja) com o mês anterior (azul), do dia 1 ao 31. Use esta visão para acompanhar a evolução da estabilidade da infraestrutura ao longo dos dias, identificar picos atípicos em datas específicas e validar se as ações corretivas aplicadas reduziram as ocorrências em relação ao ciclo passado."
  },
  distribuicaoNosMeses: {
    titulo: "Distribuição dos Alertas nos Meses",
    texto: "Exibe o histórico dos últimos 4 meses segmentado pela gravidade dos alertas: abaixo do limite mínimo, próximo ao limite máximo e acima do limite máximo. Use este histórico para analisar tendências de utilização ao longo do trimestre, distinguir alertas preventivos de sobrecargas críticas reais e clicar em qualquer faixa para investigar os componentes afetados naquele período."
  },
  distribuicaoPorCategoria: {
    titulo: "Distribuição dos Alertas por Categoria",
    texto: "Detalha quais componentes (CPU, RAM, Disco, Download ou Upload) geraram os alertas dentro do mês e da gravidade selecionados no gráfico ao lado. Use este detalhamento para isolar a causa raiz de um aumento de alertas em um mês específico e direcionar ajustes técnicos exatamente para o recurso que está sofrendo maior pressão."
  }
};

// ---------- Controle do Modal de Informações ----------

const modal = document.getElementById("modal-info");
const modalTitulo = document.getElementById("modal-info-titulo");
const modalTexto = document.getElementById("modal-info-texto");
const btnFechar = document.getElementById("fechar-modal-info");

document.querySelectorAll(".btn-info").forEach((botao) => {
  botao.addEventListener("click", () => {
    const chave = botao.getAttribute("data-info");
    const info = infoGraficos[chave];

    if (info) {
      modalTitulo.textContent = info.titulo;
      modalTexto.textContent = info.texto;
      modal.classList.add("ativo");
    }
  });
});

btnFechar.addEventListener("click", () => {
  modal.classList.remove("ativo");
});

modal.addEventListener("click", (e) => {
  if (e.target === modal) {
    modal.classList.remove("ativo");
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && modal.classList.contains("ativo")) {
    modal.classList.remove("ativo");
  }
});

// ---------- Configurações dos Gráficos ----------

const COMPONENTES = ['CPU', 'RAM', 'Disco', 'Download', 'Upload'];
const CORES_COMPONENTES = ['#0e87a5', '#1e5aa8', '#ed7d31', '#ff9233', '#eb1e4b'];
const MESES = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
];

const TIPOS_ALERTA = ['abaixoMinimo', 'proximoMaximo', 'acimaMaximo'];
const CORES_BARRAS = ['#0e87a5', '#ff9233', '#eb1e4b'];

let selecionado = null;

function estaSelecionado(ctx) {
  return selecionado
    && selecionado.posicao === ctx.dataIndex
    && selecionado.tipo === TIPOS_ALERTA[ctx.datasetIndex];
}

function corDaBarra(ctx) {
  const cor = CORES_BARRAS[ctx.datasetIndex];
  if (!selecionado) return cor;
  return estaSelecionado(ctx) ? cor : cor + '66';
}

function bordaDaBarra(ctx) {
  return estaSelecionado(ctx) ? '#0f172a' : '#f8fafc';
}

function larguraDaBorda(ctx) {
  return Number(ctx.raw) > 0 ? 3 : 0;
}

const opcoesNumeros = {
  color: '#fff',
  textStrokeColor: '#000',
  textStrokeWidth: 2,
  font: { weight: 'bold', size: 20 },
  display: (ctx) => ctx.dataset.data[ctx.dataIndex] > 0
};

const graficoPizza = new Chart(document.getElementById('graficoPizza'), {
  type: 'pie',
  plugins: [ChartDataLabels],
  data: {
    labels: COMPONENTES,
    datasets: [{
      data: [0, 0, 0, 0, 0],
      backgroundColor: CORES_COMPONENTES
    }]
  },
  options: {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'right' },
      datalabels: opcoesNumeros
    }
  }
});

const graficoRosca = new Chart(document.getElementById('graficoRosca'), {
  type: 'doughnut',
  plugins: [ChartDataLabels],
  data: {
    labels: COMPONENTES,
    datasets: [{
      data: [0, 0, 0, 0, 0],
      backgroundColor: CORES_COMPONENTES
    }]
  },
  options: {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'right' },
      datalabels: opcoesNumeros
    }
  }
});

const graficoBarras = new Chart(document.getElementById('stackedBarChart'), {
  type: 'bar',
  data: {
    labels: [],
    datasets: [
      { label: 'Abaixo do limite mínimo', data: [] },
      { label: 'Próximo ao limite máximo', data: [] },
      { label: 'Acima do limite máximo', data: [] }
    ].map(serie => ({
      ...serie,
      backgroundColor: corDaBarra,
      borderColor: bordaDaBarra,
      borderWidth: larguraDaBorda,
      borderSkipped: false,
      hoverBorderColor: '#0f172a'
    }))
  },
  options: {
    responsive: true,
    maintainAspectRatio: false,
    onHover: (evento, elementos) => {
      evento.native.target.style.cursor = elementos.length ? 'pointer' : 'default';
    },
    onClick: (evento, elementos) => {
      if (!elementos.length) return;
      const { datasetIndex, index } = elementos[0];
      const tipo = TIPOS_ALERTA[datasetIndex];

      if (selecionado && selecionado.posicao === index && selecionado.tipo === tipo) {
        selecionado = null;
        document.getElementById('tituloRosca').textContent =
          'Distribuição dos alertas por categoria (clique em uma barra)';

        graficoRosca.data.datasets[0].data = [0, 0, 0, 0, 0];
        graficoRosca.update('none');
        graficoBarras.update('none');
        buscarDados();
        return;
      }

      const mes = graficoBarras.data.labels[index];
      const nomeTipo = graficoBarras.data.datasets[datasetIndex].label;

      selecionado = { posicao: index, tipo, texto: `${mes} - ${nomeTipo}` };
      graficoBarras.update('none');
      document.getElementById('tituloRosca').textContent =
        `Distribuição dos alertas por categoria (${selecionado.texto})`;
      buscarDados();
    },
    plugins: { legend: { position: 'bottom' } },
    scales: {
      x: { stacked: true },
      y: { stacked: true, beginAtZero: true, ticks: { precision: 0 } }
    }
  }
});

const graficoLinhas = new Chart(document.getElementById('stackedLineChart'), {
  type: 'line',
  data: {
    labels: [],
    datasets: [
      {
        label: 'Mês atual',
        data: [],
        borderColor: '#ed7d31',
        backgroundColor: '#ed7d31'
      },
      {
        label: 'Mês anterior',
        data: [],
        borderColor: '#1e5aa8',
        backgroundColor: '#1e5aa8'
      }
    ]
  },
  options: {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { position: 'bottom' } },
    scales: { y: { beginAtZero: true, ticks: { precision: 0 } } }
  }
});

// ---------- Buscar pdf no S3 -------------

async function buscarPdfVoltix() {
  try {
    const resposta = await fetch("/manager/relatorio-pdf", {
      credentials: "include",
      cache: "no-store"
    });

    if (resposta.status === 403) return limparSessao();
    if (resposta.status === 404) {
      alert("Nenhum relatório PDF encontrado para esta empresa.");
      return;
    }
    if (!resposta.ok) throw new Error("Erro HTTP: " + resposta.status);

    const disposition = resposta.headers.get("Content-Disposition");
    let nomeArquivo = "relatorio-alertas.pdf";
    if (disposition && disposition.includes("filename=")) {
      nomeArquivo = disposition.split("filename=")[1].replace(/"/g, "").trim();
    }

    const blob = await resposta.blob();
    const url = window.URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = nomeArquivo;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  } catch (erro) {
    console.error("Erro ao baixar PDF:", erro);
    alert("Não foi possível baixar o relatório PDF.");
  }
}

// ---------- Atualização com os dados da API ----------

let metaPreenchida = false;
function informarMeta(dados) {
  if (metaPreenchida) return;

  const total = dados.comparacaoMeses.mesAnterior
    .reduce((soma, valor) => soma + Number(valor), 0);

  const Meta = document.getElementById('meta');
  Meta.textContent = `Meta: menos de ${total} alertas`;
  if (dados.totalAlertas > total) {
    Meta.classList.add('meta-estrapolada');
  }
  metaPreenchida = true;
}

function organizarPorNome(lista, campo) {
  return COMPONENTES.map(nome => {
    const item = lista.find(l => l[campo] === nome);
    return item ? Number(item.total) : 0;
  });
}

function atualizarGraficos(dados) {
  document.getElementById('alertasAcionaveis').textContent = dados.totalAlertas;

  graficoPizza.data.datasets[0].data = organizarPorNome(dados.porComponente, 'componente');
  graficoRosca.data.datasets[0].data = organizarPorNome(dados.porCategoria, 'categoria');

  const meses = dados.distribuicaoMeses;
  graficoBarras.data.labels = meses.meses;
  graficoBarras.data.datasets[0].data = meses.abaixoMinimo;
  graficoBarras.data.datasets[1].data = meses.proximoMaximo;
  graficoBarras.data.datasets[2].data = meses.acimaMaximo;

  const mesAtual = dados.comparacaoMeses.mesAtual.map(Number);
  let ultimoDia = -1;
  mesAtual.forEach((valor, i) => { if (valor > 0) ultimoDia = i; });

  const numeroMes = new Date().getMonth();
  graficoLinhas.data.labels = mesAtual.map((_, i) => String(i + 1));
  graficoLinhas.data.datasets[0].label = MESES[numeroMes];
  graficoLinhas.data.datasets[0].data = mesAtual.map((valor, i) => (i <= ultimoDia ? valor : null));
  graficoLinhas.data.datasets[1].label = MESES[(numeroMes + 11) % 12];
  graficoLinhas.data.datasets[1].data = dados.comparacaoMeses.mesAnterior.map(Number);

  [graficoPizza, graficoRosca, graficoBarras, graficoLinhas].forEach(g => g.update('none'));
  informarMeta(dados);
}

async function buscarDados() {
  try {
    let caminho = '/manager/dashboard';
    if (selecionado) {
      caminho += `?posicao=${selecionado.posicao}&tipo=${selecionado.tipo}`;
    }

    const resposta = await fetch(caminho, { credentials: 'include', cache: 'no-store' });
    if (resposta.status === 403) return limparSessao();
    atualizarGraficos(await resposta.json());
  } catch (erro) {
    console.error(erro);
  }
}

buscarDados();
setInterval(buscarDados, 5000);