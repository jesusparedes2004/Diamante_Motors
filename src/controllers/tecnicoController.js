const pool = require('../config/db');

/**
 * Obtener todos los técnicos con filtros opcionales
 * GET /api/tecnicos?nivel=A&especialidad=Motor&disponible=true
 */
const obtenerTecnicos = async (req, res) => {
  try {
    const { nivel, especialidad, disponible } = req.query;
    
    let query = `
      SELECT 
        u.id,
        u.nombre,
        u.apellido_paterno,
        u.apellido_materno,
        u.email,
        u.telefono,
        u.telefono_trabajo,
        u.nivel_tecnico,
        u.especialidad,
        u.certificaciones,
        u.fecha_contratacion,
        u.horario_entrada,
        u.horario_salida,
        u.dias_trabajo,
        u.comision_porcentaje,
        u.foto_perfil,
        u.activo,
        COUNT(DISTINCT os.id) as ordenes_activas,
        (
          SELECT COUNT(*) 
          FROM orden_servicio os2 
          WHERE os2.tecnico_asignado = u.id 
          AND os2.estado = 'Completado'
        ) as ordenes_completadas
      FROM usuario u
      LEFT JOIN orden_servicio os ON os.tecnico_asignado = u.id 
        AND os.estado NOT IN ('Completado', 'Cancelado', 'Entregado')
      WHERE u.rol_id = 5
    `;
    
    const params = [];
    let paramCount = 1;
    
    if (nivel) {
      query += ` AND u.nivel_tecnico = $${paramCount}`;
      params.push(nivel);
      paramCount++;
    }
    
    if (especialidad) {
      query += ` AND u.especialidad ILIKE $${paramCount}`;
      params.push(`%${especialidad}%`);
      paramCount++;
    }
    
    if (disponible === 'true') {
      query += ` AND u.activo = true`;
    }
    
    query += `
      GROUP BY u.id
      ORDER BY u.nivel_tecnico ASC, u.apellido_paterno ASC
    `;
    
    const result = await pool.query(query, params);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('Error al obtener técnicos:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener técnicos',
      error: error.message
    });
  }
};

/**
 * Obtener técnico por ID con estadísticas completas
 * GET /api/tecnicos/:id
 */
const obtenerTecnicoPorId = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Información básica del técnico
    const tecnicoQuery = `
      SELECT 
        u.id,
        u.nombre,
        u.apellido_paterno,
        u.apellido_materno,
        u.email,
        u.telefono,
        u.telefono_trabajo,
        u.nivel_tecnico,
        u.especialidad,
        u.certificaciones,
        u.fecha_contratacion,
        u.horario_entrada,
        u.horario_salida,
        u.dias_trabajo,
        u.comision_porcentaje,
        u.foto_perfil,
        u.activo
      FROM usuario u
      WHERE u.id = $1 AND u.rol_id = 5
    `;
    
    const tecnicoResult = await pool.query(tecnicoQuery, [id]);
    
    if (tecnicoResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Técnico no encontrado'
      });
    }
    
    const tecnico = tecnicoResult.rows[0];
    
    // Estadísticas generales
    const estadisticasQuery = `
      SELECT 
        COUNT(*) as total_ordenes,
        COUNT(CASE WHEN estado = 'Completado' THEN 1 END) as completadas,
        COUNT(CASE WHEN estado IN ('En Proceso', 'Asignado') THEN 1 END) as en_proceso,
        AVG(CASE WHEN tiempo_real_horas IS NOT NULL THEN tiempo_real_horas END) as tiempo_promedio,
        SUM(CASE WHEN estado = 'Completado' THEN total ELSE 0 END) as ingresos_generados
      FROM orden_servicio
      WHERE tecnico_asignado = $1
    `;
    
    const estadisticas = await pool.query(estadisticasQuery, [id]);
    
    // Órdenes recientes
    const ordenesQuery = `
      SELECT 
        os.id,
        os.folio,
        os.fecha_ingreso,
        os.fecha_compromiso,
        os.estado,
        os.tiempo_estimado_horas,
        os.tiempo_real_horas,
        os.total,
        v.marca,
        v.modelo,
        v.anio,
        v.placas,
        c.nombre as cliente_nombre,
        c.apellido_paterno as cliente_apellido
      FROM orden_servicio os
      INNER JOIN vehiculo v ON os.vehiculo_id = v.id
      INNER JOIN cliente c ON v.cliente_id = c.id
      WHERE os.tecnico_asignado = $1
      ORDER BY os.fecha_ingreso DESC
      LIMIT 10
    `;
    
    const ordenes = await pool.query(ordenesQuery, [id]);
    
    // Métricas del mes actual
    const now = new Date();
    const mes = now.getMonth() + 1;
    const anio = now.getFullYear();
    
    const metricasQuery = `
      SELECT * FROM metrica_tecnico
      WHERE tecnico_id = $1 AND mes = $2 AND anio = $3
    `;
    
    const metricas = await pool.query(metricasQuery, [id, mes, anio]);
    
    res.json({
      success: true,
      data: {
        tecnico,
        estadisticas: estadisticas.rows[0],
        ordenes_recientes: ordenes.rows,
        metricas_mes_actual: metricas.rows[0] || null
      }
    });
  } catch (error) {
    console.error('Error al obtener técnico:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener información del técnico',
      error: error.message
    });
  }
};

/**
 * Actualizar información del técnico
 * PUT /api/tecnicos/:id
 */
const actualizarTecnico = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      especialidad,
      certificaciones,
      telefono_trabajo,
      horario_entrada,
      horario_salida,
      dias_trabajo,
      comision_porcentaje,
      nivel_tecnico
    } = req.body;
    
    // Validar nivel técnico
    if (nivel_tecnico && !['A', 'B', 'C'].includes(nivel_tecnico)) {
      return res.status(400).json({
        success: false,
        message: 'Nivel técnico inválido. Debe ser A, B o C'
      });
    }
    
    const query = `
      UPDATE usuario
      SET 
        especialidad = COALESCE($1, especialidad),
        certificaciones = COALESCE($2, certificaciones),
        telefono_trabajo = COALESCE($3, telefono_trabajo),
        horario_entrada = COALESCE($4, horario_entrada),
        horario_salida = COALESCE($5, horario_salida),
        dias_trabajo = COALESCE($6, dias_trabajo),
        comision_porcentaje = COALESCE($7, comision_porcentaje),
        nivel_tecnico = COALESCE($8, nivel_tecnico),
        fecha_actualizacion = CURRENT_TIMESTAMP
      WHERE id = $9 AND rol_id = 5
      RETURNING *
    `;
    
    const values = [
      especialidad,
      certificaciones,
      telefono_trabajo,
      horario_entrada,
      horario_salida,
      dias_trabajo,
      comision_porcentaje,
      nivel_tecnico,
      id
    ];
    
    const result = await pool.query(query, values);
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Técnico no encontrado'
      });
    }
    
    res.json({
      success: true,
      message: 'Técnico actualizado exitosamente',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error al actualizar técnico:', error);
    res.status(500).json({
      success: false,
      message: 'Error al actualizar técnico',
      error: error.message
    });
  }
};

/**
 * Activar o desactivar técnico
 * PATCH /api/tecnicos/:id/toggle
 */
const activarDesactivarTecnico = async (req, res) => {
  try {
    const { id } = req.params;
    
    const query = `
      UPDATE usuario
      SET activo = NOT activo,
          fecha_actualizacion = CURRENT_TIMESTAMP
      WHERE id = $1 AND rol_id = 5
      RETURNING id, nombre, apellido_paterno, activo
    `;
    
    const result = await pool.query(query, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Técnico no encontrado'
      });
    }
    
    const tecnico = result.rows[0];
    const estado = tecnico.activo ? 'activado' : 'desactivado';
    
    res.json({
      success: true,
      message: `Técnico ${estado} exitosamente`,
      data: tecnico
    });
  } catch (error) {
    console.error('Error al cambiar estado del técnico:', error);
    res.status(500).json({
      success: false,
      message: 'Error al cambiar estado del técnico',
      error: error.message
    });
  }
};

/**
 * Obtener métricas del técnico por mes y año
 * GET /api/tecnicos/:id/metricas?mes=10&anio=2026
 */
const obtenerMetricasTecnico = async (req, res) => {
  try {
    const { id } = req.params;
    const { mes, anio } = req.query;
    
    if (!mes || !anio) {
      return res.status(400).json({
        success: false,
        message: 'Debe proporcionar mes y año'
      });
    }
    
    // Calcular métricas
    const calcularQuery = `SELECT calcular_metricas_tecnico($1, $2, $3)`;
    await pool.query(calcularQuery, [id, mes, anio]);
    
    // Obtener métricas calculadas
    const metricasQuery = `
      SELECT * FROM metrica_tecnico
      WHERE tecnico_id = $1 AND mes = $2 AND anio = $3
    `;
    
    const result = await pool.query(metricasQuery, [id, mes, anio]);
    
    if (result.rows.length === 0) {
      return res.json({
        success: true,
        data: null,
        message: 'No hay métricas para este periodo'
      });
    }
    
    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error al obtener métricas:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener métricas del técnico',
      error: error.message
    });
  }
};

/**
 * Obtener disponibilidad del técnico
 * GET /api/tecnicos/:id/disponibilidad?fecha_inicio=2026-10-22&fecha_fin=2026-10-31
 */
const obtenerDisponibilidad = async (req, res) => {
  try {
    const { id } = req.params;
    const { fecha_inicio, fecha_fin } = req.query;
    
    let query = `
      SELECT 
        dt.*,
        os.folio as orden_folio,
        os.estado as orden_estado
      FROM disponibilidad_tecnico dt
      LEFT JOIN orden_servicio os ON dt.orden_id = os.id
      WHERE dt.tecnico_id = $1
    `;
    
    const params = [id];
    let paramCount = 2;
    
    if (fecha_inicio) {
      query += ` AND dt.fecha >= $${paramCount}`;
      params.push(fecha_inicio);
      paramCount++;
    }
    
    if (fecha_fin) {
      query += ` AND dt.fecha <= $${paramCount}`;
      params.push(fecha_fin);
      paramCount++;
    }
    
    query += ` ORDER BY dt.fecha ASC, dt.hora_inicio ASC`;
    
    const result = await pool.query(query, params);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('Error al obtener disponibilidad:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener disponibilidad del técnico',
      error: error.message
    });
  }
};

/**
 * Obtener historial de asignaciones del técnico
 * GET /api/tecnicos/:id/historial
 */
const obtenerHistorialAsignaciones = async (req, res) => {
  try {
    const { id } = req.params;
    const { limit = 20 } = req.query;
    
    const query = `
      SELECT 
        ha.*,
        os.folio as orden_folio,
        u.nombre || ' ' || u.apellido_paterno as asignado_por_nombre
      FROM historial_asignacion_tecnico ha
      INNER JOIN orden_servicio os ON ha.orden_id = os.id
      LEFT JOIN usuario u ON ha.asignado_por = u.id
      WHERE ha.tecnico_id = $1
      ORDER BY ha.fecha_asignacion DESC
      LIMIT $2
    `;
    
    const result = await pool.query(query, [id, limit]);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('Error al obtener historial:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener historial de asignaciones',
      error: error.message
    });
  }
};

module.exports = {
  obtenerTecnicos,
  obtenerTecnicoPorId,
  actualizarTecnico,
  activarDesactivarTecnico,
  obtenerMetricasTecnico,
  obtenerDisponibilidad,
  obtenerHistorialAsignaciones
};
