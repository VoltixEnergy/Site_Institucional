const URL_API = "http://localhost:8080";

const ID_EMPRESA = new URLSearchParams(window.location.search).get("empresaId") || sessionStorage.getItem("ID_EMPRESA");
const URL_DASHBOARD = `${URL_API}/nocDashboard/dadosAtuais`;

const URL_SERVIDORES =`${URL_API}/nocDashboard/buscarserverPorEmpresa/${encodeURIComponent(ID_EMPRESA)}`;
const URL_ALERTAS_API = `${URL_API}/nocDashboard/buscarAlertasPorEmpresa`;



function tipoToastPorStatus(status) {
    if (status >= 200 && status < 300) return "success";
    if (status >= 400 && status < 500) return "warning";
    return "error";
}

async function tratarResposta(resposta) {
    const texto = await resposta.text();
    console.log("TEXTO EM JSON: "+ texto);

    let body = {};

    try {
        body = texto ? JSON.parse(texto) : {};
    } catch (erro) {
        throw new Error("O arquivo recebido não contém um JSON válido.");
    }

    if (!resposta.ok) {
        const erro = new Error(
            body.message ||
            body.Message ||
            `Erro ao acessar o S3: HTTP ${resposta.status}`
        );

        erro.status = resposta.status;
        throw erro;
    }

    return {
        ...body,
        status: resposta.status
    };
}



var servidores = [];
var alertas = [];
var dadosDashboard = null;

var filtroServidorAtual = "todos";
var filtroAlertaAtual = "todos";



async function buscarDados(url) {
    const resposta = await fetch(url, {
        method: "GET",
        credentials: "include",
        cache: "no-store"
    });

    return await tratarResposta(resposta);
}


function normalizarMac(mac) {
    if (!mac) return "";

    return String(mac)
        .replace(/[^a-fA-F0-9]/g, "")
        .toUpperCase();
}


async function buscarServidoresCadastrados() {

    const resposta = await fetch(URL_SERVIDORES, {
        method: "GET",
        credentials: "include",
        cache: "no-store"
    });

    if (!resposta.ok) {
        const erro = await resposta.text();
        console.error("Erro ao buscar servidores:", resposta.status, erro);

        throw new Error(`Erro ao buscar servidores: HTTP ${resposta.status}`);
    }

    const dados = await resposta.json();

    return Array.isArray(dados) ? dados : dados.data || [];
}



async function buscarLimitesServidor(id) {

    const resposta = await fetch(
        `${URL_API}/server/dados-instancia/${id}`,
        {
            method: "GET",
            credentials: "include",
            cache: "no-store"
        }
    );

    if (!resposta.ok) {
        throw new Error("Erro ao buscar limites do servidor.");
    }

    const dados = await resposta.json();

    return dados.data || [];
}



function relacionarNomesServidores(instancias, cadastrados) {
    return instancias.map(function (instancia) {

        const servidorCadastrado = cadastrados.find(function (servidor) {
            return normalizarMac(servidor.endereco_mac) ===
                   normalizarMac(instancia.mac_address || instancia.name);
        });

        // A rota buscarserverPorEmpresa devolve uma linha por métrica da instância,
        // já com especificacao (ex: cpu_use_percent), min e max.
        const limites = servidorCadastrado
            ? cadastrados
                .filter(function (linha) {
                    return linha.id === servidorCadastrado.id && linha.especificacao;
                })
                .map(function (linha) {
                    return {
                        componente: linha.especificacao,
                        min: linha.min,
                        max: linha.max
                    };
                })
            : [];

        return {
            ...instancia,

            id: servidorCadastrado ? servidorCadastrado.id : null,

            mac_address: instancia.mac_address || instancia.name,

            name: servidorCadastrado
                ? servidorCadastrado.nome
                : instancia.name,

            limites: limites
        };
    });
}


function obterNomeServidor(servidor) {
    return servidor.name || "Servidor sem nome";
}


function obterStatusServidor(servidor) {
    return servidor.isActive ? "ativo" : "inativo";
}



function obterNomeServidorAlerta(alerta) {

    const servidor = servidores.find(function (item) {
        return (
            item.id === alerta.instancia_id ||
            normalizarMac(item.mac_address) ===
            normalizarMac(alerta.mac_address)
        );
    });

    return servidor
        ? servidor.name
        : alerta.server_name || "Servidor";
}



function servidorTemAlerta(servidor) {
    return alertas.some(function (alerta) {
        return obterNomeServidorAlerta(alerta) === servidor.name;
    });
}



function atualizarKPIs(kpis) {
    if (!kpis) return;

    
    const totalServidores = servidores.length;

    
    const servidoresAtivos = servidores.filter(function (servidor) {
        return servidor.isActive;
    }).length;

    
    const servidoresEmAlerta = servidores.filter(function (servidor) {
        return servidorTemAlerta(servidor);
    }).length;

    
    document.getElementById("kpiServidoresAtivos").textContent =
        `${servidoresAtivos}/${totalServidores} total`;

    
    document.getElementById("kpiServidoresAlertas").textContent =
    servidoresAtivos == 0
        ? "0/0 ativos"
        : `${servidoresEmAlerta}/${servidoresAtivos} ativos`;


    const servidorMenorEficiencia = servidores.find(function (servidor) {
        return normalizarMac(servidor.mac_address) === normalizarMac(kpis.server_efficiency);
    });


    const servidorMaiorTemperatura = servidores.find(function (servidor) {
        return normalizarMac(servidor.mac_address) === normalizarMac(kpis.server_termometro);
    });
    

    document.getElementById("kpiMenorEficiencia").textContent =
        servidorMenorEficiencia
            ? servidorMenorEficiencia.name
            : kpis.server_efficiency ?? "-";


    document.getElementById("kpiMaiorTemperatura").textContent =
        servidorMaiorTemperatura
        ? servidorMaiorTemperatura.name
        : kpis.server_termometro ?? "-";
}


async function services() {
    try {
        if (!ID_EMPRESA) {
            throw new Error("ID da empresa não encontrado na sessão.");
        }

        const [dados, servidoresCadastrados] = await Promise.all([
            buscarDados(URL_DASHBOARD),
            buscarServidoresCadastrados()
        ]);

        dadosDashboard = dados.dashboard;

        if (!dadosDashboard) {
            throw new Error(
                "Estrutura do dashboard não encontrada no JSON."
            );
        }

        servidores = relacionarNomesServidores(
            dadosDashboard.instances || [],
            servidoresCadastrados
        );

        listarServidores();
        carregarFiltroAlertas(servidores);
        listarAlertas();

    } catch (erro) {
        console.error("Erro ao carregar servidores:", erro);
    }
}



function listarServidores() {
    var lista = document.getElementById("listaServidores");

    if (!lista) return;

    var campoPesquisa = document.getElementById("input_pesquisa");
    var pesquisa = campoPesquisa ? campoPesquisa.value : "";
    var servidoresFiltrados = servidores.filter(function (servidor) {

        var nome = obterNomeServidor(servidor);

        var correspondePesquisa = nome
            .toLowerCase()
            .includes(pesquisa.toLowerCase());

        var correspondeFiltro = true;

        if (filtroServidorAtual === "ativos") {
            correspondeFiltro =
                obterStatusServidor(servidor) === "ativo";

        } else if (filtroServidorAtual === "inativos") {
            correspondeFiltro =
                obterStatusServidor(servidor) === "inativo";

        } else if (filtroServidorAtual === "alertas") {
            correspondeFiltro = servidorTemAlerta(servidor);
        }

        return correspondePesquisa && correspondeFiltro;
    });

    lista.innerHTML = "";

    if (servidoresFiltrados.length === 0) {
        lista.innerHTML = "<p>Nenhum servidor encontrado.</p>";
        return;
    }

    servidoresFiltrados.forEach(function (servidor) {
        lista.innerHTML += criarComponente(servidor);
    });
}



function criarComponente(servidor) {
    var nome = servidor.name;
    var ativo = servidor.isActive;

    var classeStatus = ativo
        ? "button-add-status"
        : "button-add-status-inativo";

    var classeNome = ativo
        ? "nome-ativo"
        : "nome-inativo";

    var classeDados = ativo
        ? "server-dados"
        : "server-dados-inativo";

    


    var statusTexto = ativo ? "Ativo" : "Inativo";

    var cpu = servidor.cpu_percent;
    var ram = servidor.ram_percent;
    var disco = servidor.disk_percent;

    var enviado = servidor.network_sent;
    var recebido = servidor.network_received;
    var perdido = servidor.package_drop;

    var classeCpu = classificarMetrica(cpu, servidor, ["cpu_use_percent"]);
    var classeRam = classificarMetrica(ram, servidor, ["ram_use_percent"]);
    var classeDisco = classificarMetrica(disco, servidor, ["disk_use_percent"]);
    var ClasseEnviado = classificarMetrica(enviado, servidor, ["network_sent"]);
    var ClasseRecebido = classificarMetrica(recebido, servidor, ["network_received"]);
    var ClassePerdido = classificarMetrica(perdido, servidor, ["package_drop_total"]);

    return `
        <div class="box cursor-pointer" onclick="redirecionar('${servidor.id}')">

            <div class="status-box">
                <span class="${classeStatus}"></span>
                <span>${statusTexto}</span>

                <p
                class="${classeNome}">
                    ${nome}
                </p>

            </div>

            <div class="${classeDados}">

                <div class="ordem ${classeCpu}">
                    <span>CPU</span>
                    <span>${cpu}%</span>
                </div>

                <div class="ordem ${classeRam}">
                    <span>RAM</span>
                    <span>${ram}%</span>
                </div>

                <div class="ordem ${classeDisco}">
                    <span>Disco</span>
                    <span>${disco}%</span>
                </div>

                <div class="ordem ${ClasseEnviado}">
                    <span>Enviado</span>
                    <span>${enviado} Kbps</span>
                </div>

                <div class="ordem ${ClasseRecebido}">
                    <span>Recebido</span>
                    <span>${recebido} Kbps</span>
                </div>

                <div class="ordem ${ClassePerdido}">
                    <span>Perdido</span>
                    <span>${perdido}</span>
                </div>

            </div>

        </div>
    `;
}



function classificarMetrica(valor, servidor, componentes) {
    const valorNumerico = Number(valor);

    if (!Number.isFinite(valorNumerico)) {
        return "";
    }

    const limite = servidor.limites.find(function (item) {
        const nomeComponente = item.componente
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase()
            .trim();

        return componentes.includes(nomeComponente);
    });

    if (!limite) {
        return "";
    }

    // null/"" significa limite não configurado (Number(null) viraria 0)
    const temMinimo = limite.min !== null && limite.min !== "" && Number.isFinite(Number(limite.min));
    const temMaximo = limite.max !== null && limite.max !== "" && Number.isFinite(Number(limite.max));

    if (!temMinimo && !temMaximo) {
        return "";
    }

    const minimo = Number(limite.min);
    const maximo = Number(limite.max);

    if (temMinimo && valorNumerico < minimo) {
        return "metrica-baixa";
    }

    if (temMaximo && valorNumerico > maximo) {
        return "metrica-perigo";
    }

    if (temMaximo && valorNumerico >= maximo * 0.8) {
        return "metrica-alerta";
    }

    return "metrica-ideal";
}



function adicionarFiltroServidor() {
    filtroServidorAtual =
        document.getElementById("filtroServidores").value;

    listarServidores();
}


function Pesquisar() {
    listarServidores();
}



function carregarFiltroAlertas(listaServidores) {
    var filtro = document.getElementById("filtroAlertas");

    if (!filtro) return;

    var valorSelecionado = filtro.value;

    filtro.innerHTML = `
        <option value="todos">Todos os Alertas</option>
    `;

    var nomesAdicionados = [];

    listaServidores.forEach(function (servidor) {

        var nome = obterNomeServidor(servidor);

        if (
            nome !== "Servidor sem nome" &&
            !nomesAdicionados.includes(nome)
        ) {
            nomesAdicionados.push(nome);

            var opcao = document.createElement("option");

            opcao.value = nome;
            opcao.textContent = nome;

            filtro.appendChild(opcao);
        }
    });

    var opcaoAindaExiste = Array.from(filtro.options).some(
        function (opcao) {
            return opcao.value === valorSelecionado;
        }
    );

    filtro.value = opcaoAindaExiste
        ? valorSelecionado
        : "todos";

    filtroAlertaAtual = filtro.value;
}






async function alerts() {
    try {
        if (!ID_EMPRESA) {
            throw new Error("ID da empresa não encontrado na sessão.");
        }

        const token = sessionStorage.getItem("TOKEN");

        const resposta = await fetch(URL_ALERTAS_API, {
           method: "GET",
            credentials: "include",
            cache: "no-store"
        });

        if (!resposta.ok) {
            const erro = await resposta.text();
            console.error("Resposta da API:", erro);
            throw new Error(`Erro ao buscar alertas: HTTP ${resposta.status}`);
        }

        const dados = await resposta.json();

        console.log("Resposta completa da API:", dados);

        let listaAlertas = [];

        if (Array.isArray(dados)) listaAlertas = dados;
        else if (Array.isArray(dados.data)) listaAlertas = dados.data;
        else if (Array.isArray(dados.alertas)) listaAlertas = dados.alertas;
        else if (Array.isArray(dados.resultado)) listaAlertas = dados.resultado;

        alertas = listaAlertas.map(function (alerta) {
            return {
                ...alerta,
                title: alerta.componente_tipo,
                description: alerta.description || alerta.descricao || "",
                server_name: alerta.servidor || alerta.server_name || ""
            };
        });

        console.log("Alertas carregados:", alertas);

        listarAlertas();
        listarServidores();

    } catch (erro) {
        console.error("Erro ao carregar alertas:", erro);
        alertas = [];
        listarAlertas();
        listarServidores();
    }
}





function listarAlertas() {
    var lista = document.getElementById("listaAlertas");

    if (!lista) return;

    var alertasFiltrados = alertas.filter(function (alerta) {

        var nomeServidor = obterNomeServidorAlerta(alerta);

        return (
            filtroAlertaAtual === "todos" ||
            nomeServidor === filtroAlertaAtual
        );
    });

    lista.innerHTML = "";

    if (alertasFiltrados.length === 0) {
        lista.innerHTML = "<p>Nenhum alerta hoje.</p>";
        return;
    }

    alertasFiltrados.forEach(function (alerta) {
        lista.innerHTML += criarComponenteAlerta(alerta);
    });
}




function criarComponenteAlerta(alerta) {
    var nomeServidor = obterNomeServidorAlerta(alerta);

    var componente = alerta.componente_tipo || "Alerta";

    var descricao = alerta.descricao || alerta.description || "";

    var tipo = Number(alerta.tipo);

    // Define a cor conforme a prioridade recebida do banco
    var classeAlerta = "";

    if (tipo === -1) {
        classeAlerta = "alert-dados-azul";

    } else if (tipo === 0) {
        classeAlerta = "alert-dados-amarelo";
        
    } else {
        classeAlerta = "alert-dados";
    }

    var dataEnviada = alerta.enviado_em;

    var dataFormatada = "Data não informada";

    if (dataEnviada) {
        dataFormatada = new Date(dataEnviada).toLocaleString("pt-BR", {
            timeZone: "America/Sao_Paulo",
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
    }

    return `
        <div class="${classeAlerta}">

            <div class="dados-alertas">

                <span>${nomeServidor}</span>

                <span>${componente}</span>

            </div>

            <p>${descricao}</p>

            <p>${dataFormatada}</p>

        </div>
    `;
}




function adicionarFiltroAlertas() {
    filtroAlertaAtual =
        document.getElementById("filtroAlertas").value;

    listarAlertas();
}



function atualizarData() {
    var elemento = document.querySelector(".data");

    if (!elemento) return;

    var agora = new Date();

    elemento.innerHTML = `
        <p>
            Última atualização:

            ${agora.toLocaleDateString("pt-BR")}

            ${agora.toLocaleTimeString("pt-BR")}
        </p>
    `;
}




var atualizacaoEmAndamento = false;

async function carregarDashboard() {

    if (atualizacaoEmAndamento) return;

    atualizacaoEmAndamento = true;

    try {
        if (!ID_EMPRESA) {
            console.error(
                "ID da empresa não encontrado na sessão."
            );

            return;
        }

        await Promise.all([
            services(),
            alerts()
        ]);

        if (dadosDashboard) {
            atualizarKPIs(dadosDashboard.kpis);
        }

        atualizarData();

        console.log("Dashboard atualizado com sucesso!");

    } catch (erro) {
        console.error(
            "Erro ao carregar dashboard:",
            erro
        );

    } finally {
        atualizacaoEmAndamento = false;
    }
}


carregarDashboard();
setInterval(carregarDashboard, 2000);

function redirecionar(id) {
  window.location = `../specifc/index.html?intancia=${id}`
}