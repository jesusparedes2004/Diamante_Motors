const neonPool = require('../config/neonDb');

// GET /api/tickets - Obtener tickets del usuario actual (con filtro opcional)
exports.getTickets = async (req, res) => {
  try {
    const { estado, usuario_id } = req.query;
    
    console.log('🔍 Obteniendo tickets de Neon para usuario:', usuario_id, 'filtro estado:', estado);
    
    if (!usuario_id) {
      return res.status(400).json({ error: 'Se requiere usuario_id en query params' });
    }
    
    let query = `
      SELECT 
        t.*,
        u.nombre as usuario_nombre,
        u.correo as usuario_email
      FROM ticket t
      LEFT JOIN usuario u ON t.id_usuario_reporte = u.id_usuario
      WHERE t.id_usuario_reporte = $1
    `;
    
    const params = [usuario_id];
    
    if (estado && estado !== 'todos') {
      query += ' AND t.estado = $2';
      params.push(estado);
    }
    
    query += ' ORDER BY t.creado_en DESC';
    
    console.log('📊 Query:', query);
    console.log('📊 Params:', params);
    
    const { rows } = await neonPool.query(query, params);
    console.log('✅ Tickets encontrados en Neon:', rows.length);
    res.json(rows);
  } catch (err) {
    console.error('❌ Error al obtener tickets de Neon:', err.message);
    console.error('Stack:', err.stack);
    res.status(500).json({ error: 'Error al obtener tickets', detalle: err.message });
  }
};

// GET /api/tickets/:id - Obtener un ticket específico
exports.getTicketById = async (req, res) => {
  try {
    const { id } = req.params;
    
    const { rows } = await neonPool.query(`
      SELECT 
        t.*,
        u.nombre as usuario_nombre,
        u.correo as usuario_email
      FROM ticket t
      LEFT JOIN usuario u ON t.id_usuario_reporte = u.id_usuario
      WHERE t.id_ticket = $1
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
      producto,
      modulo,
      categoria,
      prioridad,
      id_usuario_reporte
    } = req.body;
    
    console.log('📝 Creando ticket en Neon:', { titulo, prioridad, id_usuario_reporte });
    
    if (!titulo || !descripcion || !prioridad || !id_usuario_reporte) {
      return res.status(400).json({ error: 'Faltan campos requeridos: titulo, descripcion, prioridad, id_usuario_reporte' });
    }
    
    const { rows } = await neonPool.query(`
      INSERT INTO ticket (
        id_usuario_reporte, titulo, descripcion, corporativo, agencia, sucursal,
        producto, modulo, categoria, prioridad, estado, usuario_puede_escribir
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'abierto', false)
      RETURNING *
    `, [
      id_usuario_reporte, titulo, descripcion, corporativo || 'Diamante Motors', 
      agencia || 'Mitsubishi', sucursal, producto,
      modulo, categoria, prioridad
    ]);
    
    console.log(`✅ Ticket #${rows[0].id_ticket} creado en Neon: ${titulo}`);
    res.status(201).json(rows[0]);
  } catch (err) {
    console.error('❌ Error al crear ticket en Neon:', err.message);
    res.status(500).json({ error: 'Error al crear ticket', detalle: err.message });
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
    
    // Si se cierra el ticket, agregar cerrado_en
    if (campos.estado === 'cerrado' && !campos.cerrado_en) {
      setClause += ', cerrado_en = CURRENT_TIMESTAMP';
    }
    
    const { rows } = await neonPool.query(
      `UPDATE ticket SET ${setClause} WHERE id_ticket = $1 RETURNING *`,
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
    
    const { rowCount } = await neonPool.query('DELETE FROM ticket WHERE id_ticket = $1', [id]);
    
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
    
    const { rows } = await neonPool.query(`
      SELECT 
        m.*,
        u.nombre as usuario_nombre,
        u.correo as usuario_email
      FROM mensaje_ticket m
      LEFT JOIN usuario u ON m.id_usuario = u.id_usuario
      WHERE m.id_ticket = $1
      ORDER BY m.creado_en ASC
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
    const { id_usuario, contenido } = req.body;
    
    if (!contenido || contenido.trim() === '') {
      return res.status(400).json({ error: 'El mensaje no puede estar vacío' });
    }
    
    // ✅ Verificar si el usuario tiene permiso para escribir
    const ticketCheck = await neonPool.query(
      'SELECT usuario_puede_escribir, id_usuario_reporte FROM ticket WHERE id_ticket = $1',
      [id]
    );
    
    if (ticketCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Ticket no encontrado' });
    }
    
    const { usuario_puede_escribir, id_usuario_reporte } = ticketCheck.rows[0];
    
    // Si el usuario NO puede escribir Y NO es el creador del ticket, rechazar
    if (!usuario_puede_escribir && id_usuario !== id_usuario_reporte) {
      return res.status(403).json({ 
        error: 'No tienes permiso para escribir en este ticket. Espera autorización del técnico.' 
      });
    }
    
    const { rows } = await neonPool.query(`
      INSERT INTO mensaje_ticket (id_ticket, id_usuario, contenido)
      VALUES ($1, $2, $3)
      RETURNING *
    `, [id, id_usuario || null, contenido]);
    
    // Actualizar actualizado_en del ticket
    await neonPool.query(
      'UPDATE ticket SET actualizado_en = CURRENT_TIMESTAMP WHERE id_ticket = $1',
      [id]
    );
    
    console.log(`💬 Mensaje enviado en ticket #${id}`);
    res.status(201).json(rows[0]);
  } catch (err) {
    console.error('❌ Error al enviar mensaje:', err.message);
    console.error('Stack:', err.stack);
    res.status(500).json({ error: 'Error al enviar mensaje' });
  }
};

// PUT /api/tickets/:id/autorizar-escritura - Autorizar escritura en un ticket (solo técnico/admin)
exports.autorizarEscritura = async (req, res) => {
  try {
    const { id } = req.params;
    const { autorizado } = req.body; // true o false
    
    console.log(`🔓 Autorizando escritura en ticket #${id}: ${autorizado}`);
    
    const { rows } = await neonPool.query(
      'UPDATE ticket SET usuario_puede_escribir = $1, actualizado_en = CURRENT_TIMESTAMP WHERE id_ticket = $2 RETURNING *',
      [autorizado, id]
    );
    
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Ticket no encontrado' });
    }
    
    console.log(`✅ Permiso de escritura ${autorizado ? 'otorgado' : 'revocado'} en ticket #${id}`);
    res.json(rows[0]);
  } catch (err) {
    console.error('❌ Error al autorizar escritura:', err.message);
    res.status(500).json({ error: 'Error al autorizar escritura' });
  }
};

// GET /api/tickets/stats - Estadísticas de tickets
exports.getEstadisticas = async (req, res) => {
  try {
    const { rows } = await neonPool.query(`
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
