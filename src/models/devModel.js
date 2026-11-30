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

        // 1. Buscar o arquivo no S3
        const arquivo = await s3.getObject(params).promise();

        console.log("1 - ARQUIVO ENCONTRADO");

        // 2. Converter o JSON
        const dados = JSON.parse(
            arquivo.Body.toString("utf-8")
        );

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

        throw erro;
    }
}


module.exports = {
    buscarServidoresBucket
};