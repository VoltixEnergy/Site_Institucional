const express = require("express");
const router = express.Router();

const empresaController = require("../controllers/empresaController");
const jwtMiddleware = require("../middlewares/jwt.middleware");

//Recebendo os dados do html e direcionando para a função cadastrar de usuarioController.js
router.post("/cadastrarEmpresa", function (req, res) {
  empresaController.cadastrarEmpresa(req, res);
})

router.post("/desativarCodigo", function (req, res) {
  empresaController.desativarCodigo(req, res);
})

// Dash NOC específica (a empresa vem do JWT)
router.post("/buscarInstancias", jwtMiddleware.verify, function(req, res) {
  empresaController.buscarInstancias(req, res);
})

router.post("/buscarInstancia", jwtMiddleware.verify, function(req, res) {
  empresaController.buscarInstancia(req, res);
})

router.post("/buscarMetricasPeloInstanciaId", jwtMiddleware.verify, function(req, res) {
  empresaController.buscarMetricasPeloInstanciaId(req, res);
})

router.post("/buscarAlertas", jwtMiddleware.verify, function(req, res) {
  empresaController.buscarAlertas(req, res);
})

router.post("/contagemAlrtasMensais", jwtMiddleware.verify, function(req, res) {
  empresaController.contagemAlrtasMensais(req, res);
})

router.post("/contagemAlrtasByType", jwtMiddleware.verify, function(req, res) {
  empresaController.contagemAlrtasByType(req, res);
})

router.post("/contagemTodayAlerts", jwtMiddleware.verify, function(req, res) {
  empresaController.contagemTodayAlerts(req, res);
})

module.exports = router;