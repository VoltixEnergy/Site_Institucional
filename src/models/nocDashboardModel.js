
const database = require("../database/config");


// =====================================================
// BUSCAR COMPONENTES E MÉTRICAS DOS SERVIDORES
// =====================================================

function AddComponentes(empresaId) {

    const instrucaoSql = `
        SELECT
            i.id AS id,
            i.id AS instancia_id,
            i.nome AS nome,
            i.nome AS regiao,
            i.endereco_mac,
            i.descricao,
            i.status,

            c.tipo AS componente,
            e.nome AS especificacao,

            m.maximo AS max,
            m.minimo AS min,
            m.unidade_medida,
            m.especificacao_id

        FROM instancia i

        LEFT JOIN metrica m
            ON m.instancia_id = i.id
            AND m.deletado_em IS NULL

        LEFT JOIN especificacao e
            ON e.id = m.especificacao_id

        LEFT JOIN componente c
            ON c.id = e.componente_id

        WHERE i.empresa_id = ?
            AND i.deletado_em IS NULL

        ORDER BY i.nome, c.tipo, e.nome;
    `;

    return database.executar(instrucaoSql, [empresaId]);
}


// =====================================================
// PESQUISAR SERVIDOR PELO NOME
// =====================================================

async function pesquisar(nome, empresaId) {

    const instrucaoSql = `
        SELECT
            i.id AS id,
            i.id AS instancia_id,
            i.nome AS nome,
            i.nome AS regiao,
            i.endereco_mac,
            i.descricao,
            i.status,

            c.tipo AS componente,
            e.nome AS especificacao,

            m.maximo AS max,
            m.minimo AS min,
            m.unidade_medida,
            m.especificacao_id

        FROM instancia i

        LEFT JOIN metrica m
            ON m.instancia_id = i.id
            AND m.deletado_em IS NULL

        LEFT JOIN especificacao e
            ON e.id = m.especificacao_id

        LEFT JOIN componente c
            ON c.id = e.componente_id

        WHERE i.empresa_id = ?
            AND i.nome LIKE ?
            AND i.deletado_em IS NULL

        ORDER BY i.nome, c.tipo, e.nome;
    `;

    return await database.executar(
        instrucaoSql,
        [empresaId, `%${nome}%`]
    );
}


// =====================================================
// BUSCAR ALERTAS DA EMPRESA
// =====================================================

function buscarAlertasPorEmpresa(empresaId) {

    const instrucaoSql = `
        SELECT
            a.id,
            a.tipo,
            c.tipo as componente_tipo,
            a.descricao,
            a.criado_em,
            a.enviado_em,
            a.metrica_id,
            m.instancia_id,
            i.nome AS servidor
        FROM alerta a

        INNER JOIN metrica m
            ON a.metrica_id = m.id

        INNER JOIN especificacao e
            ON e.id = m.especificacao_id    

        INNER JOIN componente c
            ON c.id = e.componente_id

        INNER JOIN instancia i
            ON m.instancia_id = i.id

        WHERE i.empresa_id = ?
            AND i.deletado_em IS NULL
            AND m.deletado_em IS NULL
            AND a.criado_em >= CURDATE()
            AND a.criado_em < CURDATE() + INTERVAL 1 DAY

        ORDER BY a.criado_em DESC;
    `;

    return database.executar(
        instrucaoSql,
        [empresaId]
    );
}


module.exports = {
    pesquisar,
    buscarAlertasPorEmpresa,
    AddComponentes
};
