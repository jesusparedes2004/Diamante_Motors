import api from './api.config';

/**
 * API de Asignaciones de Técnicos
 */

// Crear nueva asignación
export const crearAsignacion = (data) => 
  api.post('/asignaciones', data).then(r => r.data);

// Obtener asignaciones de una orden (actual + historial + pausas)
export const getAsignacionesPorOrden = (ordenId) => 
  api.get(`/asignaciones/orden/${ordenId}`).then(r => r.data);

// Obtener asignaciones de un técnico
export const getAsignacionesPorTecnico = (tecnicoId, estado = null) => {
  const params = estado ? { estado } : {};
  return api.get(`/asignaciones/tecnico/${tecnicoId}`, { params }).then(r => r.data);
};

// Cambiar técnico asignado
export const cambiarTecnico = (ordenId, data) => 
  api.put(`/asignaciones/${ordenId}/cambiar-tecnico`, data).then(r => r.data);

// Pausar trabajo en orden
export const pausarAsignacion = (ordenId, data) => 
  api.post(`/asignaciones/${ordenId}/pausar`, data).then(r => r.data);

// Reanudar trabajo en orden
export const reanudarAsignacion = (ordenId, pausaId = null) => 
  api.post(`/asignaciones/${ordenId}/reanudar`, { pausa_id: pausaId }).then(r => r.data);

// Finalizar asignación
export const finalizarAsignacion = (ordenId, data) => 
  api.post(`/asignaciones/${ordenId}/finalizar`, data).then(r => r.data);

// Obtener historial de pausas
export const getPausasPorOrden = (ordenId) => 
  api.get(`/asignaciones/${ordenId}/pausas`).then(r => r.data);

// Eliminar asignación (quitar técnico)
export const eliminarAsignacion = (ordenId) => 
  api.delete(`/asignaciones/${ordenId}`).then(r => r.data);
