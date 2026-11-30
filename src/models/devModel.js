const AWS = require("aws-sdk");

const s3 = new AWS.S3();

const database = require("../database/config");

async function buscarServidoresBucket(empresaId) {

    const params = {
        Bucket: process.env.BUCKET_NAME,
        Key: `gold/comparacao/${empresaId}.json`
    };

    console.log("BUSCANDO:", params);


    try {

        const arquivo = await s3.getObject(params).promise();

        console.log("ARQUIVO ENCONTRADO");

        // começo
        const dados = JSON.parse(
            arquivo.Body.toString()
        );

        const resultado = await database.executar(`
          SELECT id, status
          FROM instancia
          WHERE empresa_id = '${empresaId}';
          `);

        dados.forEach(servidor => {

            const instancia = resultado.find(
                item => item.id == servidor.servidor
            );

            if (instancia) {
                servidor.status = instancia.status;
            }

        });
        // fim

        console.log("JSON DO BUCKET:");
        console.log(dados);

        return dados;


    } catch (erro) {

        console.log("ERRO S3:");
        console.log(JSON.stringify(erro, null, 2));


        throw erro;

    }

}

module.exports = {
    buscarServidoresBucket
};