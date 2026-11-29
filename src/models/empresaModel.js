const database = require("../database/config");

async function buscarPorId(id) {
  const instrucaoSql = `SELECT * FROM empresa WHERE id = ?`;

  return await database.executar(instrucaoSql, [id]);
}

async function listar() {
  const instrucaoSql = `SELECT id, razao_social, cnpj, codigo_ativacao FROM empresa`;

  return await database.executar(instrucaoSql);
}

async function buscarPorCnpj(cnpj) {
  const instrucaoSql = `SELECT * FROM empresa WHERE cnpj = ?`;

  return await database.executar(instrucaoSql, [cnpj]);
}

async function cadastrar(razaoSocial, cnpj) {
  const instrucaoSql = `INSERT INTO empresa (id, razao_social, cnpj) VALUES (?, ?)`;

  return await database.executar(instrucaoSql, [gerarUuid(),razaoSocial, cnpj]);
}

async function cadastrarEmpresa(cnpj, nomeFantasia, razaoSocial) {
    const instrucaoSql = `
        INSERT INTO empresa (cnpj, nome_fantasia, razao_social) VALUES (?, ?, ?);
    `
  
    console.log("Executando a instrução SQL: \n" + instrucaoSql);
    
    return await database.executar(instrucaoSql, [cnpj, nomeFantasia, razaoSocial]);
}

async function buscarNomePeloId (id) {
  const query = "select nome_fantasia from empresa where id = ? and deletado_em is null"

  return await database.executar(query, [id])
}

async function buscarMetricasPeloInstanciaId (id) {
  const query = `
    SELECT especificacao.nome, metrica.maximo, metrica.minimo, metrica.unidade_medida FROM voltix.metrica
    JOIN voltix.instancia ON metrica.instancia_id = instancia.id
    JOIN voltix.especificacao ON metrica.especificacao_id = especificacao.id
    WHERE instancia.id = ?
  `;

  return await database.executar(query, [id])
}

async function buscarAlertas(componentType, companyId) {
  const query = `
    SELECT alerta.enviado_em, componente.tipo, alerta.descricao
    FROM voltix.alerta
    JOIN voltix.metrica
    ON alerta.metrica_id = metrica.id
    JOIN voltix.especificacao
    ON metrica.especificacao_id = especificacao.id
    JOIN voltix.componente
    ON especificacao.componente_id = componente.id
    JOIN voltix.instancia
    ON metrica.instancia_id = instancia.id
    WHERE componente.tipo = ? AND instancia.empresa_id = ?
    ORDER BY alerta.enviado_em DESC
  `;

  return await database.executar(query, [componentType, companyId])
}

async function contagemAlrtasMensais(component, month) {
  const query = `
  SELECT COUNT(*) AS quantidade
  FROM voltix.alerta
  JOIN voltix.metrica
  ON alerta.metrica_id = metrica.id
  JOIN voltix.especificacao
  ON metrica.especificacao_id = especificacao.id
  JOIN voltix.componente
  ON especificacao.componente_id = componente.id
  WHERE alerta.enviado_em 
  BETWEEN ? AND ?
  AND componente.tipo = ?
  `;

  const date = new Date(); 

  const date1 = `${date.getFullYear()}-${month}-31`;
  const date2 = `${date.getFullYear()}-${month}-01`;

  return await database.executar(query, [date1, date2, component])
}

async function contagemAlrtasByType(component, type) {
  const query = `
  SELECT COUNT(*) AS quantidade
  FROM voltix.alerta
  JOIN voltix.metrica
  ON alerta.metrica_id = metrica.id
  JOIN voltix.especificacao
  ON metrica.especificacao_id = especificacao.id
  JOIN voltix.componente
  ON especificacao.componente_id = componente.id
  WHERE componente.tipo = ? AND alerta.tipo = ?
  `;

  return await database.executar(query, [component, type])
}

async function contagemTodayAlerts() {
  const query = `
  SELECT COUNT(*) AS quantidade
  FROM voltix.alerta
  JOIN voltix.metrica
  ON alerta.metrica_id = metrica.id
  JOIN voltix.especificacao
  ON metrica.especificacao_id = especificacao.id
  JOIN voltix.componente
  ON especificacao.componente_id = componente.id
  WHERE alerta.enviado_em = CURRENT_DATE()
  `;

  return await database.executar(query)
}

module.exports = {
  buscarPorCnpj, 
  buscarPorId, 
  cadastrar, 
  listar, 
  cadastrarEmpresa,
  buscarNomePeloId,
  buscarMetricasPeloInstanciaId,
  buscarAlertas,
  contagemAlrtasMensais,
  contagemAlrtasByType,
  contagemTodayAlerts
};


