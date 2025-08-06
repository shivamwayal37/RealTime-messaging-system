import { useEffect, useCallback, useRef } from 'react';
import { useWebSocket } from '../contexts/WebSocketContext';

/**
 * Custom hook to handle WebSocket subscriptions and message handling
 * @param {Object} options - Configuration options
 * @param {string} options.messageType - The message type to subscribe to
 * @param {Function} options.onMessage - Callback when a message is received
 * @param {Function} [options.onError] - Callback for errors
 * @param {boolean} [options.autoSubscribe=true] - Whether to automatically subscribe on mount
 * @returns {Object} WebSocket handler utilities
 */
export const useWebSocketHandler = ({
  messageType,
  onMessage,
  onError,
  autoSubscribe = true,
} = {}) => {
  const { subscribe, sendMessage, isConnected } = useWebSocket();
  const subscriptionRef = useRef(null);
  const messageHandlerRef = useRef(onMessage);
  const errorHandlerRef = useRef(onError);

  // Update handler refs when they change
  useEffect(() => {
    messageHandlerRef.current = onMessage;
  }, [onMessage]);

  useEffect(() => {
    errorHandlerRef.current = onError;
  }, [onError]);

  // Subscribe to WebSocket messages
  const subscribeToMessages = useCallback(() => {
    if (!messageType || !messageHandlerRef.current) {
      console.warn('Message type or handler not provided');
      return;
    }

    // Unsubscribe from previous subscription if exists
    if (subscriptionRef.current) {
      subscriptionRef.current();
    }

    // Subscribe to new message type
    subscriptionRef.current = subscribe(messageType, (message) => {
      try {
        messageHandlerRef.current?.(message);
      } catch (error) {
        console.error(`Error in message handler for ${messageType}:`, error);
        errorHandlerRef.current?.(error);
      }
    });

    // Return unsubscribe function
    return () => {
      if (subscriptionRef.current) {
        subscriptionRef.current();
        subscriptionRef.current = null;
      }
    };
  }, [messageType, subscribe]);

  // Auto-subscribe on mount if enabled
  useEffect(() => {
    if (autoSubscribe) {
      return subscribeToMessages();
    }
    return () => {};
  }, [autoSubscribe, subscribeToMessages]);

  // Send a message through WebSocket
  const sendWebSocketMessage = useCallback((payload) => {
    if (!isConnected) {
      console.error('Cannot send message: WebSocket not connected');
      return false;
    }

    try {
      sendMessage(messageType, payload);
      return true;
    } catch (error) {
      console.error('Error sending WebSocket message:', error);
      errorHandlerRef.current?.(error);
      return false;
    }
  }, [isConnected, messageType, sendMessage]);

  return {
    isConnected,
    subscribe: subscribeToMessages,
    sendMessage: sendWebSocketMessage,
    unsubscribe: () => {
      if (subscriptionRef.current) {
        subscriptionRef.current();
        subscriptionRef.current = null;
      }
    },
  };
};

/**
 * Hook specifically for chat message handling
 */
export const useChatWebSocket = (chatId, onNewMessage) => {
  return useWebSocketHandler({
    messageType: 'CHAT_MESSAGE',
    onMessage: (message) => {
      if (message.chatId === chatId) {
        onNewMessage?.({
          id: message.id,
          content: message.content,
          sender: message.sender,
          isOwn: message.isOwn,
          timestamp: new Date(message.timestamp)
        });
      }
    },
  });
};

/**
 * Hook specifically for notification handling
 */
export const useNotificationWebSocket = (onNotification) => {
  return useWebSocketHandler({
    messageType: 'NOTIFICATION',
    onMessage: (notification) => {
      onNotification?.({
        id: notification.id,
        type: notification.type,
        title: notification.title,
        message: notification.message,
        timestamp: new Date(notification.timestamp),
        data: notification.data
      });
    },
  });
};
