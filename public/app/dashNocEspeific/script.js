const idEmpresa = sessionStorage.getItem("ID_EMPRESA");
var atualComponent = 'cpu';

async function header() {
    const qtdAlerts = document.getElementById("qtdAlerts");
    qtdAlerts.innerHTML = contagemTodayAlerts();

    const date = new Date();

    const day = document.getElementById("day");
    day.innerHTML = `${date.getDay()}/${date.getMonth() + 1}/${date.getFullYear()}`;
}

async function buttons() {
    try {
        const metricas = buscarMetricasPeloInstanciaId(idEmpresa);
        const componentSelection = document.getElementById("componentSelection");

    if (metricas.lenght <= 0) {
        console.log("não há metricas nessa instancia, processo encerrado!")
        return;
    } 
    for (let metrica of metricas) {
        if (metrica.nome == "cpu_use_percent") {
            componentSelection.innerHTML += `

            <button id="cpuButton" onclick="selectButton('cpu')">
                <b>CPU</b>
                <i class="ph ph-cpu"></i>
            </button>

            `;
        } else if (metrica.nome == "ram_use_percent") {
            componentSelection.innerHTML += `

            <button id="ramButton" onclick="selectButton('ram')">
                <b>RAM</b>
                <i class="ph ph-memory"></i>
            </button>

            `;
        } else if (metrica.nome == "disk_use_percent") {
            componentSelection.innerHTML += `

            <button id="diskButton" onclick="selectButton('disk')">
                <b>DISCO</b>
                <i class="ph ph-disc"></i>
            </button>

            `;
        } else if (metrica.nome == "network_sent") {
            componentSelection.innerHTML += `

            <button id="uploadButton" onclick="selectButton('upload')">
                <b style="font-size: 23px;">UPLOAD</b>
                <i class="ph ph-cell-signal-full"></i>
            </button>

            `;
        } else if (metrica.nome == "network_received") {
            componentSelection.innerHTML += `

            <button id="downloadButton" onclick="selectButton('download')">
                <b style="font-size: 18px;">DOWNLOAD</b>
                <i class="ph ph-wifi-high"></i>
            </button>

            `;
        } else if (metrica.nome == "package_drop_total") {
            componentSelection.innerHTML += `

            <button id="lostPackgesButton" onclick="selectButton('lostPackges')">
                <b style="font-size: 15px;">LOST PACKGES</b>
                <i class="ph ph-wifi-x"></i>
            </button>

            `;
        }
    }
    } catch {

    }
}

function selectButton(component) {
    try{
        const cpu = document.getElementById("cpuButton");
        const ram = document.getElementById("ramButton");
        const disk = document.getElementById("diskButton");
        const upload = document.getElementById("uploadButton");
        const download = document.getElementById("downloadButton");
        const lostPackges = document.getElementById("lostPackgesButton");


    if (component == "cpu") {
        atualComponent = 'cpu';
        cpu.classList.add("selected");
        ram.classList.remove("selected");
        disk.classList.remove("selected");
        upload.classList.remove("selected");
        download.classList.remove("selected");
        lostPackges.classList.remove("selected");
    } else if (component == "ram") {
        atualComponent = 'ram';
        cpu.classList.remove("selected");
        ram.classList.add("selected");
        disk.classList.remove("selected");
        upload.classList.remove("selected");
        download.classList.remove("selected");
        lostPackges.classList.remove("selected");
    } else if (component == "disk") {
        atualComponent = 'disk';
        cpu.classList.remove("selected");
        ram.classList.remove("selected");
        disk.classList.add("selected");
        upload.classList.remove("selected");
        download.classList.remove("selected");
        lostPackges.classList.remove("selected");
    } else if (component == "upload") {
        atualComponent = 'upload';
        cpu.classList.remove("selected");
        ram.classList.remove("selected");
        disk.classList.remove("selected");
        upload.classList.add("selected");
        download.classList.remove("selected");
        lostPackges.classList.remove("selected");
    } else if (component == "download") {
        atualComponent = 'download';
        cpu.classList.remove("selected");
        ram.classList.remove("selected");
        disk.classList.remove("selected");
        upload.classList.remove("selected");
        download.classList.add("selected");
        lostPackges.classList.remove("selected");
    } else if (component == "lostPackges") {
        atualComponent = 'lostPackges';
        cpu.classList.remove("selected");
        ram.classList.remove("selected");
        disk.classList.remove("selected");
        upload.classList.remove("selected");
        download.classList.remove("selected");
        lostPackges.classList.add("selected");
    }
    }
    catch{}
    lineGrafic();
    barGrafic();
    doughnutGrafic();
    header();
}

async function lineGrafic() {
    var unitOfMeasurement = "%";
    var title = `DADOS DE CPU (%) NAS ÚLTIMAS 5 HORAS`;
    let max = 80;
    let min = 20;

    const value = document
        .getElementById('lineGrafic')
        .getContext("2d");

    const lineGrafic = new Chart(value, {
        type: "line",
        data: {
            labels: [
                '5h', '4h', '3h', '2h', '1h'
            ],
            datasets: [
                {
                    label: "CPU atual",
                    data: [
                        40, 50, 50, 30, 100
                    ],
                    borderColor: "#ea580c",
                    backgroundColor: "#fb923c",
                    borderWidth: 3,
                    order: 1, // Prioridade maior (aparece na frente)
                },
                {
                    label: "CPU Max",
                    data: [
                        max,max,max,max,max
                    ],
                    borderColor: "#1e3a8a",
                    
                    borderWidth: 2,
                    order: 2, // Prioridade menor (fica atrás)
                    borderWidth: 2,
                    borderDash: [5, 5],

                    pointRadius: 0, // Remove os pontos
                    fill: false
                },
                {
                    label: "CPU Min",
                    data: [
                        min,min,min,min,min
                    ],
                    borderColor: "#1e3a8a",
                    
                    borderWidth: 2,
                    order: 2, // Prioridade menor (fica atrás)
                    borderWidth: 2,
                    borderDash: [5, 5],

                    pointRadius: 0, // Remove os pontos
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
                    font: {
                        size: 20,
                        weight: "bold"
                    },
                    padding: 15
                },
            },

            scales: {
                x: {
                    ticks: {
                        color: "#000"
                    },
                    title: {
                        display: true,
                        text: "Hora",
                        color: "#000"
                    }
                },

                y: {
                    beginAtZero: true,
                    max: 100,
                    min: 0,
                    ticks: {
                        color: "#000"
                    },
                    title: {
                        display: true,
                        text: unitOfMeasurement,
                        color: "#000"
                    }
                }
            }
        },
    });
}

async function barGrafic() {
    const title = "Alertas totais de CPU de CEARÁ";

    const value = document
        .getElementById('barGrafic')
        .getContext("2d");

    const date = new Date();

    const monthLess1 = new Date(date.getFullYear(), date.getMonth() - 1, 1);
    const monthLess2 = new Date(date.getFullYear(), date.getMonth() - 2, 1);
    const monthLess3 = new Date(date.getFullYear(), date.getMonth() - 3, 1);

    // Meses por extenso
    const monthExtensive = date.toLocaleString('pt-BR', { month: 'long' });
    const monthLess1Extensive = monthLess1.toLocaleString('pt-BR', { month: 'long' });
    const monthLess2Extensive = monthLess2.toLocaleString('pt-BR', { month: 'long' });
    const monthLess3Extensive = monthLess3.toLocaleString('pt-BR', { month: 'long' });

    // Meses numéricos
    const monthNumber = date.getMonth() + 1;
    const monthLess1Number = monthLess1.getMonth() + 1;
    const monthLess2Number = monthLess2.getMonth() + 1;
    const monthLess3Number = monthLess3.getMonth() + 1;

    // Busca as quantidades simultaneamente
    const quantidades = await Promise.all([
        contagemAlrtasMensais(atualComponent, monthLess3Number),
        contagemAlrtasMensais(atualComponent, monthLess2Number),
        contagemAlrtasMensais(atualComponent, monthLess1Number),
        contagemAlrtasMensais(atualComponent, monthNumber)
    ]);

    const barGrafic = new Chart(value, {
        type: "bar",

        data: {
            labels: [
                monthLess3Extensive,
                monthLess2Extensive,
                monthLess1Extensive,
                monthExtensive
            ],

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
                    font: {
                        size: 20,
                        weight: "bold"
                    },
                    padding: 15
                },

                legend: {
                    display: true,
                    position: "bottom",
                    labels: {
                        color: "#000",
                        font: {
                            size: 12
                        }
                    }
                }
            },

            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        color: "#000",
                        precision: 0
                    },
                    title: {
                        display: true,
                        text: "Quantidade de alertas",
                        color: "#000"
                    }
                }
            }
        }
    });
}

async function doughnutGrafic() {
    var title = "Proporção dos alertas de CPU de CEARA";

    const value = document
        .getElementById('doughnutGrafic')
        .getContext("2d");

    const data = await Promise.all([
        contagemAlrtasByType(atualComponent, -1),
        contagemAlrtasByType(atualComponent, 0),
        contagemAlrtasByType(atualComponent, 1)
    ]);
    
    const doughnutGrafic = new Chart(value, {
        type: "doughnut",

        data: {
            labels: ['Abaixo do limite mínimo', 'Perto do limite maximo', 'Acima do limite maximo'],

            datasets: [
                {
                    label: "Qtd. Alertas",
                    data: data,
                    backgroundColor: ["#3b82f6","#ffc013","#ff002b"],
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
                    font: {
                        size: 16,
                        weight: "bold"
                    },
                    padding: 15
                },

                legend: {
                    display: true,
                    position: "bottom",
                    labels: {
                        color: "#000",
                        font: {
                            size: 12
                        }
                    }
                }
            },
        }
    });
}

async function buscarMetricasPeloInstanciaId(id) {
    try {
        const res = await fetch("/empresa/buscarMetricasPeloInstanciaId", {
            method: "POST",
            credentials: "include",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                id: id
            })
        });

        if (!res.ok) {
            console.log("Houve um erro ao tentar pegar as métricas");
            return null;
        }

        const metricas = await res.json();

        return metricas.dados;

    } catch (erro) {
        console.error("Erro na requisição:", erro);
        return null;
    }
}

async function buscarAlertas(componentType, id) {
    try {
        const res = await fetch("/empresa/buscarAlertas", {
            method: "POST",
            credentials: "include",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                componentType: componentType,
                id: id
            })
        });

        if (!res.ok) {
            console.log("Houve um erro ao tentar buscar os alertas");
            return null;
        }

        const alertas = await res.json();

        return alertas.dados;

    } catch (erro) {
        console.error("Erro na requisição:", erro);
        return null;
    }
}

async function contagemAlrtasMensais(component, month) {
    try {
        const res = await fetch("/empresa/contagemAlrtasMensais", {
            method: "POST",
            credentials: "include",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                component: component,
                month: month
            })
        });

        if (!res.ok) {
            console.log("Houve um erro ao tentar buscar os alertas");
            return null;
        }

        const contagem = await res.json();

        return contagem.dados[0].quantidade;

    } catch (erro) {
        console.error("Erro na requisição:", erro);
        return null;
    }
}

async function contagemAlrtasByType(component, type) {
    try {
        const res = await fetch("/empresa/contagemAlrtasByType", {
            method: "POST",
            credentials: "include",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                component: component,
                type: type
            })
        });

        if (!res.ok) {
            console.log("Houve um erro ao tentar buscar os alertas");
            return null;
        }

        const contagem = await res.json();

        return contagem.dados[0].quantidade;

    } catch (erro) {
        console.error("Erro na requisição:", erro);
        return null;
    }
}

async function contagemTodayAlerts() {
    try {
        const res = await fetch("/empresa/contagemAlrtasByType", {
            method: "POST",
            credentials: "include",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
            })
        });

        if (!res.ok) {
            console.log("Houve um erro ao tentar buscar os alertas");
            return null;
        }

        const contagem = await res.json();

        return contagem.dados[0].quantidade;

    } catch (erro) {
        console.error("Erro na requisição:", erro);
        return null;
    }
}

async function buscarArquivoS3(bucketName,nomeArquivo) {
    try {
        const resposta = await fetch(
            `https://${bucketName}.s3.us-east-1.amazonaws.com/${nomeArquivo}`
        );

        if (!resposta.ok) {
            throw new Error("Erro ao buscar arquivo na S3");
        }

        const dados = await resposta.json();

        return dados;

    } catch (erro) {
        console.error(erro);
    }
}agem.dados[0].quantidade;

    } catch (erro) {
        console.error("Erro na requisição:", erro);
        return null;
    }
}

async function buscarArquivoS3(bucketName,nomeArquivo) {
    try {
        const resposta = await fetch(
            `https://${bucketName}.s3.us-east-1.amazonaws.com/${nomeArquivo}`
        );

        if (!resposta.ok) {
            throw new Error("Erro ao buscar arquivo na S3");
        }

        const dados = await resposta.json();

        return dados;

    } catch (erro) {
        console.error(erro);
    }
}