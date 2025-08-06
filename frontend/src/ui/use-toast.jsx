import { useState, useCallback } from 'react';

/**
 * Custom hook for managing toast notifications
 * @returns {Object} - Toast functions and state
 */
export const useToast = () => {
  const [toast, setToast] = useState({
    isOpen: false,
    message: '',
    type: 'success', // 'success', 'error', 'warning', 'info'
    duration: 3000, // Default duration in ms
  });

  const showToast = useCallback((message, type = 'success', duration = 3000) => {
    setToast({
      isOpen: true,
      message,
      type,
      duration,
    });

    // Auto-hide after duration
    const timer = setTimeout(() => {
      setToast(prev => ({ ...prev, isOpen: false }));
    }, duration);

    return () => clearTimeout(timer);
  }, []);

  const hideToast = useCallback(() => {
    setToast(prev => ({ ...prev, isOpen: false }));
  }, []);

  return {
    ...toast,
    showToast,
    hideToast,
  };
};

/**
 * Toast component to be used with useToast hook
 */
export const Toast = ({ isOpen, message, type, onClose }) => {
  if (!isOpen) return null;

  const typeStyles = {
    success: 'bg-green-500',
    error: 'bg-red-500',
    warning: 'bg-yellow-500',
    info: 'bg-blue-500',
  };

  return (
    <div className="fixed bottom-4 right-4 z-50">
      <div 
        className={`${typeStyles[type] || 'bg-gray-800'} text-white px-6 py-3 rounded-md shadow-lg flex items-center`}
        role="alert"
      >
        <span>{message}</span>
        <button 
          onClick={onClose}
          className="ml-4 text-white hover:text-gray-200"
          aria-label="Close"
        >
          ×
        </button>
      </div>
    </div>
  );
};
