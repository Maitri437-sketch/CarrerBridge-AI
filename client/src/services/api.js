import axios from 'axios';

export const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 8000,
  withCredentials: true,
});

/**
 * Fetches backend and MongoDB Atlas health status from /api/health.
 */
export const fetchHealthStatus = async () => {
  const { data } = await api.get('/health');
  return data;
};

export default api;
