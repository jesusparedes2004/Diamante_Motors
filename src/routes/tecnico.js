const express = require('express');
const router = express.Router();
const tecnicoController = require('../controllers/tecnicoController');

/**
 * GET /api/tecnicos
 * Obtener lista de técnicos con filtros opcionales
 * Query params: nivel, especialidad, disponible
 */
router.get('/', tecnicoController.obtenerTecnicos);

/**
 * GET /api/tecnicos/:id
 * Obtener perfil completo del técnico con estadísticas
 */
router.get('/:id', tecnicoController.obtenerTecnicoPorId);

/**
 * PUT /api/tecnicos/:id
 * Actualizar información del técnico
 * Solo administradores
 */
router.put('/:id', tecnicoController.actualizarTecnico);

/**
 * PATCH /api/tecnicos/:id/toggle
 * Activar/desactivar técnico
 * Solo administradores
 */
router.patch('/:id/toggle', tecnicoController.activarDesactivarTecnico);

/**
 * GET /api/tecnicos/:id/metricas
 * Obtener métricas del técnico por mes/año
 * Query params: mes, anio (requeridos)
 */
router.get('/:id/metricas', tecnicoController.obtenerMetricasTecnico);

/**
 * GET /api/tecnicos/:id/disponibilidad
 * Obtener disponibilidad del técnico
 * Query params: fecha_inicio, fecha_fin (opcionales)
 */
router.get('/:id/disponibilidad', tecnicoController.obtenerDisponibilidad);

/**
 * GET /api/tecnicos/:id/historial
 * Obtener historial de asignaciones
 * Query params: limit (opcional, default 20)
 */
router.get('/:id/historial', tecnicoController.obtenerHistorialAsignaciones);

module.exports = router;
