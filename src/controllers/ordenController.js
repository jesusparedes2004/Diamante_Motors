const pool = require('../config/db');
const neonPool = require('../config/neonDb');

// GET /api/ordenes — todas las órdenes con info completa para el Kanban
// Combina órdenes locales + ingresos de Neon (compañero)
const getOrdenes = async (req, res) => {
  try {
    // 1) Órdenes locales
    const localResult = await pool.query(`
      SELECT 
        o.id,
        o.estado,
        o.tipo_servicio,
        o.kilometraje_ingreso,
        o.condiciones_ingreso,
        o.observaciones_ingreso,
        o.fecha_ingreso,
        o.fecha_entrega_estimada,
        o.tecnico_asignado,
        -- Cliente
        c.nombre AS cliente_nombre,
        c.telefono AS cliente_telefono,
        -- Vehículo
        v.marca,
        v.modelo,
        v.anio,
        v.placas,
        -- Técnico asignado
        t.nombre AS tecnico_nombre
      FROM orden_servicio o
      JOIN vehiculo v ON v.id = o.vehiculo_id
      JOIN cliente c ON c.id = v.cliente_id
      LEFT JOIN usuario t ON t.id = o.tecnico_asignado
      ORDER BY o.fecha_ingreso DESC
    `);

    const ordenesLocales = localResult.rows.map(o => ({
      ...o,
      origen: 'local'
    }));

    // 2) Órdenes remotas desde Neon (ingresos del compañero)
    let ordenesNeon = [];
    if (neonPool) {
      try {
        const neonResult = await neonPool.query(`
          SELECT 
            i.id_ingreso,
            i.estado_taller,
            i.kilometraje_ingreso,
            i.observaciones,
            i.hora_ingreso,
            i.hora_entrega_estimada,
            i.numero_seguimiento,
            c.nombre   AS cliente_nombre,
            c.telefono AS cliente_telefono,
            v.marca,
            v.modelo,
            v.anio,
            v.placas,
            v.vin,
            (SELECT COUNT(*) FROM historial_estado h WHERE h.id_ingreso = i.id_ingreso) AS historial_count
          FROM ingreso i
          JOIN vehiculo v ON v.id_vehiculo = i.id_vehiculo
          JOIN cliente c ON c.id_cliente = v.id_cliente
          ORDER BY i.hora_ingreso DESC
        `);

        // Mapear campos de Neon al formato que espera el frontend
        ordenesNeon = neonResult.rows.map(i => ({
          id:                    'N-' + i.id_ingreso,
          estado:                mapearEstadoNeon(i.estado_taller, Number(i.historial_count || 0)),
          tipo_servicio:         'Servicio',
          kilometraje_ingreso:   i.kilometraje_ingreso,
          condiciones_ingreso:   null,
          observaciones_ingreso: i.observaciones,
          fecha_ingreso:         i.hora_ingreso,
          fecha_entrega_estimada: i.hora_entrega_estimada,
          tecnico_asignado:      null,
          cliente_nombre:        i.cliente_nombre,
          cliente_telefono:      i.cliente_telefono,
          marca:                 i.marca,
          modelo:                i.modelo,
          anio:                  i.anio,
          placas:                i.placas,
          tecnico_nombre:        null,
          numero_seguimiento:    i.numero_seguimiento,
          origen:                'neon'
        }));

        console.log(`🌐 Neon: ${ordenesNeon.length} ingresos obtenidos`);
      } catch (neonErr) {
        console.error('⚠️  Error al consultar Neon (continuando solo con locales):', neonErr.message);
      }
    }

    // 3) Combinar y ordenar por fecha de ingreso (más recientes primero)
    const todasLasOrdenes = [...ordenesLocales, ...ordenesNeon].sort((a, b) => {
      const fechaA = new Date(a.fecha_ingreso || 0);
      const fechaB = new Date(b.fecha_ingreso || 0);
      return fechaB - fechaA;
    });

    res.json(todasLasOrdenes);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

/**
 * Mapea los estados del sistema de tu compañero a los estados de tu Kanban.
 * Estados Kanban: pendiente_asignacion, asignado, diagnostico, reparacion, 
 *                 esperando_refaccion, terminado, pausado, verificacion, entregado
 */
function mapearEstadoNeon(estadoNeon, historialCount = 0) {
  if (!estadoNeon) return 'pendiente_asignacion';
  
  const estado = estadoNeon.toLowerCase().trim();
  
  if (estado === 'en_diagnostico' || estado === 'en diagnóstico' || estado === 'en diagnostico' || estado === 'diagnóstico' || estado === 'diagnostico') {
    if (historialCount === 0) {
      return 'pendiente_asignacion';
    }
    return 'diagnostico';
  }

  const mapa = {
    'recibido':              'pendiente_asignacion',
    'recepción':             'pendiente_asignacion',
    'recepcion':             'pendiente_asignacion',
    'pendiente':             'pendiente_asignacion',
    'asignado':              'asignado',
    'en_diagnostico':        'diagnostico',
    'en diagnóstico':        'diagnostico',
    'en diagnostico':        'diagnostico',
    'diagnóstico':           'diagnostico',
    'diagnostico':           'diagnostico',
    'en_reparacion':         'reparacion',
    'en reparación':         'reparacion',
    'en reparacion':         'reparacion',
    'reparación':            'reparacion',
    'reparacion':            'reparacion',
    'en espera de piezas':   'esperando_refaccion',
    'esperando piezas':      'esperando_refaccion',
    'esperando refaccion':   'esperando_refaccion',
    'esperando_refaccion':   'esperando_refaccion',
    'listo_entrega':         'terminado',
    'listo':                 'terminado',
    'terminado':             'terminado',
    'completado':            'terminado',
    'entregado':             'entregado',
    'cancelado':             'pausado',
    'pausado':               'pausado',
    'verificación':          'verificacion',
    'verificacion':          'verificacion',
  };

  return mapa[estado] || 'pendiente_asignacion';
}

// GET /api/ordenes/:id
const getOrdenById = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(`
      SELECT 
        o.*,
        c.nombre AS cliente_nombre,
        c.telefono AS cliente_telefono,
        v.marca, v.modelo, v.anio, v.placas, v.vin,
        t.nombre AS tecnico_nombre
      FROM orden_servicio o
      JOIN vehiculo v ON v.id = o.vehiculo_id
      JOIN cliente c ON c.id = v.cliente_id
      LEFT JOIN usuario t ON t.id = o.tecnico_asignado
      WHERE o.id = $1
    `, [id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Orden no encontrada' });
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// POST /api/ordenes — crear nueva orden
const createOrden = async (req, res) => {
  const {
    vehiculo_id, asesor_id, controlista_id, tipo_servicio,
    kilometraje_ingreso, condiciones_ingreso, fecha_entrega_estimada
  } = req.body;

  if (!vehiculo_id || !tipo_servicio) {
    return res.status(400).json({ error: 'vehiculo_id y tipo_servicio son requeridos' });
  }
  if (!['servicio', 'compostura'].includes(tipo_servicio)) {
    return res.status(400).json({ error: 'tipo_servicio debe ser "servicio" o "compostura"' });
  }

  try {
    const result = await pool.query(`
      INSERT INTO orden_servicio 
        (vehiculo_id, asesor_id, controlista_id, tipo_servicio, estado, kilometraje_ingreso, condiciones_ingreso, fecha_ingreso, fecha_entrega_estimada, revision_inicial_completada)
      VALUES ($1, $2, $3, $4, 'pendiente_asignacion', $5, $6, NOW(), $7, false)
      RETURNING *
    `, [vehiculo_id, asesor_id, controlista_id, tipo_servicio, kilometraje_ingreso, condiciones_ingreso, fecha_entrega_estimada]);
    res.status(201).json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

function mapearEstadoALocalNeon(estadoLocal) {
  switch (estadoLocal) {
    case 'pendiente_asignacion': return 'recibido';
    case 'asignado': return 'asignado';
    case 'diagnostico': return 'en_diagnostico';
    case 'reparacion': return 'en_reparacion';
    case 'esperando_refaccion': return 'esperando_piezas';
    case 'terminado': return 'listo_entrega';
    case 'entregado': return 'entregado';
    case 'pausado': return 'pausado';
    case 'verificacion': return 'verificacion';
    default: return estadoLocal;
  }
}

// PATCH /api/ordenes/:id/estado — cambiar estado del Kanban
const cambiarEstado = async (req, res) => {
  const { id } = req.params;
  const { estado } = req.body;

  const estadosValidos = [
    'pendiente_asignacion', 'asignado', 'diagnostico',
    'esperando_refaccion', 'reparacion', 'pausado',
    'verificacion', 'terminado', 'entregado'
  ];

  if (!estadosValidos.includes(estado)) {
    return res.status(400).json({ error: 'Estado no válido' });
  }

  try {
    // Si es una orden de Neon (ej. N-41)
    if (String(id).startsWith('N-')) {
      if (!neonPool) return res.status(400).json({ error: 'Base de datos Neon no disponible' });
      const idIngreso = id.replace('N-', '');
      const estadoNeon = mapearEstadoALocalNeon(estado);

      // Obtener estado anterior
      const actualRes = await neonPool.query('SELECT estado_taller FROM ingreso WHERE id_ingreso = $1', [idIngreso]);
      if (actualRes.rows.length === 0) return res.status(404).json({ error: 'Orden en Neon no encontrada' });
      const estadoAnterior = actualRes.rows[0].estado_taller;

      // Actualizar estado_taller en Neon
      await neonPool.query(
        'UPDATE ingreso SET estado_taller = $1 WHERE id_ingreso = $2',
        [estadoNeon, idIngreso]
      );

      // Registrar en historial_estado de Neon
      await neonPool.query(
        'INSERT INTO historial_estado (id_ingreso, estado_anterior, estado_nuevo, fecha_cambio) VALUES ($1, $2, $3, NOW())',
        [idIngreso, estadoAnterior, estadoNeon]
      );

      // Retornar orden actualizada de Neon
      const updatedRes = await neonPool.query(`
        SELECT 
          i.id_ingreso,
          i.estado_taller,
          i.kilometraje_ingreso,
          i.observaciones,
          i.hora_ingreso,
          i.hora_entrega_estimada,
          i.numero_seguimiento,
          c.nombre   AS cliente_nombre,
          c.telefono AS cliente_telefono,
          v.marca,
          v.modelo,
          v.anio,
          v.placas,
          v.vin,
          (SELECT COUNT(*) FROM historial_estado h WHERE h.id_ingreso = i.id_ingreso) AS historial_count
        FROM ingreso i
        JOIN vehiculo v ON v.id_vehiculo = i.id_vehiculo
        JOIN cliente c ON c.id_cliente = v.id_cliente
        WHERE i.id_ingreso = $1
      `, [idIngreso]);

      const i = updatedRes.rows[0];
      const ordenFormateada = {
        id: 'N-' + i.id_ingreso,
        estado: mapearEstadoNeon(i.estado_taller, Number(i.historial_count || 0)),
        tipo_servicio: 'Servicio',
        kilometraje_ingreso: i.kilometraje_ingreso,
        condiciones_ingreso: null,
        observaciones_ingreso: i.observaciones,
        fecha_ingreso: i.hora_ingreso,
        fecha_entrega_estimada: i.hora_entrega_estimada,
        tecnico_asignado: null,
        cliente_nombre: i.cliente_nombre,
        cliente_telefono: i.cliente_telefono,
        marca: i.marca,
        modelo: i.modelo,
        anio: i.anio,
        placas: i.placas,
        tecnico_nombre: null,
        numero_seguimiento: i.numero_seguimiento,
        origen: 'neon'
      };

      return res.json(ordenFormateada);
    }

    // Orden local
    const result = await pool.query(`
      UPDATE orden_servicio SET estado = $1 WHERE id = $2 RETURNING *
    `, [estado, id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Orden no encontrada' });
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// PATCH /api/ordenes/:id/asignar — asignar técnico (1 técnico por unidad)
const asignarTecnico = async (req, res) => {
  const { id } = req.params;
  const { tecnico_id, tiempo_estimado_horas, usuario_id } = req.body;

  if (!tecnico_id) {
    return res.status(400).json({ error: 'tecnico_id es requerido' });
  }

  try {
    // Verificar que el técnico existe y está activo
    const tecnico = await pool.query(`
      SELECT id, nombre, apellido_paterno, activo 
      FROM usuario 
      WHERE id = $1 AND rol_id = 5
    `, [tecnico_id]);

    if (tecnico.rows.length === 0) {
      return res.status(404).json({ error: 'Técnico no encontrado' });
    }

    if (!tecnico.rows[0].activo) {
      return res.status(400).json({ error: 'El técnico no está activo' });
    }

    // Verificar que el técnico no tenga ya una orden activa (1 técnico por unidad)
    const activa = await pool.query(`
      SELECT id, folio FROM orden_servicio 
      WHERE tecnico_asignado = $1 AND estado NOT IN ('Completado', 'Cancelado', 'Entregado')
    `, [tecnico_id]);

    if (activa.rows.length > 0) {
      return res.status(409).json({ 
        error: 'Este técnico ya tiene una orden activa asignada. Solo se permite 1 vehículo por técnico.',
        orden_activa: activa.rows[0]
      });
    }

    // Actualizar orden y registrar en historial
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const result = await client.query(`
        UPDATE orden_servicio 
        SET 
          tecnico_asignado = $1, 
          fecha_asignacion = NOW(),
          tiempo_estimado_horas = $2,
          estado = CASE WHEN estado = 'Pendiente' THEN 'Asignado' ELSE estado END
        WHERE id = $3 
        RETURNING *
      `, [tecnico_id, tiempo_estimado_horas || null, id]);

      if (result.rows.length === 0) {
        await client.query('ROLLBACK');
        return res.status(404).json({ error: 'Orden no encontrada' });
      }

      await client.query('COMMIT');
      res.json(result.rows[0]);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// GET /api/ordenes/tecnicos — lista de técnicos disponibles
const getTecnicos = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        u.id,
        u.nombre,
        u.nivel_tecnico,
        u.activo,
        -- Orden activa del técnico (si tiene)
        o.id AS orden_activa_id,
        o.estado AS orden_activa_estado,
        v.modelo AS vehiculo_modelo,
        v.placas AS vehiculo_placas
      FROM usuario u
      LEFT JOIN orden_servicio o ON o.tecnico_asignado = u.id AND o.estado NOT IN ('Completado', 'Cancelado', 'Entregado')
      LEFT JOIN vehiculo v ON v.id = o.vehiculo_id
      WHERE u.rol_id = 5 AND u.activo = true
      ORDER BY u.nombre
    `);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// GET /api/ordenes/clientes/buscar?q=nombre_o_telefono
const buscarClientes = async (req, res) => {
  const { q } = req.query;
  if (!q || q.trim().length < 2) {
    return res.json([]);
  }
  try {
    const result = await pool.query(`
      SELECT id, nombre, telefono, email
      FROM cliente
      WHERE nombre ILIKE $1 OR telefono ILIKE $1 OR email ILIKE $1
      ORDER BY nombre ASC
      LIMIT 10
    `, [`%${q.trim()}%`]);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// GET /api/ordenes/clientes/:clienteId/vehiculos
const getVehiculosCliente = async (req, res) => {
  const { clienteId } = req.params;
  try {
    const result = await pool.query(`
      SELECT id, marca, modelo, anio, placas, vin
      FROM vehiculo
      WHERE cliente_id = $1
      ORDER BY anio DESC
    `, [clienteId]);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// DELETE /api/ordenes/:id — eliminar una orden (con sus fotos)
const eliminarOrden = async (req, res) => {
  const { id } = req.params;
  const fs = require('fs');
  const path = require('path');

  try {
    // 1. Verificar que la orden existe
    const orden = await pool.query('SELECT id FROM orden_servicio WHERE id = $1', [id]);
    if (orden.rows.length === 0) {
      return res.status(404).json({ error: 'Orden no encontrada' });
    }

    // 2. Obtener fotos asociadas para borrar archivos del disco
    const fotos = await pool.query('SELECT ruta_archivo FROM foto_orden WHERE orden_id = $1', [id]);
    for (const foto of fotos.rows) {
      const rutaCompleta = path.resolve(foto.ruta_archivo);
      if (fs.existsSync(rutaCompleta)) {
        fs.unlinkSync(rutaCompleta);
      }
    }

    // 3. Eliminar la orden (las fotos se borran en cascada por ON DELETE CASCADE)
    await pool.query('DELETE FROM orden_servicio WHERE id = $1', [id]);

    res.json({ success: true, mensaje: `Orden #${id} eliminada correctamente` });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = { getOrdenes, getOrdenById, createOrden, cambiarEstado, asignarTecnico, getTecnicos, buscarClientes, getVehiculosCliente, eliminarOrden };
