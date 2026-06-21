const express = require('express');
const router = express.Router();

// Import Middleware
const authenticateToken = require('../middleware/auth');
const upload = require('../middleware/upload');

// Import Controllers
const AuthController = require('../controllers/authController');
const ProductController = require('../controllers/productController');
const CartController = require('../controllers/cartController');
const OrderController = require('../controllers/orderController');
const NotificationController = require('../controllers/notificationController');

// ==========================================
// HEALTH CHECK
// ==========================================
router.get('/health', (req, res) => {
    res.json({ status: 'Unified server is running', timestamp: new Date().toISOString() });
});

// ==========================================
// 1. AUTH SERVICE ROUTES
// ==========================================
router.post('/auth/register', AuthController.register);
router.post('/auth/login', AuthController.login);
router.get('/users', authenticateToken, AuthController.getAllUsers);
router.patch('/users/:id/status', authenticateToken, AuthController.updateUserStatus);
router.get('/admin/user-stats', authenticateToken, AuthController.getUserStats);
router.get('/auth/profile', authenticateToken, AuthController.getProfile);
router.patch('/auth/update-profile', authenticateToken, AuthController.updateProfile);
router.patch('/auth/update-password', authenticateToken, AuthController.updatePassword);
router.post('/auth/forgot-password', AuthController.forgotPassword);
router.post('/auth/verify-reset-code', AuthController.verifyResetCode);
router.post('/auth/reset-password', AuthController.resetPassword);

// ==========================================
// 2. PRODUCT SERVICE ROUTES
// ==========================================
router.get('/products/search', ProductController.search);
router.get('/products/categories', ProductController.getCategories);
router.get('/products/nearby', ProductController.getNearby);
router.get('/products/:id', ProductController.getById);
router.get('/products', ProductController.getAll);
router.post('/products', authenticateToken, upload.single('gambar'), ProductController.create);
router.patch('/products/:id', authenticateToken, upload.single('gambar'), ProductController.update);
router.delete('/products/:id', authenticateToken, ProductController.delete);
router.post('/products/:id/reviews', authenticateToken, ProductController.createReview);
router.get('/products/:id/reviews', ProductController.getReviews);

// ==========================================
// 3. CART SERVICE ROUTES
// ==========================================
router.post('/cart', authenticateToken, CartController.addItem);
router.get('/cart', authenticateToken, CartController.getCart);
router.patch('/cart/:id', authenticateToken, CartController.updateQuantity);
router.delete('/cart/:id', authenticateToken, CartController.deleteItem);

// ==========================================
// 4. ORDER SERVICE ROUTES
// ==========================================
router.post('/orders/checkout', authenticateToken, OrderController.checkout);
router.get('/orders/my-orders', authenticateToken, OrderController.getMyOrders);
router.get('/orders/details/:id', authenticateToken, OrderController.getOrderDetails);
router.post('/orders/update-status', authenticateToken, OrderController.updateStatusFromFrontend);
router.get('/orders/check-stock/:product_id', OrderController.checkStock);
router.patch('/orders/history/:id', authenticateToken, OrderController.updateStatusAdmin);

// ==========================================
// 5. ADMIN ANALYTICS ROUTES
// ==========================================
router.get('/admin/revenue', authenticateToken, OrderController.getRevenue);
router.get('/admin/sales-logs', authenticateToken, OrderController.getSalesLogs);
router.get('/admin/best-seller', authenticateToken, OrderController.getBestSeller);
router.get('/admin/monthly-sales', authenticateToken, OrderController.getMonthlySales);
router.get('/admin/revenue-analytics', authenticateToken, OrderController.getRevenueAnalytics);

// ==========================================
// 6. PAYMENT ROUTES
// ==========================================
router.post('/payments/create', authenticateToken, OrderController.createPayment);
router.post('/payments/notification', OrderController.handlePaymentNotification);

// ==========================================
// 7. NOTIFICATION ROUTES
// ==========================================
router.post('/notifications/broadcast', authenticateToken, NotificationController.broadcast);
router.get('/notifications', authenticateToken, NotificationController.getAll);

module.exports = router;
