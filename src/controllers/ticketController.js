const pool = require('../config/db');

// GET /api/tickets - Obtener todos los tickets (con filtro opcional)
exports.getTickets = async (req, res) => {
  try {
    const { estado } = req.query;
    
    let query = `
      SELECT 
        t.*,
        u1.nombre_completo as creador_nombre,
        u2.nombre_completo as tecnico_nombre
      FROM ticket t
      LEFT JOIN usuario u1 ON t.usuario_creador_id = u1.id
      LEFT JOIN usuario u2 ON t.tecnico_asignado_id = u2.id
    `;
    
    const params = [];
    if (estado && estado !== 'todos') {
      query += ' WHERE t.estado = $1';
      params.push(estado);
    }
    
    query += ' ORDER BY t.fecha_creacion DESC';
    
    const { rows } = await pool.query(query, params);
    res.json(rows);
  } catch (err) {
    console.error('Error al obtener tickets:', err);
    res.status(500).json({ error: 'Error al obtener tickets' });
  }
};

// GET /api/tickets/:id - Obtener un ticket específico
exports.getTicketById = async (req, res) => {
  try {
    const { id } = req.params;
    
    const { rows } = await pool.query(`
      SELECT 
        t.*,
        u1.nombre_completo as creador_nombre,
        u2.nombre_completo as tecnico_nombre
      FROM ticket t
      LEFT JOIN usuario u1 ON t.usuario_creador_id = u1.id
      LEFT JOIN usuario u2 ON t.tecnico_asignado_id = u2.id
      WHERE t.id = $1
    `, [id]);
    
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Ticket no encontrado' });
    }
    
    res.json(rows[0]);
  } catch (err) {
    console.error('Error al obtener ticket:', err);
    res.status(500).json({ error: 'Error al obtener ticket' });
  }
};

// POST /api/tickets - Crear nuevo ticket
exports.createTicket = async (req, res) => {
  try {
    const {
      titulo,
      descripcion,
      corporativo,
      agencia,
      sucursal,
      producto_servicio,
      modulo,
      categoria,
      prioridad,
      usuario_creador_id
    } = req.body;
    
    if (!titulo || !descripcion || !prioridad) {
      return res.status(400).json({ error: 'Faltan campos requeridos: titulo, descripcion, prioridad' });
    }
    
    const { rows } = await pool.query(`
      INSERT INTO ticket (
        titulo, descripcion, corporativo, agencia, sucursal,
        producto_servicio, modulo, categoria, prioridad, usuario_creador_id
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING *
    `, [
      titulo, descripcion, corporativo || 'Diamante Motors', 
      agencia || 'Mitsubishi', sucursal, producto_servicio,
      modulo, categoria, prioridad, usuario_creador_id
    ]);
    
    console.log(`✅ Ticket #${rows[0].id} creado: ${titulo}`);
    res.status(201).json(rows[0]);
  } catch (err) {
    console.error('Error al crear ticket:', err);
    res.status(500).json({ error: 'Error al crear ticket' });
  }
};

// PATCH /api/tickets/:id - Actualizar ticket (estado, asignación, etc.)
exports.updateTicket = async (req, res) => {
  try {
    const { id } = req.params;
    const campos = req.body;
    
    // Construir query dinámica
    const keys = Object.keys(campos);
    if (keys.length === 0) {
      return res.status(400).json({ error: 'No hay campos para actualizar' });
    }
    
    const setClause = keys.map((key, i) => `${key} = $${i + 2}`).join(', ');
    const values = keys.map(key => campos[key]);
    
    // Si se cierra el ticket, agregar fecha_cierre
    if (campos.estado === 'cerrado' && !campos.fecha_cierre) {
      setClause += ', fecha_cierre = CURRENT_TIMESTAMP';
    }
    
    const { rows } = await pool.query(
      `UPDATE ticket SET ${setClause} WHERE id = $1 RETURNING *`,
      [id, ...values]
    );
    
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Ticket no encontrado' });
    }
    
    console.log(`✅ Ticket #${id} actualizado`);
    res.json(rows[0]);
  } catch (err) {
    console.error('Error al actualizar ticket:', err);
    res.status(500).json({ error: 'Error al actualizar ticket' });
  }
};

// DELETE /api/tickets/:id - Eliminar ticket
exports.deleteTicket = async (req, res) => {
  try {
    const { id } = req.params;
    
    const { rowCount } = await pool.query('DELETE FROM ticket WHERE id = $1', [id]);
    
    if (rowCount === 0) {
      return res.status(404).json({ error: 'Ticket no encontrado' });
    }
    
    console.log(`🗑️ Ticket #${id} eliminado`);
    res.json({ mensaje: 'Ticket eliminado exitosamente' });
  } catch (err) {
    console.error('Error al eliminar ticket:', err);
    res.status(500).json({ error: 'Error al eliminar ticket' });
  }
};

// GET /api/tickets/:id/mensajes - Obtener mensajes de un ticket
exports.getMensajesTicket = async (req, res) => {
  try {
    const { id } = req.params;
    
    const { rows } = await pool.query(`
      SELECT 
        m.*,
        u.nombre_completo as usuario_nombre,
        u.email as usuario_email
      FROM mensaje_ticket m
      LEFT JOIN usuario u ON m.usuario_id = u.id
      WHERE m.ticket_id = $1
      ORDER BY m.fecha_envio ASC
    `, [id]);
    
    res.json(rows);
  } catch (err) {
    console.error('Error al obtener mensajes:', err);
    res.status(500).json({ error: 'Error al obtener mensajes' });
  }
};

// POST /api/tickets/:id/mensajes - Enviar mensaje a un ticket
exports.enviarMensaje = async (req, res) => {
  try {
    const { id } = req.params;
    const { usuario_id, mensaje } = req.body;
    
    if (!mensaje || mensaje.trim() === '') {
      return res.status(400).json({ error: 'El mensaje no puede estar vacío' });
    }
    
    const { rows } = await pool.query(`
      INSERT INTO mensaje_ticket (ticket_id, usuario_id, mensaje)
      VALUES ($1, $2, $3)
      RETURNING *
    `, [id, usuario_id || null, mensaje]);
    
    // Actualizar fecha_actualizacion del ticket
    await pool.query(
      'UPDATE ticket SET fecha_actualizacion = CURRENT_TIMESTAMP WHERE id = $1',
      [id]
    );
    
    console.log(`💬 Mensaje enviado en ticket #${id}`);
    res.status(201).json(rows[0]);
  } catch (err) {
    console.error('Error al enviar mensaje:', err);
    res.status(500).json({ error: 'Error al enviar mensaje' });
  }
};

// GET /api/tickets/stats - Estadísticas de tickets
exports.getEstadisticas = async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT 
        COUNT(*) as total,
        COUNT(*) FILTER (WHERE estado = 'abierto') as abiertos,
        COUNT(*) FILTER (WHERE estado = 'en_progreso') as en_progreso,
        COUNT(*) FILTER (WHERE estado = 'cerrado') as cerrados,
        COUNT(*) FILTER (WHERE prioridad = 'alta') as alta_prioridad,
        COUNT(*) FILTER (WHERE prioridad = 'media') as media_prioridad,
        COUNT(*) FILTER (WHERE prioridad = 'baja') as baja_prioridad
      FROM ticket
    `);
    
    res.json(rows[0]);
  } catch (err) {
    console.error('Error al obtener estadísticas:', err);
    res.status(500).json({ error: 'Error al obtener estadísticas' });
  }
};
