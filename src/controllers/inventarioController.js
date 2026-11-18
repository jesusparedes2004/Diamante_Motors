const pool = require('../config/db');

// ══════════════════════════════════════════════════════════════════════════
// OBTENER TODAS LAS PIEZAS (con filtros y búsqueda)
// ══════════════════════════════════════════════════════════════════════════
const obtenerInventario = async (req, res) => {
  try {
    const { busqueda, categoria, stock_bajo } = req.query;
    
    let query = `
      SELECT 
        i.id,
        i.numero_parte,
        i.codigo_barras,
        i.nombre_pieza,
        i.descripcion,
        i.categoria,
        i.ubicacion_pasillo,
        i.ubicacion_estante,
        i.ubicacion_nivel,
        i.cantidad_disponible,
        i.cantidad_minima,
        i.costo_unitario,
        i.precio_unitario,
        i.margen_ganancia,
        i.mip,
        i.proveedor_id,
        p.nombre AS proveedor_nombre,
        i.creado_en,
        i.actualizado_en
      FROM inventario i
      LEFT JOIN proveedor p ON i.proveedor_id = p.id
      WHERE 1=1
    `;
    
    const params = [];
    let paramCount = 1;
    
    // Filtro de búsqueda (por nombre, número de parte o código de barras)
    if (busqueda) {
      query += ` AND (
        i.nombre_pieza ILIKE $${paramCount} OR 
        i.numero_parte ILIKE $${paramCount} OR 
        i.codigo_barras ILIKE $${paramCount}
      )`;
      params.push(`%${busqueda}%`);
      paramCount++;
    }
    
    // Filtro por categoría
    if (categoria) {
      query += ` AND i.categoria = $${paramCount}`;
      params.push(categoria);
      paramCount++;
    }
    
    // Filtro de stock bajo
    if (stock_bajo === 'true') {
      query += ` AND i.cantidad_disponible <= i.cantidad_minima`;
    }
    
    query += ` ORDER BY i.nombre_pieza ASC`;
    
    const result = await pool.query(query, params);
    
    res.json(result.rows);
  } catch (error) {
    console.error('Error al obtener inventario:', error);
    res.status(500).json({ error: 'Error al obtener inventario' });
  }
};

// ══════════════════════════════════════════════════════════════════════════
// OBTENER UNA PIEZA POR ID
// ══════════════════════════════════════════════════════════════════════════
const obtenerPiezaPorId = async (req, res) => {
  try {
    const { id } = req.params;
    
    const result = await pool.query(`
      SELECT 
        i.*,
        p.nombre AS proveedor_nombre,
        p.telefono AS proveedor_telefono,
        p.email AS proveedor_email
      FROM inventario i
      LEFT JOIN proveedor p ON i.proveedor_id = p.id
      WHERE i.id = $1
    `, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Pieza no encontrada' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error al obtener pieza:', error);
    res.status(500).json({ error: 'Error al obtener pieza' });
  }
};

// ══════════════════════════════════════════════════════════════════════════
// BUSCAR POR CÓDIGO DE BARRAS
// ══════════════════════════════════════════════════════════════════════════
const buscarPorCodigoBarras = async (req, res) => {
  try {
    const { codigo } = req.params;
    
    const result = await pool.query(`
      SELECT 
        i.*,
        p.nombre AS proveedor_nombre
      FROM inventario i
      LEFT JOIN proveedor p ON i.proveedor_id = p.id
      WHERE i.codigo_barras = $1
    `, [codigo]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Pieza no encontrada' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error al buscar por código de barras:', error);
    res.status(500).json({ error: 'Error al buscar pieza' });
  }
};

// ══════════════════════════════════════════════════════════════════════════
// CREAR NUEVA PIEZA
// ══════════════════════════════════════════════════════════════════════════
const crearPieza = async (req, res) => {
  const client = await pool.connect();
  
  try {
    const {
      numero_parte,
      codigo_barras,
      nombre_pieza,
      descripcion,
      categoria,
      ubicacion_pasillo,
      ubicacion_estante,
      ubicacion_nivel,
      cantidad_disponible,
      cantidad_minima,
      costo_unitario,
      precio_unitario,
      margen_ganancia,
      mip,
      proveedor_id
    } = req.body;
    
    // Validaciones
    if (!numero_parte || !nombre_pieza) {
      return res.status(400).json({ error: 'Número de parte y nombre son obligatorios' });
    }
    
    await client.query('BEGIN');
    
    // Insertar pieza
    const result = await client.query(`
      INSERT INTO inventario (
        numero_parte, codigo_barras, nombre_pieza, descripcion, categoria,
        ubicacion_pasillo, ubicacion_estante, ubicacion_nivel,
        cantidad_disponible, cantidad_minima,
        costo_unitario, precio_unitario, margen_ganancia,
        mip, proveedor_id
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
      RETURNING *
    `, [
      numero_parte, codigo_barras, nombre_pieza, descripcion, categoria,
      ubicacion_pasillo, ubicacion_estante, ubicacion_nivel,
      cantidad_disponible || 0, cantidad_minima || 5,
      costo_unitario, precio_unitario, margen_ganancia,
      mip, proveedor_id
    ]);
    
    const nuevaPieza = result.rows[0];
    
    // Registrar movimiento inicial si hay cantidad
    if (cantidad_disponible > 0) {
      await client.query(`
        INSERT INTO movimiento_inventario (
          pieza_id, tipo, cantidad, cantidad_anterior, cantidad_nueva,
          costo_unitario, motivo
        ) VALUES ($1, 'entrada', $2, 0, $2, $3, 'Stock inicial')
      `, [nuevaPieza.id, cantidad_disponible, costo_unitario]);
    }
    
    await client.query('COMMIT');
    
    res.status(201).json(nuevaPieza);
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error al crear pieza:', error);
    console.error('Error details:', error.message);
    console.error('Error code:', error.code);
    
    if (error.code === '23505') { // Unique violation
      if (error.constraint === 'inventario_numero_parte_key') {
        return res.status(400).json({ error: 'El número de parte ya existe' });
      }
      if (error.constraint === 'inventario_codigo_barras_key') {
        return res.status(400).json({ error: 'El código de barras ya existe' });
      }
    }
    
    res.status(500).json({ error: 'Error al crear pieza: ' + error.message });
  } finally {
    client.release();
  }
};

// ══════════════════════════════════════════════════════════════════════════
// ACTUALIZAR PIEZA
// ══════════════════════════════════════════════════════════════════════════
const actualizarPieza = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      numero_parte,
      codigo_barras,
      nombre_pieza,
      descripcion,
      categoria,
      ubicacion_pasillo,
      ubicacion_estante,
      ubicacion_nivel,
      cantidad_minima,
      costo_unitario,
      precio_unitario,
      margen_ganancia,
      mip,
      proveedor_id
    } = req.body;
    
    const result = await pool.query(`
      UPDATE inventario SET
        numero_parte = COALESCE($1, numero_parte),
        codigo_barras = COALESCE($2, codigo_barras),
        nombre_pieza = COALESCE($3, nombre_pieza),
        descripcion = COALESCE($4, descripcion),
        categoria = COALESCE($5, categoria),
        ubicacion_pasillo = COALESCE($6, ubicacion_pasillo),
        ubicacion_estante = COALESCE($7, ubicacion_estante),
        ubicacion_nivel = COALESCE($8, ubicacion_nivel),
        cantidad_minima = COALESCE($9, cantidad_minima),
        costo_unitario = COALESCE($10, costo_unitario),
        precio_unitario = COALESCE($11, precio_unitario),
        margen_ganancia = COALESCE($12, margen_ganancia),
        mip = COALESCE($13, mip),
        proveedor_id = COALESCE($14, proveedor_id),
        actualizado_en = NOW()
      WHERE id = $15
      RETURNING *
    `, [
      numero_parte, codigo_barras, nombre_pieza, descripcion, categoria,
      ubicacion_pasillo, ubicacion_estante, ubicacion_nivel,
      cantidad_minima, costo_unitario, precio_unitario, margen_ganancia,
      mip, proveedor_id, id
    ]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Pieza no encontrada' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error al actualizar pieza:', error);
    
    if (error.code === '23505') {
      if (error.constraint === 'inventario_numero_parte_key') {
        return res.status(400).json({ error: 'El número de parte ya existe' });
      }
      if (error.constraint === 'inventario_codigo_barras_key') {
        return res.status(400).json({ error: 'El código de barras ya existe' });
      }
    }
    
    res.status(500).json({ error: 'Error al actualizar pieza' });
  }
};

// ══════════════════════════════════════════════════════════════════════════
// AJUSTAR CANTIDAD (entrada/salida manual)
// ══════════════════════════════════════════════════════════════════════════
const ajustarCantidad = async (req, res) => {
  const client = await pool.connect();
  
  try {
    const { id } = req.params;
    const { tipo, cantidad, motivo, costo_unitario } = req.body;
    
    // Validaciones
    if (!tipo || !cantidad || cantidad <= 0) {
      return res.status(400).json({ error: 'Tipo y cantidad son obligatorios' });
    }
    
    if (!['entrada', 'salida', 'ajuste'].includes(tipo)) {
      return res.status(400).json({ error: 'Tipo inválido (entrada, salida, ajuste)' });
    }
    
    await client.query('BEGIN');
    
    // Obtener cantidad actual
    const piezaResult = await client.query(
      'SELECT cantidad_disponible FROM inventario WHERE id = $1',
      [id]
    );
    
    if (piezaResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Pieza no encontrada' });
    }
    
    const cantidadAnterior = piezaResult.rows[0].cantidad_disponible;
    let cantidadNueva;
    
    // Calcular nueva cantidad según tipo
    if (tipo === 'entrada') {
      cantidadNueva = cantidadAnterior + cantidad;
    } else if (tipo === 'salida') {
      cantidadNueva = cantidadAnterior - cantidad;
      if (cantidadNueva < 0) {
        await client.query('ROLLBACK');
        return res.status(400).json({ error: 'No hay suficiente stock' });
      }
    } else { // ajuste
      cantidadNueva = cantidad; // Ajuste directo a cantidad específica
    }
    
    // Actualizar cantidad
    await client.query(
      'UPDATE inventario SET cantidad_disponible = $1 WHERE id = $2',
      [cantidadNueva, id]
    );
    
    // Registrar movimiento
    await client.query(`
      INSERT INTO movimiento_inventario (
        inventario_id, tipo, cantidad, cantidad_anterior, cantidad_nueva,
        costo_unitario, motivo
      ) VALUES ($1, $2, $3, $4, $5, $6, $7)
    `, [id, tipo, cantidad, cantidadAnterior, cantidadNueva, costo_unitario, motivo]);
    
    await client.query('COMMIT');
    
    res.json({
      ok: true,
      cantidad_anterior: cantidadAnterior,
      cantidad_nueva: cantidadNueva,
      diferencia: cantidadNueva - cantidadAnterior
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error al ajustar cantidad:', error);
    res.status(500).json({ error: 'Error al ajustar cantidad' });
  } finally {
    client.release();
  }
};

// ══════════════════════════════════════════════════════════════════════════
// ELIMINAR PIEZA
// ══════════════════════════════════════════════════════════════════════════
const eliminarPieza = async (req, res) => {
  try {
    const { id } = req.params;
    
    const result = await pool.query(
      'DELETE FROM inventario WHERE id = $1 RETURNING *',
      [id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Pieza no encontrada' });
    }
    
    res.json({ ok: true, mensaje: 'Pieza eliminada correctamente' });
  } catch (error) {
    console.error('Error al eliminar pieza:', error);
    res.status(500).json({ error: 'Error al eliminar pieza' });
  }
};

// ══════════════════════════════════════════════════════════════════════════
// OBTENER HISTORIAL DE MOVIMIENTOS DE UNA PIEZA
// ══════════════════════════════════════════════════════════════════════════
const obtenerMovimientos = async (req, res) => {
  try {
    const { id } = req.params;
    
    const result = await pool.query(`
      SELECT 
        m.*,
        u.nombre AS usuario_nombre
      FROM movimiento_inventario m
      LEFT JOIN usuario u ON m.usuario_id = u.id
      WHERE m.inventario_id = $1
      ORDER BY m.fecha DESC
      LIMIT 50
    `, [id]);
    
    res.json(result.rows);
  } catch (error) {
    console.error('Error al obtener movimientos:', error);
    res.status(500).json({ error: 'Error al obtener movimientos' });
  }
};

// ══════════════════════════════════════════════════════════════════════════
// OBTENER CATEGORÍAS (ÚNICAS)
// ══════════════════════════════════════════════════════════════════════════
const obtenerCategorias = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT DISTINCT categoria 
      FROM inventario 
      WHERE categoria IS NOT NULL 
      ORDER BY categoria
    `);
    
    res.json(result.rows.map(r => r.categoria));
  } catch (error) {
    console.error('Error al obtener categorías:', error);
    res.status(500).json({ error: 'Error al obtener categorías' });
  }
};

// ══════════════════════════════════════════════════════════════════════════
// EXPORTAR
// ══════════════════════════════════════════════════════════════════════════
module.exports = {
  obtenerInventario,
  obtenerPiezaPorId,
  buscarPorCodigoBarras,
  crearPieza,
  actualizarPieza,
  ajustarCantidad,
  eliminarPieza,
  obtenerMovimientos,
  obtenerCategorias
};
