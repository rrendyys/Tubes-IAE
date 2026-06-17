const mysql = require('mysql2');
require('dotenv').config({ path: '../.env' });

const db = mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: process.env.DB_PORT || 3305,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'IAE'
});

db.connect((err) => {
    if (err) {
        console.error('Migration failed to connect:', err.message);
        process.exit(1);
    }
    console.log('Migration connected to database successfully.');

    // Alter status column to VARCHAR(50) DEFAULT 'Pending'
    db.query("ALTER TABLE orders MODIFY COLUMN status VARCHAR(50) DEFAULT 'Pending'", (err) => {
        if (err) {
            console.error('Error modifying status column:', err.message);
            db.end();
            return;
        }
        console.log('Successfully modified status column to VARCHAR(50) DEFAULT "Pending"');
        
        // Also show columns again to verify
        db.query("SHOW COLUMNS FROM orders", (err, results) => {
            if (err) {
                console.error('Error showing columns:', err.message);
            } else {
                console.log('Updated columns in orders table:', results);
            }
            db.end();
        });
    });
});
