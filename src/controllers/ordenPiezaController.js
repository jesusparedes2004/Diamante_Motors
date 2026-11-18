const pool = require('../config/db');

// Obtener todas las piezas de una orden
const obtenerPiezasOrden = async (req, res) => {
  const { ordenId } = req.params;

  // Si es una orden de Neon (ej. N-41), no existe en la BD local de piezas
  if (String(ordenId).startsWith('N-')) {
    return res.json({
      piezas: [],
      totales: {
        total_piezas: 0,
        total_solicitadas: 0,
        total_aprobadas: 0,
        total_instaladas: 0,
        total_rechazadas: 0,
        costo_total: 0
      }
    });
  }

  try {
    const query = `
      SELECT 
        op.*,
        i.numero_parte,
        i.nombre as nombre_pieza,
        i.descripcion,
        i.categoria,
        i.cantidad_disponible as stock_disponible,
        u_sol.nombre as solicitado_por_nombre,
        u_apr.nombre as aprobado_por_nombre
      FROM orden_pieza op
      JOIN inventario i ON op.inventario_id = i.id
      JOIN usuario u_sol ON op.solicitado_por = u_sol.id
      LEFT JOIN usuario u_apr ON op.aprobado_por = u_apr.id
      WHERE op.orden_id = $1
      ORDER BY op.fecha_solicitud DESC
    `;

    const result = await pool.query(query, [ordenId]);

    // Calcular totales
    const totales = {
      total_piezas: result.rows.length,
      total_solicitadas: result.rows.filter(p => p.estado === 'solicitado').length,
      total_aprobadas: result.rows.filter(p => p.estado === 'aprobado').length,
      total_instaladas: result.rows.filter(p => p.estado === 'instalado').length,
      total_rechazadas: result.rows.filter(p => p.estado === 'rechazado').length,
      costo_total: result.rows
        .filter(p => p.estado !== 'rechazado')
        .reduce((sum, p) => sum + parseFloat(p.subtotal || 0), 0)
    };

    res.json({
      piezas: result.rows,
      totales
    });
  } catch (error) {
    console.error('Error al obtener piezas de orden:', error);
    res.status(500).json({ error: 'Error al obtener piezas de la orden' });
  }
};

// Solicitar una pieza para una orden
const solicitarPieza = async (req, res) => {
  const { ordenId } = req.params;
  const { inventario_id, cantidad, notas } = req.body;
  const solicitado_por = req.user?.id; // Del middleware de autenticación

  if (String(ordenId).startsWith('N-')) {
    return res.status(400).json({ error: 'No se pueden solicitar refacciones locales para órdenes remotas de Neon' });
  }

  if (!inventario_id || !cantidad || cantidad <= 0) {
    return res.status(400).json({ error: 'Datos incompletos o cantidad inválida' });
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Verificar que la orden existe y está activa
    const ordenCheck = await client.query(
      'SELECT id, estado FROM orden_servicio WHERE id = $1',
      [ordenId]
    );

    if (ordenCheck.rows.length === 0) {
      throw new Error('Orden de servicio no encontrada');
    }

    if (ordenCheck.rows[0].estado === 'completada' || ordenCheck.rows[0].estado === 'cancelada') {
      throw new Error('No se pueden agregar piezas a una orden completada o cancelada');
    }

    // Obtener información de la pieza
    const piezaResult = await client.query(
      'SELECT id, nombre, precio_unitario, cantidad_disponible FROM inventario WHERE id = $1',
      [inventario_id]
    );

    if (piezaResult.rows.length === 0) {
      throw new Error('Pieza no encontrada en inventario');
    }

    const pieza = piezaResult.rows[0];

    // Advertir si no hay stock suficiente (pero permitir la solicitud)
    let advertencia = null;
    if (pieza.cantidad_disponible < cantidad) {
      advertencia = `Stock insuficiente. Disponible: ${pieza.cantidad_disponible}, Solicitado: ${cantidad}`;
    }

    // Insertar solicitud de pieza
    const insertQuery = `
      INSERT INTO orden_pieza (
        orden_id, 
        inventario_id, 
        cantidad, 
        precio_unitario, 
        estado, 
        solicitado_por, 
        notas
      )
      VALUES ($1, $2, $3, $4, 'solicitado', $5, $6)
      RETURNING *
    `;

    const result = await client.query(insertQuery, [
      ordenId,
      inventario_id,
      cantidad,
      pieza.precio_unitario,
      solicitado_por,
      notas
    ]);

    await client.query('COMMIT');

    res.status(201).json({
      mensaje: 'Pieza solicitada exitosamente',
      pieza: result.rows[0],
      advertencia
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error al solicitar pieza:', error);
    res.status(500).json({ error: error.message || 'Error al solicitar pieza' });
  } finally {
    client.release();
  }
};

// Aprobar solicitud de pieza
const aprobarPieza = async (req, res) => {
  const { ordenId, piezaId } = req.params;
  const aprobado_por = req.user?.id;

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Obtener información de la solicitud
    const solicitudResult = await client.query(
      `SELECT op.*, i.cantidad_disponible, i.nombre
       FROM orden_pieza op
       JOIN inventario i ON op.inventario_id = i.id
       WHERE op.id = $1 AND op.orden_id = $2`,
      [piezaId, ordenId]
    );

    if (solicitudResult.rows.length === 0) {
      throw new Error('Solicitud de pieza no encontrada');
    }

    const solicitud = solicitudResult.rows[0];

    if (solicitud.estado !== 'solicitado') {
      throw new Error(`La solicitud ya fue ${solicitud.estado}`);
    }

    // Verificar stock disponible
    if (solicitud.cantidad_disponible < solicitud.cantidad) {
      throw new Error(
        `Stock insuficiente. Disponible: ${solicitud.cantidad_disponible}, Requerido: ${solicitud.cantidad}`
      );
    }

    // Actualizar estado de la solicitud
    await client.query(
      `UPDATE orden_pieza 
       SET estado = 'aprobado', 
           aprobado_por = $1, 
           fecha_aprobacion = NOW()
       WHERE id = $2`,
      [aprobado_por, piezaId]
    );

    // Descontar del inventario (crear movimiento)
    await client.query(
      `INSERT INTO movimiento_inventario (
        inventario_id, 
        tipo_movimiento, 
        cantidad, 
        costo_unitario, 
        motivo, 
        referencia, 
        usuario_id
      )
      VALUES ($1, 'uso_orden', $2, $3, $4, $5, $6)`,
      [
        solicitud.inventario_id,
        solicitud.cantidad,
        solicitud.precio_unitario,
        `Orden #${ordenId} - ${solicitud.nombre}`,
        `orden_pieza_${piezaId}`,
        aprobado_por
      ]
    );

    // Actualizar cantidad disponible en inventario
    await client.query(
      `UPDATE inventario 
       SET cantidad_disponible = cantidad_disponible - $1
       WHERE id = $2`,
      [solicitud.cantidad, solicitud.inventario_id]
    );

    await client.query('COMMIT');

    res.json({
      mensaje: 'Pieza aprobada y descontada del inventario',
      pieza_id: piezaId
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error al aprobar pieza:', error);
    res.status(500).json({ error: error.message || 'Error al aprobar pieza' });
  } finally {
    client.release();
  }
};

// Rechazar solicitud de pieza
const rechazarPieza = async (req, res) => {
  const { ordenId, piezaId } = req.params;
  const { motivo_rechazo } = req.body;
  const aprobado_por = req.user?.id;

  if (!motivo_rechazo) {
    return res.status(400).json({ error: 'Debe proporcionar un motivo de rechazo' });
  }

  try {
    const result = await pool.query(
      `UPDATE orden_pieza 
       SET estado = 'rechazado', 
           aprobado_por = $1, 
           fecha_aprobacion = NOW(),
           motivo_rechazo = $2
       WHERE id = $3 AND orden_id = $4 AND estado = 'solicitado'
       RETURNING *`,
      [aprobado_por, motivo_rechazo, piezaId, ordenId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Solicitud no encontrada o ya procesada' });
    }

    res.json({
      mensaje: 'Pieza rechazada',
      pieza: result.rows[0]
    });
  } catch (error) {
    console.error('Error al rechazar pieza:', error);
    res.status(500).json({ error: 'Error al rechazar pieza' });
  }
};

// Marcar pieza como instalada
const marcarInstalada = async (req, res) => {
  const { ordenId, piezaId } = req.params;

  try {
    const result = await pool.query(
      `UPDATE orden_pieza 
       SET estado = 'instalado'
       WHERE id = $1 AND orden_id = $2 AND estado = 'aprobado'
       RETURNING *`,
      [piezaId, ordenId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ 
        error: 'Pieza no encontrada o no está en estado aprobado' 
      });
    }

    res.json({
      mensaje: 'Pieza marcada como instalada',
      pieza: result.rows[0]
    });
  } catch (error) {
    console.error('Error al marcar pieza instalada:', error);
    res.status(500).json({ error: 'Error al actualizar estado de pieza' });
  }
};

// Eliminar/Cancelar solicitud de pieza
const cancelarSolicitud = async (req, res) => {
  const { ordenId, piezaId } = req.params;

  try {
    // Solo se pueden cancelar solicitudes en estado "solicitado"
    const result = await pool.query(
      `DELETE FROM orden_pieza 
       WHERE id = $1 AND orden_id = $2 AND estado = 'solicitado'
       RETURNING *`,
      [piezaId, ordenId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ 
        error: 'Solicitud no encontrada o no se puede cancelar (ya fue procesada)' 
      });
    }

    res.json({
      mensaje: 'Solicitud de pieza cancelada',
      pieza: result.rows[0]
    });
  } catch (error) {
    console.error('Error al cancelar solicitud:', error);
    res.status(500).json({ error: 'Error al cancelar solicitud de pieza' });
  }
};

// Obtener resumen de piezas pendientes (para administradores)
const obtenerPiezasPendientes = async (req, res) => {
  try {
    const query = `
      SELECT 
        op.*,
        i.numero_parte,
        i.nombre as nombre_pieza,
        i.cantidad_disponible as stock_disponible,
        os.numero_orden,
        os.vehiculo_placas,
        u_sol.nombre as solicitado_por_nombre
      FROM orden_pieza op
      JOIN inventario i ON op.inventario_id = i.id
      JOIN orden_servicio os ON op.orden_id = os.id
      JOIN usuario u_sol ON op.solicitado_por = u_sol.id
      WHERE op.estado = 'solicitado'
      ORDER BY op.fecha_solicitud ASC
    `;

    const result = await pool.query(query);

    res.json({
      pendientes: result.rows,
      total: result.rows.length
    });
  } catch (error) {
    console.error('Error al obtener piezas pendientes:', error);
    res.status(500).json({ error: 'Error al obtener piezas pendientes' });
  }
};

module.exports = {
  obtenerPiezasOrden,
  solicitarPieza,
  aprobarPieza,
  rechazarPieza,
  marcarInstalada,
  cancelarSolicitud,
  obtenerPiezasPendientes
};
