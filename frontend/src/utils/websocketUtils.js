/**
 * Creates a WebSocket connection with exponential backoff reconnection
 * @param {string} url - WebSocket server URL
 * @param {Object} options - Connection options
 * @param {Function} options.onOpen - Called when connection is established
 * @param {Function} options.onMessage - Called when a message is received
 * @param {Function} options.onClose - Called when connection is closed
 * @param {Function} options.onError - Called when an error occurs
 * @param {number} options.maxReconnectAttempts - Maximum number of reconnection attempts (default: 5)
 * @param {number} options.initialReconnectDelay - Initial delay before first reconnection attempt in ms (default: 1000)
 * @returns {Object} WebSocket controller with connect, disconnect, and send methods
 */
export const createWebSocketWithReconnect = (url, {
  onOpen = () => {},
  onMessage = () => {},
  onClose = () => {},
  onError = () => {},
  maxReconnectAttempts = 5,
  initialReconnectDelay = 1000,
} = {}) => {
  let socket = null;
  let reconnectAttempts = 0;
  let reconnectTimeout = null;
  let isDisconnecting = false;
  const messageQueue = [];

  const connect = () => {
    if (socket && (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)) {
      return;
    }

    try {
      socket = new WebSocket(url);
      isDisconnecting = false;

      socket.onopen = (event) => {
        console.log('WebSocket connected');
        reconnectAttempts = 0;
        flushMessageQueue();
        onOpen(event);
      };

      socket.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);
          onMessage(message);
        } catch (error) {
          console.error('Error parsing WebSocket message:', error, event.data);
          onError(new Error('Invalid message format'));
        }
      };

      socket.onclose = (event) => {
        console.log('WebSocket connection closed', event);
        onClose(event);

        if (!isDisconnecting && reconnectAttempts < maxReconnectAttempts) {
          const delay = Math.min(
            initialReconnectDelay * Math.pow(2, reconnectAttempts),
            30000 // Max 30 seconds
          );
          
          console.log(`Attempting to reconnect in ${delay}ms...`);
          
          reconnectTimeout = setTimeout(() => {
            reconnectAttempts++;
            connect();
          }, delay);
        }
      };

      socket.onerror = (error) => {
        console.error('WebSocket error:', error);
        onError(error);
      };
    } catch (error) {
      console.error('Error creating WebSocket:', error);
      onError(error);
      
      // Schedule reconnection attempt
      if (!isDisconnecting && reconnectAttempts < maxReconnectAttempts) {
        const delay = Math.min(
          initialReconnectDelay * Math.pow(2, reconnectAttempts),
          30000 // Max 30 seconds
        );
        
        reconnectTimeout = setTimeout(() => {
          reconnectAttempts++;
          connect();
        }, delay);
      }
    }
  };

  const disconnect = () => {
    isDisconnecting = true;
    
    if (reconnectTimeout) {
      clearTimeout(reconnectTimeout);
      reconnectTimeout = null;
    }
    
    if (socket) {
      if (socket.readyState === WebSocket.OPEN) {
        socket.close(1000, 'User disconnected');
      }
      socket = null;
    }
  };

  const send = (message) => {
    if (!socket || socket.readyState !== WebSocket.OPEN) {
      console.warn('WebSocket not connected, queueing message');
      messageQueue.push(message);
      return false;
    }

    try {
      const messageString = typeof message === 'string' ? message : JSON.stringify(message);
      socket.send(messageString);
      return true;
    } catch (error) {
      console.error('Error sending WebSocket message:', error);
      onError(error);
      return false;
    }
  };

  const flushMessageQueue = () => {
    while (messageQueue.length > 0 && socket?.readyState === WebSocket.OPEN) {
      const message = messageQueue.shift();
      send(message);
    }
  };

  const getStatus = () => {
    if (!socket) return 'disconnected';
    
    switch (socket.readyState) {
      case WebSocket.CONNECTING:
        return 'connecting';
      case WebSocket.OPEN:
        return 'connected';
      case WebSocket.CLOSING:
        return 'disconnecting';
      case WebSocket.CLOSED:
        return 'disconnected';
      default:
        return 'unknown';
    }
  };

  return {
    connect,
    disconnect,
    send,
    getStatus,
    isConnected: () => socket?.readyState === WebSocket.OPEN,
  };
};

/**
 * Formats a WebSocket URL with query parameters
 * @param {string} baseUrl - Base WebSocket URL (e.g., 'ws://localhost:8080/ws')
 * @param {Object} params - Query parameters to append
 * @returns {string} Formatted WebSocket URL with query parameters
 */
export const formatWebSocketUrl = (baseUrl, params = {}) => {
  if (!baseUrl) return '';
  
  const url = new URL(baseUrl);
  
  // Convert params object to URLSearchParams
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      searchParams.append(key, value.toString());
    }
  });
  
  // Append search params to URL
  const searchString = searchParams.toString();
  if (searchString) {
    url.search = searchString;
  }
  
  return url.toString();
};
