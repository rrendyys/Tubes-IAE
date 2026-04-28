import axios from 'axios';

// Instance untuk Auth Service (Port 5001)
export const authApi = axios.create({
    baseURL: 'http://localhost:5001',
});

// Instance untuk Product Service (Port 5002)
export const productApi = axios.create({
    baseURL: 'http://localhost:5002',
});

// Instance untuk Cart Service (Port 5003)
export const cartApi = axios.create({
    baseURL: 'http://localhost:5003',
});

// Otomatis tempel token JWT ke Header kalau ada di LocalStorage
const addTokenToHeader = (config) => {
    const token = localStorage.getItem('token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
};

authApi.interceptors.request.use(addTokenToHeader);
productApi.interceptors.request.use(addTokenToHeader);
cartApi.interceptors.request.use(addTokenToHeader);