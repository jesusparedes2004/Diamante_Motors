const pool = require('../config/db');

// GET /api/refacciones — listar todas (con filtros opcionales)
const getRefacciones = async (req, res) => {
  try {
    const { busqueda, categoria, stock } = req.query;
    let query = 'SELECT * FROM refaccion WHERE 1=1';
    const params = [];
    let i = 1;

    if (busqueda) {
      query += ` AND (nombre ILIKE $${i} OR sku ILIKE $${i} OR marca ILIKE $${i})`;
      params.push(`%${busqueda}%`);
      i++;
    }
    if (categoria) {
      query += ` AND categoria = $${i}`;
      params.push(categoria);
      i++;
    }
    if (stock === 'bajo') {
      query += ` AND stock_actual > 0 AND stock_actual <= stock_minimo`;
    } else if (stock === 'agotado') {
      query += ` AND stock_actual = 0`;
    } else if (stock === 'ok') {
      query += ` AND stock_actual > stock_minimo`;
    }

    query += ' ORDER BY nombre ASC';

    const result = await pool.query(query, params);
    res.json({ ok: true, data: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, mensaje: 'Error al obtener refacciones' });
  }
};

// GET /api/refacciones/:id — obtener una refacción
const getRefaccionById = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query('SELECT * FROM refaccion WHERE id = $1', [id]);
    if (result.rowCount === 0) {
      return res.status(404).json({ ok: false, mensaje: 'Refacción no encontrada' });
    }
    res.json({ ok: true, data: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, mensaje: 'Error al obtener refacción' });
  }
};

// POST /api/refacciones — crear refacción
const createRefaccion = async (req, res) => {
  try {
    const {
      sku, nombre, descripcion, marca, categoria,
      stock_actual, stock_minimo, unidad_medida,
      ubicacion_fisica, codigo_barras, numero_parte_fabricante,
      modelo_compatible, anio_compatibilidad, precio, observaciones
    } = req.body;

    const result = await pool.query(
      `INSERT INTO refaccion
        (sku, nombre, descripcion, marca, categoria, stock_actual, stock_minimo,
         unidad_medida, ubicacion_fisica, codigo_barras, numero_parte_fabricante,
         modelo_compatible, anio_compatibilidad, precio, observaciones)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
       RETURNING *`,
      [sku, nombre, descripcion, marca, categoria,
       stock_actual ?? 0, stock_minimo ?? 0, unidad_medida ?? 'pieza',
       ubicacion_fisica, codigo_barras, numero_parte_fabricante,
       modelo_compatible, anio_compatibilidad, precio, observaciones]
    );

    res.status(201).json({ ok: true, data: result.rows[0] });
  } catch (err) {
    console.error(err);
    if (err.code === '23505') {
      return res.status(409).json({ ok: false, mensaje: 'El SKU ya existe' });
    }
    res.status(500).json({ ok: false, mensaje: 'Error al crear refacción' });
  }
};

// PUT /api/refacciones/:id — actualizar refacción
const updateRefaccion = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      sku, nombre, descripcion, marca, categoria,
      stock_minimo, unidad_medida, ubicacion_fisica,
      codigo_barras, numero_parte_fabricante,
      modelo_compatible, anio_compatibilidad, precio, observaciones
    } = req.body;

    const result = await pool.query(
      `UPDATE refaccion SET
        sku=$1, nombre=$2, descripcion=$3, marca=$4, categoria=$5,
        stock_minimo=$6, unidad_medida=$7, ubicacion_fisica=$8,
        codigo_barras=$9, numero_parte_fabricante=$10,
        modelo_compatible=$11, anio_compatibilidad=$12,
        precio=$13, observaciones=$14
       WHERE id=$15 RETURNING *`,
      [sku, nombre, descripcion, marca, categoria,
       stock_minimo, unidad_medida, ubicacion_fisica,
       codigo_barras, numero_parte_fabricante,
       modelo_compatible, anio_compatibilidad, precio, observaciones, id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ ok: false, mensaje: 'Refacción no encontrada' });
    }
    res.json({ ok: true, data: result.rows[0] });
  } catch (err) {
    console.error(err);
    if (err.code === '23505') {
      return res.status(409).json({ ok: false, mensaje: 'El SKU ya existe' });
    }
    res.status(500).json({ ok: false, mensaje: 'Error al actualizar refacción' });
  }
};

// DELETE /api/refacciones/:id — eliminar refacción
const deleteRefaccion = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query('DELETE FROM refaccion WHERE id = $1 RETURNING *', [id]);
    if (result.rowCount === 0) {
      return res.status(404).json({ ok: false, mensaje: 'Refacción no encontrada' });
    }
    res.json({ ok: true, mensaje: 'Refacción eliminada correctamente' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, mensaje: 'Error al eliminar refacción' });
  }
};

// GET /api/refacciones/categorias — obtener categorías únicas
const getCategorias = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT DISTINCT categoria FROM refaccion WHERE categoria IS NOT NULL ORDER BY categoria ASC`
    );
    res.json({ ok: true, data: result.rows.map(r => r.categoria) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, mensaje: 'Error al obtener categorías' });
  }
};

// GET /api/refacciones/barcode/search?codigo=XXX — buscar por código de barras
const buscarPorCodigoBarras = async (req, res) => {
  try {
    const { codigo } = req.query;
    if (!codigo || codigo.trim() === '') {
      return res.status(400).json({ ok: false, mensaje: 'Código de barras requerido' });
    }

    const result = await pool.query(
      `SELECT * FROM refaccion WHERE codigo_barras = $1 OR numero_parte_fabricante = $1 LIMIT 1`,
      [codigo.trim()]
    );

    if (result.rowCount === 0) {
      // Refacción no encontrada, retornar información para crear nueva
      return res.json({ 
        ok: true, 
        encontrada: false, 
        codigo: codigo.trim(),
        mensaje: 'Código de barras no encontrado. Puedes crear una nueva refacción.'
      });
    }

    // Refacción encontrada
    res.json({ 
      ok: true, 
      encontrada: true, 
      data: result.rows[0],
      mensaje: 'Refacción encontrada'
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, mensaje: 'Error al buscar refacción por código de barras' });
  }
};

module.exports = {
  getRefacciones,
  getRefaccionById,
  createRefaccion,
  updateRefaccion,
  deleteRefaccion,
  getCategorias,
  buscarPorCodigoBarras,
};
