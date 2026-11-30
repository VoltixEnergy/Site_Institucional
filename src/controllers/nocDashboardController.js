const nocDashboardModel = require("../models/nocDashboardModel");
const BUCKET_URL = process.env.S3_BUCKET_GOLD_URL || "https://voltix-s3-bucket-gold.s3.us-east-1.amazonaws.com";
    "";

function AddComponentes(req, res) {

    const { role, companyId: empresaId } = req.token;

    if (role !== 1){
      return res.status(401).json({
        mensagem: "Somente Gestores de TI têm acesso aos servidores do sistema."
      })
    }

    nocDashboardModel.AddComponentes(

        empresaId
    )
        .then(function (resultado) {

            res.status(201).json(resultado);

        })
        .catch(function (erro) {

            console.log(erro);

            res.status(500).json(erro);

        });
}



async function buscarserverPorEmpresa(req, res) {

    const {companyId: empresaId } = req.token;

    try {
        const resultado = await nocDashboardModel.AddComponentes(empresaId);

        return res.status(200).json({
            data: resultado
        });

    } catch (erro) {
        console.error("Erro ao buscar servidores:", erro);

        return res.status(500).json({
            mensagem: "Erro ao buscar servidores.",
            erro: erro.message
        });
    }
}




function pesquisar(req, res) {

    const nome = req.params.nome;
    const { role, companyId: empresaId } = req.token;

    if (role !== 1){
      return res.status(401).json({
        mensagem: "Somente Gestores de TI têm acesso aos servidores do sistema."
      })
    }

    nocDashboardModel.pesquisar(nome, empresaId)
        .then(function (resultado) {

            res.status(200).json(resultado);

        })
        .catch(function (erro) {

            console.log(erro);

            res.status(500).json(erro);

        });
}


async function buscarAlertasPorEmpresa(req, res) {
  const responseBody = {
    message: "",
    data: {}
  };

  const { companyId } = req.token;

  try {
    const resultado = await nocDashboardModel.buscarAlertasPorEmpresa(companyId);

    responseBody.message = resultado.length ? "" : "Nenhum alerta encontrado.";
    responseBody.data = resultado;
    return res.status(200).json(responseBody);

  } catch (erro) {

    console.error(erro);

    responseBody.message = "Algo deu errado. Tente novamente mais tarde.";
    return res.status(500).json(responseBody);

  }
}





async function buscarDadosAtuais(req, res) {
    const { companyId } = req.token;

    try {
        const url = `${BUCKET_URL}/gold/${companyId}.json`;

        console.log("Buscando arquivo:", url);

        const resposta = await fetch(url);

        if (!resposta.ok) {
            return res.status(resposta.status).json({
                mensagem: "Não foi possível encontrar os dados da empresa no S3.",
                erro: `HTTP ${resposta.status}`
            });
        }

        const dados = await resposta.json();

        return res.status(200).json(dados);

    } catch (erro) {
        console.error("Erro ao buscar dados atuais:", erro);

        return res.status(500).json({
            mensagem: "Erro ao carregar dados atuais dos servidores.",
            erro: erro.message
        });
    }
}

async function buscarDadosEspecificos (req, res) {
  const responseBody = { message: "", data: {} };
  const { companyId } = req.token;

  try {
    const resposta = await fetch(`${BUCKET_URL}/noc/${companyId}.json`);

    if (resposta.status === 404 || resposta.status === 403) {
      responseBody.message = "Ainda não há dados para essa empresa";
      return res.status(404).json(responseBody);
    }
    if (!resposta.ok) throw new Error(`S3 respondeu ${resposta.status}`);

    responseBody.data = await resposta.json();
    return res.status(200).json(responseBody);
  } catch (erro) {
    console.error(erro);
    responseBody.message = "Algo deu errado. Tente novamente mais tarde";
    return res.status(500).json(responseBody);
  }
}

module.exports = {
    buscarDadosEspecificos,
    pesquisar,
    buscarserverPorEmpresa,
    buscarAlertasPorEmpresa,
    AddComponentes,
    buscarDadosAtuais
};