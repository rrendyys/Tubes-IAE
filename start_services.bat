@echo off

start "Auth Service" cmd /k "node auth-service.js"
start "Product Service" cmd /k "cd product-service && node product-service.js"
start "Cart Service" cmd /k "cd cart-service && node cart-service.js"
start "Notification Service" cmd /k "cd notification-service && node notification-service.js"