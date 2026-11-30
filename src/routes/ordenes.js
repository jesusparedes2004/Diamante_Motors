const express = require('express');
const router = express.Router();
const {
  getOrdenes, getOrdenById,
  cambiarEstado, asignarTecnico, getTecnicos,
  buscarClientes, getVehiculosCliente
} = require('../controllers/ordenController');

// Importar rutas de piezas
const ordenPiezaRouter = require('./ordenPieza');

router.get('/', getOrdenes);
router.get('/tecnicos', getTecnicos);
router.get('/clientes/buscar', buscarClientes);
router.get('/clientes/:clienteId/vehiculos', getVehiculosCliente);
router.get('/:id', getOrdenById);
router.patch('/:id/estado', cambiarEstado);
router.patch('/:id/asignar', asignarTecnico);

// Sub-rutas para piezas de una orden
// /api/ordenes/:ordenId/piezas
router.use('/:ordenId/piezas', ordenPiezaRouter);

module.exports = router;
