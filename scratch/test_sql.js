const mysql = require('mysql2');
require('dotenv').config({ path: '../.env' });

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
    runTests();
});

function runTests() {
    console.log('\n--- TESTING WEEKLY QUERY ---');
    testPeriod('weekly');
}

function testPeriod(period) {
    let dateCondition = '';
    let barGroupBy = '';
    let barSelect = '';
    let barOrder = '';
    let barDataFormatter = null;

    if (period === 'weekly') {
        dateCondition = "created_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)";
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
                days.push({
                    key: dateStr,
                    label: `${dayName}, ${dateLabel}`,
                    shortLabel: dayName,
                    sales: 0
                });
            }
            
            results.forEach(row => {
                let rowDateStr = '';
                if (row.date_label instanceof Date) {
                    rowDateStr = row.date_label.toISOString().split('T')[0];
                } else {
                    rowDateStr = String(row.date_label).split('T')[0];
                }
                
                const match = days.find(day => day.key === rowDateStr);
                if (match) {
                    match.sales = Number(row.sales) || 0;
                }
            });
            
            return days.map(d => ({ label: d.shortLabel, fullLabel: d.label, sales: d.sales }));
        };
    } else if (period === 'monthly') {
        dateCondition = "created_at >= DATE_SUB(CURDATE(), INTERVAL 29 DAY)";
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
                days.push({
                    key: dateStr,
                    label: dateLabel,
                    sales: 0
                });
            }
            
            results.forEach(row => {
                let rowDateStr = '';
                if (row.date_label instanceof Date) {
                    rowDateStr = row.date_label.toISOString().split('T')[0];
                } else {
                    rowDateStr = String(row.date_label).split('T')[0];
                }
                
                const match = days.find(day => day.key === rowDateStr);
                if (match) {
                    match.sales = Number(row.sales) || 0;
                }
            });
            
            return days.map(d => ({ label: d.label, sales: d.sales }));
        };
    } else {
        dateCondition = "YEAR(created_at) = YEAR(CURDATE())";
        barSelect = "MONTH(created_at) as month_num, SUM(total_harga) as sales";
        barGroupBy = "MONTH(created_at)";
        barOrder = "MONTH(created_at) ASC";
        
        barDataFormatter = (results) => {
            const months_id = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agt", "Sep", "Okt", "Nov", "Des"];
            const data = months_id.map((name, idx) => ({
                label: name,
                sales: 0
            }));
            
            results.forEach(row => {
                const monthIdx = row.month_num - 1;
                if (monthIdx >= 0 && monthIdx < 12) {
                    data[monthIdx].sales = Number(row.sales) || 0;
                }
            });
            
            return data;
        };
    }

    const totalRevQuery = `
        SELECT SUM(total_harga) as total_revenue, COUNT(*) as total_orders
        FROM orders 
        WHERE status IN ('Success', 'success') AND ${dateCondition}
    `;

    db.query(totalRevQuery, (err, revResult) => {
        if (err) {
            console.error('Error totalRevQuery:', err.message);
            db.end();
            return;
        }
        console.log('Total Revenue Result:', revResult);

        const barQuery = `
            SELECT ${barSelect}
            FROM orders
            WHERE status IN ('Success', 'success') AND ${dateCondition}
            GROUP BY ${barGroupBy}
            ORDER BY ${barOrder}
        `;

        db.query(barQuery, (err, barResults) => {
            if (err) {
                console.error('Error barQuery:', err.message);
                db.end();
                return;
            }
            console.log(`Bar Chart Raw Result count: ${barResults.length}`);
            const barChartData = barDataFormatter(barResults);
            console.log('Bar Chart Processed sample (last 3):', barChartData.slice(-3));

            const pieQuery = `
                SELECT p.nama_parfum as name, SUM(oi.quantity) as value
                FROM order_items oi
                JOIN perfumes p ON oi.product_id = p.id
                JOIN orders o ON oi.order_id = o.id
                WHERE o.status IN ('Success', 'success') AND o.${dateCondition}
                GROUP BY oi.product_id, p.nama_parfum
                ORDER BY value DESC
                LIMIT 5
            `;

            db.query(pieQuery, (err, pieResults) => {
                if (err) {
                    console.error('Error pieQuery:', err.message);
                    db.end();
                    return;
                }
                console.log('Pie Chart (Top 5 Best Seller) Raw Result:', pieResults);

                // If this was weekly, let's run monthly and yearly
                if (period === 'weekly') {
                    console.log('\n--- TESTING MONTHLY QUERY ---');
                    testPeriod('monthly');
                } else if (period === 'monthly') {
                    console.log('\n--- TESTING YEARLY QUERY ---');
                    testPeriod('yearly');
                } else {
                    console.log('\nAll tests completed successfully!');
                    db.end();
                }
            });
        });
    });
}
