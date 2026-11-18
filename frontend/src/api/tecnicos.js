import { BASE_URL } from '../config/api.config';
const API_URL = `${BASE_URL}/tecnicos`;

/**
 * Obtener lista de técnicos con filtros opcionales
 */
export const obtenerTecnicos = async (filtros = {}) => {
  try {
    const params = new URLSearchParams();
    
    if (filtros.nivel) params.append('nivel', filtros.nivel);
    if (filtros.especialidad) params.append('especialidad', filtros.especialidad);
    if (filtros.disponible !== undefined) params.append('disponible', filtros.disponible);
    
    const url = `${API_URL}${params.toString() ? '?' + params.toString() : ''}`;
    const response = await fetch(url, {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      }
    });
    
    if (!response.ok) {
      throw new Error('Error al obtener técnicos');
    }
    
    return await response.json();
  } catch (error) {
    console.error('Error:', error);
    throw error;
  }
};

/**
 * Obtener técnico por ID con estadísticas completas
 */
export const obtenerTecnicoPorId = async (id) => {
  try {
    const response = await fetch(`${API_URL}/${id}`, {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      }
    });
    
    if (!response.ok) {
      throw new Error('Error al obtener técnico');
    }
    
    return await response.json();
  } catch (error) {
    console.error('Error:', error);
    throw error;
  }
};

/**
 * Crear nuevo técnico
 */
export const crearTecnico = async (datos) => {
  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      },
      body: JSON.stringify(datos)
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al crear técnico');
    }
    
    return await response.json();
  } catch (error) {
    console.error('Error:', error);
    throw error;
  }
};

/**
 * Actualizar información del técnico
 */
export const actualizarTecnico = async (id, datos) => {
  try {
    const response = await fetch(`${API_URL}/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      },
      body: JSON.stringify(datos)
    });
    
    if (!response.ok) {
      throw new Error('Error al actualizar técnico');
    }
    
    return await response.json();
  } catch (error) {
    console.error('Error:', error);
    throw error;
  }
};

/**
 * Activar o desactivar técnico
 */
export const toggleTecnico = async (id) => {
  try {
    const response = await fetch(`${API_URL}/${id}/toggle`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      }
    });
    
    if (!response.ok) {
      throw new Error('Error al cambiar estado del técnico');
    }
    
    return await response.json();
  } catch (error) {
    console.error('Error:', error);
    throw error;
  }
};

/**
 * Obtener métricas del técnico por mes y año
 */
export const obtenerMetricasTecnico = async (id, mes, anio) => {
  try {
    const response = await fetch(`${API_URL}/${id}/metricas?mes=${mes}&anio=${anio}`, {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      }
    });
    
    if (!response.ok) {
      throw new Error('Error al obtener métricas');
    }
    
    return await response.json();
  } catch (error) {
    console.error('Error:', error);
    throw error;
  }
};

/**
 * Obtener disponibilidad del técnico
 */
export const obtenerDisponibilidad = async (id, fechaInicio, fechaFin) => {
  try {
    const params = new URLSearchParams();
    if (fechaInicio) params.append('fecha_inicio', fechaInicio);
    if (fechaFin) params.append('fecha_fin', fechaFin);
    
    const url = `${API_URL}/${id}/disponibilidad${params.toString() ? '?' + params.toString() : ''}`;
    const response = await fetch(url, {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      }
    });
    
    if (!response.ok) {
      throw new Error('Error al obtener disponibilidad');
    }
    
    return await response.json();
  } catch (error) {
    console.error('Error:', error);
    throw error;
  }
};

/**
 * Obtener historial de asignaciones del técnico
 */
export const obtenerHistorialAsignaciones = async (id, limit = 20) => {
  try {
    const response = await fetch(`${API_URL}/${id}/historial?limit=${limit}`, {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      }
    });
    
    if (!response.ok) {
      throw new Error('Error al obtener historial');
    }
    
    return await response.json();
  } catch (error) {
    console.error('Error:', error);
    throw error;
  }
};

/**
 * Asignar técnico a una orden de servicio
 */
export const asignarTecnicoAOrden = async (ordenId, tecnicoId, tiempoEstimado) => {
  try {
    const response = await fetch(`${BASE_URL}/ordenes/${ordenId}/asignar`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      },
      body: JSON.stringify({
        tecnico_id: tecnicoId,
        tiempo_estimado_horas: tiempoEstimado
      })
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al asignar técnico');
    }
    
    return await response.json();
  } catch (error) {
    console.error('Error:', error);
    throw error;
  }
};
