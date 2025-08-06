import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { 
  Box, 
  Avatar, 
  Typography, 
  TextField, 
  IconButton, 
  Paper, 
  Divider, 
  List, 
  ListItem, 
  ListItemAvatar, 
  ListItemText, 
  ListItemSecondaryAction,
  CircularProgress,
  Badge,
  Tooltip,
  useTheme,
  useMediaQuery
} from '@mui/material';
import { 
  Send as SendIcon, 
  AttachFile as AttachFileIcon,
  EmojiEmotions as EmojiEmotionsIcon,
  MoreVert as MoreVertIcon,
  DoneAll as DoneAllIcon,
  Done as DoneIcon,
  Schedule as ScheduleIcon
} from '@mui/icons-material';
import { formatDistanceToNow } from 'date-fns';
import { useWebSocket } from '../../contexts/WebSocketContext';
import { useAuth } from '../../contexts/AuthContext';
import { messagesAPI } from '../../services/api';

const ChatWindow = () => {
  const { chatId } = useParams();
  const { user } = useAuth();
  const { subscribe, sendMessage, isConnected } = useWebSocket();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [typing, setTyping] = useState(false);
  const [typingTimeout, setTypingTimeout] = useState(null);
  const [selectedMessage, setSelectedMessage] = useState(null);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  // Fetch chat history when chatId changes
  useEffect(() => {
    const fetchMessages = async () => {
      if (!chatId) return;
      
      try {
        setLoading(true);
        const response = await messagesAPI.getChatHistory(chatId);
        setMessages(response.data);
      } catch (error) {
        console.error('Error fetching messages:', error);
      } finally {
        setLoading(false);
        scrollToBottom();
      }
    };

    fetchMessages();
  }, [chatId]);

  // Subscribe to WebSocket messages
  useEffect(() => {
    if (!isConnected || !chatId) return;

    // Subscribe to private messages
    const subscription = subscribe(
      `/user/queue/private/${chatId}`,
      (message) => {
        setMessages(prev => [...prev, message]);
        // Mark as delivered
        if (message.senderId !== user.id) {
          markAsDelivered(message.id);
        }
        scrollToBottom();
      }
    );

    // Subscribe to typing indicators
    const typingSubscription = subscribe(
      `/topic/${chatId}/typing`,
      (typingMessage) => {
        setTyping(true);
        
        // Clear previous timeout
        if (typingTimeout) {
          clearTimeout(typingTimeout);
        }
        
        // Set timeout to hide typing indicator after 3 seconds
        const timeout = setTimeout(() => {
          setTyping(false);
        }, 3000);
        
        setTypingTimeout(timeout);
      }
    );

    return () => {
      if (subscription) subscription.unsubscribe();
      if (typingSubscription) typingSubscription.unsubscribe();
      if (typingTimeout) clearTimeout(typingTimeout);
    };
  }, [isConnected, chatId, subscribe, user.id, typingTimeout]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    
    if (!newMessage.trim() || !chatId) return;
    
    const message = {
      content: newMessage,
      receiverId: chatId,
      timestamp: new Date().toISOString(),
      status: 'sent'
    };
    
    try {
      // Optimistic UI update
      const tempId = Date.now().toString();
      setMessages(prev => [...prev, { ...message, id: tempId, senderId: user.id, status: 'sending' }]);
      setNewMessage('');
      
      // Send message via WebSocket
      sendMessage(
        '/app/chat.sendMessage',
        message
      );
      
      scrollToBottom();
    } catch (error) {
      console.error('Error sending message:', error);
      // Update message status to failed
      setMessages(prev => prev.map(msg => 
        msg.id === tempId ? { ...msg, status: 'failed' } : msg
      ));
    }
  };

  const handleTyping = () => {
    if (!isConnected || !chatId) return;
    
    // Send typing indicator
    sendMessage(
      `/app/chat/${chatId}/typing`,
      user.username
    );
  };

  const markAsDelivered = async (messageId) => {
    try {
      await messagesAPI.markAsRead(messageId);
      setMessages(prev => prev.map(msg => 
        msg.id === messageId ? { ...msg, status: 'delivered' } : msg
      ));
    } catch (error) {
      console.error('Error marking message as delivered:', error);
    }
  };

  const getMessageStatusIcon = (status, isOwn) => {
    if (!isOwn) return null;
    
    switch (status) {
      case 'sending':
        return <ScheduleIcon color="disabled" fontSize="small" />;
      case 'sent':
        return <DoneIcon color="disabled" fontSize="small" />;
      case 'delivered':
        return <DoneAllIcon color="disabled" fontSize="small" />;
      case 'read':
        return <DoneAllIcon color="primary" fontSize="small" />;
      case 'failed':
        return <Typography variant="caption" color="error">Failed</Typography>;
      default:
        return null;
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage(e);
    }
  };

  if (loading) {
    return (
      <Box sx={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        height: '100%' 
      }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ 
      display: 'flex', 
      flexDirection: 'column', 
      height: '100%',
      bgcolor: theme.palette.background.default,
    }}>
      {/* Chat Header */}
      <Paper 
        elevation={0} 
        square 
        sx={{ 
          p: 2, 
          display: 'flex', 
          alignItems: 'center',
          borderBottom: `1px solid ${theme.palette.divider}`,
        }}
      >
        <Badge
          overlap="circular"
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
          variant="dot"
          color="success"
        >
          <Avatar 
            alt="User" 
            src="" 
            sx={{ width: 40, height: 40, mr: 2 }}
          />
        </Badge>
        <Box sx={{ flexGrow: 1 }}>
          <Typography variant="subtitle1" fontWeight="medium">
            {chatId}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {typing ? 'typing...' : 'online'}
          </Typography>
        </Box>
        <IconButton>
          <MoreVertIcon />
        </IconButton>
      </Paper>
      
      {/* Messages */}
      <Box 
        sx={{ 
          flexGrow: 1, 
          overflowY: 'auto', 
          p: 2,
          bgcolor: theme.palette.grey[50],
          backgroundImage: 'url("data:image/svg+xml,%3Csvg width=\'100\' height=\'100\' viewBox=\'0 0 100 100\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cpath d=\'M11 18c3.866 0 7-3.134 7-7s-3.134-7-7-7-7 3.134-7 7 3.134 7 7 7zm48 25c3.866 0 7-3.134 7-7s-3.134-7-7-7-7 3.134-7 7 3.134 7 7 7zm-43-7c1.657 0 3-1.343 3-3s-1.343-3-3-3-3 1.343-3 3 1.343 3 3 3zm63 31c1.657 0 3-1.343 3-3s-1.343-3-3-3-3 1.343-3 3 1.343 3 3 3zM34 90c1.657 0 3-1.343 3-3s-1.343-3-3-3-3 1.343-3 3 1.343 3 3 3zm56-76c1.657 0 3-1.343 3-3s-1.343-3-3-3-3 1.343-3 3 1.343 3 3 3zM12 86c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm28-65c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm23-11c2.76 0 5-2.24 5-5s-2.24-5-5-5-5 2.24-5 5 2.24 5 5 5zm-6 60c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm29-22c2.76 0 5-2.24 5-5s-2.24-5-5-5-5 2.24-5 5 2.24 5 5 5zM32 63c2.76 0 5-2.24 5-5s-2.24-5-5-5-5 2.24-5 5 2.24 5 5 5zm57-13c2.76 0 5-2.24 5-5s-2.24-5-5-5-5 2.24-5 5 2.24 5 5 5zm-9-21c1.105 0 2-.895 2-2s-.895-2-2-2-2 .895-2 2 .895 2 2 2zM60 91c1.105 0 2-.895 2-2s-.895-2-2-2-2 .895-2 2 .895 2 2 2zM35 41c1.105 0 2-.895 2-2s-.895-2-2-2-2 .895-2 2 .895 2 2 2zM12 60c1.105 0 2-.895 2-2s-.895-2-2-2-2 .895-2 2 .895 2 2 2z\' fill=\'%239C92AC\' fill-opacity=\'0.05\' fill-rule=\'evenodd\'/%3E%3C/svg%3E")',
        }}
      >
        <List sx={{ width: '100%' }}>
          {messages.map((message) => {
            const isOwn = message.senderId === user.id;
            
            return (
              <Box
                key={message.id}
                sx={{
                  display: 'flex',
                  justifyContent: isOwn ? 'flex-end' : 'flex-start',
                  mb: 2,
                  width: '100%',
                }}
              >
                <Box
                  sx={{
                    display: 'flex',
                    flexDirection: isOwn ? 'row-reverse' : 'row',
                    maxWidth: '80%',
                  }}
                >
                  {!isOwn && (
                    <Tooltip title={message.senderName || 'User'}>
                      <Avatar 
                        alt={message.senderName}
                        src={message.senderAvatar}
                        sx={{ 
                          width: 32, 
                          height: 32, 
                          mr: 1,
                          alignSelf: 'flex-end',
                          mb: 'auto',
                        }}
                      />
                    </Tooltip>
                  )}
                  
                  <Tooltip 
                    title={new Date(message.timestamp).toLocaleString()}
                    placement={isOwn ? 'left' : 'right'}
                  >
                    <Box
                      sx={{
                        p: 1.5,
                        borderRadius: 2,
                        bgcolor: isOwn 
                          ? theme.palette.primary.main 
                          : theme.palette.grey[200],
                        color: isOwn ? 'white' : 'text.primary',
                        position: 'relative',
                        wordBreak: 'break-word',
                        maxWidth: '100%',
                        ...(isOwn
                          ? {
                              borderTopRightRadius: 4,
                            }
                          : {
                              borderTopLeftRadius: 4,
                            }),
                      }}
                    >
                      <Typography variant="body1">
                        {message.content}
                      </Typography>
                      <Box
                        sx={{
                          display: 'flex',
                          justifyContent: 'flex-end',
                          alignItems: 'center',
                          mt: 0.5,
                        }}
                      >
                        <Typography 
                          variant="caption" 
                          sx={{ 
                            fontSize: '0.7rem',
                            color: isOwn ? 'rgba(255, 255, 255, 0.7)' : 'text.secondary',
                            mr: 0.5,
                          }}
                        >
                          {formatDistanceToNow(new Date(message.timestamp), { addSuffix: true })}
                        </Typography>
                        {getMessageStatusIcon(message.status, isOwn)}
                      </Box>
                    </Box>
                  </Tooltip>
                </Box>
              </Box>
            );
          })}
          <div ref={messagesEndRef} />
        </List>
      </Box>
      
      {/* Message Input */}
      <Box 
        component="form" 
        onSubmit={handleSendMessage}
        sx={{ 
          p: 2, 
          borderTop: `1px solid ${theme.palette.divider}`,
          bgcolor: 'background.paper',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          <IconButton color="primary">
            <AttachFileIcon />
          </IconButton>
          <TextField
            fullWidth
            variant="outlined"
            placeholder="Type a message..."
            size="small"
            multiline
            maxRows={4}
            value={newMessage}
            onChange={(e) => {
              setNewMessage(e.target.value);
              handleTyping();
            }}
            onKeyDown={handleKeyDown}
            inputRef={inputRef}
            sx={{
              '& .MuiOutlinedInput-root': {
                borderRadius: 4,
                bgcolor: theme.palette.grey[100],
                '&:hover': {
                  bgcolor: theme.palette.grey[200],
                },
                '&.Mui-focused': {
                  bgcolor: 'background.paper',
                },
              },
              mx: 1,
            }}
          />
          <IconButton color="primary" sx={{ mr: 1 }}>
            <EmojiEmotionsIcon />
          </IconButton>
          <IconButton 
            type="submit" 
            color="primary" 
            disabled={!newMessage.trim()}
            sx={{
              bgcolor: 'primary.main',
              color: 'primary.contrastText',
              '&:hover': {
                bgcolor: 'primary.dark',
              },
            }}
          >
            <SendIcon />
          </IconButton>
        </Box>
      </Box>
    </Box>
  );
};

export default ChatWindow;
