const neonPool = require('../config/neonDb');

// GET /api/ingresos — Obtener todos los ingresos desde Neon para la pantalla de ingresos
const getIngresos = async (req, res) => {
  if (!neonPool) {
    return res.status(500).json({ error: 'Base de datos Neon no configurada' });
  }
  try {
    const result = await neonPool.query(`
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
        c.email    AS cliente_email,
        v.id_vehiculo,
        v.marca,
        v.modelo,
        v.anio,
        v.placas,
        v.vin
      FROM ingreso i
      JOIN vehiculo v ON v.id_vehiculo = i.id_vehiculo
      JOIN cliente c ON c.id_cliente = v.id_cliente
      ORDER BY i.hora_ingreso DESC
    `);

    const ingresosFormateados = result.rows.map(row => ({
      id_ingreso: row.id_ingreso,
      estado_taller: row.estado_taller || 'en_espera',
      kilometraje_ingreso: row.kilometraje_ingreso,
      observaciones: row.observaciones,
      hora_ingreso: row.hora_ingreso,
      hora_entrega_estimada: row.hora_entrega_estimada,
      numero_seguimiento: row.numero_seguimiento,
      vehiculo: {
        id_vehiculo: row.id_vehiculo,
        marca: row.marca,
        modelo: row.modelo,
        anio: row.anio,
        placas: row.placas,
        vin: row.vin,
        cliente: {
          nombre: row.cliente_nombre,
          telefono: row.cliente_telefono,
          email: row.cliente_email
        }
      }
    }));

    res.json(ingresosFormateados);
  } catch (error) {
    console.error('Error al obtener ingresos de Neon:', error);
    res.status(500).json({ error: error.message });
  }
};

// PATCH /api/ingresos/:id/estado — Actualizar estado_taller de un ingreso en Neon
const actualizarEstadoIngreso = async (req, res) => {
  if (!neonPool) {
    return res.status(500).json({ error: 'Base de datos Neon no configurada' });
  }
  const { id } = req.params;
  const { estado_taller } = req.body;

  if (!estado_taller) {
    return res.status(400).json({ error: 'estado_taller es requerido' });
  }

  try {
    // 1. Obtener estado anterior
    const actualRes = await neonPool.query('SELECT estado_taller FROM ingreso WHERE id_ingreso = $1', [id]);
    if (actualRes.rows.length === 0) {
      return res.status(404).json({ error: 'Ingreso no encontrado en Neon' });
    }
    const estadoAnterior = actualRes.rows[0].estado_taller;

    // 2. Actualizar estado_taller en Neon
    await neonPool.query(
      'UPDATE ingreso SET estado_taller = $1 WHERE id_ingreso = $2',
      [estado_taller, id]
    );

    // 3. Registrar en historial_estado de Neon
    await neonPool.query(
      'INSERT INTO historial_estado (id_ingreso, estado_anterior, estado_nuevo, fecha_cambio) VALUES ($1, $2, $3, NOW())',
      [id, estadoAnterior, estado_taller]
    );

    // 4. Retornar ingreso actualizado con estructura completa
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
        c.email    AS cliente_email,
        v.id_vehiculo,
        v.marca,
        v.modelo,
        v.anio,
        v.placas,
        v.vin
      FROM ingreso i
      JOIN vehiculo v ON v.id_vehiculo = i.id_vehiculo
      JOIN cliente c ON c.id_cliente = v.id_cliente
      WHERE i.id_ingreso = $1
    `, [id]);

    const row = updatedRes.rows[0];
    const ingresoActualizado = {
      id_ingreso: row.id_ingreso,
      estado_taller: row.estado_taller,
      kilometraje_ingreso: row.kilometraje_ingreso,
      observaciones: row.observaciones,
      hora_ingreso: row.hora_ingreso,
      hora_entrega_estimada: row.hora_entrega_estimada,
      numero_seguimiento: row.numero_seguimiento,
      vehiculo: {
        id_vehiculo: row.id_vehiculo,
        marca: row.marca,
        modelo: row.modelo,
        anio: row.anio,
        placas: row.placas,
        vin: row.vin,
        cliente: {
          nombre: row.cliente_nombre,
          telefono: row.cliente_telefono,
          email: row.cliente_email
        }
      }
    };

    res.json(ingresoActualizado);
  } catch (error) {
    console.error('Error al actualizar estado de ingreso en Neon:', error);
    res.status(500).json({ error: error.message });
  }
};

module.exports = { getIngresos, actualizarEstadoIngreso };
