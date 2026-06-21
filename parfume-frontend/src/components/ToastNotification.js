import React, { useState, useEffect, useCallback } from 'react';
import '../styles/ToastNotification.css';

/**
 * ToastNotification - Komponen untuk menampilkan notifikasi toast
 * 
 * @param {Array} toasts - Array of toast objects: { id, message, type }
 * @param {function} onRemove - Callback untuk menghapus toast by id
 * @param {number} duration - Durasi toast ditampilkan (ms), default 5000
 */
const ToastNotification = ({ toasts = [], onRemove, duration = 5000 }) => {
  return (
    <div className="toast-container" id="toast-notification-container">
      {toasts.map((toast) => (
        <ToastItem 
          key={toast.id} 
          toast={toast} 
          onRemove={onRemove} 
          duration={duration} 
        />
      ))}
    </div>
  );
};

/**
 * ToastItem - Individual toast item dengan auto-dismiss
 */
const ToastItem = ({ toast, onRemove, duration }) => {
  const [isExiting, setIsExiting] = useState(false);

  const handleDismiss = useCallback(() => {
    setIsExiting(true);
    setTimeout(() => {
      onRemove(toast.id);
    }, 300); // Wait for exit animation
  }, [toast.id, onRemove]);

  useEffect(() => {
    const timer = setTimeout(() => {
      handleDismiss();
    }, duration);

    return () => clearTimeout(timer);
  }, [duration, handleDismiss]);

  const getIcon = (type) => {
    switch (type) {
      case 'success': return '✅';
      case 'warning': return '⚠️';
      case 'error': return '❌';
      case 'order': return '🛒';
      default: return '🔔';
    }
  };

  return (
    <div 
      className={`toast-item toast-${toast.type || 'info'} ${isExiting ? 'toast-exit' : 'toast-enter'}`}
      id={`toast-${toast.id}`}
    >
      <div className="toast-icon">{getIcon(toast.type)}</div>
      <div className="toast-content">
        <p className="toast-title">{toast.title || 'Notifikasi'}</p>
        <p className="toast-message">{toast.message}</p>
      </div>
      <button 
        className="toast-close" 
        onClick={handleDismiss}
        aria-label="Close notification"
      >
        ×
      </button>
    </div>
  );
};

/**
 * useToast - Custom hook untuk mengelola state toasts
 * 
 * @returns {object} { toasts, addToast, removeToast }
 */
export const useToast = () => {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((toast) => {
    const newToast = {
      id: Date.now() + Math.random(),
      ...toast,
    };
    setToasts((prev) => [...prev, newToast]);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return { toasts, addToast, removeToast };
};

export default ToastNotification;
