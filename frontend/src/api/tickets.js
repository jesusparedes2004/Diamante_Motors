import axios from 'axios';

const API_URL = '/api';

// Obtener todos los tickets (con filtro opcional por estado)
export const getTickets = async (estado = null) => {
  const params = estado ? { estado } : {};
  const response = await axios.get(`${API_URL}/tickets`, { params });
  return response.data;
};

// Obtener un ticket específico
export const getTicketById = async (id) => {
  const response = await axios.get(`${API_URL}/tickets/${id}`);
  return response.data;
};

// Crear nuevo ticket
export const createTicket = async (ticket) => {
  const response = await axios.post(`${API_URL}/tickets`, ticket);
  return response.data;
};

// Actualizar ticket (estado, asignación, etc.)
export const updateTicket = async (id, campos) => {
  const response = await axios.patch(`${API_URL}/tickets/${id}`, campos);
  return response.data;
};

// Eliminar ticket
export const deleteTicket = async (id) => {
  const response = await axios.delete(`${API_URL}/tickets/${id}`);
  return response.data;
};

// Obtener mensajes de un ticket
export const getMensajesTicket = async (ticketId) => {
  const response = await axios.get(`${API_URL}/tickets/${ticketId}/mensajes`);
  return response.data;
};

// Enviar mensaje a un ticket
export const enviarMensaje = async (ticketId, mensaje, usuarioId = null) => {
  const response = await axios.post(`${API_URL}/tickets/${ticketId}/mensajes`, {
    mensaje,
    usuario_id: usuarioId
  });
  return response.data;
};

// Obtener estadísticas de tickets
export const getEstadisticasTickets = async () => {
  const response = await axios.get(`${API_URL}/tickets/stats`);
  return response.data;
};
