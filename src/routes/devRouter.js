const express = require("express");
const router = express.Router();
const jwtMiddleware = require("../middlewares/jwt.middleware")

const devController = require("../controllers/devController");

router.get("/BuscarServidor", jwtMiddleware.verify, function(req, res){
    devController.BuscarServidor(req, res);
});


module.exports = router;