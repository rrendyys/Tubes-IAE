import { useEffect, useState, useRef } from 'react';
import socket from '../api/socketConfig';

/**
 * useSocket - Hook generik untuk listen event Socket.IO
 * 
 * @param {string} event - Nama event yang didengarkan
 * @param {function} handler - Callback function saat event diterima
 * @param {object} options - Opsi tambahan
 * @param {boolean} options.enabled - Aktifkan/nonaktifkan listener (default: true)
 * 
 * Contoh penggunaan:
 *   useSocket('new_order', (data) => { console.log(data); });
 */
export const useSocket = (event, handler, options = {}) => {
  const { enabled = true } = options;
  const handlerRef = useRef(handler);

  // Update ref setiap render agar selalu punya handler terbaru
  useEffect(() => {
    handlerRef.current = handler;
  }, [handler]);

  useEffect(() => {
    if (!enabled) return;

    // Pastikan socket connected
    if (!socket.connected) {
      socket.connect();
    }

    // Wrapper agar selalu panggil handler terbaru
    const eventHandler = (...args) => {
      handlerRef.current(...args);
    };

    socket.on(event, eventHandler);

    // Cleanup: hapus listener saat unmount atau dependency berubah
    return () => {
      socket.off(event, eventHandler);
    };
  }, [event, enabled]);
};

/**
 * useAdminSocket - Hook khusus untuk admin dashboard
 * 
 * Otomatis join admin_room saat mount, leave saat unmount.
 * Memastikan admin menerima event: new_order, order_status_changed
 */
export const useAdminSocket = () => {
  useEffect(() => {
    // Connect jika belum
    if (!socket.connected) {
      socket.connect();
    }

    // Join admin room
    socket.emit('join_admin');

    // Handle reconnect — re-join admin room
    const handleReconnect = () => {
      socket.emit('join_admin');
    };
    socket.on('reconnect', handleReconnect);

    // Cleanup: leave admin room dan hapus listener
    return () => {
      socket.emit('leave_admin');
      socket.off('reconnect', handleReconnect);
    };
  }, []);
};

/**
 * useOrderRoom - Hook untuk join/leave order room
 * 
 * Digunakan di halaman pembayaran agar user menerima
 * event payment_status_update secara real-time.
 * 
 * @param {number|string|null} orderId - ID order yang di-listen
 */
export const useOrderRoom = (orderId) => {
  useEffect(() => {
    if (!orderId) return;

    // Connect jika belum
    if (!socket.connected) {
      socket.connect();
    }

    // Join order room
    socket.emit('join_order_room', orderId);

    // Handle reconnect — re-join order room
    const handleReconnect = () => {
      socket.emit('join_order_room', orderId);
    };
    socket.on('reconnect', handleReconnect);

    // Cleanup: leave order room
    return () => {
      socket.emit('leave_order_room', orderId);
      socket.off('reconnect', handleReconnect);
    };
  }, [orderId]);
};

/**
 * useSocketStatus - Hook untuk monitor status koneksi Socket.IO
 * 
 * @returns {object} { isConnected, socketId }
 */
export const useSocketStatus = () => {
  const [isConnected, setIsConnected] = useState(socket.connected);
  const [socketId, setSocketId] = useState(socket.id || null);

  useEffect(() => {
    const onConnect = () => {
      setIsConnected(true);
      setSocketId(socket.id);
    };

    const onDisconnect = () => {
      setIsConnected(false);
      setSocketId(null);
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);

    // Set initial state
    setIsConnected(socket.connected);
    setSocketId(socket.id || null);

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
    };
  }, []);

  return { isConnected, socketId };
};
