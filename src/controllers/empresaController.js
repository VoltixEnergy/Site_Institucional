const empresaModel = require("../models/empresaModel")

async function buscarPorCnpj(req, res) {
  const { cnpj } = req.query

  const retorno = { 
    mensagem: "", 
    dados: {} 
  }

  if (!cnpj) {
    retorno.mensagem = "CNPJ inválido."
    return res.status(400).json(retorno)
  }

  try {
    const resultado = await empresaModel.buscarPorCnpj(cnpj)

    retorno.dados = resultado
    retorno.mensagem = resultado.length ? "" : "Nenhuma empresa encontrada."

    return res.status(200).json(retorno)
  } catch (e) {
    console.error(e)
    retorno.mensagem = "Algo deu errado. Tente novamente mais tarde."
    return res.status(500).json(retorno)
  }
}

async function listar(req, res) {
  const retorno = { 
    mensagem: "", 
    dados: {} 
  }

  try {
    const resultado = await empresaModel.listar()

    retorno.dados = resultado

    return res.status(200).json(retorno)
  } catch (e) {
    console.error(e)
    retorno.mensagem = "Algo deu errado. Tente novamente mais tarde."
    return res.status(500).json(retorno)
  }
}

async function buscarPorId(req, res) {
  const { id } = req.params

  const retorno = { 
    mensagem: "", 
    dados: {}
  }

  if (!id) {
    retorno.mensagem = "ID inválido."
    return res.status(400).json(retorno)
  }

  try {
    const resultado = await empresaModel.buscarPorId(id)

    retorno.dados = resultado
    retorno.mensagem = resultado.length ? "" : "Nenhuma empresa encontrada."

    return res.status(200).json(retorno)
  } catch (e) {
    console.error(e)
    retorno.mensagem = "Algo deu errado. Tente novamente mais tarde."
    return res.status(500).json(retorno)
  }
}

async function cadastrarEmpresa(req, res) {
  const { cnpj, nomeFantasia, razaoSocial } = req.body

  const retorno = { 
    mensagem: "", 
    dados: {} 
  }

  if (!cnpj) {
    retorno.mensagem = "CNPJ inválido."
    return res.status(400).json(retorno)
  }
  if (!nomeFantasia) {
    retorno.mensagem = "Nome fantasia inválido."
    return res.status(400).json(retorno)
  }
  if (!razaoSocial) {
    retorno.mensagem = "Razão social inválido."
    return res.status(400).json(retorno)
  }

  try {
    const consultaCnpj = await empresaModel.buscarPorCnpj(cnpj)

    if (consultaCnpj.length > 0) {
      retorno.mensagem = "CNPJ inválido."
      return res.status(400).json(retorno)
    }

    const consultaCadastrarEmpresa = await empresaModel.cadastrarEmpresa(cnpj, nomeFantasia, razaoSocial)
    if (consultaCadastrarEmpresa.affectedRows !== 1) {
      retorno.mensagem = "A empresa não foi cadastrada. Tente novamente mais tarde."
      return res.status(500).json(retorno)
    }

    retorno.mensagem = "Empresa cadastrada com sucesso!"
    retorno.dados = { 
      id: consultaCadastrarEmpresa.insertId 
    }

    return res.status(200).json(retorno)
  } catch (e) {
    console.error(e)
    retorno.mensagem = "Algo deu errado. Tente novamente mais tarde."
    return res.status(500).json(retorno)
  }
}

async function desativarCodigo(req, res) {
  const { codigoServer } = req.body

  const retorno = { 
    mensagem: "", 
    dados: {} 
  }

  if (!codigoServer) {
    retorno.mensagem = "Código inválido."
    return res.status(400).json(retorno)
  }

  try {
    const resultado = await empresaModel.desativarCodigo(codigoServer)

    if (resultado.affectedRows && resultado.affectedRows >= 1) {
      retorno.mensagem = "Código desativado com sucesso."
      retorno.dados = resultado
      return res.status(200).json(retorno)
    }

    retorno.mensagem = "Não foi possível desativar o código."
    return res.status(500).json(retorno)
  } catch (e) {
    console.error(e)
    retorno.mensagem = "Algo deu errado. Tente novamente mais tarde."
    return res.status(500).json(retorno)
  }
}

// ---------------------- DASH NOC ESPECÍFICA ----------------------
// Todas as rotas abaixo passam pelo jwtMiddleware.verify: a empresa vem do token (req.token),
// nunca do que o navegador mandou, para um usuário não enxergar dados de outra empresa.

function respostaVazia() {
  return { mensagem: "", dados: {} }
}

function erroInterno(res, retorno, e) {
  console.error(e)
  retorno.mensagem = "Algo deu errado. Tente novamente mais tarde."
  return res.status(500).json(retorno)
}

async function buscarInstancias(req, res) {
  const { companyId } = req.token
  const retorno = respostaVazia()

  try {
    const resultado = await empresaModel.buscarInstancias(companyId)

    retorno.dados = resultado
    retorno.mensagem = resultado.length ? "" : "Nenhuma instância encontrada."

    return res.status(200).json(retorno)
  } catch (e) {
    return erroInterno(res, retorno, e)
  }
}

async function buscarInstancia(req, res) {
  const { companyId } = req.token
  const { instanciaId } = req.body
  const retorno = respostaVazia()

  if (!instanciaId) {
    retorno.mensagem = "ID da instância inválido."
    return res.status(400).json(retorno)
  }

  try {
    const resultado = await empresaModel.buscarInstanciaPorId(instanciaId, companyId)

    retorno.dados = resultado
    retorno.mensagem = resultado.length ? "" : "Instância não encontrada."

    return res.status(resultado.length ? 200 : 404).json(retorno)
  } catch (e) {
    return erroInterno(res, retorno, e)
  }
}

async function buscarMetricasPeloInstanciaId(req, res) {
  const { companyId } = req.token
  const { id } = req.body
  const retorno = respostaVazia()

  if (!id) {
    retorno.mensagem = "ID inválido."
    return res.status(400).json(retorno)
  }

  try {
    const resultado = await empresaModel.buscarMetricasPeloInstanciaId(id, companyId)

    retorno.dados = resultado
    retorno.mensagem = resultado.length ? "" : "Nenhuma metrica encontrada."

    return res.status(200).json(retorno)
  } catch (e) {
    return erroInterno(res, retorno, e)
  }
}

async function buscarAlertas(req, res) {
  const { companyId } = req.token
  const { componentType, id } = req.body
  const retorno = respostaVazia()

  if (!id) {
    retorno.mensagem = "ID inválido."
    return res.status(400).json(retorno)
  }
  if (componentType && !empresaModel.nomeDaMetrica(componentType)) {
    retorno.mensagem = "Componente inválido."
    return res.status(400).json(retorno)
  }

  try {
    const resultado = await empresaModel.buscarAlertas(componentType, id, companyId)

    retorno.dados = resultado
    retorno.mensagem = resultado.length ? "" : "Nenhum alerta encontrado."

    return res.status(200).json(retorno)
  } catch (e) {
    return erroInterno(res, retorno, e)
  }
}

async function contagemAlrtasMensais(req, res) {
  const { companyId } = req.token
  const { component, instanciaId } = req.body
  const year = parseInt(req.body.year)
  const month = parseInt(req.body.month)
  const retorno = respostaVazia()

  if (!instanciaId) {
    retorno.mensagem = "ID da instância inválido."
    return res.status(400).json(retorno)
  }
  if (!empresaModel.nomeDaMetrica(component)) {
    retorno.mensagem = "Componente inválido."
    return res.status(400).json(retorno)
  }
  if (!year || !month || month < 1 || month > 12) {
    retorno.mensagem = "Ano ou mês inválido."
    return res.status(400).json(retorno)
  }

  try {
    const resultado = await empresaModel.contagemAlrtasMensais(component, instanciaId, companyId, year, month)

    retorno.dados = resultado
    retorno.mensagem = resultado.length ? "" : "Query vazia."

    return res.status(200).json(retorno)
  } catch (e) {
    return erroInterno(res, retorno, e)
  }
}

async function contagemAlrtasByType(req, res) {
  const { companyId } = req.token
  const { component, instanciaId } = req.body
  const type = parseInt(req.body.type)
  const retorno = respostaVazia()

  if (!instanciaId) {
    retorno.mensagem = "ID da instância inválido."
    return res.status(400).json(retorno)
  }
  if (!empresaModel.nomeDaMetrica(component)) {
    retorno.mensagem = "Componente inválido."
    return res.status(400).json(retorno)
  }
  if (![-1, 0, 1].includes(type)) {
    retorno.mensagem = "Tipo de alerta inválido."
    return res.status(400).json(retorno)
  }

  try {
    const resultado = await empresaModel.contagemAlrtasByType(component, instanciaId, companyId, type)

    retorno.dados = resultado
    retorno.mensagem = resultado.length ? "" : "Query vazia."

    return res.status(200).json(retorno)
  } catch (e) {
    return erroInterno(res, retorno, e)
  }
}

async function contagemTodayAlerts(req, res) {
  const { companyId } = req.token
  const { instanciaId } = req.body
  const retorno = respostaVazia()

  if (!instanciaId) {
    retorno.mensagem = "ID da instância inválido."
    return res.status(400).json(retorno)
  }

  try {
    const resultado = await empresaModel.contagemTodayAlerts(instanciaId, companyId)

    retorno.dados = resultado
    retorno.mensagem = resultado.length ? "" : "Query vazia."

    return res.status(200).json(retorno)
  } catch (e) {
    return erroInterno(res, retorno, e)
  }
}

module.exports = {
  buscarPorCnpj,
  buscarPorId,
  listar,
  cadastrarEmpresa,
  buscarInstancias,
  buscarInstancia,
  buscarMetricasPeloInstanciaId,
  buscarAlertas,
  contagemAlrtasMensais,
  contagemAlrtasByType,
  contagemTodayAlerts
}