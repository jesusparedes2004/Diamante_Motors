const express = require('express');
const router = express.Router({ mergeParams: true }); // Para heredar :ordenId
const {
  obtenerPiezasOrden,
  solicitarPieza,
  aprobarPieza,
  rechazarPieza,
  marcarInstalada,
  cancelarSolicitud
} = require('../controllers/ordenPiezaController');

// Rutas para piezas dentro de una orden específica
// Base: /api/ordenes/:ordenId/piezas

// GET /api/ordenes/:ordenId/piezas - Listar todas las piezas de una orden
router.get('/', obtenerPiezasOrden);

// POST /api/ordenes/:ordenId/piezas - Solicitar una nueva pieza
router.post('/', solicitarPieza);

// PUT /api/ordenes/:ordenId/piezas/:piezaId/aprobar - Aprobar solicitud
router.put('/:piezaId/aprobar', aprobarPieza);

// PUT /api/ordenes/:ordenId/piezas/:piezaId/rechazar - Rechazar solicitud
router.put('/:piezaId/rechazar', rechazarPieza);

// PUT /api/ordenes/:ordenId/piezas/:piezaId/instalar - Marcar como instalada
router.put('/:piezaId/instalar', marcarInstalada);

// DELETE /api/ordenes/:ordenId/piezas/:piezaId - Cancelar solicitud
router.delete('/:piezaId', cancelarSolicitud);

module.exports = router;
