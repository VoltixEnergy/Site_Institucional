const serverModel = require("../models/devModel");


async function BuscarServidor(req, res) {

    try {

        const empresaId = req.token.companyId;


        const servidores = await serverModel.buscarServidoresBucket(empresaId);


        res.status(200).json(servidores);


    } catch (erro) {

    console.error("ERRO REAL DO BUCKET:");
    console.error(erro);


    return res.status(500).json({
        mensagem: "Erro ao buscar dados do bucket",
        erro: erro.message || erro
    });

}

}


module.exports = {
    BuscarServidor
};