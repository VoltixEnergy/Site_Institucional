// ============================================================================
// DASH NOC ESPECÍFICA
//
// De onde vem cada coisa:
//   - gráfico principal e KPIs ......... JSON do Gold (S3): noc/<id_da_empresa>.json  (gerado pela ETL etls2g.py)
//   - botões de componente ............. métricas cadastradas da instância (banco, via API)
//   - barras, rosca e "alertas hoje" ... alertas gravados no banco (via API)
//
// Qual servidor mostrar: ?instancia=<id da instância> na URL. Sem o parâmetro, usa a primeira da empresa.
// ============================================================================

const idEmpresa = sessionStorage.getItem("ID_EMPRESA");

// ---- Configuração do Gold (S3) --------------------------------------------
const BUCKET_GOLD = "voltix-s3-bucket-gold"; // <- confira se é este o nome do seu bucket Gold
const ARQUIVO_NOC = `noc/${idEmpresa}.json`;
const ATUALIZAR_A_CADA_MS = 60 * 1000; // recarrega o JSON do Gold de tempos em tempos
const MINUTOS_SEM_DADOS = 15;          // última leitura mais velha que isso = servidor sem dados recentes
const ULTIMOS_REGISTROS = 10; 

// Cada botão da tela: nome da métrica (= especificacao.nome no banco e chave no JSON do Gold)
const COMPONENTES = {
    cpu:         { metrica: "cpu_use_percent",    botao: "cpuButton",         texto: "CPU",           icone: "ph-cpu"},
    ram:         { metrica: "ram_use_percent",    botao: "ramButton",         texto: "RAM",           icone: "ph-memory"},
    disk:        { metrica: "disk_use_percent",   botao: "diskButton",        texto: "DISCO",         icone: "ph-disc"},
    upload:      { metrica: "network_sent",       botao: "uploadButton",      texto: "UPLOAD",        icone: "ph-cell-signal-full"},
    download:    { metrica: "network_received",   botao: "downloadButton",    texto: "DOWNLOAD",      icone: "ph-wifi-high"},
    lostPackges: { metrica: "package_drop_total", botao: "lostPackgesButton", texto: "LOST PACKGES",  icone: "ph-wifi-x"},
};

const STATUS = {
    critical: { texto: "CRÍTICO",  classe: "status-critical" },
    warning:  { texto: "ATENÇÃO",  classe: "status-warning" },
    low:      { texto: "BAIXO",    classe: "status-low" },
    normal:   { texto: "NORMAL",   classe: "status-normal" },
    unknown:  { texto: "SEM DADOS", classe: "status-unknown" },
    offline:  { texto: "SEM DADOS RECENTES", classe: "status-unknown" },
};

var atualComponent = "cpu";
// window.location.href = `../dashNocEspeific/index.html?instancia=${servidor.id}`;
var instancia = null;        // { id, endereco_mac }
var macDaInstancia = null;   // E0:D5:5D:AA:58:E3
var metricasDoBanco = [];    // métricas cadastradas da instância
var noc = null;              // JSON do Gold (chave "noc")

const graficos = { line: null, lineComponent: null, bar: null, doughnut: null };

// ============================================================================
// INÍCIO
// ============================================================================
async function iniciar() {
    try {
        instancia = await descobrirInstancia();
        if (!instancia) {
            mostrarSemDados("Nenhum servidor encontrado para esta empresa.");
            return;
        }
        macDaInstancia = formatarMac(instancia.endereco_mac);
        document.getElementById("serverName").innerHTML = macDaInstancia;

        metricasDoBanco = (await buscarMetricasPeloInstanciaId(instancia.id)) || [];
        const disponiveis = await buttons();

        if (disponiveis.length === 0) {
            mostrarSemDados("Este servidor não tem métricas cadastradas.");
            return;
        }

        noc = await carregarNoc();

        // Mantém o componente atual se ele existir nesse servidor; senão, o primeiro botão disponível
        selectButton(disponiveis.includes(atualComponent) ? atualComponent : disponiveis[0]);
        alertas();
        setInterval(atualizarDados, ATUALIZAR_A_CADA_MS);
    } catch (erro) {
        console.error("Erro ao iniciar a dashboard:", erro);
        mostrarSemDados("Não foi possível carregar a dashboard.");
    }
}

async function descobrirInstancia() {
    // const idDaUrl = new URLSearchParams(window.location.search).get("instancia");

    let idDaUrl = window.location.href
    idDaUrl = idDaUrl.split("?intancia=")[1]
    console.log(idDaUrl)

    if (idDaUrl) {
        return await buscarInstancia(idDaUrl);
    }

    const todas = await buscarInstancias();
    return todas && todas.length > 0 ? todas[0] : null;
}

// Recarrega só o que muda sozinho: o JSON do Gold (gráfico principal + KPIs) e o contador do cabeçalho
async function atualizarDados() {
    const novo = await carregarNoc();
    if (novo) {
        noc = novo;
        lineGrafic();
        kpis();
    }
    header();
    alertas();
}

// ============================================================================
// CABEÇALHO
// ============================================================================
async function header() {
    const qtdAlerts = document.getElementById("qtdAlerts");
    const quantidade = await contagemTodayAlerts();
    qtdAlerts.innerHTML = quantidade === null ? "—" : quantidade;

    const date = new Date();
    const dia = String(date.getDate()).padStart(2, "0");
    const mes = String(date.getMonth() + 1).padStart(2, "0");

    document.getElementById("day").innerHTML = `${dia}/${mes}/${date.getFullYear()}`;
}

// ============================================================================
// BOTÕES (um por métrica cadastrada na instância)
// ============================================================================
async function buttons() {
    const componentSelection = document.getElementById("componentSelection");
    componentSelection.innerHTML = "";

    const nomesNoBanco = metricasDoBanco.map((m) => m.nome);
    const disponiveis = [];

    for (const [chave, comp] of Object.entries(COMPONENTES)) {
        if (!nomesNoBanco.includes(comp.metrica)) continue;

        componentSelection.innerHTML += `

            <button id="${comp.botao}" onclick="selectButton('${chave}')">
                <b>${comp.texto}</b>
                <i class="ph ${comp.icone}"></i>
            </button>

            `;
        disponiveis.push(chave);
    }

    return disponiveis;
}

function selectButton(component) {
    if (!COMPONENTES[component]) return;

    atualComponent = component;

    for (const [chave, comp] of Object.entries(COMPONENTES)) {
        const botao = document.getElementById(comp.botao);
        if (botao) botao.classList.toggle("selected", chave === component);
    }

    lineGrafic();
    kpis();
    barGrafic();
    doughnutGrafic();
    header();
}

// ============================================================================
// DADOS DO COMPONENTE ATUAL (vindos do JSON do Gold)
// ============================================================================
function dadosDoComponente() {
    if (!noc || !macDaInstancia) return null;

    const servidor = noc.servers[macDaInstancia];
    if (!servidor) return null;

    const metrica = servidor.metrics[COMPONENTES[atualComponent].metrica];
    if (!metrica) return null;

    return { servidor, metrica };
}

function nomeDoComponente() {
    return COMPONENTES[atualComponent].texto;
}

function formatarValor(valor, unidade) {
    if (valor === null || valor === undefined) return "—";

    const numero = Number(valor).toLocaleString("pt-BR", { maximumFractionDigits: 1 });
    return unidade === "%" ? `${numero}%` : `${numero} ${unidade || ""}`.trim();
}

function formatarTempoDesde(iso) {
    if (!iso) return "Nenhum";

    const minutos = Math.max(0, Math.floor((Date.now() - Date.parse(iso)) / 60000));

    if (minutos < 1) return "agora";
    if (minutos < 60) return `${minutos} min`;

    const horas = Math.floor(minutos / 60);
    if (horas < 24) return `${horas} h ${String(minutos % 60).padStart(2, "0")} min`;

    return `${Math.floor(horas / 24)} d`;
}

function formatarMac(mac) {
    const limpo = String(mac || "").replace(/[:-]/g, "").toUpperCase();
    return limpo.match(/.{1,2}/g)?.join(":") || "";
}

function definirKpi(idNome, idValor, nome, valor, classe) {
    document.getElementById(idNome).innerHTML = nome;

    const elValor = document.getElementById(idValor);
    elValor.innerHTML = valor;
    elValor.className = classe || "";
}

// ============================================================================
// KPIs
// ============================================================================
function kpis() {
    const nome = nomeDoComponente();
    const dados = dadosDoComponente();

    if (!dados) {
        definirKpi("kpiStatusName", "kpiStatusValue", `Status da ${nome}`, "—");
        definirKpi("kpiCriticalName", "kpiCriticalValue", `Alertas críticos de ${nome} hoje <i class="ph ph-warning-diamond"></i>`, "—");
        definirKpi("kpiHighestName", "kpiHighestValue", `${nome} maior registro`, "—");
        definirKpi("kpiCurrentName", "kpiCurrentValue", `${nome} atual`, "—");
        definirKpi("kpiLastAlertName", "kpiLastAlertValue", "Tempo desde o último alerta", "—");
        definirKpi("kpiLowestName", "kpiLowestValue", `${nome} menor registro`, "—");
        return;
    }

    const { servidor, metrica } = dados;
    const k = metrica.kpis;
    const horas = noc.window_hours;

    const semDadosRecentes = (Date.now() - Date.parse(servidor.last_update)) > MINUTOS_SEM_DADOS * 60000;
    const status = STATUS[semDadosRecentes ? "offline" : k.status] || STATUS.unknown;

    definirKpi("kpiStatusName", "kpiStatusValue", `status da ${nome}`, status.texto, status.classe);
    definirKpi("kpiCriticalName", "kpiCriticalValue",
        `Alertas críticos de ${nome} hoje <i class="ph ph-warning-diamond"></i>`,
        String(k.critical_alerts_today).padStart(2, "0"));
    definirKpi("kpiHighestName", "kpiHighestValue", `${nome} maior registro (${horas}h)`, formatarValor(k.highest, metrica.unit));
    definirKpi("kpiCurrentName", "kpiCurrentValue", `${nome} atual`, formatarValor(k.current, metrica.unit));
    definirKpi("kpiLastAlertName", "kpiLastAlertValue", "Tempo desde o último alerta", formatarTempoDesde(k.last_alert_at));
    definirKpi("kpiLowestName", "kpiLowestValue", `${nome} menor registro (${horas}h)`, formatarValor(k.lowest, metrica.unit));
}

// ============================================================================
// GRÁFICO PRINCIPAL
// ============================================================================
function lineGrafic() {
    const nome = nomeDoComponente();
    const dados = dadosDoComponente();
    const canvas = document.getElementById("lineGrafic");

    if (!dados) {
        destruirGrafico("line");
        escreverNoCanvas(canvas, `Sem dados de ${nome} para exibir`);
        return;
    }

    const { metrica } = dados;
    const unitOfMeasurement = metrica.unit;
    const title = `DADOS DE ${nome} (${unitOfMeasurement}) NOS ÚLTIMOS ${ULTIMOS_REGISTROS} REGISTROS`;

    // Só os últimos N pontos do JSON (cada ponto = bucket_minutes minutos)
    const labels = noc.labels.slice(-ULTIMOS_REGISTROS).map((iso) =>
        new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
    );
    const valores = metrica.chart.slice(-ULTIMOS_REGISTROS);
    const max = labels.map(() => metrica.max);
    const min = labels.map(() => metrica.min);

    // Mesmo componente já desenhado: só troca os dados (sem piscar a cada atualização)
    if (graficos.line && graficos.lineComponent === atualComponent) {
        graficos.line.data.labels = labels;
        graficos.line.data.datasets[0].data = valores;
        graficos.line.data.datasets[1].data = max;
        graficos.line.data.datasets[2].data = min;
        graficos.line.update("none");
        return;
    }

    destruirGrafico("line");
    limparCanvas(canvas);

    const valorMaximoVisivel = Math.max(metrica.max ?? 0, ...valores.filter((v) => v !== null));
    const eixoY = unitOfMeasurement === "%"
        ? { min: 0, max: 100 }
        : { min: 0, suggestedMax: Math.ceil(valorMaximoVisivel * 1.1) || 1 };

    graficos.lineComponent = atualComponent;
    graficos.line = new Chart(canvas.getContext("2d"), {
        type: "line",
        data: {
            labels: labels,
            datasets: [
                {
                    label: `${nome} atual`,
                    data: valores,
                    borderColor: "#ea580c",
                    backgroundColor: "#fb923c",
                    borderWidth: 3,
                    order: 1, // Prioridade maior (aparece na frente)
                    spanGaps: false, // intervalo sem leitura aparece como buraco, não como 0
                    pointRadius: 2,
                    tension: 0.2,
                },
                {
                    label: `${nome} Max`,
                    data: max,
                    borderColor: "#1e3a8a",
                    borderWidth: 2,
                    order: 2, // Prioridade menor (fica atrás)
                    borderDash: [5, 5],
                    pointRadius: 0, // Remove os pontos
                    fill: false
                },
                {
                    label: `${nome} Min`,
                    data: min,
                    borderColor: "#1e3a8a",
                    borderWidth: 2,
                    order: 2,
                    borderDash: [5, 5],
                    pointRadius: 0,
                    fill: false
                },
            ],
        },
        options: {
            responsive: true,

            plugins: {
                title: {
                    display: true,
                    text: title,
                    color: "#000",
                    font: { size: 20, weight: "bold" },
                    padding: 15
                },
            },

            scales: {
                x: {
                    ticks: { color: "#000", maxTicksLimit: 12, maxRotation: 0 },
                    title: { display: true, text: "Hora", color: "#000" }
                },

                y: {
                    beginAtZero: true,
                    ...eixoY,
                    ticks: { color: "#000" },
                    title: { display: true, text: unitOfMeasurement, color: "#000" }
                }
            }
        },
    });
}

// ============================================================================
// BARRAS: alertas por mês (banco)
// ============================================================================
async function barGrafic() {
    const componenteDaChamada = atualComponent;
    const title = `Alertas totais de ${nomeDoComponente()} de ${macDaInstancia}`;

    const hoje = new Date();

    // Do mês mais antigo (hoje - 3) até o atual, já com o ano certo na virada de ano
    const meses = [3, 2, 1, 0].map((atras) => new Date(hoje.getFullYear(), hoje.getMonth() - atras, 1));

    const quantidades = await Promise.all(
        meses.map((m) => contagemAlrtasMensais(componenteDaChamada, m.getFullYear(), m.getMonth() + 1))
    );

    if (componenteDaChamada !== atualComponent) return; // o usuário já trocou de componente

    destruirGrafico("bar");

    graficos.bar = new Chart(document.getElementById("barGrafic").getContext("2d"), {
        type: "bar",

        data: {
            labels: meses.map((m) => m.toLocaleString("pt-BR", { month: "long" })),

            datasets: [
                {
                    label: "Qtd. Alertas",
                    data: quantidades,
                    borderColor: "#1e3a8a",
                    backgroundColor: "#3b82f6",
                    borderWidth: 2,
                    order: 2
                }
            ]
        },

        options: {
            responsive: true,

            plugins: {
                title: {
                    display: true,
                    text: title,
                    color: "#000",
                    font: { size: 20, weight: "bold" },
                    padding: 15
                },

                legend: {
                    display: true,
                    position: "bottom",
                    labels: { color: "#000", font: { size: 12 } }
                }
            },

            scales: {
                y: {
                    beginAtZero: true,
                    ticks: { color: "#000", precision: 0 },
                    title: { display: true, text: "Quantidade de alertas", color: "#000" }
                }
            }
        }
    });
}

// ============================================================================
// ROSCA: proporção por tipo de alerta (banco)
// ============================================================================
async function doughnutGrafic() {
    const componenteDaChamada = atualComponent;
    const title = `Proporção dos alertas de ${nomeDoComponente()} de ${macDaInstancia}`;

    const data = await Promise.all([
        contagemAlrtasByType(componenteDaChamada, -1),
        contagemAlrtasByType(componenteDaChamada, 0),
        contagemAlrtasByType(componenteDaChamada, 1)
    ]);

    if (componenteDaChamada !== atualComponent) return;

    destruirGrafico("doughnut");

    graficos.doughnut = new Chart(document.getElementById("doughnutGrafic").getContext("2d"), {
        type: "doughnut",

        data: {
            labels: ["Abaixo do limite mínimo", "Perto do limite maximo", "Acima do limite maximo"],

            datasets: [
                {
                    label: "Qtd. Alertas",
                    data: data,
                    backgroundColor: ["#3b82f6", "#ffc013", "#ff002b"],
                    borderWidth: 2,
                    order: 2
                },
            ]
        },

        options: {
            responsive: true,

            plugins: {
                title: {
                    display: true,
                    text: title,
                    color: "#000",
                    font: { size: 16, weight: "bold" },
                    padding: 15
                },

                legend: {
                    display: true,
                    position: "bottom",
                    labels: { color: "#000", font: { size: 12 } }
                }
            },
        }
    });
}

// ============================================================================
// AUXILIARES DE TELA
// ============================================================================
function destruirGrafico(nome) {
    if (graficos[nome]) {
        graficos[nome].destroy();
        graficos[nome] = null;
    }
    if (nome === "line") graficos.lineComponent = null;
}

function limparCanvas(canvas) {
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
}

function escreverNoCanvas(canvas, texto) {
    limparCanvas(canvas);

    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#64748b";
    ctx.font = "20px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(texto, canvas.width / 2, canvas.height / 2);
}

function mostrarSemDados(mensagem) {
    document.getElementById("serverName").innerHTML = macDaInstancia || "—";
    document.getElementById("componentSelection").innerHTML = "";
    destruirGrafico("line");
    destruirGrafico("bar");
    destruirGrafico("doughnut");
    escreverNoCanvas(document.getElementById("lineGrafic"), mensagem);
    kpis();
}

// ============================================================================
// REQUISIÇÕES
// ============================================================================
async function postar(rota, corpo) {
    try {
        const res = await fetch(`/empresas/${rota}`, {
            method: "POST",
            credentials: "include",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(corpo)
        });

        if (!res.ok) {
            console.log(`Houve um erro na requisição ${rota} (${res.status})`);
            return null;
        }

        const json = await res.json();
        return json.dados;

    } catch (erro) {
        console.error("Erro na requisição:", erro);
        return null;
    }
}

async function buscarInstancias() {
    return await postar("buscarInstancias", {});
}

async function buscarInstancia(instanciaId) {
    const dados = await postar("buscarInstancia", { instanciaId: instanciaId });
    return dados && dados.length > 0 ? dados[0] : null;
}

async function buscarMetricasPeloInstanciaId(id) {
    return await postar("buscarMetricasPeloInstanciaId", { id: id });
}

const TIPOS_ALERTA = {
    "-1": { texto: "Abaixo do mínimo", classe: "alert-low" },
    "0":  { texto: "Perto do máximo",  classe: "alert-warning" },
    "1":  { texto: "Acima do máximo",  classe: "alert-critical" },
};

function escaparHtml(texto) {
    return String(texto ?? "").replace(/[&<>"']/g, (c) =>
        ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function nomeDoComponentePelaMetrica(metrica) {
    const achado = Object.values(COMPONENTES).find((comp) => comp.metrica === metrica);
    return achado ? achado.texto : metrica;
}

async function alertas() {
    const container = document.getElementById("alertsContainer");
    const lista = await buscarAlertas(null, instancia.id); // null = todos os componentes

    if (!lista || lista.length === 0) {
        container.innerHTML = `<p class="no-alerts">Nenhum alerta registrado para este servidor.</p>`;
        return;
    }

    container.innerHTML = lista.map((a) => {
        const tipo = TIPOS_ALERTA[String(parseInt(a.tipo))] || { texto: "Alerta", classe: "alert-warning" };
        const data = new Date(a.enviado_em).toLocaleString("pt-BR", {
            day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit"
        });

        return `
            <div class="alert ${tipo.classe}">
                <div class="alert-top">
                    <b class="alert-type">${tipo.texto}</b>
                    <span class="alert-component">${escaparHtml(nomeDoComponentePelaMetrica(a.metrica))}</span>
                </div>
                <span class="alert-description">${escaparHtml(a.descricao)}</span>
                <span class="alert-date">${data}</span>
            </div>`;
    }).join("");
}

async function contagemAlrtasMensais(component, year, month) {
    const dados = await postar("contagemAlrtasMensais", {
        component: component,
        instanciaId: instancia.id,
        year: year,
        month: month
    });

    return dados && dados.length > 0 ? Number(dados[0].quantidade) : 0;
}

async function contagemAlrtasByType(component, type) {
    const dados = await postar("contagemAlrtasByType", {
        component: component,
        instanciaId: instancia.id,
        type: type
    });

    return dados && dados.length > 0 ? Number(dados[0].quantidade) : 0;
}

async function contagemTodayAlerts() {
    const dados = await postar("contagemTodayAlerts", { instanciaId: instancia.id });

    return dados && dados.length > 0 ? Number(dados[0].quantidade) : null;
}

function extrairNoc(json) {
    if (!json) return null;
    const candidatos = [json, json.noc, json.dados, json.dados?.noc, json.data, json.data?.noc];
    return candidatos.find((c) => c && c.servers && c.labels) || null;
}

async function carregarNoc() {
    const arquivo = await buscarArquivoS3(BUCKET_GOLD, ARQUIVO_NOC);
    const dados = extrairNoc(arquivo);

    if (arquivo && !dados) {
        console.warn("[NOC] A resposta não tem o formato esperado (precisa de 'servers' e 'labels'). Veio com:", Object.keys(arquivo));
    }
    return dados;
}

async function buscarArquivoS3(bucketName, nomeArquivo) {
    try {
        const resposta = await fetch("/nocDashboard/dados/especificos", {
          credentials: "include"
        });

        if (!resposta.ok) {
            throw new Error("Erro ao buscar arquivo na S3");
        }

        const dados = await resposta.json();

        return dados;

    } catch (erro) {
        console.error(erro);
        return null;
    }
}

async function buscarAlertas(componentType, id) {
    return await postar("buscarAlertas", { componentType: componentType, id: id });
}