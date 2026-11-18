const pool = require('../config/db');

/**
 * Crear nueva asignación de técnico a orden
 * POST /api/asignaciones
 * Body: { orden_id, tecnico_id, tiempo_estimado_horas, notas }
 */
const crearAsignacion = async (req, res) => {
  const { orden_id, tecnico_id, tiempo_estimado_horas, notas } = req.body;

  if (!orden_id || !tecnico_id) {
    return res.status(400).json({ 
      error: 'orden_id y tecnico_id son requeridos' 
    });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // 1. Verificar que la orden existe
    const ordenResult = await client.query(
      'SELECT id, estado, tecnico_asignado FROM orden_servicio WHERE id = $1',
      [orden_id]
    );

    if (ordenResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Orden no encontrada' });
    }

    const orden = ordenResult.rows[0];

    // 2. Verificar que el técnico existe y está activo
    const tecnicoResult = await client.query(
      'SELECT id, nombre, activo FROM usuario WHERE id = $1 AND rol_id = 5',
      [tecnico_id]
    );

    if (tecnicoResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Técnico no encontrado' });
    }

    if (!tecnicoResult.rows[0].activo) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'El técnico no está activo' });
    }

    // 3. Actualizar orden_servicio con el técnico asignado
    const updateResult = await client.query(`
      UPDATE orden_servicio 
      SET 
        tecnico_asignado = $1,
        fecha_asignacion = NOW(),
        tiempo_estimado_horas = $2,
        notas_tecnico = $3,
        estado = CASE 
          WHEN estado = 'pendiente_asignacion' THEN 'asignado' 
          ELSE estado 
        END
      WHERE id = $4
      RETURNING *
    `, [tecnico_id, tiempo_estimado_horas || null, notas || null, orden_id]);

    // 4. Si había un técnico anterior, se registrará automáticamente en historial_asignacion_tecnico por el trigger

    await client.query('COMMIT');

    res.status(201).json({
      message: 'Técnico asignado correctamente',
      orden: updateResult.rows[0]
    });

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error al crear asignación:', error);
    res.status(500).json({ 
      error: 'Error al asignar técnico',
      details: error.message 
    });
  } finally {
    client.release();
  }
};

/**
 * Obtener asignaciones de una orden específica
 * GET /api/asignaciones/orden/:ordenId
 */
const getAsignacionesPorOrden = async (req, res) => {
  const { ordenId } = req.params;

  try {
    // Asignación actual
    const asignacionActual = await pool.query(`
      SELECT 
        os.id,
        os.tecnico_asignado,
        os.fecha_asignacion,
        os.tiempo_estimado_horas,
        os.tiempo_real_horas,
        os.notas_tecnico,
        os.estado,
        u.nombre AS tecnico_nombre,
        u.nivel_tecnico,
        u.especialidad,
        u.foto_perfil
      FROM orden_servicio os
      LEFT JOIN usuario u ON u.id = os.tecnico_asignado
      WHERE os.id = $1
    `, [ordenId]);

    // Historial de asignaciones
    const historial = await pool.query(`
      SELECT 
        ha.id,
        ha.fecha_cambio,
        ha.motivo_cambio,
        ta.nombre AS tecnico_anterior_nombre,
        tn.nombre AS tecnico_nuevo_nombre,
        ua.nombre AS usuario_asigno_nombre
      FROM historial_asignacion_tecnico ha
      LEFT JOIN usuario ta ON ta.id = ha.tecnico_anterior
      LEFT JOIN usuario tn ON tn.id = ha.tecnico_nuevo
      LEFT JOIN usuario ua ON ua.id = ha.usuario_asigno
      WHERE ha.orden_id = $1
      ORDER BY ha.fecha_cambio DESC
    `, [ordenId]);

    // Pausas de la orden
    const pausas = await pool.query(`
      SELECT 
        pa.id,
        pa.motivo,
        pa.descripcion,
        pa.fecha_inicio,
        pa.fecha_fin,
        pa.duracion_minutos,
        u.nombre AS usuario_pausado_nombre
      FROM pausa_asignacion pa
      LEFT JOIN usuario u ON u.id = pa.usuario_id
      WHERE pa.orden_id = $1
      ORDER BY pa.fecha_inicio DESC
    `, [ordenId]);

    res.json({
      asignacion_actual: asignacionActual.rows[0] || null,
      historial: historial.rows,
      pausas: pausas.rows
    });

  } catch (error) {
    console.error('Error al obtener asignaciones:', error);
    res.status(500).json({ 
      error: 'Error al obtener asignaciones',
      details: error.message 
    });
  }
};

/**
 * Obtener asignaciones de un técnico específico
 * GET /api/asignaciones/tecnico/:tecnicoId
 */
const getAsignacionesPorTecnico = async (req, res) => {
  const { tecnicoId } = req.params;
  const { estado } = req.query; // Opcional: filtrar por estado

  try {
    let query = `
      SELECT 
        os.id,
        os.estado,
        os.tipo_servicio,
        os.fecha_ingreso,
        os.fecha_asignacion,
        os.fecha_entrega_estimada,
        os.tiempo_estimado_horas,
        os.tiempo_real_horas,
        os.notas_tecnico,
        v.marca,
        v.modelo,
        v.anio,
        v.placas,
        c.nombre AS cliente_nombre,
        c.telefono AS cliente_telefono
      FROM orden_servicio os
      INNER JOIN vehiculo v ON v.id = os.vehiculo_id
      INNER JOIN cliente c ON c.id = v.cliente_id
      WHERE os.tecnico_asignado = $1
    `;

    const params = [tecnicoId];

    if (estado) {
      query += ` AND os.estado = $2`;
      params.push(estado);
    }

    query += ` ORDER BY os.fecha_asignacion DESC`;

    const result = await pool.query(query, params);

    res.json(result.rows);

  } catch (error) {
    console.error('Error al obtener asignaciones del técnico:', error);
    res.status(500).json({ 
      error: 'Error al obtener asignaciones del técnico',
      details: error.message 
    });
  }
};

/**
 * Cambiar técnico asignado a una orden
 * PUT /api/asignaciones/:ordenId/cambiar-tecnico
 * Body: { nuevo_tecnico_id, motivo_cambio, usuario_asigno_id }
 */
const cambiarTecnico = async (req, res) => {
  const { ordenId } = req.params;
  const { nuevo_tecnico_id, motivo_cambio, usuario_asigno_id } = req.body;

  if (!nuevo_tecnico_id) {
    return res.status(400).json({ error: 'nuevo_tecnico_id es requerido' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // 1. Obtener orden actual
    const ordenResult = await client.query(
      'SELECT id, tecnico_asignado FROM orden_servicio WHERE id = $1',
      [ordenId]
    );

    if (ordenResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Orden no encontrada' });
    }

    const tecnico_anterior_id = ordenResult.rows[0].tecnico_asignado;

    // 2. Verificar que el nuevo técnico existe y está activo
    const tecnicoResult = await client.query(
      'SELECT id, activo FROM usuario WHERE id = $1 AND rol_id = 5',
      [nuevo_tecnico_id]
    );

    if (tecnicoResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Técnico nuevo no encontrado' });
    }

    if (!tecnicoResult.rows[0].activo) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'El técnico nuevo no está activo' });
    }

    // 3. Actualizar orden con nuevo técnico
    await client.query(`
      UPDATE orden_servicio 
      SET 
        tecnico_asignado = $1,
        fecha_asignacion = NOW()
      WHERE id = $2
    `, [nuevo_tecnico_id, ordenId]);

    // 4. Registrar cambio en historial (manualmente con motivo)
    await client.query(`
      INSERT INTO historial_asignacion_tecnico (
        orden_id, 
        tecnico_anterior, 
        tecnico_nuevo,
        motivo_cambio,
        usuario_asigno,
        fecha_cambio
      ) VALUES ($1, $2, $3, $4, $5, NOW())
    `, [ordenId, tecnico_anterior_id, nuevo_tecnico_id, motivo_cambio || 'Reasignación', usuario_asigno_id || null]);

    await client.query('COMMIT');

    res.json({
      message: 'Técnico cambiado correctamente',
      tecnico_anterior_id,
      nuevo_tecnico_id
    });

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error al cambiar técnico:', error);
    res.status(500).json({ 
      error: 'Error al cambiar técnico',
      details: error.message 
    });
  } finally {
    client.release();
  }
};

/**
 * Pausar asignación (trabajo en una orden)
 * POST /api/asignaciones/:ordenId/pausar
 * Body: { motivo, descripcion, usuario_id }
 */
const pausarAsignacion = async (req, res) => {
  const { ordenId } = req.params;
  const { motivo, descripcion, usuario_id } = req.body;

  if (!motivo) {
    return res.status(400).json({ error: 'motivo es requerido' });
  }

  try {
    // 1. Verificar que la orden existe y tiene técnico asignado
    const ordenResult = await pool.query(
      'SELECT id, tecnico_asignado, estado FROM orden_servicio WHERE id = $1',
      [ordenId]
    );

    if (ordenResult.rows.length === 0) {
      return res.status(404).json({ error: 'Orden no encontrada' });
    }

    if (!ordenResult.rows[0].tecnico_asignado) {
      return res.status(400).json({ error: 'La orden no tiene técnico asignado' });
    }

    // 2. Verificar que no hay una pausa activa
    const pausaActivaResult = await pool.query(
      'SELECT id FROM pausa_asignacion WHERE orden_id = $1 AND fecha_fin IS NULL',
      [ordenId]
    );

    if (pausaActivaResult.rows.length > 0) {
      return res.status(400).json({ error: 'Ya existe una pausa activa para esta orden' });
    }

    // 3. Crear pausa
    const pausaResult = await pool.query(`
      INSERT INTO pausa_asignacion (
        orden_id,
        motivo,
        descripcion,
        fecha_inicio,
        usuario_id
      ) VALUES ($1, $2, $3, NOW(), $4)
      RETURNING *
    `, [ordenId, motivo, descripcion || null, usuario_id || null]);

    // 4. Actualizar estado de la orden si está en proceso
    await pool.query(`
      UPDATE orden_servicio 
      SET estado = 'esperando_refaccion'
      WHERE id = $1 AND estado IN ('asignado', 'diagnostico', 'reparacion')
    `, [ordenId]);

    res.status(201).json({
      message: 'Asignación pausada correctamente',
      pausa: pausaResult.rows[0]
    });

  } catch (error) {
    console.error('Error al pausar asignación:', error);
    res.status(500).json({ 
      error: 'Error al pausar asignación',
      details: error.message 
    });
  }
};

/**
 * Reanudar asignación (continuar trabajo)
 * POST /api/asignaciones/:ordenId/reanudar
 * Body: { pausa_id }
 */
const reanudarAsignacion = async (req, res) => {
  const { ordenId } = req.params;
  const { pausa_id } = req.body;

  try {
    // 1. Buscar la pausa activa
    const pausaResult = await pool.query(
      'SELECT id, fecha_inicio FROM pausa_asignacion WHERE orden_id = $1 AND fecha_fin IS NULL ORDER BY fecha_inicio DESC LIMIT 1',
      [ordenId]
    );

    if (pausaResult.rows.length === 0) {
      return res.status(404).json({ error: 'No hay pausa activa para esta orden' });
    }

    const pausa = pausaResult.rows[0];
    const pausaIdToUpdate = pausa_id || pausa.id;

    // 2. Calcular duración en minutos
    const ahora = new Date();
    const inicio = new Date(pausa.fecha_inicio);
    const duracionMinutos = Math.round((ahora - inicio) / 60000);

    // 3. Actualizar pausa
    const updateResult = await pool.query(`
      UPDATE pausa_asignacion 
      SET 
        fecha_fin = NOW(),
        duracion_minutos = $1
      WHERE id = $2
      RETURNING *
    `, [duracionMinutos, pausaIdToUpdate]);

    // 4. Actualizar estado de la orden a 'reparacion'
    await pool.query(`
      UPDATE orden_servicio 
      SET estado = 'reparacion'
      WHERE id = $1 AND estado = 'esperando_refaccion'
    `, [ordenId]);

    res.json({
      message: 'Asignación reanudada correctamente',
      pausa: updateResult.rows[0],
      duracion_minutos: duracionMinutos
    });

  } catch (error) {
    console.error('Error al reanudar asignación:', error);
    res.status(500).json({ 
      error: 'Error al reanudar asignación',
      details: error.message 
    });
  }
};

/**
 * Finalizar asignación (marcar orden como terminada)
 * POST /api/asignaciones/:ordenId/finalizar
 * Body: { tiempo_real_horas, notas_finales }
 */
const finalizarAsignacion = async (req, res) => {
  const { ordenId } = req.params;
  const { tiempo_real_horas, notas_finales } = req.body;

  try {
    // 1. Verificar que la orden existe
    const ordenResult = await pool.query(
      'SELECT id, tecnico_asignado FROM orden_servicio WHERE id = $1',
      [ordenId]
    );

    if (ordenResult.rows.length === 0) {
      return res.status(404).json({ error: 'Orden no encontrada' });
    }

    if (!ordenResult.rows[0].tecnico_asignado) {
      return res.status(400).json({ error: 'La orden no tiene técnico asignado' });
    }

    // 2. Verificar que no hay pausas activas
    const pausaActivaResult = await pool.query(
      'SELECT id FROM pausa_asignacion WHERE orden_id = $1 AND fecha_fin IS NULL',
      [ordenId]
    );

    if (pausaActivaResult.rows.length > 0) {
      return res.status(400).json({ 
        error: 'No se puede finalizar la orden mientras hay una pausa activa. Reanuda el trabajo primero.' 
      });
    }

    // 3. Actualizar orden
    const updateResult = await pool.query(`
      UPDATE orden_servicio 
      SET 
        estado = 'terminado',
        tiempo_real_horas = $1,
        notas_tecnico = CASE 
          WHEN $2 IS NOT NULL THEN COALESCE(notas_tecnico, '') || '\n\nNotas finales: ' || $2
          ELSE notas_tecnico
        END
      WHERE id = $3
      RETURNING *
    `, [tiempo_real_horas || null, notas_finales || null, ordenId]);

    res.json({
      message: 'Asignación finalizada correctamente',
      orden: updateResult.rows[0]
    });

  } catch (error) {
    console.error('Error al finalizar asignación:', error);
    res.status(500).json({ 
      error: 'Error al finalizar asignación',
      details: error.message 
    });
  }
};

/**
 * Obtener historial de pausas de una orden
 * GET /api/asignaciones/:ordenId/pausas
 */
const getPausasPorOrden = async (req, res) => {
  const { ordenId } = req.params;

  try {
    const result = await pool.query(`
      SELECT 
        pa.id,
        pa.motivo,
        pa.descripcion,
        pa.fecha_inicio,
        pa.fecha_fin,
        pa.duracion_minutos,
        u.nombre AS usuario_pausado_nombre
      FROM pausa_asignacion pa
      LEFT JOIN usuario u ON u.id = pa.usuario_id
      WHERE pa.orden_id = $1
      ORDER BY pa.fecha_inicio DESC
    `, [ordenId]);

    // Calcular estadísticas
    const estadisticas = {
      total_pausas: result.rows.length,
      pausas_activas: result.rows.filter(p => !p.fecha_fin).length,
      tiempo_total_pausado_minutos: result.rows
        .filter(p => p.duracion_minutos)
        .reduce((sum, p) => sum + p.duracion_minutos, 0)
    };

    res.json({
      pausas: result.rows,
      estadisticas
    });

  } catch (error) {
    console.error('Error al obtener pausas:', error);
    res.status(500).json({ 
      error: 'Error al obtener pausas',
      details: error.message 
    });
  }
};

/**
 * Eliminar asignación (quitar técnico de la orden)
 * DELETE /api/asignaciones/:ordenId
 */
const eliminarAsignacion = async (req, res) => {
  const { ordenId } = req.params;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // 1. Verificar que la orden existe
    const ordenResult = await client.query(
      'SELECT id, tecnico_asignado FROM orden_servicio WHERE id = $1',
      [ordenId]
    );

    if (ordenResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Orden no encontrada' });
    }

    if (!ordenResult.rows[0].tecnico_asignado) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'La orden no tiene técnico asignado' });
    }

    // 2. Verificar que no hay pausas activas
    const pausaActivaResult = await client.query(
      'SELECT id FROM pausa_asignacion WHERE orden_id = $1 AND fecha_fin IS NULL',
      [ordenId]
    );

    if (pausaActivaResult.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ 
        error: 'No se puede eliminar la asignación mientras hay una pausa activa' 
      });
    }

    // 3. Quitar técnico de la orden
    await client.query(`
      UPDATE orden_servicio 
      SET 
        tecnico_asignado = NULL,
        fecha_asignacion = NULL,
        estado = 'pendiente_asignacion'
      WHERE id = $1
    `, [ordenId]);

    await client.query('COMMIT');

    res.json({ message: 'Asignación eliminada correctamente' });

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error al eliminar asignación:', error);
    res.status(500).json({ 
      error: 'Error al eliminar asignación',
      details: error.message 
    });
  } finally {
    client.release();
  }
};

module.exports = {
  crearAsignacion,
  getAsignacionesPorOrden,
  getAsignacionesPorTecnico,
  cambiarTecnico,
  pausarAsignacion,
  reanudarAsignacion,
  finalizarAsignacion,
  getPausasPorOrden,
  eliminarAsignacion
};
