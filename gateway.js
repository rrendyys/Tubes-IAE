const express = require('express');
const cors = require('cors');
const httpProxy = require('express-http-proxy');
require('dotenv').config();

const app = express();

// Middleware
app.use(express.json());
app.use(cors());

// Service URLs
const AUTH_SERVICE = process.env.AUTH_SERVICE_URL || 'http://localhost:5001';
const PRODUCT_SERVICE = process.env.PRODUCT_SERVICE_URL || 'http://localhost:5002';
const CART_SERVICE = process.env.CART_SERVICE_URL || 'http://localhost:5003';
const NOTIFICATION_SERVICE = process.env.NOTIFICATION_SERVICE_URL || 'http://localhost:5004';

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({ status: 'Gateway is running', timestamp: new Date().toISOString() });
});

// Routes to microservices
app.use('/auth', httpProxy(AUTH_SERVICE, {
    proxyReqPathResolver: (req) => {
        return req.originalUrl.replace('/auth', '');
    }
}));

app.use('/products', httpProxy(PRODUCT_SERVICE, {
    proxyReqPathResolver: (req) => {
        return req.originalUrl.replace('/products', '');
    }
}));

app.use('/cart', httpProxy(CART_SERVICE, {
    proxyReqPathResolver: (req) => {
        return req.originalUrl.replace('/cart', '');
    }
}));

app.use('/notifications', httpProxy(NOTIFICATION_SERVICE, {
    proxyReqPathResolver: (req) => {
        return req.originalUrl.replace('/notifications', '');
    }
}));

// 404 handler
app.use((req, res) => {
    res.status(404).json({ message: 'Route not found' });
});

// Error handler
app.use((err, req, res, next) => {
    console.error('Gateway error:', err.message);
    res.status(500).json({ message: 'Gateway error', error: err.message });
});

const PORT = process.env.GATEWAY_PORT || 5000;
app.listen(PORT, () => {
    console.log(`API Gateway running on port ${PORT}`);
    console.log(`Auth Service: ${AUTH_SERVICE}`);
    console.log(`Product Service: ${PRODUCT_SERVICE}`);
    console.log(`Cart Service: ${CART_SERVICE}`);
    console.log(`Notification Service: ${NOTIFICATION_SERVICE}`);
});
