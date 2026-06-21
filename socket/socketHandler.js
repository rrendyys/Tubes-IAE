// Socket.IO Event Handlers
const setupSocket = (io) => {
    io.on('connection', (socket) => {
        console.log(`[Socket.IO] Client connected: ${socket.id}`);

        // Admin join room
        socket.on('join_admin', () => {
            socket.join('admin_room');
            console.log(`[Socket.IO] ${socket.id} joined admin_room`);
        });

        // Admin leave room
        socket.on('leave_admin', () => {
            socket.leave('admin_room');
            console.log(`[Socket.IO] ${socket.id} left admin_room`);
        });

        // User join order room (untuk listen status pembayaran)
        socket.on('join_order_room', (orderId) => {
            const room = `order_${orderId}`;
            socket.join(room);
            console.log(`[Socket.IO] ${socket.id} joined ${room}`);
        });

        // User leave order room
        socket.on('leave_order_room', (orderId) => {
            const room = `order_${orderId}`;
            socket.leave(room);
            console.log(`[Socket.IO] ${socket.id} left ${room}`);
        });

        // Handle disconnect
        socket.on('disconnect', (reason) => {
            console.log(`[Socket.IO] Client disconnected: ${socket.id} (${reason})`);
        });

        // Handle error
        socket.on('error', (error) => {
            console.error(`[Socket.IO] Error from ${socket.id}:`, error.message);
        });
    });
};

module.exports = setupSocket;
