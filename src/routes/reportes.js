const express = require('express');
const router = express.Router();
const { 
  generarReporteOrdenes, 
  generarReporteTecnicos, 
  generarReporteInventario 
} = require('../controllers/reportesController');

// GET /api/reportes/ordenes?fechaInicio=2024-01-01&fechaFin=2024-12-31&estado=completada&tecnico_id=5
router.get('/ordenes', generarReporteOrdenes);

// GET /api/reportes/tecnicos?fechaInicio=2024-01-01&fechaFin=2024-12-31
router.get('/tecnicos', generarReporteTecnicos);

// GET /api/reportes/inventario?fechaInicio=2024-01-01&fechaFin=2024-12-31&categoria=motor
router.get('/inventario', generarReporteInventario);

module.exports = router;
