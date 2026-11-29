const express = require("express");
const router = express.Router();

const empresaController = require("../controllers/empresaController");

//Recebendo os dados do html e direcionando para a função cadastrar de usuarioController.js
router.post("/cadastrarEmpresa", function (req, res) {
  empresaController.cadastrarEmpresa(req, res);
})

router.post("/desativarCodigo", function (req, res) {
  empresaController.desativarCodigo(req, res);
})

router.post("/buscarMetricasPeloInstanciaId", function(req, res) {
  empresaController.buscarMetricasPeloInstanciaId(req, res);
})

router.post("/buscarAlertas", function(req, res) {
  empresaController.buscarAlertas(req, res);
})

router.post("/contagemAlrtasMensais", function(req, res) {
  empresaController.contagemAlrtasMensais(req, res);
})

router.post("/contagemAlrtasByType", function(req, res) {
  empresaController.contagemAlrtasByType(req, res);
})

router.post("/contagemTodayAlerts", function(req, res) {
  empresaController.contagemTodayAlerts(req, res);
})
module.exports = router;