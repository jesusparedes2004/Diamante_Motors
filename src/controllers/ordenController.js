const pool = require('../config/db');
const neonPool = require('../config/neonDb');

// GET /api/ordenes — todas las órdenes desde Neon (creadas por tu compañero)
const getOrdenes = async (req, res) => {
  try {
    if (!neonPool) {
      return res.status(503).json({ error: 'Base de datos Neon no disponible' });
    }

    // Leer órdenes desde Neon tabla ingreso (creadas por tu compañero)
    const neonResult = await neonPool.query(`
      SELECT 
        i.id_ingreso,
        i.estado_taller,
        i.kilometraje_ingreso,
        i.observaciones,
        i.hora_ingreso,
        i.hora_entrega_estimada,
        i.numero_seguimiento,
        i.id_vehiculo,
        i.id_asesor,
        i.tecnico as tecnico_asignado,
        c.nombre as cliente_nombre,
        c.telefono as cliente_telefono,
        v.marca,
        v.modelo,
        v.anio,
        v.placas,
        v.vin
      FROM ingreso i
      LEFT JOIN vehiculo v ON i.id_vehiculo = v.id_vehiculo
      LEFT JOIN cliente c ON v.id_cliente = c.id_cliente
      ORDER BY i.hora_ingreso DESC
    `);

    // Mapear órdenes y obtener nombres de técnicos desde BD local
    const ordenes = await Promise.all(neonResult.rows.map(async (o) => {
      // Mapear estados de ingreso a estados del Kanban
      const estadoMap = {
        'en_espera': 'pendiente_asignacion',
        'asignado': 'asignado',
        'en_diagnostico': 'diagnostico',
        'en_reparacion': 'reparacion',
        'esperando_refaccion': 'esperando_refaccion',
        'en_verificacion': 'verificacion',
        'listo_entrega': 'terminado',
        'entregado': 'entregado'
      };

      // Si tiene técnico asignado, usar el nombre que ya está en Neon
      // (La columna 'tecnico' en Neon almacena el nombre completo, no el ID)
      let tecnicoNombre = o.tecnico_asignado || null;
      let tecnicoId = null;

      // Intentar obtener el ID del técnico desde la BD local si coincide el nombre
      if (tecnicoNombre) {
        try {
          const tecnicoResult = await pool.query(
            `SELECT id FROM tecnico 
             WHERE LOWER(CONCAT(nombre, ' ', apellido_paterno, ' ', COALESCE(apellido_materno, ''))) 
             LIKE LOWER($1)`,
            [`%${tecnicoNombre.trim()}%`]
          );
          if (tecnicoResult.rows.length > 0) {
            tecnicoId = tecnicoResult.rows[0].id;
          }
        } catch (err) {
          console.error(`Error buscando técnico "${tecnicoNombre}":`, err.message);
        }
      }

      return {
        id: `R-${o.id_ingreso}`, // Prefijo R- para identificar órdenes remotas
        id_real: o.id_ingreso, // ID real para actualizar en Neon
        estado: estadoMap[o.estado_taller] || 'pendiente_asignacion',
        tipo_servicio: 'servicio',
        kilometraje_ingreso: o.kilometraje_ingreso,
        observaciones_ingreso: o.observaciones,
        fecha_ingreso: o.hora_ingreso,
        fecha_entrega_estimada: o.hora_entrega_estimada,
        fecha_asignacion: o.fecha_asignacion,
        tiempo_estimado_horas: o.tiempo_estimado_horas,
        tecnico_asignado: o.tecnico_asignado,
        tecnico_nombre: tecnicoNombre,
        cliente_nombre: o.cliente_nombre || `Orden ${o.numero_seguimiento}`,
        cliente_telefono: o.cliente_telefono,
        marca: o.marca || 'Sin marca',
        modelo: o.modelo || `ID: ${o.id_vehiculo}`,
        anio: o.anio,
        placas: o.placas || o.numero_seguimiento,
        vin: o.vin,
        numero_seguimiento: o.numero_seguimiento,
        origen: 'neon'
      };
    }));

    res.json(ordenes);
  } catch (error) {
    console.error('Error en getOrdenes:', error);
    res.status(500).json({ error: error.message });
  }
};

// GET /api/ordenes/:id — detalle de una orden
const getOrdenById = async (req, res) => {
  const { id } = req.params;
  
  try {
    if (!neonPool) {
      return res.status(503).json({ error: 'Base de datos Neon no disponible' });
    }

    const result = await neonPool.query(`
      SELECT * FROM orden_servicio WHERE id = $1
    `, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Orden no encontrada' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error en getOrdenById:', error);
    res.status(500).json({ error: error.message });
  }
};

// PATCH /api/ordenes/:id/estado — cambiar estado de orden en Neon tabla ingreso
const cambiarEstado = async (req, res) => {
  let { id } = req.params;
  const { estado } = req.body;

  // Extraer ID real si viene con prefijo R-
  const idReal = id.startsWith('R-') ? id.substring(2) : id;

  const estadosValidos = [
    'pendiente_asignacion', 'asignado', 'diagnostico',
    'esperando_refaccion', 'reparacion', 'pausado',
    'verificacion', 'terminado', 'entregado'
  ];

  if (!estadosValidos.includes(estado)) {
    return res.status(400).json({ error: 'Estado no válido' });
  }

  try {
    if (!neonPool) {
      return res.status(503).json({ error: 'Base de datos Neon no disponible' });
    }

    // Mapear estados del Kanban a estados de ingreso
    const estadoNeonMap = {
      'pendiente_asignacion': 'en_espera',
      'asignado': 'asignado',
      'diagnostico': 'en_diagnostico',
      'esperando_refaccion': 'esperando_refaccion',
      'reparacion': 'en_reparacion',
      'pausado': 'pausado',
      'verificacion': 'en_verificacion',
      'terminado': 'listo_entrega',
      'entregado': 'entregado'
    };

    const estadoNeon = estadoNeonMap[estado] || 'en_espera';

    // Actualizar estado en Neon tabla ingreso
    const result = await neonPool.query(`
      UPDATE ingreso 
      SET estado_taller = $1
      WHERE id_ingreso = $2 
      RETURNING *
    `, [estadoNeon, idReal]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Orden no encontrada' });
    }

    res.json({ 
      ...result.rows[0], 
      id: `R-${result.rows[0].id_ingreso}`,
      estado: estado 
    });
  } catch (error) {
    console.error('Error en cambiarEstado:', error);
    res.status(500).json({ error: error.message });
  }
};

// PATCH /api/ordenes/:id/asignar — asignar técnico a orden de Neon
const asignarTecnico = async (req, res) => {
  let { id } = req.params;
  const { tecnico_id, tiempo_estimado_horas } = req.body;

  // Extraer ID real si viene con prefijo R-
  const idReal = id.startsWith('R-') ? id.substring(2) : id;

  if (!tecnico_id) {
    return res.status(400).json({ error: 'Se requiere tecnico_id' });
  }

  try {
    if (!neonPool) {
      return res.status(503).json({ error: 'Base de datos Neon no disponible' });
    }

    // Verificar que el técnico existe en tu BD local
    const tecnicoExiste = await pool.query(
      'SELECT id, nombre, apellido_paterno, apellido_materno FROM tecnico WHERE id = $1 AND activo = true',
      [tecnico_id]
    );

    if (tecnicoExiste.rows.length === 0) {
      return res.status(404).json({ error: 'Técnico no encontrado o inactivo' });
    }

    // Actualizar en Neon tabla ingreso
    // La columna 'tecnico' en Neon almacena el NOMBRE COMPLETO del técnico, no el ID
    const tecnicoData = tecnicoExiste.rows[0];
    const tecnicoNombreCompleto = `${tecnicoData.nombre} ${tecnicoData.apellido_paterno} ${tecnicoData.apellido_materno || ''}`.trim();

    const result = await neonPool.query(`
      UPDATE ingreso 
      SET 
        tecnico = $1,
        estado_taller = 'en_diagnostico'
      WHERE id_ingreso = $2 
      RETURNING *
    `, [tecnicoNombreCompleto, idReal]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Orden no encontrada en Neon' });
    }

    // Retornar con nombre del técnico
    res.json({
      ...result.rows[0],
      id: `R-${result.rows[0].id_ingreso}`,
      tecnico_nombre: tecnicoNombreCompleto,
      estado: 'diagnostico'
    });
  } catch (error) {
    console.error('Error en asignarTecnico:', error);
    res.status(500).json({ error: error.message });
  }
};

// GET /api/ordenes/tecnicos — lista de técnicos disponibles
const getTecnicos = async (req, res) => {
  try {
    // Obtener técnicos activos de tu BD local
    const tecnicos = await pool.query(`
      SELECT 
        t.id,
        t.nombre,
        t.apellido_paterno,
        t.apellido_materno,
        t.nivel_tecnico,
        t.activo,
        t.especialidad
      FROM tecnico t
      WHERE t.activo = true
      ORDER BY t.nombre
    `);

    // Para cada técnico, contar órdenes activas en Neon
    const tecnicosConOrdenes = await Promise.all(
      tecnicos.rows.map(async (tecnico) => {
        let ordenesActivas = 0;
        let ordenesCompletadas = 0;

        if (neonPool) {
          try {
            // Órdenes activas en Neon (tabla ingreso)
            // Solo contar órdenes donde el técnico está trabajando activamente
            const activas = await neonPool.query(`
              SELECT COUNT(*) as total
              FROM ingreso
              WHERE tecnico = $1 
                AND estado_taller IN ('en_diagnostico', 'en_reparacion')
            `, [tecnico.id]);
            ordenesActivas = parseInt(activas.rows[0].total) || 0;

            // Órdenes completadas en Neon (tabla ingreso)
            const completadas = await neonPool.query(`
              SELECT COUNT(*) as total
              FROM ingreso
              WHERE tecnico = $1 
                AND estado_taller IN ('listo_entrega', 'entregado')
            `, [tecnico.id]);
            ordenesCompletadas = parseInt(completadas.rows[0].total) || 0;
          } catch (err) {
            console.warn(`Error consultando órdenes para técnico ${tecnico.id}:`, err.message);
          }
        }

        return {
          id: tecnico.id,
          nombre: `${tecnico.nombre} ${tecnico.apellido_paterno} ${tecnico.apellido_materno || ''}`.trim(),
          nivel: tecnico.nivel_tecnico,
          especialidad: tecnico.especialidad,
          ordenes_activas: ordenesActivas,
          ordenes_completadas: ordenesCompletadas,
          disponible: ordenesActivas === 0
        };
      })
    );

    res.json(tecnicosConOrdenes);
  } catch (error) {
    console.error('Error en getTecnicos:', error);
    res.status(500).json({ error: error.message });
  }
};

// GET /api/ordenes/clientes/buscar — buscar clientes (no usado)
const buscarClientes = async (req, res) => {
  res.json([]);
};

// GET /api/ordenes/clientes/:clienteId/vehiculos — vehículos de cliente (no usado)
const getVehiculosCliente = async (req, res) => {
  res.json([]);
};

module.exports = {
  getOrdenes,
  getOrdenById,
  cambiarEstado,
  asignarTecnico,
  getTecnicos,
  buscarClientes,
  getVehiculosCliente
};
