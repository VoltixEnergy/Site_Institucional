// const AWS = require("aws-sdk");

// const s3 = new AWS.S3();
const BUCKET_URL = process.env.S3_BUCKET_GOLD_URL || "https://voltix-s3-bucket-gold.s3.amazonaws.com";

const database = require("../database/config");


async function buscarServidoresBucket(empresaId) {

    // const params = {
    //     Bucket: process.env.BUCKET_NAME,
    //     Key: `gold/comparacao/${empresaId}.json`
    // };

    
    // console.log("BUSCANDO:", params);
    
    
    try {
      
      // const arquivo = await s3.getObject(params).promise();
      const arquivo = await fetch(`${BUCKET_URL}/comparacao/${empresaId}.json`)

        console.log("1 - ARQUIVO ENCONTRADO");

        const dados = await  arquivo.json()

        console.log("2 - JSON CONVERTIDO");
        console.log("Dados:", dados);

        if (!Array.isArray(dados)) {
            throw new Error("O JSON não contém uma lista de servidores.");
        }

        // 3. Consultar o banco de dados
        const resultado = await database.executar(`
    SELECT id, status
    FROM instancia
    WHERE empresa_id = ?;
`, [empresaId]);

        console.log("3 - CONSULTA MYSQL EXECUTADA");
        console.log("Resultado:", resultado);

        // 4. Associar o status aos servidores
        dados.forEach(servidor => {

            const instancia = resultado.find(
                item => item.id == servidor.servidor
            );

            if (instancia) {
                servidor.status = instancia.status;
            }

        });

        console.log("4 - SERVIDORES PROCESSADOS");
        console.log(dados);

        return dados;

    } catch (erro) {

        console.error("ERRO AO BUSCAR SERVIDORES:");
        console.error(erro.message);
        console.error(erro.stack);

    }
}


module.exports = {
    buscarServidoresBucket
};