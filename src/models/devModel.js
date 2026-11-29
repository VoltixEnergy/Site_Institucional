// const AWS = require("aws-sdk");

// const s3 = new AWS.S3();
const BUCKET_URL = process.env.S3_BUCKET_GOLD_URL || "https://voltix-s3-bucket-gold.s3.amazonaws.com";

async function buscarServidoresBucket(empresaId) {

    // const params = {
    //     Bucket: process.env.BUCKET_NAME,
    //     Key: `gold/comparacao/${empresaId}.json`
    // };

    
    // console.log("BUSCANDO:", params);
    
    
    try {
      
      // const arquivo = await s3.getObject(params).promise();
      const arquivo = await fetch(`${BUCKET_URL}/comparacao/${empresaId}.json`)

        console.log("ARQUIVO ENCONTRADO");


        const dados = arquivo.json()

        console.log("JSON DO BUCKET:");
        console.log(dados);

        return dados;


    } catch (erro) {

        console.log("ERRO S3:");
        console.log(JSON.stringify(erro, null, 2));


    }

}

module.exports = {
    buscarServidoresBucket
};