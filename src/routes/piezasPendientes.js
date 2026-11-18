const express = require('express');
const router = express.Router();
const { obtenerPiezasPendientes } = require('../controllers/ordenPiezaController');

// GET /api/piezas-pendientes - Obtener todas las solicitudes pendientes (para admin)
router.get('/', obtenerPiezasPendientes);

module.exports = router;
