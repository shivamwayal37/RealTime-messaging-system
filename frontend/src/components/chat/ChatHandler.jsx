import { useState, useEffect, useCallback } from 'react';
import { useWebSocket } from '../../contexts/WebSocketContext';
import { Button } from '../ui/button';
import { Input } from '../ui/input';

/**
 * Component that demonstrates sending and receiving chat messages via WebSocket
 */
const ChatHandler = ({ chatId }) => {
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState([]);
  const { subscribe, sendMessage, isConnected } = useWebSocket();

  // Handle incoming messages
  useEffect(() => {
    if (!chatId) return;

    const unsubscribe = subscribe('NEW_MESSAGE', (incomingMessage) => {
      if (incomingMessage.chatId === chatId) {
        setMessages(prev => [...prev, {
          id: incomingMessage.id,
          content: incomingMessage.content,
          sender: incomingMessage.sender,
          timestamp: new Date(incomingMessage.timestamp)
        }]);
      }
    });

    // Clean up subscription when component unmounts or chatId changes
    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, [chatId, subscribe]);

  // Handle sending a new message
  const handleSendMessage = useCallback(() => {
    if (!message.trim() || !isConnected) return;

    const newMessage = {
      type: 'SEND_MESSAGE',
      payload: {
        chatId,
        content: message.trim(),
        timestamp: new Date().toISOString()
      }
    };

    sendMessage('SEND_MESSAGE', newMessage.payload);
    setMessage('');
  }, [message, chatId, sendMessage, isConnected]);

  // Handle pressing Enter to send message
  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Messages container */}
      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        {messages.length === 0 ? (
          <div className="text-center text-gray-500 mt-8">
            {isConnected ? 'No messages yet. Send a message to start chatting!' : 'Connecting to chat...'}
          </div>
        ) : (
          messages.map((msg) => (
            <div key={msg.id} className={`flex ${msg.isOwn ? 'justify-end' : 'justify-start'}`}>
              <div 
                className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                  msg.isOwn 
                    ? 'bg-blue-500 text-white rounded-br-none' 
                    : 'bg-gray-100 dark:bg-gray-700 rounded-bl-none'
                }`}
              >
                <p className="text-sm">{msg.content}</p>
                <div className="text-xs opacity-70 mt-1">
                  {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Message input */}
      <div className="border-t p-4 bg-white dark:bg-gray-800">
        <div className="flex space-x-2">
          <Input
            type="text"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type a message..."
            className="flex-1"
            disabled={!isConnected}
          />
          <Button 
            onClick={handleSendMessage}
            disabled={!message.trim() || !isConnected}
          >
            Send
          </Button>
        </div>
        {!isConnected && (
          <div className="text-xs text-red-500 mt-1">
            Disconnected. Trying to reconnect...
          </div>
        )}
      </div>
    </div>
  );
};

export default ChatHandler;
