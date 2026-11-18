const express = require('express');
const router = express.Router();
const {
  crearAsignacion,
  getAsignacionesPorOrden,
  getAsignacionesPorTecnico,
  cambiarTecnico,
  pausarAsignacion,
  reanudarAsignacion,
  finalizarAsignacion,
  getPausasPorOrden,
  eliminarAsignacion
} = require('../controllers/asignacionesController');

// ── Rutas de asignaciones ────────────────────────────────────────────────────

/**
 * POST /api/asignaciones
 * Crear nueva asignación de técnico a orden
 * Body: { orden_id, tecnico_id, tiempo_estimado_horas, notas }
 */
router.post('/', crearAsignacion);

/**
 * GET /api/asignaciones/orden/:ordenId
 * Obtener asignaciones de una orden específica (actual + historial + pausas)
 */
router.get('/orden/:ordenId', getAsignacionesPorOrden);

/**
 * GET /api/asignaciones/tecnico/:tecnicoId
 * Obtener asignaciones de un técnico específico
 * Query params: ?estado=asignado (opcional)
 */
router.get('/tecnico/:tecnicoId', getAsignacionesPorTecnico);

/**
 * PUT /api/asignaciones/:ordenId/cambiar-tecnico
 * Cambiar técnico asignado a una orden
 * Body: { nuevo_tecnico_id, motivo_cambio, usuario_asigno_id }
 */
router.put('/:ordenId/cambiar-tecnico', cambiarTecnico);

/**
 * POST /api/asignaciones/:ordenId/pausar
 * Pausar trabajo en una orden
 * Body: { motivo, descripcion, usuario_id }
 */
router.post('/:ordenId/pausar', pausarAsignacion);

/**
 * POST /api/asignaciones/:ordenId/reanudar
 * Reanudar trabajo en una orden
 * Body: { pausa_id } (opcional, usa la última pausa activa si no se proporciona)
 */
router.post('/:ordenId/reanudar', reanudarAsignacion);

/**
 * POST /api/asignaciones/:ordenId/finalizar
 * Finalizar asignación (marcar orden como terminada)
 * Body: { tiempo_real_horas, notas_finales }
 */
router.post('/:ordenId/finalizar', finalizarAsignacion);

/**
 * GET /api/asignaciones/:ordenId/pausas
 * Obtener historial de pausas de una orden con estadísticas
 */
router.get('/:ordenId/pausas', getPausasPorOrden);

/**
 * DELETE /api/asignaciones/:ordenId
 * Eliminar asignación (quitar técnico de la orden)
 */
router.delete('/:ordenId', eliminarAsignacion);

module.exports = router;
