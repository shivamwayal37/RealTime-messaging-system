import { jwtDecode } from 'jwt-decode';
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../config/axios';
import { webSocketService } from '../services/websocket';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('token') || null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [csrfToken, setCsrfToken] = useState(null);
  const navigate = useNavigate();

  // Initialize axios interceptors
  useEffect(() => {
    const requestInterceptor = api.interceptors.request.use(
      config => {
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        if (csrfToken && ['post', 'put', 'patch', 'delete'].includes(config.method.toLowerCase())) {
          config.headers['X-XSRF-TOKEN'] = csrfToken;
        }
        return config;
      },
      error => Promise.reject(error)
    );

    const responseInterceptor = api.interceptors.response.use(
      response => response,
      async error => {
        if (error.response?.status === 403 && !error.config._retry) {
          error.config._retry = true;
          try {
            await fetchCsrfToken();
            return api(error.config);
          } catch (e) {
            return Promise.reject(error);
          }
        }
        return Promise.reject(error);
      }
    );

    return () => {
      api.interceptors.request.eject(requestInterceptor);
      api.interceptors.response.eject(responseInterceptor);
    };
  }, [token, csrfToken]);

  // Verify token on mount and when token changes
  useEffect(() => {
    const verifyToken = async () => {
      try {
        if (token) {
          const decoded = jwtDecode(token);
          setUser(decoded);
          await api.get('/api/auth/verify');
          // Connect WebSocket after verification
          webSocketService.connect(token);
        }
      } catch (error) {
        console.error('Token verification failed:', error);
        logout();
      }
    };

    verifyToken();
  }, [token]);

  // Fetch CSRF token on mount
  useEffect(() => {
    fetchCsrfToken();
  }, [fetchCsrfToken]);

  const fetchCsrfToken = useCallback(async () => {
    try {
      console.log('Fetching CSRF token...');
      const response = await fetch('http://localhost:8080/api/auth/csrf-token', {
        method: 'GET',
        credentials: 'include', // Important for cookies
        headers: {
          'Accept': 'application/json',
          'Cache-Control': 'no-cache',
          'Pragma': 'no-cache'
        }
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      console.log('CSRF token response:', data);
      
      // The token might be in different places in the response
      const token = data.token || data.data?.token || data.data?.data?.token;
      
      if (!token) {
        throw new Error('No token found in CSRF response');
      }
      
      console.log('CSRF token received');
      setCsrfToken(token);
      
      // Also set the token in localStorage as a fallback
      localStorage.setItem('xsrf-token', token);
      
      return token;
      
    } catch (error) {
      console.error('Failed to fetch CSRF token:', {
        message: error.message,
        error: error
      });
      
      // If we have a CSRF token in localStorage, try to use it
      const storedToken = localStorage.getItem('xsrf-token');
      if (storedToken) {
        console.log('Using stored CSRF token from localStorage');
        setCsrfToken(storedToken);
        return storedToken;
      }
      
      // Last resort: check cookies directly
      const cookies = document.cookie.split(';');
      const xsrfCookie = cookies.find(c => c.trim().startsWith('XSRF-TOKEN='));
      
      if (xsrfCookie) {
        const token = decodeURIComponent(xsrfCookie.split('=')[1]);
        console.log('Using CSRF token from cookie');
        setCsrfToken(token);
        localStorage.setItem('xsrf-token', token);
        return token;
      }
      
      throw new Error('Failed to get CSRF token. Please refresh the page and try again.');
    }
  }, []);

  const login = async (email, password) => {
    try {
      setLoading(true);
      setError(null);
      
      // Ensure we have a CSRF token
      if (!csrfToken) {
        await fetchCsrfToken();
      }

      const response = await api.post('/api/auth/signin', { 
        usernameOrEmail: email, 
        password 
      }, {
        withCredentials: true
      });
      
      if (!response.data.token) {
        throw new Error('No token received in response');
      }
      
      const { token } = response.data;
      localStorage.setItem('token', token);
      setToken(token);
      
      return { success: true };
    } catch (error) {
      console.error('Login failed:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Login failed';
      setError(errorMessage);
      
      // If it's a CSRF error, try to refresh token
      if (error.response?.status === 403) {
        try {
          await fetchCsrfToken();
          return login(email, password); // Retry with new CSRF token
        } catch (retryError) {
          console.error('Retry after CSRF token refresh failed:', retryError);
        }
      }
      
      return { 
        success: false, 
        error: errorMessage
      };
    } finally {
      setLoading(false);
    }
  };

  const register = async (userData) => {
    try {
      setLoading(true);
      setError(null);
      
      // Always get a fresh CSRF token before registration
      const freshCsrfToken = await fetchCsrfToken();
      
      // Log the registration attempt
      console.log('Attempting registration with data:', {
        ...userData,
        password: '***' // Don't log the actual password
      });

      const response = await api.post('/api/auth/signup', userData, {
        headers: {
          'X-XSRF-TOKEN': freshCsrfToken,
          'Content-Type': 'application/json'
        },
        withCredentials: true
      });
      
      if (response.data.token) {
        const { token, user } = response.data;
        localStorage.setItem('token', token);
        setToken(token);
        
        const userObj = {
          id: user.id,
          name: user.name,
          username: user.username,
          email: user.email,
          roles: user.roles || ['ROLE_USER']
        };
        
        setUser(userObj);
        webSocketService.connect(token);
        
        console.log('Registration successful for user:', userObj.email);
        return { 
          success: true, 
          user: userObj,
          token: token 
        };
      }
      
      const errorMsg = response.data?.message || 'Registration failed: No token received';
      console.error('Registration failed - No token in response:', response.data);
      throw new Error(errorMsg);
      
    } catch (error) {
      console.error('Registration failed:', error);
      
      // Extract detailed error message
      let errorMessage = 'Registration failed';
      if (error.response) {
        // Server responded with an error status code
        errorMessage = error.response.data?.message || 
                      error.response.data?.error || 
                      `Server error: ${error.response.status}`;
        
        // Log additional error details for debugging
        console.error('Error details:', {
          status: error.response.status,
          data: error.response.data,
          headers: error.response.headers
        });
      } else if (error.request) {
        // Request was made but no response received
        errorMessage = 'No response from server. Please check your connection.';
        console.error('No response received:', error.request);
      } else {
        // Something happened in setting up the request
        errorMessage = error.message || 'Error setting up registration request';
      }
      
      setError(errorMessage);
      throw new Error(errorMessage);
      
    } finally {
      setLoading(false);
    }
  };

  const logout = useCallback(() => {
    webSocketService.disconnect();
    localStorage.removeItem('token');
    setUser(null);
    setToken(null);
    navigate('/login');
  }, [navigate]);

  const value = {
    user,
    token,
    loading,
    error,
    csrfToken,
    register,
    login,
    logout,
    isAuthenticated: !!token,
    webSocketService,
    refreshCsrfToken: fetchCsrfToken
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};