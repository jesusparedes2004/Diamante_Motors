import axios from 'axios';
import { BASE_URL } from '../config/api.config';

const api = axios.create({ baseURL: BASE_URL });

// Generar reporte de órdenes de servicio
export const generarReporteOrdenes = async (filtros = {}) => {
  const params = new URLSearchParams();
  
  if (filtros.fechaInicio) params.append('fechaInicio', filtros.fechaInicio);
  if (filtros.fechaFin) params.append('fechaFin', filtros.fechaFin);
  if (filtros.estado) params.append('estado', filtros.estado);
  if (filtros.tecnico_id) params.append('tecnico_id', filtros.tecnico_id);
  if (filtros.tipo_servicio) params.append('tipo_servicio', filtros.tipo_servicio);

  const response = await api.get(`/reportes/ordenes?${params.toString()}`, {
    responseType: 'blob'
  });
  
  return response.data;
};

// Generar reporte de desempeño de técnicos
export const generarReporteTecnicos = async (filtros = {}) => {
  const params = new URLSearchParams();
  
  if (filtros.fechaInicio) params.append('fechaInicio', filtros.fechaInicio);
  if (filtros.fechaFin) params.append('fechaFin', filtros.fechaFin);

  const response = await api.get(`/reportes/tecnicos?${params.toString()}`, {
    responseType: 'blob'
  });
  
  return response.data;
};

// Generar reporte de inventario
export const generarReporteInventario = async (filtros = {}) => {
  const params = new URLSearchParams();
  
  if (filtros.fechaInicio) params.append('fechaInicio', filtros.fechaInicio);
  if (filtros.fechaFin) params.append('fechaFin', filtros.fechaFin);
  if (filtros.categoria) params.append('categoria', filtros.categoria);

  const response = await api.get(`/reportes/inventario?${params.toString()}`, {
    responseType: 'blob'
  });
  
  return response.data;
};

// Función auxiliar para descargar el PDF
export const descargarPDF = (blob, nombreArchivo) => {
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = nombreArchivo;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
};
