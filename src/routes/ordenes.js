const express = require('express');
const router = express.Router();
const {
  getOrdenes, getOrdenById, createOrden,
  cambiarEstado, asignarTecnico, getTecnicos,
  buscarClientes, getVehiculosCliente, eliminarOrden
} = require('../controllers/ordenController');

// Importar rutas de piezas
const ordenPiezaRouter = require('./ordenPieza');

router.get('/', getOrdenes);
router.get('/tecnicos', getTecnicos);
router.get('/clientes/buscar', buscarClientes);
router.get('/clientes/:clienteId/vehiculos', getVehiculosCliente);
router.get('/:id', getOrdenById);
router.post('/', createOrden);
router.patch('/:id/estado', cambiarEstado);
router.patch('/:id/asignar', asignarTecnico);
router.delete('/:id', eliminarOrden);

// Sub-rutas para piezas de una orden
// /api/ordenes/:ordenId/piezas
router.use('/:ordenId/piezas', ordenPiezaRouter);

module.exports = router;
