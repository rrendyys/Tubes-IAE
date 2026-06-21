const OrderModel = require('../models/orderModel');
const CartModel = require('../models/cartModel');
const { snap, MIDTRANS_CLIENT_KEY } = require('../config/midtrans');

// Service untuk business logic Order, Payment, dan Admin Analytics
const OrderService = {
    // Checkout: ambil cart → buat order → buat items → kosongkan cart → buat transaksi Midtrans
    checkout: (userId, userName, userEmail, callback) => {
        OrderModel.getCartItemsForCheckout(userId, (err, cartItems) => {
            if (err) return callback(err);
            if (cartItems.length === 0) return callback(null, null, 'empty_cart');

            let totalHarga = 0;
            cartItems.forEach(item => { totalHarga += (item.harga * item.quantity); });

            OrderModel.create(userId, totalHarga, (err, orderResult) => {
                if (err) return callback(err);

                const orderId = orderResult.insertId;
                const values = cartItems.map(item => [orderId, item.product_id, item.quantity]);

                OrderModel.createItems(values, (err) => {
                    if (err) return callback(err);

                    CartModel.clearByUserId(userId, () => {
                        // Data untuk Socket.IO emit
                        const orderData = {
                            id: orderId,
                            order_id: orderId,
                            user_id: userId,
                            customer_name: userName,
                            total_harga: totalHarga,
                            status: 'Pending',
                            created_at: new Date().toISOString()
                        };

                        // Buat transaksi Midtrans
                        const midtransOrderId = `ORDER-${orderId}-${Date.now()}`;
                        let parameter = {
                            "transaction_details": {
                                "order_id": midtransOrderId,
                                "gross_amount": parseInt(totalHarga)
                            },
                            "customer_details": {
                                "first_name": userName,
                                "email": userEmail || "customer@mail.com"
                            },
                            "usage_limit": 1
                        };

                        snap.createTransaction(parameter)
                            .then((transaction) => {
                                console.log(`[Midtrans] Token generated successfully for order #${orderId}`);
                                callback(null, {
                                    orderData,
                                    response: {
                                        message: "Checkout berhasil!",
                                        order_id: orderId,
                                        total_bayar: totalHarga,
                                        midtrans_token: transaction.token,
                                        midtrans_client_key: MIDTRANS_CLIENT_KEY
                                    }
                                });
                            })
                            .catch((midtransErr) => {
                                console.error(`[Midtrans] Error generating token for order #${orderId}:`, midtransErr.message);
                                callback(null, {
                                    orderData,
                                    response: {
                                        message: "Checkout berhasil!",
                                        order_id: orderId,
                                        total_bayar: totalHarga,
                                        midtrans_error: midtransErr.message
                                    }
                                });
                            });
                    });
                });
            });
        });
    },

    // Lihat riwayat pesanan user
    getMyOrders: (userId, callback) => {
        OrderModel.getByUserId(userId, callback);
    },

    // Lihat detail pesanan
    getOrderDetails: (orderId, callback) => {
        OrderModel.getDetails(orderId, callback);
    },

    // Update status dari frontend (verifikasi kepemilikan + kurangi stok jika Success)
    updateStatusFromFrontend: (orderId, userId, status, callback) => {
        OrderModel.getByIdAndUserId(orderId, userId, (err, results) => {
            if (err) return callback(err);
            if (results.length === 0) return callback(null, null, 'not_found');

            const currentStatus = results[0].status;

            OrderModel.updateStatus(orderId, status, (updateErr) => {
                if (updateErr) return callback(updateErr);

                // Kurangi stok jika baru berubah ke Success
                if ((status === 'Success' || status === 'success') && currentStatus !== 'Success' && currentStatus !== 'success') {
                    OrderModel.getOrderItems(orderId, (err, items) => {
                        if (!err && items && items.length > 0) {
                            items.forEach(item => {
                                OrderModel.updateStock(item.product_id, item.quantity);
                            });
                        }
                    });
                }

                callback(null, { order_id: orderId, status });
            });
        });
    },

    // Update status pesanan (admin)
    updateStatusAdmin: (orderId, status, callback) => {
        OrderModel.updateStatus(orderId, status, callback);
    },

    // Cek stok produk
    checkStock: (productId, callback) => {
        OrderModel.checkStock(productId, callback);
    },

    // Get total pendapatan (admin)
    getRevenue: (callback) => {
        OrderModel.getRevenue(callback);
    },

    // Get sales logs (admin)
    getSalesLogs: (callback) => {
        OrderModel.getSalesLogs(callback);
    },

    // Get best seller (admin)
    getBestSeller: (callback) => {
        OrderModel.getBestSeller(callback);
    },

    // Get monthly sales (admin)
    getMonthlySales: (callback) => {
        OrderModel.getMonthlySales(callback);
    },

    // Get revenue analytics dengan filter period (admin)
    getRevenueAnalytics: (period, callback) => {
        let dateCondition = '';
        let joinDateCondition = '';
        let barGroupBy = '';
        let barSelect = '';
        let barOrder = '';
        let barDataFormatter = null;

        if (period === 'weekly') {
            dateCondition = "created_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)";
            joinDateCondition = "o.created_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)";
            barSelect = "DATE_FORMAT(created_at, '%Y-%m-%d') as date_label, SUM(total_harga) as sales";
            barGroupBy = "DATE_FORMAT(created_at, '%Y-%m-%d')";
            barOrder = "DATE_FORMAT(created_at, '%Y-%m-%d') ASC";

            barDataFormatter = (results) => {
                const days = [];
                const dayNames = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
                const monthNames = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agt", "Sep", "Okt", "Nov", "Des"];

                for (let i = 6; i >= 0; i--) {
                    const d = new Date();
                    d.setDate(d.getDate() - i);
                    const year = d.getFullYear();
                    const month = String(d.getMonth() + 1).padStart(2, '0');
                    const day = String(d.getDate()).padStart(2, '0');
                    const dateStr = `${year}-${month}-${day}`;
                    const dayName = dayNames[d.getDay()];
                    const dateLabel = `${d.getDate()} ${monthNames[d.getMonth()]}`;
                    days.push({ key: dateStr, label: `${dayName}, ${dateLabel}`, shortLabel: dayName, sales: 0 });
                }

                results.forEach(row => {
                    let rowDateStr = '';
                    if (row.date_label instanceof Date) {
                        rowDateStr = row.date_label.toISOString().split('T')[0];
                    } else {
                        rowDateStr = String(row.date_label).split('T')[0];
                    }
                    const match = days.find(day => day.key === rowDateStr);
                    if (match) { match.sales = Number(row.sales) || 0; }
                });

                return days.map(d => ({ label: d.shortLabel, fullLabel: d.label, sales: d.sales }));
            };
        } else if (period === 'monthly') {
            dateCondition = "created_at >= DATE_SUB(CURDATE(), INTERVAL 29 DAY)";
            joinDateCondition = "o.created_at >= DATE_SUB(CURDATE(), INTERVAL 29 DAY)";
            barSelect = "DATE_FORMAT(created_at, '%Y-%m-%d') as date_label, SUM(total_harga) as sales";
            barGroupBy = "DATE_FORMAT(created_at, '%Y-%m-%d')";
            barOrder = "DATE_FORMAT(created_at, '%Y-%m-%d') ASC";

            barDataFormatter = (results) => {
                const days = [];
                const monthNames = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agt", "Sep", "Okt", "Nov", "Des"];

                for (let i = 29; i >= 0; i--) {
                    const d = new Date();
                    d.setDate(d.getDate() - i);
                    const year = d.getFullYear();
                    const month = String(d.getMonth() + 1).padStart(2, '0');
                    const day = String(d.getDate()).padStart(2, '0');
                    const dateStr = `${year}-${month}-${day}`;
                    const dateLabel = `${d.getDate()} ${monthNames[d.getMonth()]}`;
                    days.push({ key: dateStr, label: dateLabel, sales: 0 });
                }

                results.forEach(row => {
                    let rowDateStr = '';
                    if (row.date_label instanceof Date) {
                        rowDateStr = row.date_label.toISOString().split('T')[0];
                    } else {
                        rowDateStr = String(row.date_label).split('T')[0];
                    }
                    const match = days.find(day => day.key === rowDateStr);
                    if (match) { match.sales = Number(row.sales) || 0; }
                });

                return days.map(d => ({ label: d.label, sales: d.sales }));
            };
        } else {
            // yearly
            dateCondition = "YEAR(created_at) = YEAR(CURDATE())";
            joinDateCondition = "YEAR(o.created_at) = YEAR(CURDATE())";
            barSelect = "MONTH(created_at) as month_num, SUM(total_harga) as sales";
            barGroupBy = "MONTH(created_at)";
            barOrder = "MONTH(created_at) ASC";

            barDataFormatter = (results) => {
                const months_id = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agt", "Sep", "Okt", "Nov", "Des"];
                const data = months_id.map((name) => ({ label: name, sales: 0 }));

                results.forEach(row => {
                    const monthIdx = row.month_num - 1;
                    if (monthIdx >= 0 && monthIdx < 12) {
                        data[monthIdx].sales = Number(row.sales) || 0;
                    }
                });

                return data;
            };
        }

        // Query 1: Total Revenue
        OrderModel.getRevenueByCondition(dateCondition, (err, revResult) => {
            if (err) return callback(err);

            const total_revenue = Number(revResult[0].total_revenue) || 0;
            const total_orders = Number(revResult[0].total_orders) || 0;

            // Query 2: Bar Chart Data
            OrderModel.getBarChartData(barSelect, dateCondition, barGroupBy, barOrder, (err, barResults) => {
                if (err) return callback(err);

                const barChartData = barDataFormatter(barResults);

                // Query 3: Pie Chart Data
                OrderModel.getPieChartData(joinDateCondition, (err, pieResults) => {
                    if (err) return callback(err);

                    const pieChartData = pieResults.map(row => ({
                        name: row.name,
                        value: Number(row.value) || 0
                    })).filter(row => row.value > 0);

                    callback(null, {
                        period,
                        totalRevenue: total_revenue,
                        totalOrders: total_orders,
                        barChartData,
                        pieChartData
                    });
                });
            });
        });
    },

    // Buat transaksi pembayaran Midtrans
    createPayment: (orderId, totalHarga, userName, userEmail, callback) => {
        let parameter = {
            "transaction_details": {
                "order_id": String(orderId),
                "gross_amount": parseInt(totalHarga)
            },
            "customer_details": {
                "first_name": userName || "Customer",
                "email": userEmail || "customer@mail.com"
            },
            "usage_limit": 1
        };

        console.log("--- Mengirim Request ke Midtrans ---");

        snap.createTransaction(parameter)
            .then((transaction) => {
                console.log("Berhasil mendapatkan Token!");
                callback(null, {
                    message: "Transaksi berhasil dibuat",
                    token: transaction.token,
                    redirect_url: transaction.redirect_url
                });
            })
            .catch((e) => {
                console.error("!!! ERROR MIDTRANS !!!");
                console.error("Status Code:", e.httpStatusCode);
                console.error("Message:", e.message);
                if (e.ApiResponse) {
                    console.error("Detail API:", JSON.stringify(e.ApiResponse, null, 2));
                }
                callback({
                    httpStatusCode: e.httpStatusCode || 500,
                    error: e.message,
                    details: e.ApiResponse ? e.ApiResponse.error_messages : null
                });
            });
    },

    // Handle webhook notifikasi pembayaran dari Midtrans
    handlePaymentNotification: (notificationJson, callback) => {
        snap.transaction.notification(notificationJson)
            .then((statusResponse) => {
                const orderId = statusResponse.order_id;
                const transactionStatus = statusResponse.transaction_status;
                const fraudStatus = statusResponse.fraud_status;

                let dbOrderId = orderId;
                if (orderId && orderId.startsWith('ORDER-')) {
                    const parts = orderId.split('-');
                    dbOrderId = parts[1];
                }

                console.log(`Webhook Received: Order ID: ${orderId} (DB ID: ${dbOrderId}), Status: ${transactionStatus}`);

                let finalStatus = 'Pending';
                if (transactionStatus === 'capture') {
                    if (fraudStatus === 'challenge') finalStatus = 'Challenge';
                    else if (fraudStatus === 'accept') finalStatus = 'Success';
                } else if (transactionStatus === 'settlement') {
                    finalStatus = 'Success';
                } else if (transactionStatus === 'cancel' || transactionStatus === 'deny' || transactionStatus === 'expire') {
                    finalStatus = 'Failed';
                } else if (transactionStatus === 'pending') {
                    finalStatus = 'Pending';
                }

                OrderModel.updateStatus(dbOrderId, finalStatus, (err) => {
                    if (err) return callback(err);

                    console.log(`Order ${dbOrderId} berhasil diupdate ke status: ${finalStatus}`);

                    const paymentData = {
                        orderId: dbOrderId,
                        status: finalStatus,
                        timestamp: new Date().toISOString()
                    };

                    callback(null, paymentData);
                });
            });
    }
};

module.exports = OrderService;
