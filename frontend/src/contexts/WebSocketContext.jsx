import { createContext, useContext, useEffect, useRef, useCallback, useMemo, useState } from 'react';
import { useAuth } from './AuthContext';
import { webSocketService } from '../services/websocket';

// Create WebSocket context with TypeScript types
const WebSocketContext = createContext({
  isConnected: false,
  subscribe: () => {},
  unsubscribe: () => {},
  sendMessage: () => {},
  addConnectionListener: () => {},
  removeConnectionListener: () => {},
  addErrorListener: () => {},
  removeErrorListener: () => {},
});

/**
 * WebSocketProvider component that provides WebSocket functionality to child components
 */
export const WebSocketProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const messageHandlers = useRef(new Map());
  const connectionListeners = useRef(new Set());
  const errorListeners = useRef(new Set());

  // Handle incoming WebSocket messages
  const handleMessage = useCallback((message) => {
    try {
      const { type, payload } = message;
      const handlers = messageHandlers.current.get(type) || [];
      
      // Call all registered handlers for this message type
      handlers.forEach(handler => {
        try {
          handler(payload);
        } catch (error) {
          console.error(`Error in WebSocket message handler for type '${type}':`, error);
        }
      });
    } catch (error) {
      console.error('Error processing WebSocket message:', error, message);
    }
  }, []);

  // Handle connection state changes
  const handleConnectionChange = useCallback((isConnected) => {
    console.log(`WebSocket ${isConnected ? 'connected' : 'disconnected'}`);
    connectionListeners.current.forEach(listener => {
      try {
        listener(isConnected);
      } catch (error) {
        console.error('Error in connection change handler:', error);
      }
    });
  }, []);

  // Handle WebSocket errors
  const handleError = useCallback((error) => {
    console.error('WebSocket error:', error);
    errorListeners.current.forEach(listener => {
      try {
        listener(error);
      } catch (err) {
        console.error('Error in error handler:', err);
      }
    });
  }, []);

  // Subscribe to WebSocket service events
  useEffect(() => {
    if (!isAuthenticated) {
      webSocketService.disconnect();
      return;
    }

    // Connect WebSocket when authenticated
    webSocketService.connect();

    // Set up event listeners
    const unsubscribeMessage = webSocketService.onMessage(handleMessage);
    const unsubscribeConnection = webSocketService.onConnectionChange(handleConnectionChange);
    const unsubscribeError = webSocketService.onError(handleError);

    // Clean up on unmount or when dependencies change
    return () => {
      unsubscribeMessage();
      unsubscribeConnection();
      unsubscribeError();
      webSocketService.disconnect();
    };
  }, [isAuthenticated, handleMessage, handleConnectionChange, handleError]);

  // Subscribe to a specific message type
  const subscribe = useCallback((type, handler) => {
    if (typeof type !== 'string' || typeof handler !== 'function') {
      console.error('Invalid subscription parameters');
      return () => {};
    }

    const handlers = messageHandlers.current.get(type) || new Set();
    handlers.add(handler);
    messageHandlers.current.set(type, handlers);

    // Return unsubscribe function
    return () => {
      const currentHandlers = messageHandlers.current.get(type);
      if (currentHandlers) {
        currentHandlers.delete(handler);
        if (currentHandlers.size === 0) {
          messageHandlers.current.delete(type);
        }
      }
    };
  }, []);

  // Unsubscribe from a specific message type
  const unsubscribe = useCallback((type) => {
    messageHandlers.current.delete(type);
  }, []);

  // Send a message through the WebSocket
  const sendMessage = useCallback((type, payload) => {
    if (!webSocketService.isConnected()) {
      console.error('Cannot send message: WebSocket not connected');
      return false;
    }

    try {
      const message = JSON.stringify({ type, payload });
      webSocketService.send(message);
      return true;
    } catch (error) {
      console.error('Error sending WebSocket message:', error);
      return false;
    }
  }, []);

  // Add a connection state change listener
  const addConnectionListener = useCallback((listener) => {
    if (typeof listener !== 'function') return () => {};
    
    connectionListeners.current.add(listener);
    return () => connectionListeners.current.delete(listener);
  }, []);

  // Add an error listener
  const addErrorListener = useCallback((listener) => {
    if (typeof listener !== 'function') return () => {};
    
    errorListeners.current.add(listener);
    return () => errorListeners.current.delete(listener);
  }, []);

  // Track connection state
  const [isConnected, setIsConnected] = useState(false);

  // Update connection state when it changes
  useEffect(() => {
    // Initialize connection state
    const checkConnection = () => {
      return webSocketService.getConnectionStatus();
    };
    
    setIsConnected(checkConnection());
    
    const handleConnectionChange = (connected) => {
      console.log('Connection state changed:', connected);
      setIsConnected(connected);
    };
    
    // Subscribe to connection changes
    const unsubscribe = webSocketService.onConnectionChange(handleConnectionChange);
    
    // Clean up on unmount
    return () => {
      if (unsubscribe && typeof unsubscribe === 'function') {
        unsubscribe();
      }
    };
  }, []);

  // Context value
  const contextValue = useMemo(() => ({
    isConnected,
    subscribe,
    unsubscribe,
    sendMessage,
    addConnectionListener,
    removeConnectionListener: (listener) => {
      connectionListeners.current.delete(listener);
    },
    addErrorListener,
    removeErrorListener: (listener) => {
      errorListeners.current.delete(listener);
    },
  }), [isConnected, subscribe, unsubscribe, sendMessage, addConnectionListener, addErrorListener]);

  return (
    <WebSocketContext.Provider value={contextValue}>
      {children}
    </WebSocketContext.Provider>
  );
};

/**
 * Hook to access the WebSocket context
 * @returns {Object} WebSocket context with connection state and methods
 */
export const useWebSocket = () => {
  const context = useContext(WebSocketContext);
  if (!context) {
    throw new Error('useWebSocket must be used within a WebSocketProvider');
  }
  return context;
};
