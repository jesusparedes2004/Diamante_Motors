const pool = require('../config/db');

// GET /api/movimientos — listar movimientos con filtros
const getMovimientos = async (req, res) => {
  try {
    const { refaccion_id, tipo, fecha_desde, fecha_hasta } = req.query;
    let query = `
      SELECT 
        m.id, m.refaccion_id, m.tipo_movimiento, m.cantidad, 
        m.fecha_movimiento, m.razon, m.usuario_id,
        r.nombre as refaccion_nombre, r.sku,
        u.nombre as usuario_nombre
      FROM movimiento_inventario m
      LEFT JOIN refaccion r ON m.refaccion_id = r.id
      LEFT JOIN usuario u ON m.usuario_id = u.id
      WHERE 1=1
    `;
    const params = [];
    let i = 1;

    if (refaccion_id) {
      query += ` AND m.refaccion_id = $${i}`;
      params.push(refaccion_id);
      i++;
    }

    if (tipo) {
      query += ` AND m.tipo_movimiento = $${i}`;
      params.push(tipo);
      i++;
    }

    if (fecha_desde) {
      query += ` AND m.fecha_movimiento >= $${i}`;
      params.push(fecha_desde);
      i++;
    }

    if (fecha_hasta) {
      query += ` AND m.fecha_movimiento <= $${i}`;
      params.push(fecha_hasta);
      i++;
    }

    query += ' ORDER BY m.fecha_movimiento DESC LIMIT 200';

    const result = await pool.query(query, params);
    res.json({ ok: true, movimientos: result.rows });
  } catch (err) {
    console.error('Error al obtener movimientos:', err.message);
    res.status(500).json({ ok: false, mensaje: 'Error al obtener movimientos', error: err.message });
  }
};

// POST /api/movimientos — registrar movimiento de inventario
const createMovimiento = async (req, res) => {
  const client = await pool.connect();
  try {
    const { refaccion_id, tipo_movimiento, cantidad, razon, usuario_id } = req.body;

    // Validar campos obligatorios
    if (!refaccion_id || !tipo_movimiento || !cantidad) {
      return res.status(400).json({ ok: false, mensaje: 'Faltan campos obligatorios' });
    }

    // Validar tipo de movimiento
    const tiposValidos = ['entrada', 'salida', 'ajuste', 'devolucion', 'merma'];
    if (!tiposValidos.includes(tipo_movimiento)) {
      return res.status(400).json({ ok: false, mensaje: 'Tipo de movimiento inválido' });
    }

    await client.query('BEGIN');

    // Obtener stock actual
    const { rows: [refaccion] } = await client.query(
      'SELECT stock_actual FROM refaccion WHERE id = $1',
      [refaccion_id]
    );

    if (!refaccion) {
      await client.query('ROLLBACK');
      return res.status(404).json({ ok: false, mensaje: 'Refacción no encontrada' });
    }

    let nuevoStock = refaccion.stock_actual;

    // Calcular nuevo stock según tipo
    switch (tipo_movimiento) {
      case 'entrada':
      case 'devolucion':
        nuevoStock += parseInt(cantidad);
        break;
      case 'salida':
      case 'merma':
        nuevoStock -= parseInt(cantidad);
        break;
      case 'ajuste':
        nuevoStock = parseInt(cantidad); // Ajuste directo al valor
        break;
    }

    // Validar que no quede negativo
    if (nuevoStock < 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ ok: false, mensaje: 'Stock insuficiente para realizar el movimiento' });
    }

    // Actualizar stock en refaccion
    await client.query(
      'UPDATE refaccion SET stock_actual = $1 WHERE id = $2',
      [nuevoStock, refaccion_id]
    );

    // Registrar movimiento
    const { rows: [movimiento] } = await client.query(
      `INSERT INTO movimiento_inventario 
       (refaccion_id, tipo_movimiento, cantidad, razon, usuario_id, fecha_movimiento)
       VALUES ($1, $2, $3, $4, $5, NOW())
       RETURNING *`,
      [refaccion_id, tipo_movimiento, cantidad, razon || null, usuario_id || null]
    );

    await client.query('COMMIT');

    res.status(201).json({
      ok: true,
      mensaje: 'Movimiento registrado exitosamente',
      movimiento,
      stock_actual: nuevoStock,
    });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error al registrar movimiento:', err.message);
    res.status(500).json({ ok: false, mensaje: 'Error al registrar movimiento', error: err.message });
  } finally {
    client.release();
  }
};

// GET /api/movimientos/:id — obtener movimiento por ID
const getMovimientoById = async (req, res) => {
  try {
    const { id } = req.params;
    const { rows } = await pool.query(
      `SELECT m.*, r.nombre as refaccion_nombre, r.sku, u.nombre as usuario_nombre
       FROM movimiento_inventario m
       LEFT JOIN refaccion r ON m.refaccion_id = r.id
       LEFT JOIN usuario u ON m.usuario_id = u.id
       WHERE m.id = $1`,
      [id]
    );
    
    if (rows.length === 0) {
      return res.status(404).json({ ok: false, mensaje: 'Movimiento no encontrado' });
    }

    res.json({ ok: true, movimiento: rows[0] });
  } catch (err) {
    console.error('Error al obtener movimiento:', err.message);
    res.status(500).json({ ok: false, mensaje: 'Error al obtener movimiento', error: err.message });
  }
};

module.exports = {
  getMovimientos,
  createMovimiento,
  getMovimientoById,
};
