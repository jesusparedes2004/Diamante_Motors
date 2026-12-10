import { useState, useEffect } from 'react';
import { getTickets, createTicket, updateTicket, getMensajesTicket, enviarMensaje } from '../../api/tickets';
import './CentroAyuda.css';

export default function CentroAyuda() {
  const [tickets, setTickets] = useState([]);
  const [filtroEstado, setFiltroEstado] = useState('todos');
  const [modalNuevoAbierto, setModalNuevoAbierto] = useState(false);
  const [modalChatAbierto, setModalChatAbierto] = useState(false);
  const [ticketSeleccionado, setTicketSeleccionado] = useState(null);
  const [mensajes, setMensajes] = useState([]);
  const [nuevoMensaje, setNuevoMensaje] = useState('');
  const [cargando, setCargando] = useState(true);
  const [modoEscribir, setModoEscribir] = useState(false);
  
  // TODO: Obtener del contexto de autenticación real
  // Por ahora usamos ID temporal para pruebas
  const usuario_id = 1; // CAMBIAR: obtener del contexto de auth

  useEffect(() => {
    cargarTickets();
  }, [filtroEstado]);

  const cargarTickets = async () => {
    try {
      setCargando(true);
      console.log('🔄 Cargando tickets del usuario:', usuario_id, 'filtro:', filtroEstado);
      const estado = filtroEstado === 'todos' ? null : filtroEstado;
      const data = await getTickets(usuario_id, estado);
      console.log('✅ Tickets cargados:', data.length);
      setTickets(data);
    } catch (err) {
      console.error('❌ Error cargando tickets:', err);
    } finally {
      setCargando(false);
    }
  };

  const abrirChat = async (ticket) => {
    setTicketSeleccionado(ticket);
    setModalChatAbierto(true);
    setModoEscribir(ticket.usuario_puede_escribir === true);
    
    try {
      console.log('📨 Cargando mensajes del ticket:', ticket.id_ticket);
      const msgs = await getMensajesTicket(ticket.id_ticket);
      setMensajes(msgs);
    } catch (err) {
      console.error('Error cargando mensajes:', err);
    }
  };

  const enviarNuevoMensaje = async () => {
    if (!nuevoMensaje.trim()) return;
    
    try {
      console.log('📤 Enviando mensaje al ticket:', ticketSeleccionado.id_ticket);
      await enviarMensaje(ticketSeleccionado.id_ticket, { contenido: nuevoMensaje, id_usuario: usuario_id });
      
      // Recargar mensajes inmediatamente
      const msgs = await getMensajesTicket(ticketSeleccionado.id_ticket);
      setMensajes(msgs);
      setNuevoMensaje('');
      console.log('✅ Mensaje enviado');
    } catch (err) {
      console.error('❌ Error enviando mensaje:', err);
      alert('❌ ' + (err.response?.data?.error || 'Error al enviar mensaje'));
    }
  };

  const getEstadoBadgeClass = (estado) => {
    const map = {
      'abierto': 'badge-warning',
      'en_progreso': 'badge-info',
      'cerrado': 'badge-success'
    };
    return map[estado] || 'badge-secondary';
  };

  const getPrioridadBadgeClass = (prioridad) => {
    const map = {
      'baja': 'badge-success',
      'media': 'badge-warning',
      'alta': 'badge-danger'
    };
    return map[prioridad] || 'badge-secondary';
  };

  const getEstadoTexto = (estado) => {
    const map = {
      'abierto': 'ABIERTO',
      'en_progreso': 'EN PROGRESO',
      'cerrado': 'CERRADO'
    };
    return map[estado] || estado.toUpperCase();
  };

  const getPrioridadTexto = (prioridad) => {
    return prioridad.toUpperCase();
  };

  return (
    <div className="page-container">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">
            <span className="titulo-principal">DIAMANTE MOTORS</span>
            <span className="titulo-seccion">Centro de Ayuda</span>
          </h1>
          <p className="page-subtitle">Reporta problemas y recibe soporte técnico</p>
        </div>
        <button className="btn-primary btn-nuevo-ticket" onClick={() => setModalNuevoAbierto(true)}>
          + Nuevo Ticket
        </button>
      </div>

      {/* Filtro de estado */}
      <div className="filtros-container">
        <label>Filtrar por estado</label>
        <select 
          className="filtro-select"
          value={filtroEstado}
          onChange={(e) => setFiltroEstado(e.target.value)}
        >
          <option value="todos">Todos</option>
          <option value="abierto">Abierto</option>
          <option value="en_progreso">En Progreso</option>
          <option value="cerrado">Cerrado</option>
        </select>
      </div>

      {/* Tabla de tickets */}
      <div className="card">
        <div className="tabla-container">
          <table className="tabla-tickets">
            <thead>
              <tr>
                <th>Ticket</th>
                <th>Título</th>
                <th>Categoría</th>
                <th>Estado</th>
                <th>Prioridad</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {cargando ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', padding: '40px' }}>
                    Cargando tickets...
                  </td>
                </tr>
              ) : tickets.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', padding: '40px' }}>
                    No hay tickets {filtroEstado !== 'todos' ? `en estado "${filtroEstado}"` : ''}
                  </td>
                </tr>
              ) : (
                tickets.map(ticket => (
                  <tr key={ticket.id_ticket}>
                    <td>#{ticket.id_ticket}</td>
                    <td>{ticket.titulo}</td>
                    <td>{ticket.categoria || '-'}</td>
                    <td>
                      <span className={`badge ${getEstadoBadgeClass(ticket.estado)}`}>
                        {getEstadoTexto(ticket.estado)}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${getPrioridadBadgeClass(ticket.prioridad)}`}>
                        {getPrioridadTexto(ticket.prioridad)}
                      </span>
                    </td>
                    <td>
                      <button 
                        className="btn-ver-chat"
                        onClick={() => abrirChat(ticket)}
                      >
                        Ver Chat
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Nuevo Ticket */}
      {modalNuevoAbierto && (
        <ModalNuevoTicket
          usuario_id={usuario_id}
          onCerrar={() => setModalNuevoAbierto(false)}
          onGuardar={() => {
            setModalNuevoAbierto(false);
            cargarTickets();
          }}
        />
      )}

      {/* Modal Chat */}
      {modalChatAbierto && ticketSeleccionado && (
        <ModalChat
          ticket={ticketSeleccionado}
          mensajes={mensajes}
          setMensajes={setMensajes}
          nuevoMensaje={nuevoMensaje}
          setNuevoMensaje={setNuevoMensaje}
          modoEscribir={modoEscribir}
          setModoEscribir={setModoEscribir}
          onEnviar={enviarNuevoMensaje}
          onCerrar={() => {
            setModalChatAbierto(false);
            setTicketSeleccionado(null);
            setMensajes([]);
            setNuevoMensaje('');
          }}
          usuario_id={usuario_id}
          filtroEstado={filtroEstado}
        />
      )}
    </div>
  );
}

// Componente Modal Nuevo Ticket
function ModalNuevoTicket({ usuario_id, onCerrar, onGuardar }) {
  const [form, setForm] = useState({
    titulo: '',
    descripcion: '',
    corporativo: 'Diamante Motors',
    agencia: 'Mitsubishi',
    sucursal: 'Villahermosa',
    producto: '',
    modulo: '',
    categoria: '',
    prioridad: 'media',
    id_usuario_reporte: usuario_id
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!form.titulo || !form.descripcion) {
      alert('Por favor completa título y descripción');
      return;
    }
    
    try {
      console.log('📝 Creando ticket:', form);
      await createTicket(form);
      console.log('✅ Ticket creado exitosamente');
      alert('✅ Ticket creado exitosamente');
      onGuardar();
    } catch (err) {
      console.error('❌ Error creando ticket:', err);
      alert('❌ Error al crear ticket: ' + (err.response?.data?.error || err.message));
    }
  };

  return (
    <div className="modal-overlay" onClick={onCerrar}>
      <div className="modal-container modal-nuevo-ticket" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">Crear Nuevo Ticket</h2>
          <button className="modal-close" onClick={onCerrar}>✕</button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <p className="modal-subtitle">Completa los campos para reportar un problema</p>

            <input
              type="text"
              placeholder="Título del problema"
              className="input-ticket"
              value={form.titulo}
              onChange={(e) => setForm({ ...form, titulo: e.target.value })}
              required
            />

            <textarea
              placeholder="Descripción detallada"
              className="textarea-ticket"
              rows="4"
              value={form.descripcion}
              onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
              required
            />

            <div className="clasificacion-section">
              <h3>🏢 Clasificación</h3>
              
              <label>Corporativo</label>
              <select 
                className="select-ticket"
                value={form.corporativo}
                onChange={(e) => setForm({ ...form, corporativo: e.target.value })}
              >
                <option>Diamante Motors</option>
              </select>

              <label>Agencia</label>
              <select 
                className="select-ticket"
                value={form.agencia}
                onChange={(e) => setForm({ ...form, agencia: e.target.value })}
              >
                <option>Mitsubishi</option>
              </select>

              <label>Sucursal</label>
              <select 
                className="select-ticket"
                value={form.sucursal}
                onChange={(e) => setForm({ ...form, sucursal: e.target.value })}
              >
                <option>Villahermosa</option>
                <option>Otra</option>
              </select>

              <label>Producto/Servicio</label>
              <select 
                className="select-ticket"
                value={form.producto}
                onChange={(e) => setForm({ ...form, producto: e.target.value })}
              >
                <option value="">Seleccionar...</option>
                <option>Sistema de Gestión</option>
                <option>Otro</option>
              </select>

              <label>Módulo</label>
              <select 
                className="select-ticket"
                value={form.modulo}
                onChange={(e) => setForm({ ...form, modulo: e.target.value })}
              >
                <option value="">Seleccionar...</option>
                <option>Dashboard</option>
                <option>Inventario</option>
                <option>Órdenes</option>
                <option>Clientes</option>
                <option>Reportes</option>
                <option>Otro</option>
              </select>

              <label>Categoría</label>
              <select 
                className="select-ticket"
                value={form.categoria}
                onChange={(e) => setForm({ ...form, categoria: e.target.value })}
              >
                <option value="">Seleccionar...</option>
                <option>Bug / Error</option>
                <option>Lentitud</option>
                <option>Datos incorrectos</option>
                <option>Integración</option>
                <option>Funcionalidad</option>
                <option>Otro</option>
              </select>

              <label>Prioridad</label>
              <div className="prioridad-options">
                <label className={`prioridad-option ${form.prioridad === 'baja' ? 'active' : ''}`}>
                  <input
                    type="radio"
                    name="prioridad"
                    value="baja"
                    checked={form.prioridad === 'baja'}
                    onChange={(e) => setForm({ ...form, prioridad: e.target.value })}
                  />
                  <span className="prioridad-badge badge-success">● Baja</span>
                </label>
                <label className={`prioridad-option ${form.prioridad === 'media' ? 'active' : ''}`}>
                  <input
                    type="radio"
                    name="prioridad"
                    value="media"
                    checked={form.prioridad === 'media'}
                    onChange={(e) => setForm({ ...form, prioridad: e.target.value })}
                  />
                  <span className="prioridad-badge badge-warning">● Media</span>
                </label>
                <label className={`prioridad-option ${form.prioridad === 'alta' ? 'active' : ''}`}>
                  <input
                    type="radio"
                    name="prioridad"
                    value="alta"
                    checked={form.prioridad === 'alta'}
                    onChange={(e) => setForm({ ...form, prioridad: e.target.value })}
                  />
                  <span className="prioridad-badge badge-danger">● Alta</span>
                </label>
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn-secundario" onClick={onCerrar}>
              Cancelar
            </button>
            <button type="submit" className="btn-primary btn-crear-ticket">
              Crear Ticket
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Componente Modal Chat con actualización automática
function ModalChat({ ticket, mensajes, setMensajes, nuevoMensaje, setNuevoMensaje, modoEscribir, setModoEscribir, onEnviar, onCerrar, usuario_id, filtroEstado }) {
  // Actualización automática cada 3 segundos
  useEffect(() => {
    const actualizarMensajesYPermisos = async () => {
      try {
        // Cargar mensajes actualizados
        const msgs = await getMensajesTicket(ticket.id_ticket);
        setMensajes(msgs);
        
        // Verificar si cambió el permiso de escritura
        const ticketsActualizados = await getTickets(usuario_id, filtroEstado === 'todos' ? null : filtroEstado);
        const ticketActualizado = ticketsActualizados.find(t => t.id_ticket === ticket.id_ticket);
        
        if (ticketActualizado) {
          const puedeEscribir = ticketActualizado.usuario_puede_escribir;
          if (puedeEscribir !== modoEscribir) {
            console.log('🔄 Permiso de escritura actualizado:', puedeEscribir);
            setModoEscribir(puedeEscribir);
          }
        }
      } catch (err) {
        console.error('❌ Error actualizando chat:', err);
      }
    };
    
    // Primera carga inmediata
    actualizarMensajesYPermisos();
    
    // Polling cada 3 segundos
    const interval = setInterval(actualizarMensajesYPermisos, 3000);
    
    return () => clearInterval(interval);
  }, [ticket.id_ticket, usuario_id, filtroEstado]);

  const getEstadoBadgeClass = (estado) => {
    const map = { 'abierto': 'badge-warning', 'en_progreso': 'badge-info', 'cerrado': 'badge-success' };
    return map[estado] || 'badge-secondary';
  };

  const getPrioridadBadgeClass = (prioridad) => {
    const map = { 'baja': 'badge-success', 'media': 'badge-warning', 'alta': 'badge-danger' };
    return map[prioridad] || 'badge-secondary';
  };

  return (
    <div className="modal-overlay" onClick={onCerrar}>
      <div className="modal-container modal-chat" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 className="modal-title">Ticket #{ticket.id_ticket}</h2>
            <p className="ticket-titulo-chat">{ticket.titulo}</p>
          </div>
          <button className="modal-close" onClick={onCerrar}>✕</button>
        </div>

        <div className="chat-info">
          <span className="info-label">ESTADO:</span>
          <span className={`badge ${getEstadoBadgeClass(ticket.estado)}`}>
            {ticket.estado.toUpperCase().replace('_', ' ')}
          </span>
          
          <span className="info-label" style={{ marginLeft: '20px' }}>PRIORIDAD:</span>
          <span className={`badge ${getPrioridadBadgeClass(ticket.prioridad)}`}>
            {ticket.prioridad.toUpperCase()}
          </span>
        </div>

        <div className="modal-body chat-body">
          {mensajes.length === 0 ? (
            <div className="chat-vacio">
              <p>No hay mensajes aún. {modoEscribir ? '¡Inicia la conversación!' : '🔔 Esperando autorización del técnico...'}</p>
            </div>
          ) : (
            <div className="mensajes-container">
              {mensajes.map((msg) => (
                <div key={msg.id_mensaje} className="mensaje">
                  <div className="mensaje-header">
                    <strong>{msg.usuario_nombre || 'Usuario'}</strong>
                    <span className="mensaje-fecha">
                      {new Date(msg.creado_en).toLocaleString('es-MX')}
                    </span>
                  </div>
                  <div className="mensaje-texto">{msg.contenido}</div>
                </div>
              ))}
            </div>
          )}

          {!modoEscribir && (
            <div className="esperando-autorizacion">
              <span>🔔 Esperando autorización del técnico para poder escribir</span>
            </div>
          )}
        </div>

        {modoEscribir && (
          <div className="chat-input-container">
            <input
              type="text"
              className="chat-input"
              placeholder="Mensaje..."
              value={nuevoMensaje}
              onChange={(e) => setNuevoMensaje(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && onEnviar()}
            />
            <button className="btn-enviar" onClick={onEnviar}>
              ➤
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
