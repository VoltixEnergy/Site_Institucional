let graficoHardware;
let graficoRede;


document.addEventListener("DOMContentLoaded", function () {

    
const configComum = {
    responsive: true,
    maintainAspectRatio: false,

    plugins: {
        legend: {
            position: 'top'
        }
    },

    scales: {
        y: {
            beginAtZero: true,
            min: 0,
            max: 100,
            ticks: {
                callback: function (valor) {
                    return valor + '%';
                }
            }
        }
    }
};


const configComumRede = {
    responsive: true,
    maintainAspectRatio: false,

    plugins: {
        legend: {
            position: 'top'
        }
    },

    scales: {
        y: {
            beginAtZero: true,
            min: 0,
            ticks: {
                callback: function (valor) {
                    return valor + 'KB/s';
                }
            }
        }
    }
};




    const ctxHardware = document
        .getElementById('graficoHardware')
        .getContext('2d');


    graficoHardware = new Chart(ctxHardware, {

        type: 'bar',

        data: {

            labels: [
                'CPU',
                'RAM',
                'Disco'
            ],

            datasets: [

                {
                    label: 'Penúltima',
                    data: [0,0,0],
                    backgroundColor: '#3b71f3'
                },

                {
                    label: 'Atual',
                    data: [0,0,0],
                    backgroundColor: '#a78bfa'
                }

            ]

        },

        options: configComum

    });



    const ctxRede = document
        .getElementById('graficoRede')
        .getContext('2d');


    graficoRede = new Chart(ctxRede, {

        type: 'bar',

        data: {

            labels: [
                'Recebida',
                'Enviada'
            ],

            datasets: [

                {
                    label: 'Penúltima',
                    data: [0,0,0],
                    backgroundColor: '#3b71f3'
                },

                {
                    label: 'Atual',
                    data: [0,0,0],
                    backgroundColor: '#a78bfa'
                }

            ]

        },

        options: configComumRede

    });


});



function atualizarGraficos(servidor){


    // HARDWARE

    graficoHardware.data.datasets[0].data = [

        servidor.penultima.cpu,
        servidor.penultima.ram,
        servidor.penultima.disco

    ];


    graficoHardware.data.datasets[1].data = [

        servidor.atual.cpu,
        servidor.atual.ram,
        servidor.atual.disco

    ];


    graficoHardware.update();



    // REDE

    graficoRede.data.datasets[0].data = [

        servidor.penultima.rede_recebida,
        servidor.penultima.rede_enviada

    ];


    graficoRede.data.datasets[1].data = [

        servidor.atual.rede_recebida,
        servidor.atual.rede_enviada

    ];


    graficoRede.update();

}