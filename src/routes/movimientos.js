const express = require('express');
const router = express.Router();
const {
  getMovimientos,
  createMovimiento,
  getMovimientoById,
} = require('../controllers/movimientoController');

router.get('/',     getMovimientos);
router.post('/',    createMovimiento);
router.get('/:id',  getMovimientoById);

module.exports = router;
