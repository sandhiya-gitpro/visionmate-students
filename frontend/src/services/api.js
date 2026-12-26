import axios from 'axios';
export const BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const api = axios.create({ baseURL: BASE + '/api' });
// Attach the JWT to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
export const errorText = (e) => e.response?.data?.message || 'Could not reach the server. Try again.';
export default api;
