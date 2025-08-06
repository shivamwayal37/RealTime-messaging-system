import axios from 'axios';

const API_URL = 'http://localhost:8080/api';

// Create axios instance
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true, // Important for cookies and sessions
});

// Request interceptor to add auth token to requests
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Handle unauthorized errors (e.g., token expired)
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  login: (email, password) => api.post('/auth/signin', { email, password }),
  register: (userData) => api.post('/auth/signup', userData),
  verify: () => api.get('/auth/verify'),
  refreshToken: () => api.post('/auth/refresh-token'),
  logout: () => api.post('/auth/logout'),
};

// Users API
export const usersAPI = {
  // User management
  getCurrentUser: () => api.get('/users/me'),
  updateProfile: (userData) => api.put('/users/me', userData),
  updatePassword: (currentPassword, newPassword) => 
    api.put('/users/me/password', { currentPassword, newPassword }),
  uploadAvatar: (formData) => 
    api.post('/users/me/avatar', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    }),
  deleteAccount: () => api.delete('/users/me'),
  
  // User discovery
  getAllUsers: (page = 0, size = 20) => 
    api.get('/users', { params: { page, size } }),
  searchUsers: (query, page = 0, size = 10) => 
    api.get('/users/search', { params: { query, page, size } }),
  getUserProfile: (userId) => api.get(`/users/${userId}`),
  
  // Contacts and relationships
  getContacts: () => api.get('/users/me/contacts'),
  addContact: (userId) => api.post(`/users/me/contacts/${userId}`),
  removeContact: (userId) => api.delete(`/users/me/contacts/${userId}`),
  blockUser: (userId) => api.post(`/users/me/blocked/${userId}`),
  unblockUser: (userId) => api.delete(`/users/me/blocked/${userId}`),
};

// Chats API
export const chatsAPI = {
  // Chat management
  getChats: (page = 0, size = 20) => 
    api.get('/chats', { params: { page, size } }),
  getChat: (chatId) => api.get(`/chats/${chatId}`),
  createChat: (participantIds) => 
    api.post('/chats', { participantIds }),
  updateChat: (chatId, updates) => 
    api.put(`/chats/${chatId}`, updates),
  deleteChat: (chatId) => api.delete(`/chats/${chatId}`),
  
  // Chat participants
  addParticipants: (chatId, userIds) => 
    api.post(`/chats/${chatId}/participants`, { userIds }),
  removeParticipant: (chatId, userId) => 
    api.delete(`/chats/${chatId}/participants/${userId}`),
  
  // Chat messages
  getMessages: (chatId, page = 0, size = 50) => 
    api.get(`/chats/${chatId}/messages`, { params: { page, size } }),
  
  // Typing indicators
  sendTyping: (chatId) => 
    api.post(`/chats/${chatId}/typing`),
  
  // Message status
  markAsRead: (messageId) => 
    api.put(`/messages/${messageId}/read`),
  markAsDelivered: (messageId) => 
    api.put(`/messages/${messageId}/delivered`),
};

// Messages API
export const messagesAPI = {
  // Message management
  sendMessage: (message) => api.post('/messages', message),
  getMessage: (messageId) => api.get(`/messages/${messageId}`),
  updateMessage: (messageId, updates) => 
    api.put(`/messages/${messageId}`, updates),
  deleteMessage: (messageId) => api.delete(`/messages/${messageId}`),
  
  // Message reactions
  addReaction: (messageId, emoji) => 
    api.post(`/messages/${messageId}/reactions`, { emoji }),
  removeReaction: (messageId, emoji) => 
    api.delete(`/messages/${messageId}/reactions/${encodeURIComponent(emoji)}`),
  
  // Message status
  markAsRead: (messageId) => api.put(`/messages/${messageId}/read`),
  markAsDelivered: (messageId) => api.put(`/messages/${messageId}/delivered`),
  
  // Message history
  getChatHistory: (chatId, before = null, limit = 50) => 
    api.get(`/messages/chat/${chatId}`, { 
      params: { 
        before,
        limit,
      } 
    }),
  
  // Direct messages
  getDirectMessages: (userId, before = null, limit = 50) => 
    api.get(`/messages/direct/${userId}`, { 
      params: { 
        before,
        limit,
      } 
    }),
};

// Notifications API
export const notificationsAPI = {
  getNotifications: (unreadOnly = false) => 
    api.get('/notifications', { params: { unreadOnly } }),
  markAsRead: (notificationId) => 
    api.put(`/notifications/${notificationId}/read`),
  markAllAsRead: () => 
    api.put('/notifications/read-all'),
  deleteNotification: (notificationId) => 
    api.delete(`/notifications/${notificationId}`),
};

// WebSocket configuration
export const WS_URL = 'ws://localhost:8080/ws';

// WebSocket configuration with JWT token
export const getWebSocketUrl = () => {
  const token = localStorage.getItem('token');
  return `ws://localhost:8080/ws?token=${token}`;
};

export default api;
