const express = require('express');
const router = express.Router();
const { getIngresos, actualizarEstadoIngreso } = require('../controllers/ingresosController');

router.get('/', getIngresos);
router.patch('/:id/estado', actualizarEstadoIngreso);

module.exports = router;
