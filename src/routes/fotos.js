const express = require('express');
const router = express.Router();
const { upload, subirFotos, getFotosPorOrden, eliminarFoto } = require('../controllers/fotoController');

// Subir fotos (múltiples) de una orden
router.post('/orden/:ordenId', upload.array('fotos', 50), subirFotos);

// Obtener fotos de una orden (opcionalmente filtradas por tipo)
router.get('/orden/:ordenId', getFotosPorOrden);

// Eliminar una foto específica
router.delete('/:fotoId', eliminarFoto);

module.exports = router;
