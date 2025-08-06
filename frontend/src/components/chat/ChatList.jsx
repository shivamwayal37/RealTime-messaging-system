import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  List, 
  ListItem, 
  ListItemAvatar, 
  Avatar, 
  ListItemText, 
  Typography, 
  Badge, 
  Divider, 
  TextField, 
  InputAdornment,
  IconButton,
  Box,
  CircularProgress
} from '@mui/material';
import { Search as SearchIcon, MoreVert as MoreVertIcon } from '@mui/icons-material';
import { formatDistanceToNow } from 'date-fns';
import { useAuth } from '../../contexts/AuthContext';
import { usersAPI, messagesAPI } from '../../services/api';

const ChatList = () => {
  const [chats, setChats] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const fetchChats = async () => {
      try {
        setLoading(true);
        // In a real app, you would fetch the user's chats from the API
        // For now, we'll simulate some data
        const response = await usersAPI.getAllUsers();
        
        // Filter out the current user and format chat data
        const formattedChats = response.data
          .filter(u => u.id !== user.id)
          .map(chatUser => ({
            id: chatUser.id,
            name: chatUser.name,
            username: chatUser.username,
            avatar: chatUser.profilePicture,
            lastMessage: 'Click to start chatting',
            timestamp: new Date().toISOString(),
            unreadCount: 0
          }));
        
        setChats(formattedChats);
      } catch (error) {
        console.error('Error fetching chats:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchChats();
  }, [user.id]);

  const handleSearch = (e) => {
    setSearchQuery(e.target.value);
    // In a real app, you would filter the chats based on the search query
  };

  const filteredChats = chats.filter(chat => 
    chat.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    chat.username.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ width: '100%', height: '100%', overflow: 'hidden' }}>
      <Box sx={{ p: 2, borderBottom: '1px solid #e0e0e0' }}>
        <TextField
          fullWidth
          variant="outlined"
          placeholder="Search or start new chat"
          size="small"
          value={searchQuery}
          onChange={handleSearch}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon color="action" />
              </InputAdornment>
            ),
            sx: {
              borderRadius: 2,
              bgcolor: 'background.paper',
            }
          }}
        />
      </Box>
      
      <List sx={{ width: '100%', overflowY: 'auto', height: 'calc(100% - 72px)' }}>
        {filteredChats.length > 0 ? (
          filteredChats.map((chat, index) => (
            <Box key={chat.id}>
              <ListItem 
                alignItems="flex-start"
                sx={{
                  cursor: 'pointer',
                  '&:hover': {
                    bgcolor: 'action.hover',
                  },
                }}
                onClick={() => navigate(`/chat/${chat.id}`)}
                secondaryAction={
                  <IconButton edge="end" size="small">
                    <MoreVertIcon />
                  </IconButton>
                }
              >
                <ListItemAvatar>
                  <Badge 
                    overlap="circular"
                    anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                    variant="dot"
                    color="success"
                  >
                    <Avatar 
                      alt={chat.name} 
                      src={chat.avatar} 
                      sx={{ width: 56, height: 56, mr: 2 }}
                    />
                  </Badge>
                </ListItemAvatar>
                <ListItemText
                  primary={
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Typography 
                        variant="subtitle1" 
                        sx={{ 
                          fontWeight: 'medium',
                          maxWidth: '180px',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis'
                        }}
                      >
                        {chat.name}
                      </Typography>
                      <Typography 
                        variant="caption" 
                        color="text.secondary"
                        sx={{ 
                          fontSize: '0.7rem',
                          whiteSpace: 'nowrap',
                          ml: 1
                        }}
                      >
                        {formatDistanceToNow(new Date(chat.timestamp), { addSuffix: true })}
                      </Typography>
                    </Box>
                  }
                  secondary={
                    <Box 
                      sx={{ 
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        mt: 0.5
                      }}
                    >
                      <Typography
                        component="span"
                        variant="body2"
                        color="text.secondary"
                        sx={{
                          display: 'inline-block',
                          maxWidth: '200px',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis'
                        }}
                      >
                        {chat.lastMessage}
                      </Typography>
                      {chat.unreadCount > 0 && (
                        <Badge 
                          badgeContent={chat.unreadCount} 
                          color="primary" 
                          sx={{ 
                            '& .MuiBadge-badge': { 
                              fontSize: '0.6rem',
                              height: '18px',
                              minWidth: '18px',
                              borderRadius: '50%',
                            }
                          }}
                        />
                      )}
                    </Box>
                  }
                />
              </ListItem>
              {index < filteredChats.length - 1 && <Divider variant="inset" component="li" />}
            </Box>
          ))
        ) : (
          <Box sx={{ 
            display: 'flex', 
            flexDirection: 'column', 
            alignItems: 'center', 
            justifyContent: 'center', 
            height: '60vh',
            textAlign: 'center',
            p: 3
          }}>
            <Typography variant="h6" color="text.secondary" gutterBottom>
              No chats found
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {searchQuery 
                ? 'Try a different search term'
                : 'Start a new conversation by searching for a user'}
            </Typography>
          </Box>
        )}
      </List>
    </Box>
  );
};

export default ChatList;
