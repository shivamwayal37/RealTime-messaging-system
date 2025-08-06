import { useEffect } from 'react';
import { useWebSocket } from '../../contexts/WebSocketContext';
import { Badge } from '../ui/Badge';

/**
 * Component that displays the WebSocket connection status and handles reconnection
 */
const WebSocketStatus = () => {
  const { isConnected, addConnectionListener, addErrorListener } = useWebSocket();

  // Subscribe to connection changes
  useEffect(() => {
    const handleConnectionChange = (connected) => {
      const status = connected ? 'connected' : 'disconnected';
      console.log(`WebSocket ${status}`);
    };

    const handleError = (error) => {
      console.error('WebSocket error:', error);
    };

    // Add listeners
    const removeConnectionListener = addConnectionListener(handleConnectionChange);
    const removeErrorListener = addErrorListener(handleError);

    // Clean up
    return () => {
      removeConnectionListener();
      removeErrorListener();
    };
  }, [addConnectionListener, addErrorListener]);

  return (
    <div className="fixed bottom-4 right-4 z-50">
      <Badge 
        variant={isConnected ? 'success' : 'destructive'}
        className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium"
      >
        <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-white' : 'bg-white/80'}`} />
        {isConnected ? 'Connected' : 'Disconnected'}
      </Badge>
    </div>
  );
};

export default WebSocketStatus;
