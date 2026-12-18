import axios from 'axios';
import { createRandomId } from '../utils/randomId';

const api = axios.create({
  baseURL: (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/$/, ''),
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('vynzo-token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  let ownerKey = localStorage.getItem('vynzo-owner-key');
  if (!ownerKey) {
    ownerKey = `vzn_${createRandomId()}`;
    localStorage.setItem('vynzo-owner-key', ownerKey);
  }
  config.headers['X-VYNZO-Owner'] = ownerKey;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => Promise.reject(
    error.response?.data?.message
      ? new Error(error.response.data.message)
      : error,
  ),
);

export default api;
