const express = require('express');
const router = express.Router();
const tecnicoController = require('../controllers/tecnicoController');

/**
 * GET /api/tecnicos
 * Obtener lista de técnicos activos
 */
router.get('/', tecnicoController.obtenerTecnicos);

/**
 * POST /api/tecnicos
 * Crear nuevo técnico
 * Body: nombre, apellido_paterno, apellido_materno, email, telefono, nivel_tecnico, especialidad, password
 */
router.post('/', tecnicoController.crearTecnico);

/**
 * GET /api/tecnicos/:id
 * Obtener perfil completo del técnico
 */
router.get('/:id', tecnicoController.obtenerTecnicoPorId);

/**
 * PUT /api/tecnicos/:id
 * Actualizar información del técnico
 */
router.put('/:id', tecnicoController.actualizarTecnico);

/**
 * DELETE /api/tecnicos/:id
 * Dar de baja un técnico (soft delete)
 */
router.delete('/:id', tecnicoController.eliminarTecnico);

module.exports = router;
