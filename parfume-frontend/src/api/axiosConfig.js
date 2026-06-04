import axios from 'axios';

// API Base URLs untuk setiap service
export const API_ENDPOINTS = {
  AUTH: 'http://localhost:5001',
  PRODUCT: 'http://localhost:5002',
  CART: 'http://localhost:5003',
  NOTIFICATION: 'http://localhost:5004'
};

// Instance untuk Auth Service (Port 5001)
export const authAPI = axios.create({
    baseURL: API_ENDPOINTS.AUTH,
    headers: {
        'Content-Type': 'application/json'
    }
});

// Instance untuk Product Service (Port 5002)
export const productAPI = axios.create({
    baseURL: API_ENDPOINTS.PRODUCT,
    headers: {
        'Content-Type': 'application/json'
    }
});

// Instance untuk Cart Service (Port 5003)
export const cartAPI = axios.create({
    baseURL: API_ENDPOINTS.CART,
    headers: {
        'Content-Type': 'application/json'
    }
});

// Instance untuk Notification Service (Port 5004)
export const notificationAPI = axios.create({
    baseURL: API_ENDPOINTS.NOTIFICATION,
    headers: {
        'Content-Type': 'application/json'
    }
});

// Legacy names untuk backward compatibility
export const authApi = authAPI;
export const productApi = productAPI;
export const cartApi = cartAPI;

// Otomatis tempel token JWT ke Header kalau ada di LocalStorage
const addTokenToHeader = (config) => {
    const token = localStorage.getItem('token');
    if (token) {
        config.headers = config.headers || {};
        config.headers['Authorization'] = `Bearer ${token}`;
    }
    return config;
};

// Add error handling untuk 401 (unauthorized)
const handleUnauthorized = (error) => {
    if (error.response?.status === 401) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/login';
    }
    return Promise.reject(error);
};

authAPI.interceptors.request.use(addTokenToHeader);
authAPI.interceptors.response.use((response) => response, handleUnauthorized);

productAPI.interceptors.request.use(addTokenToHeader);
productAPI.interceptors.response.use((response) => response, handleUnauthorized);

cartAPI.interceptors.request.use(addTokenToHeader);
cartAPI.interceptors.response.use((response) => response, handleUnauthorized);

notificationAPI.interceptors.request.use(addTokenToHeader);
notificationAPI.interceptors.response.use((response) => response, handleUnauthorized);

export default {
  authAPI,
  productAPI,
  cartAPI,
  notificationAPI
};