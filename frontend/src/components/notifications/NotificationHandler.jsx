import { useState, useEffect } from 'react';
import { useWebSocket } from '../../contexts/WebSocketContext';
import { useToast } from '../../ui/use-toast.jsx';

/**
 * Component that handles and displays real-time notifications via WebSocket
 */
const NotificationHandler = () => {
  const [notifications, setNotifications] = useState([]);
  const { toast } = useToast();
  const { subscribe } = useWebSocket();

  // Handle different types of notifications
  useEffect(() => {
    // Handle new message notifications
    const unsubscribeMessage = subscribe('NEW_MESSAGE_NOTIFICATION', (notification) => {
      if (notification.type === 'MESSAGE') {
        const newNotification = {
          id: Date.now(),
          type: 'message',
          title: 'New Message',
          message: `${notification.sender} sent you a message`,
          timestamp: new Date(),
          data: notification
        };
        
        setNotifications(prev => [newNotification, ...prev].slice(0, 50));
        
        // Show toast notification
        toast({
          title: newNotification.title,
          description: newNotification.message,
          duration: 5000,
        });
      }
    });

    // Handle friend request notifications
    const unsubscribeFriendRequest = subscribe('FRIEND_REQUEST', (request) => {
      const newNotification = {
        id: `friend-request-${request.id}`,
        type: 'friend_request',
        title: 'New Friend Request',
        message: `${request.senderName} sent you a friend request`,
        timestamp: new Date(),
        data: request
      };
      
      setNotifications(prev => [newNotification, ...prev].slice(0, 50));
      
      // Show toast notification
      toast({
        title: newNotification.title,
        description: newNotification.message,
        duration: 5000,
      });
    });

    // Clean up subscriptions
    return () => {
      if (unsubscribeMessage) unsubscribeMessage();
      if (unsubscribeFriendRequest) unsubscribeFriendRequest();
    };
  }, [subscribe, toast]);

  // Render notifications count in the UI if needed
  return null;
};

export default NotificationHandler;
