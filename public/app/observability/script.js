const INTERVAL_MINUTES = 20
const TOTAL = (12 * 60) / INTERVAL_MINUTES

const LEGEND = [
  { name: 'Informação', color: '#94a3b8' },
  { name: 'Aviso', color: '#fb923c' },
  { name: 'Erro', color: '#e11d48' }
]

const chartsInstances = {}

const loadData = async () => {
  const data = await getData()
  localStorage.setItem("data", JSON.stringify(data))

  loadKpis(data.kpis, data.lastModification)
  loadCharts(data.chart)
  loadLogs(data.logs)

  setTimeout(loadData, 60000)
}

const loadCharts = (data) => {
  const now = new Date()
  now.setMinutes(Math.floor(now.getMinutes() / INTERVAL_MINUTES) * INTERVAL_MINUTES)

  const labels = []
  const formatter = date => date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
  for (let i = 0; i < TOTAL; i++) 
    labels.push(formatter(new Date(now.getTime() - (TOTAL - 1 - i) * INTERVAL_MINUTES * 60000)))
  
  const legendElement = document.querySelector('#legend')
  legendElement.innerHTML = LEGEND.map(legend =>
    `<span class="flex items-center gap-1.5"><span class="inline-block w-3 h-3 rounded-sm" style="background:${legend.color}"></span>${legend.name}</span>`
  ).join("")

  if (!chartsInstances["logsPerTime"])
    chartsInstances["logsPerTime"] = new Chart(document.querySelector('#logsPerTime'), {
      type: 'bar',
      data: {
        labels: data.historic.labels,
        datasets: LEGEND.map((legend, i) => ({
          label: legend.name,
          data: data.historic.data[i],
          backgroundColor: legend.color,
          borderWidth: 0,
          categoryPercentage: 1,
          barPercentage: 0.8,
        })),
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: {
          duration: 0
        },
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#262626',
            titleColor: '#e5e5e5',
            bodyColor: '#d4d4d4',
            padding: 10,
          },
        },
        scales: {
          x: {
            stacked: true,
            grid: { display: false },
            ticks: { color: '#334155', maxRotation: 0, autoSkip: true, maxTicksLimit: 9 },
          },
          y: {
            stacked: true,
            beginAtZero: true,
            grid: { color: '#cbd5e1' },
            border: { display: false },
            ticks: { color: '#334155' }
          },
        },
      },
    })
  else {
    chartsInstances["logsPerTime"].data.labels = data.historic.labels
    chartsInstances["logsPerTime"].data.datasets = LEGEND.map((legend, i) => ({
      label: legend.name,
      data: data.historic.data[i],
      backgroundColor: legend.color,
      borderWidth: 0,
      categoryPercentage: 1,
      barPercentage: 0.8,
    }))
    chartsInstances["logsPerTime"].update()
  }

  if (!data.server.labels) {
    document.querySelector('#serversWithErrors').innerHTML = "<div class='w-full h-hull flex items-center justify-center'>Não há servidores com erros</div>"
  } else {
    if (!chartsInstances["serversWithErrors"]) {
      chartsInstances["serversWithErrors"] = new Chart(document.querySelector('#serversWithErrors'), {
        type: "doughnut",
        data: {
          labels: data.server.labels,
          datasets: [{
            data: data.server.data,
            borderWidth: 0
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: {
            duration: 0
          },
          plugins: {
            legend: {
              position: 'bottom',
              labels: {
                color: '#1e293b',
                font: {
                  family: "'Exo 2', sans-serif",
                  weight: 'normal'
                },
              }
            }
          }
        }
      })
    } 
    else {
      chartsInstances["serversWithErrors"].data.labels = data.server.labels
      chartsInstances["serversWithErrors"].data.datasets[0].data = data.server.data
      chartsInstances["serversWithErrors"].update()
    }
  }
}

const loadKpis = (data, lastModification) => {
  const STATUS_COLORS = {
  "Operação Normal": { border: "border-green-600", text: "text-green-600" },
  "Capacidade Levemente Reduzida": { border: "border-lime-500", text: "text-lime-500" },
  "Capacidade Reduzida": { border: "border-yellow-500", text: "text-yellow-500" },
  "Capacidade Moderadamente Reduzida": { border: "border-orange-500", text: "text-orange-500" },
  "Capacidade Criticamente Reduzida": { border: "border-rose-600", text: "text-rose-600" },
  }

  const statusCardElement = document.querySelector("#statusCard")
  const statusElement = document.querySelector("#status")
  const errorRateCardElement = document.querySelector("#errorRateCard")
  const errorRateElement = document.querySelector("#errorRate")
  const logsTotalElement = document.querySelector("#logsTotal")
  const logsInfoElement = document.querySelector("#logsInfo")
  const logsWarnElement = document.querySelector("#logsWarn")
  const logsErrorElement = document.querySelector("#logsError")
  const errorCountingCardElement = document.querySelector("#errorCountingCard")
  const errorCountingElement = document.querySelector("#errorCounting")
  const statusQtdElement = document.querySelector("#statusQtd")

  statusElement.innerText = data.status.message
  errorRateElement.innerText = data.errorRate + "%"
  logsTotalElement.innerText = data.logsVolume.total
  logsInfoElement.innerText = data.logsVolume.infos
  logsWarnElement.innerText = data.logsVolume.warnings
  logsErrorElement.innerText = data.logsVolume.errors
  errorCountingElement.innerText = data.errorCounting
  statusQtdElement.innerText = data.status.activeContainersCount + " containers ativos e " + data.status.containersCount + " containers no total." 

  if (data.errorRate > 5) {
    errorRateCardElement.classList.replace("border-slate-900", "border-rose-600")
    errorRateCardElement.classList.add("text-rose-600")
  } else if (data.errorRate > 1) {
    errorRateCardElement.classList.replace("border-slate-900", "border-orange-500")
    errorRateCardElement.classList.add("text-orange-500")
  } else if (data.errorRate == 0) {
    errorRateCardElement.classList.replace("border-slate-900", "border-green-600")
    errorRateCardElement.classList.add("text-green-600")
  }

  if (data.errorCounting >= 3) {
    errorCountingCardElement.classList.replace("border-slate-900", "border-rose-600")
    errorCountingCardElement.classList.add("text-rose-600")
  } else if (data.errorCounting >= 1) {
    errorCountingCardElement.classList.replace("border-slate-900", "border-orange-500")
    errorCountingCardElement.classList.add("text-orange-500")
  } else if (data.errorRate == 0) {
    errorCountingCardElement.classList.replace("border-slate-900", "border-green-600")
    errorCountingCardElement.classList.add("text-green-600")
  }

  const color = STATUS_COLORS[data.status.message]
  if (color) {
    statusCardElement.classList.replace("border-slate-900", color.border)
    statusCardElement.classList.add(color.text)
  }

  document.querySelector("#lastModification").innerText = lastModification
} 

const loadLogs = (data) => {
  const containerElement = document.querySelector("#logsSection")
  let html = ""
  let i = 0
  
  const localStorageLogs = JSON.parse(localStorage.getItem("logs")) || {}
  
  if (!localStorageLogs)
    localStorage.setItem("logs", JSON.stringify({}))
  
  const keys = Object.keys(localStorageLogs)
  data.forEach(log => {
    if (log.stacktrace)
      if (!keys.includes(log.stacktrace))
        localStorageLogs[log.stacktrace] = null
      
      const resumeComponent = `
      <div class="flex gap-1 text-sm items-center pt-3 pb-1">
      <span class="h-px w-full flex-1 bg-slate-400"></span>
      <span class="font-bold">Resumo gerado por IA</span>
      <span class="h-px w-full flex-1 bg-slate-400"></span>
      </div>
      <div class="flex flex-col gap-1 text-sm items-center pt-1 w-full">
      <p class="font-normal font-sans">${localStorageLogs[log.stacktrace]}</p>
      </div>
      `
      
      const stacktrace = !log.stacktrace ? "" : `
      <div id="button-${i}" class="flex gap-1 text-sm items-center pt-1 cursor-pointer" onclick="handleStacktrace(${i})">
      <i class="ph ph-caret-down text-lg" id="icon-${i}"></i>
      <span>Mostrar Stacktrace</span>
      <span class="h-px w-full flex-1 bg-slate-400"></span>
      </div>
      <div id="text-${i}" class="text-sm font-semibold font-mono p-1 overflow-x-auto hidden">
      <span class="h-px w-full flex-1 bg-slate-400"></span>
      <p>${log.stacktrace}</p>
      </div>
      `
      
      let instances = `
      <div id="i-button-${i}" class="flex gap-1 text-sm items-center pt-1 cursor-pointer" onclick="handleInstance(${i})">
      <i class="ph ph-caret-down text-lg"></i>
      <span>Mostrar Instâncias Afetadas</span>
      <span class="h-px w-full flex-1 bg-slate-400"></span>
      </div>
      <div id="i-text-${i}" class="text-sm font-semibold font-mono p-1 flex-wrap gap-1 hidden">
      `
      
      for (const key in log.instances) {
        instances += `
        <span class="flex">
        <span class="px-2 py-1 bg-blue-500/90 w-fit rounded-l-full text-center flex items-center">${key}</span>
        <span class="px-2 py-1 bg-slate-500/90 w-fit rounded-r-full">${log.instances[key].join(" | ")}</span>
        </span>
        `
      }
      
      instances += "</div>"
      
      const resumeButtonComponent = `
        <button id="resume-button-${i}" class="w-fit rounded-full bg-blue-600 p-2 px-3 flex gap-1 justify-center items-center cursor-pointer text-slate-50 hover:bg-blue-700 transition-all my-2" onclick="resumeStacktrace('${log.stacktrace}', '${log.message}', ${i})">
          <i class="ph ph-sparkle text-xl"></i><span>Resumir</span>
        </button>
      `

      const resume = `
        ${!localStorageLogs[log.stacktrace] ? resumeButtonComponent : resumeComponent }
      `

    html += `
      <div class="bg-slate-100 w-full h-fit flex-1 rounded-md p-4 relative">
        <div class="inline-flex gap-2 text-sm items-center">
          <i class="ph ph-warning text-lg"></i>
          <p>${log.level}</p>
          <span>|</span>
          <p>${log.initialDate} - ${log.endDate}</p>
          <span>|</span>
          <p>${log.scope}</p>
          <span>|</span>
          <p>x${log.count}</p>
        </div>
        <div class="text-sm font-semibold font-mono p-1 overflow-x-auto">
          <p>${log.message}</p>
        </div>
        ${stacktrace}
        ${instances}
        ${log.level === "ERROR" ? resume : ""}
      </div>
    `

    i++
  });

  containerElement.innerHTML = html
  localStorage.setItem("logs", JSON.stringify(localStorageLogs))
}

const getData = async () => {
  const rawResponse = await fetch("http://18.206.52.180:8081/dashboard", {
    method: "GET",
    credentials: "include"
  })

  if (!rawResponse.ok)
    return null // implementar toast

  const response = await rawResponse.json()
  const data = JSON.parse(response.data)

  return data
}

const handleStacktrace = (id) => {
  const buttonElement = document.querySelector(`#button-${id}`)
  const textElement = document.querySelector(`#text-${id}`)
  

  if (textElement.classList.contains("hidden")) {
    textElement.classList.replace("hidden", "block")
    buttonElement.innerHTML = `
        <i class="ph ph-caret-up text-lg"></i>
        <span>Esconder Stacktrace</span>
        <span class="h-px w-full flex-1 bg-slate-400"></span>
    `
    
  } else {
    textElement.classList.replace("block", "hidden")
    buttonElement.innerHTML = `
        <i class="ph ph-caret-down text-lg"></i>
        <span>Mostrar Stacktrace</span>
        <span class="h-px w-full flex-1 bg-slate-400"></span>
    `
  }
}

const handleInstance = (id) => {
  const buttonElement = document.querySelector(`#i-button-${id}`)
  const textElement = document.querySelector(`#i-text-${id}`)

  if (textElement.classList.contains("hidden")) {
    textElement.classList.replace("hidden", "flex")
    buttonElement.innerHTML = `
        <i class="ph ph-caret-up text-lg"></i>
        <span>Esconder Instâncias Afetadas</span>
        <span class="h-px w-full flex-1 bg-slate-400"></span>
    `
  } else {
    textElement.classList.replace("flex", "hidden")
    buttonElement.innerHTML = `
        <i class="ph ph-caret-down text-lg"></i>
        <span>Mostrar Instâncias Afetadas</span>
        <span class="h-px w-full flex-1 bg-slate-400"></span>
    `
  }
}


const resumeStacktrace = async (stacktrace, message, i) => {
  const buttonElement = document.querySelector(`#resume-button-${i}`)

  buttonElement.innerHTML = `<i class="ph ph-spinner animate-spin duration-1000 text-xl"></i><span clas>Resumindo...</span>`

  const body = {
    message,
    stacktrace
  }

  const response = await fetch("http://18.206.52.180:8081/ai/resume/stacktrace", {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(body)
  })

  if (!response.ok)
    return console.log(responseJson.message || "algo deu errado")

  const responseJson = await response.json()

  const data = await responseJson.data

  const localStorageLogs = JSON.parse(localStorage.getItem("logs")) || {}
  
  if (!localStorageLogs)
    localStorage.setItem("logs", JSON.stringify({}))
  
  localStorageLogs[stacktrace] = data

  localStorage.setItem("logs", JSON.stringify(localStorageLogs))
  const localData = JSON.parse(localStorage.getItem("data"))

  loadLogs(localData.logs)

  console.log(data)
}