import { io } from 'socket.io-client';

// URL mengarah ke cart-service dimana Socket.IO server berada
const SOCKET_URL = process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000';

// Buat singleton Socket.IO client instance
const socket = io(SOCKET_URL, {
  autoConnect: false,       // Tidak otomatis connect, connect saat dibutuhkan
  reconnection: true,       // Aktifkan auto-reconnect
  reconnectionAttempts: 10, // Maksimal 10 kali percobaan reconnect
  reconnectionDelay: 1000,  // Delay awal 1 detik
  reconnectionDelayMax: 5000, // Delay maksimal 5 detik
  timeout: 20000,           // Timeout koneksi 20 detik
});

// ========================
// DEBUG LOGGING
// ========================
socket.on('connect', () => {
  console.log('[Socket.IO] ✅ Connected:', socket.id);
});

socket.on('disconnect', (reason) => {
  console.log('[Socket.IO] ❌ Disconnected:', reason);
  if (reason === 'io server disconnect') {
    // Server memutus koneksi, coba reconnect manual
    socket.connect();
  }
  // Jika client disconnect atau transport close, socket.io akan auto-reconnect
});

socket.on('connect_error', (err) => {
  console.error('[Socket.IO] ⚠️ Connection Error:', err.message);
});

socket.on('reconnect_attempt', (attemptNumber) => {
  console.log(`[Socket.IO] 🔄 Reconnect attempt #${attemptNumber}`);
});

socket.on('reconnect', (attemptNumber) => {
  console.log(`[Socket.IO] ✅ Reconnected after ${attemptNumber} attempts`);
});

socket.on('reconnect_failed', () => {
  console.error('[Socket.IO] ❌ Reconnection failed after maximum attempts');
});

export default socket;
