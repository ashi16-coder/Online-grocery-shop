import axios from 'axios';

const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || '/api'
});

api.interceptors.request.use(config => {
  const token = localStorage.getItem('freshmart_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  response => response,
  error => {
    if (error.response?.status === 401 && !error.config?.url?.includes('/auth/login')) {
      localStorage.removeItem('freshmart_token');
      localStorage.removeItem('freshmart_user');
      window.dispatchEvent(new Event('freshmart:unauthorized'));
    }
    return Promise.reject(error);
  }
);

export default api;
