import { BASE_URL } from '../config/api.config';

// Obtener todas las piezas de una orden
export const obtenerPiezasOrden = async (ordenId) => {
  const response = await fetch(`${BASE_URL}/ordenes/${ordenId}/piezas`, {
    headers: {
      'Authorization': `Bearer ${localStorage.getItem('token')}`
    }
  });
  if (!response.ok) throw new Error('Error al obtener piezas');
  return await response.json();
};

// Solicitar una pieza para una orden
export const solicitarPieza = async (ordenId, data) => {
  const response = await fetch(`${BASE_URL}/ordenes/${ordenId}/piezas`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${localStorage.getItem('token')}`
    },
    body: JSON.stringify(data)
  });
  if (!response.ok) throw new Error('Error al solicitar pieza');
  return await response.json();
};

// Aprobar solicitud de pieza
export const aprobarPieza = async (ordenId, piezaId) => {
  const response = await fetch(`${BASE_URL}/ordenes/${ordenId}/piezas/${piezaId}/aprobar`, {
    method: 'PUT',
    headers: {
      'Authorization': `Bearer ${localStorage.getItem('token')}`
    }
  });
  if (!response.ok) throw new Error('Error al aprobar pieza');
  return await response.json();
};

// Rechazar solicitud de pieza
export const rechazarPieza = async (ordenId, piezaId, motivo_rechazo) => {
  const response = await fetch(`${BASE_URL}/ordenes/${ordenId}/piezas/${piezaId}/rechazar`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${localStorage.getItem('token')}`
    },
    body: JSON.stringify({ motivo_rechazo })
  });
  if (!response.ok) throw new Error('Error al rechazar pieza');
  return await response.json();
};

// Marcar pieza como instalada
export const marcarPiezaInstalada = async (ordenId, piezaId) => {
  const response = await fetch(`${BASE_URL}/ordenes/${ordenId}/piezas/${piezaId}/instalar`, {
    method: 'PUT',
    headers: {
      'Authorization': `Bearer ${localStorage.getItem('token')}`
    }
  });
  if (!response.ok) throw new Error('Error al marcar pieza como instalada');
  return await response.json();
};

// Cancelar solicitud de pieza
export const cancelarSolicitud = async (ordenId, piezaId) => {
  const response = await fetch(`${BASE_URL}/ordenes/${ordenId}/piezas/${piezaId}`, {
    method: 'DELETE',
    headers: {
      'Authorization': `Bearer ${localStorage.getItem('token')}`
    }
  });
  if (!response.ok) throw new Error('Error al cancelar solicitud');
  return await response.json();
};

// Obtener todas las solicitudes pendientes (para admin)
export const obtenerPiezasPendientes = async () => {
  const response = await fetch(`${BASE_URL}/piezas-pendientes`, {
    headers: {
      'Authorization': `Bearer ${localStorage.getItem('token')}`
    }
  });
  if (!response.ok) throw new Error('Error al obtener piezas pendientes');
  return await response.json();
};
