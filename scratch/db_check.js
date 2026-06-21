const mysql = require('mysql2');
require('dotenv').config();

const db = mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'IAE'
});

db.connect(err => {
    if (err) {
        console.error('Database connection failed:', err.message);
        process.exit(1);
    }
    console.log('Database connected successfully!');
    
    // Check tables
    db.query('SHOW TABLES', (err, tables) => {
        if (err) {
            console.error('Failed to show tables:', err.message);
            db.end();
            return;
        }
        console.log('\n--- TABLES ---');
        console.log(tables);
        
        // Check row counts
        const queries = [
            'SELECT COUNT(*) as count FROM users',
            'SELECT COUNT(*) as count FROM perfumes',
            'SELECT COUNT(*) as count FROM orders',
            'SELECT COUNT(*) as count FROM order_items'
        ];
        
        let completed = 0;
        queries.forEach((q, index) => {
            db.query(q, (err, res) => {
                completed++;
                if (err) {
                    console.error(`Query failed (${q}):`, err.message);
                } else {
                    console.log(`Count result for query ${index + 1} (${q}):`, res[0]);
                }
                
                if (completed === queries.length) {
                    runAdminQueries();
                }
            });
        });
    });
});

function runAdminQueries() {
    console.log('\n--- TESTING ADMIN QUERIES ---');
    
    // Test 1: Revenue
    db.query('SELECT SUM(total_harga) AS total_pendapatan, COUNT(*) AS total_transaksi FROM orders WHERE status IN ("Success", "success")', (err, res) => {
        if (err) console.error('Revenue query error:', err.message);
        else console.log('Revenue query result:', res[0]);
    });
    
    // Test 2: Sales logs
    db.query(`
        SELECT o.id, o.total_harga, o.status, o.created_at, u.nama as customer_name
        FROM orders o
        JOIN users u ON o.user_id = u.id
        ORDER BY o.created_at DESC
        LIMIT 50`, (err, res) => {
        if (err) console.error('Sales logs query error:', err.message);
        else console.log('Sales logs query result count:', res.length);
    });
    
    // Test 3: Best seller
    db.query(`
        SELECT p.nama_parfum, p.brand, p.harga, SUM(oi.quantity) as total_sold
        FROM order_items oi
        JOIN perfumes p ON oi.product_id = p.id
        GROUP BY oi.product_id, p.nama_parfum, p.brand, p.harga
        ORDER BY total_sold DESC
        LIMIT 10`, (err, res) => {
        if (err) console.error('Best seller query error:', err.message);
        else console.log('Best seller query result:', res);
    });
    
    // Test 4: Monthly sales
    db.query(`
        SELECT DATE_FORMAT(created_at, '%b') as month, SUM(total_harga) as sales 
        FROM orders 
        WHERE status IN ('Success', 'success')
        GROUP BY DATE_FORMAT(created_at, '%b'), MONTH(created_at)
        ORDER BY MONTH(created_at) ASC`, (err, res) => {
        if (err) console.error('Monthly sales query error:', err.message);
        else {
            console.log('Monthly sales query result:', res);
            db.end();
        }
    });
}
