import axios from 'axios';
import { BASE_URL } from '../config/api.config';

const api = axios.create({ baseURL: BASE_URL });

// Órdenes
export const getOrdenes       = () => api.get('/ordenes').then(r => r.data);
export const getOrdenById     = (id) => api.get(`/ordenes/${id}`).then(r => r.data);
export const createOrden      = (data) => api.post('/ordenes', data).then(r => r.data);
export const cambiarEstado    = (id, estado) => api.patch(`/ordenes/${id}/estado`, { estado }).then(r => r.data);
export const asignarTecnico   = (id, tecnico_id) => api.patch(`/ordenes/${id}/asignar`, { tecnico_id }).then(r => r.data);
export const getTecnicos      = () => api.get('/ordenes/tecnicos').then(r => r.data);

export const eliminarOrden    = (id) => api.delete(`/ordenes/${id}`).then(r => r.data);

// Clientes y vehículos (para el modal nueva orden)
export const buscarClientes        = (q) => api.get('/ordenes/clientes/buscar', { params: { q } }).then(r => r.data);
export const getVehiculosCliente   = (clienteId) => api.get(`/ordenes/clientes/${clienteId}/vehiculos`).then(r => r.data);

// Fotos
export const getFotosPorOrden = (ordenId, tipo) => api.get(`/fotos/orden/${ordenId}`, { params: tipo ? { tipo } : {} }).then(r => r.data);
export const subirFotos       = (ordenId, formData) => api.post(`/fotos/orden/${ordenId}`, formData, { headers: { 'Content-Type': 'multipart/form-data' } }).then(r => r.data);
export const eliminarFoto     = (fotoId) => api.delete(`/fotos/${fotoId}`).then(r => r.data);
