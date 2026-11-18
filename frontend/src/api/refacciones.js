import axios from 'axios';
import { BASE_URL } from '../config/api.config';

const api = axios.create({
  baseURL: BASE_URL,
});

// ── Refacciones ──────────────────────────────────────────
export const getRefacciones = (params) => api.get('/refacciones', { params });
export const getRefaccionById = (id) => api.get(`/refacciones/${id}`);
export const createRefaccion = (data) => api.post('/refacciones', data);
export const updateRefaccion = (id, data) => api.put(`/refacciones/${id}`, data);
export const deleteRefaccion = (id) => api.delete(`/refacciones/${id}`);
export const getCategorias = () => api.get('/refacciones/categorias');
export const buscarRefaccionPorCodigoBarras = (codigo) => api.get(`/refacciones/barcode/search?codigo=${codigo}`);

// ── Movimientos de Inventario ────────────────────────────
export const getMovimientos = (params) => api.get('/movimientos', { params });
export const createMovimiento = (data) => api.post('/movimientos', data);
export const getMovimientoById = (id) => api.get(`/movimientos/${id}`);
