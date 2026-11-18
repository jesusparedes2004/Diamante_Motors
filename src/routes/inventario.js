const express = require('express');
const router = express.Router();
const {
  obtenerInventario,
  obtenerPiezaPorId,
  buscarPorCodigoBarras,
  crearPieza,
  actualizarPieza,
  ajustarCantidad,
  eliminarPieza,
  obtenerMovimientos,
  obtenerCategorias
} = require('../controllers/inventarioController');

// ══════════════════════════════════════════════════════════════════════════
// RUTAS DE INVENTARIO
// ══════════════════════════════════════════════════════════════════════════

// GET /api/inventario - Obtener todas las piezas (con filtros)
router.get('/', obtenerInventario);

// GET /api/inventario/categorias - Obtener categorías únicas
router.get('/categorias', obtenerCategorias);

// GET /api/inventario/barcode/:codigo - Buscar por código de barras
router.get('/barcode/:codigo', buscarPorCodigoBarras);

// GET /api/inventario/:id - Obtener una pieza por ID
router.get('/:id', obtenerPiezaPorId);

// GET /api/inventario/:id/movimientos - Obtener historial de movimientos
router.get('/:id/movimientos', obtenerMovimientos);

// POST /api/inventario - Crear nueva pieza
router.post('/', crearPieza);

// PUT /api/inventario/:id - Actualizar pieza
router.put('/:id', actualizarPieza);

// POST /api/inventario/:id/ajustar - Ajustar cantidad (entrada/salida)
router.post('/:id/ajustar', ajustarCantidad);

// DELETE /api/inventario/:id - Eliminar pieza
router.delete('/:id', eliminarPieza);

module.exports = router;
