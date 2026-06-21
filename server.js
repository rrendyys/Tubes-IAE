const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const cors = require('cors');
require('dotenv').config();

// Import Routes & Socket Handler
const routes = require('./routes');
const setupSocket = require('./socket/socketHandler');

// Inisialisasi Express & HTTP Server
const app = express();
const server = http.createServer(app);

// Socket.IO Setup dengan CORS
const io = new Server(server, {
    cors: {
        origin: '*',
        methods: ['GET', 'POST']
    }
});

// Simpan io di app agar bisa diakses dari controller via req.app.get('io')
app.set('io', io);

// Middleware
app.use(express.json());
app.use(cors());

// Serve static perfume images from the uploads directory in root
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Mount semua routes (1 router)
app.use('/', routes);

// Setup Socket.IO event handlers
setupSocket(io);

// Start Server
const PORT = process.env.GATEWAY_PORT || 5000;
server.listen(PORT, () => {
    console.log(`==================================================`);
    console.log(`🚀 UNIFIED BACKEND SERVER IS RUNNING ON PORT ${PORT}`);
    console.log(`Database target: ${process.env.DB_NAME || 'IAE'}`);
    console.log(`Static uploads dir: /uploads`);
    console.log(`==================================================`);
});
