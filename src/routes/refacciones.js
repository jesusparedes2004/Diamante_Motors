const express = require('express');
const router = express.Router();
const {
  getRefacciones,
  getRefaccionById,
  createRefaccion,
  updateRefaccion,
  deleteRefaccion,
  getCategorias,
  buscarPorCodigoBarras,
} = require('../controllers/refaccionController');

// Orden importante: rutas específicas antes que :id
router.get('/categorias', getCategorias);
router.get('/barcode/search', buscarPorCodigoBarras);
router.get('/',     getRefacciones);
router.get('/:id',  getRefaccionById);
router.post('/',    createRefaccion);
router.put('/:id',  updateRefaccion);
router.delete('/:id', deleteRefaccion);

module.exports = router;
