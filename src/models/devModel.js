const AWS = require("aws-sdk");

const s3 = new AWS.S3();

async function buscarServidoresBucket(empresaId) {

    const params = {
        Bucket: process.env.BUCKET_NAME,
        Key: `gold/comparacao/${empresaId}.json`
    };

    console.log("BUSCANDO:", params);


    try {

        const arquivo = await s3.getObject(params).promise();

        console.log("ARQUIVO ENCONTRADO");


        const dados = JSON.parse(
            arquivo.Body.toString()
        );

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