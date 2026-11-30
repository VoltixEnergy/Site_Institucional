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

// Botão da dash NOC -> nome da métrica (especificacao.nome), o mesmo que a ETL usa no JSON do Gold
const COMPONENTE_PARA_METRICA = {
  cpu: "cpu_use_percent",
  ram: "ram_use_percent",
  disk: "disk_use_percent",
  upload: "network_sent",
  download: "network_received",
  lostPackges: "package_drop_total"
};

function nomeDaMetrica(component) {
  return COMPONENTE_PARA_METRICA[component] || null;
}

const dois = (n) => String(n).padStart(2, "0");

async function buscarInstancias(empresaId) {
  const query = `
    SELECT id, endereco_mac FROM voltix.instancia
    WHERE empresa_id = ? AND deletado_em IS NULL
    ORDER BY id
  `;

  return await database.executar(query, [empresaId])
}

async function buscarInstanciaPorId(instanciaId, empresaId) {
  const query = `
    SELECT id, endereco_mac FROM voltix.instancia
    WHERE id = ? AND empresa_id = ? AND deletado_em IS NULL
  `;

  return await database.executar(query, [instanciaId, empresaId])
}

async function buscarMetricasPeloInstanciaId (instanciaId, empresaId) {
  const query = `
    SELECT metrica.id, especificacao.nome, metrica.maximo, metrica.minimo, metrica.unidade_medida FROM voltix.metrica
    JOIN voltix.instancia ON metrica.instancia_id = instancia.id
    JOIN voltix.especificacao ON metrica.especificacao_id = especificacao.id
    WHERE instancia.id = ? AND instancia.empresa_id = ?
      AND metrica.deletado_em IS NULL AND instancia.deletado_em IS NULL
  `;

  return await database.executar(query, [instanciaId, empresaId])
}

async function buscarAlertas(component, instanciaId, empresaId) {
  const filtroComponente = component ? "AND especificacao.nome = ?" : "";

  const query = `
    SELECT alerta.enviado_em, alerta.tipo, alerta.descricao, especificacao.nome AS metrica
    FROM voltix.alerta
    JOIN voltix.metrica
    ON alerta.metrica_id = metrica.id
    JOIN voltix.especificacao
    ON metrica.especificacao_id = especificacao.id
    JOIN voltix.instancia
    ON metrica.instancia_id = instancia.id
    WHERE instancia.id = ? AND instancia.empresa_id = ?
    ${filtroComponente}
    ORDER BY alerta.enviado_em DESC
    LIMIT 20
  `;

  const params = [instanciaId, empresaId];
  if (component) params.push(nomeDaMetrica(component));

  return await database.executar(query, params)
}

// Quantidade de alertas de um componente em um mês (year/month: 1 a 12) de uma instância
async function contagemAlrtasMensais(component, instanciaId, empresaId, year, month) {
  const query = `
  SELECT COUNT(*) AS quantidade
  FROM voltix.alerta
  JOIN voltix.metrica
  ON alerta.metrica_id = metrica.id
  JOIN voltix.especificacao
  ON metrica.especificacao_id = especificacao.id
  JOIN voltix.instancia
  ON metrica.instancia_id = instancia.id
  WHERE alerta.enviado_em >= ? AND alerta.enviado_em < ?
  AND especificacao.nome = ? AND instancia.id = ? AND instancia.empresa_id = ?
  `;

  const proximoAno = month === 12 ? year + 1 : year;
  const proximoMes = month === 12 ? 1 : month + 1;

  const inicio = `${year}-${dois(month)}-01`;
  const fim = `${proximoAno}-${dois(proximoMes)}-01`;

  return await database.executar(query, [inicio, fim, nomeDaMetrica(component), instanciaId, empresaId])
}

// Quantidade de alertas de um componente por tipo (-1 abaixo do mínimo, 0 perto do máximo, 1 acima do máximo)
async function contagemAlrtasByType(component, instanciaId, empresaId, type) {
  const query = `
  SELECT COUNT(*) AS quantidade
  FROM voltix.alerta
  JOIN voltix.metrica
  ON alerta.metrica_id = metrica.id
  JOIN voltix.especificacao
  ON metrica.especificacao_id = especificacao.id
  JOIN voltix.instancia
  ON metrica.instancia_id = instancia.id
  WHERE especificacao.nome = ? AND alerta.tipo = ?
  AND instancia.id = ? AND instancia.empresa_id = ?
  `;

  return await database.executar(query, [nomeDaMetrica(component), type, instanciaId, empresaId])
}

async function contagemTodayAlerts(instanciaId, empresaId) {
  const query = `
  SELECT COUNT(*) AS quantidade
  FROM voltix.alerta
  JOIN voltix.metrica
  ON alerta.metrica_id = metrica.id
  JOIN voltix.instancia
  ON metrica.instancia_id = instancia.id
  WHERE DATE(alerta.enviado_em) = CURRENT_DATE()
  AND instancia.id = ? AND instancia.empresa_id = ?
  `;

  return await database.executar(query, [instanciaId, empresaId])
}

module.exports = {
  buscarPorCnpj, 
  buscarPorId, 
  cadastrar, 
  listar, 
  cadastrarEmpresa,
  buscarNomePeloId,
  buscarInstancias,
  buscarInstanciaPorId,
  nomeDaMetrica,
  buscarMetricasPeloInstanciaId,
  buscarAlertas,
  contagemAlrtasMensais,
  contagemAlrtasByType,
  contagemTodayAlerts
};


