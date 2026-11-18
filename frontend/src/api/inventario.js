import axios from 'axios';

import { BASE_URL } from '../config/api.config';
const API_URL = `${BASE_URL}/inventario`;

export const getInventario = (params = {}) => {
  return axios.get(API_URL, { params });
};

export const getPiezaPorId = (id) => {
  return axios.get(`${API_URL}/${id}`);
};

export const buscarPorCodigoBarras = (codigo) => {
  return axios.get(`${API_URL}/barcode/${codigo}`);
};

export const getCategorias = () => {
  return axios.get(`${API_URL}/categorias`);
};

export const getMovimientos = (id) => {
  return axios.get(`${API_URL}/${id}/movimientos`);
};

export const createPieza = (datos) => {
  return axios.post(API_URL, datos);
};

export const updatePieza = (id, datos) => {
  return axios.put(`${API_URL}/${id}`, datos);
};

export const ajustarCantidad = (id, datos) => {
  return axios.post(`${API_URL}/${id}/ajustar`, datos);
};

export const deletePieza = (id) => {
  return axios.delete(`${API_URL}/${id}`);
};

// Proveedores
export const getProveedores = () => {
  return axios.get(`${BASE_URL}/proveedores`);
};

export const createProveedor = (datos) => {
  return axios.post(`${BASE_URL}/proveedores`, datos);
};
