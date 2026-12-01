const mailerController = require("./mailerController");
const codeModel = require("../models/codeModel")
const companyModel = require("../models/empresaModel")

const VOLTIX_COMPANY_ID = "f5ae3d95-02da-49f6-ba72-4a3913bb6c67"

const ROLES = {
  PARTNER: 0,
  IT_MANAGER: 1,
  NOC_ANALYST: 2,
  SOFTWARE_ENGINEER: 3,
}

const ROLE_LABELS = {
  [ROLES.PARTNER]: "Novo parceiro",
  [ROLES.IT_MANAGER]: "Gestor TI",
  [ROLES.NOC_ANALYST]: "Analista NOC",
  [ROLES.SOFTWARE_ENGINEER]: "Engenheiro de Software",
}

const RESTRICTED_TO_VOLTIX = [ROLES.PARTNER]

const isValidRole = (role) => Number.isInteger(role) && role in ROLE_LABELS

const canAssignRole = (role, companyId) =>
  !RESTRICTED_TO_VOLTIX.includes(role) || companyId === VOLTIX_COMPANY_ID

const EMAIL_REGEX = /^[\w-\.]+@([\w-]+\.)+[\w-]{2,}$/

const sendCode = async (req, res) => {
  const { companyId, role } = req.token 
  const { email } = req.body
  const codeRole = Number(req.body.codeRole) 

  const responseBody = {
    message: "Não foi possível enviar o código."
  }

  if (role !== ROLES.IT_MANAGER) {
    responseBody.message = "Somente Gestores de TI têm acesso aos usuários do sistema."
    return res.status(401).json(responseBody)
  }

  if (!email || !companyId || !isValidRole(codeRole)) {
    responseBody.message = "Credenciais inválidas."
    return res.status(400).json(responseBody)
  }

  if (!canAssignRole(codeRole, companyId)) {
    responseBody.message = "Somente a Voltix pode gerar códigos de registro de empresas."
    return res.status(401).json(responseBody)
  }

  if (!EMAIL_REGEX.test(email)) {
    responseBody.message = "Informe um e-mail válido."
    return res.status(400).json(responseBody)
  }

  console.log("email: " + email, "companyId: " + companyId, "role: " + role)

  const code = generateCode()

  try {
    const dbResponse = await companyModel.buscarNomePeloId(companyId)

    if (dbResponse.length !== 1) {
      responseBody.message = "Não foi possível encontrar a empresa."
      return res.status(500).json(responseBody)
    }

    const companyName = dbResponse[0].nome_fantasia
    console.log("Nome da empresa: " + companyName)

    const infoEmail = await mailerController.sendVerificationCode(email, code, companyName, ROLE_LABELS[codeRole])

    if (!infoEmail || (infoEmail.rejected && infoEmail.rejected.length > 0)) {
      responseBody.message = "Não foi possível enviar o e-mail."
      return res.status(500).json(responseBody)
    }

    codeModel.create(code, companyId, codeRole)

    responseBody.isError = false
    responseBody.message = "Código enviado com sucesso!"

    return res.status(200).json(responseBody)

  } catch (e) {
    console.error(e)
    responseBody.message = "Algo deu errado. Tente novamente mais tarde."

    return res.status(500).json(responseBody)
  }
}

const createCode = async (companyId, role) => {
  try {
    let code = null
    let verifyCodeQuery = null

    do {
      code = generateCode()
      verifyCodeQuery = await codeModel.getCompanyAndRoleByCode(code)
      console.log(verifyCodeQuery)
    } while (!verifyCodeQuery)

    const insertCodeQuery = await codeModel.create(code, companyId, role)

    if (insertCodeQuery.affectedRows !== 1)
      throw new Error()

    return code
  } catch (e) {
    console.error(e)
    return null
  }
}

const generateCode = () => {
  const chars = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ"
  let code = ""

  for (let i = 0; i < 6; i++) {
    const random = Math.floor(Math.random() * 36)

    code += chars[random]
  }

  return code
}

const editCode = async (req, res) => {
  const { role: userRole, companyId } = req.token
  const { id, email, isRenewal } = req.body

  const hasRole = req.body.role !== null && req.body.role !== undefined
  const role = hasRole ? Number(req.body.role) : null

  const responseBody = {
    message: ""
  }

  if (userRole !== ROLES.IT_MANAGER) {
    responseBody.message = "Somente Gestores de TI têm acesso aos usuários do sistema."
    return res.status(401).json(responseBody)
  }

  if (!id) {
    responseBody.message = "Id do código está inválido"
    return res.status(400).json(responseBody)
  }

  if (!hasRole && !isRenewal && !email) {
    responseBody.message = "Dados inválidos"
    return res.status(400).json(responseBody)
  }

  if (hasRole) {
    if (!isValidRole(role)) {
      responseBody.message = "Cargo inválido"
      return res.status(400).json(responseBody)
    }

    if (!canAssignRole(role, companyId)) {
      responseBody.message = "Você não tem permissão para atribuir este cargo."
      return res.status(401).json(responseBody)
    }
  }

  const isEmailValid = EMAIL_REGEX.test(email)
  if (email && !isEmailValid) {
    responseBody.message = "Email está inválido"
    return res.status(400).json(responseBody)
  }

  try {

    if (hasRole) {
      const response = await codeModel.updateRoleById(id, role, companyId)

      if (response.affectedRows !== 1) {
        responseBody.message = "Não foi possível alterar o cargo relacionado ao código. Tente novamente mais tarde"
        return res.status(500).json(responseBody)
      } 

      responseBody.message = "O cargo do código foi alterado com sucesso"
      return res.status(200).json(responseBody)
    }

    else if (email) {
      console.log("email: " + email)

      const response = await codeModel.updateExpiresAtById(id, companyId)

      if (response.affectedRows !== 1) {
        responseBody.message = "Não foi possível renovar data de expiração do código. Tente novamente mais tarde"
        return res.status(500).json(responseBody)
      } 

      const dbResponse = await codeModel.getCodeDataByCodeId(id, companyId)
      if (dbResponse.length !== 1) {
        responseBody.message = "Não foi possível encontrar o código de ativação"
        return res.status(500).json(responseBody)
      }
      
      const { cargo, nome_fantasia, codigo } = dbResponse[0]
      const mailerResponse = await mailerController.sendVerificationCode(email, codigo, nome_fantasia, ROLE_LABELS[cargo])

      if (!mailerResponse || (mailerResponse.rejected && mailerResponse.rejected.length > 0)) {
        responseBody.message = "Não foi possível enviar o e-mail. Tente novamente mais tarde"
        return res.status(500).json(responseBody)
      }

      responseBody.message = "O email foi reenviado com sucesso"
      return res.status(200).json(responseBody)
    }

    else {
      responseBody.message = "Credenciais inválidas"
      return res.status(400).json(responseBody)
    }

  } catch (e) {
    console.error(e)
    responseBody.message = "Algo deu errado. Tente novamente mais tarde"
    return res.status(500).json(responseBody)
  }
}

const disableCode = async (req, res) => {
  const { id } = req.body

  const responseBody = {
    message: "Id do código de ativação inválido"
  }

  if (!id) 
    return res.status(400).json(responseBody)

  try {
    const dbResponse = await codeModel.disableCodeById(id)
    console.log(dbResponse)
  
    if (dbResponse.affectedRows !== 1) {
      responseBody.message = "Código de ativação não encontrado"
      return res.status(404).json(responseBody)
    }

    responseBody.message = "Código de ativação foi desativado com sucesso"
    return res.status(200).json(responseBody)

  } catch (e) {
    console.error(e)
    responseBody.message = "Algo deu errado. Tente novamente mais tarde"
    return res.status(500).json(responseBody)
  }
  
}

const getAllCodes = async (req, res) => {
  const { id, companyId, role } = req.token

  const responseBody = {
    message: "Credenciais inválidas",
    data: {}
  }

  if (role !== ROLES.IT_MANAGER) {
    responseBody.message = "Somente Gestores de TI têm acesso aos usuários do sistema."
    return res.status(401).json(responseBody)
  }

  if (!id || !companyId)
    return res.status(400).json(responseBody)

  try {
    const dbResponse = await codeModel.getAllCodesByUserAndCompanyId(id, companyId)

    if (dbResponse.length === 0) 
      return res.status(204).json(responseBody)
    
    responseBody.message = ""
    responseBody.data = dbResponse
    return res.status(200).json(responseBody)

  } catch (e) {
    console.error(e)
    responseBody.message = "Algo deu errado. Tente novamente mais tarde"
    return res.status(500).json(responseBody)
  }
} 

module.exports = {
  sendCode,
  editCode,
  disableCode,
  getAllCodes,
  createCode
}