import axios from 'axios';

// Base configuration - Note: The /api prefix is already included in the server.servlet.context-path
const API_BASE_URL = 'http://localhost:8080';

/**
 * Retrieves the authentication token from localStorage
 * @returns {string|null} The authentication token or null if not found
 */
const getAuthToken = () => {
  return localStorage.getItem('token');
};

/**
 * Gets the CSRF token from cookies
 * @returns {string|null} The CSRF token or null if not found
 */
const getCsrfTokenFromCookies = () => {
  const cookies = document.cookie.split(';');
  const xsrfCookie = cookies.find(c => c.trim().startsWith('XSRF-TOKEN='));
  return xsrfCookie ? decodeURIComponent(xsrfCookie.split('=')[1]) : null;
};

// Create axios instance with base configuration
const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true, // Important for cookies, authentication
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    'X-Requested-With': 'XMLHttpRequest'
  },
  timeout: 10000 // 10 seconds timeout
});

// Track CSRF token state
let isFetchingCsrfToken = false;
let csrfTokenPromise = null;
let csrfToken = getCsrfTokenFromCookies() || localStorage.getItem('xsrf-token') || '';

/**
 * Fetches a new CSRF token from the server
 * @returns {Promise<string>} A promise that resolves to the CSRF token
 */
async function fetchCsrfToken() {
  // If already fetching, return the existing promise
  if (isFetchingCsrfToken) {
    console.log('CSRF token fetch already in progress, waiting...');
    return csrfTokenPromise;
  }

  isFetchingCsrfToken = true;
  console.log('Initiating new CSRF token fetch...');
  
  csrfTokenPromise = new Promise(async (resolve, reject) => {
    try {
      // First check if we have a token in cookies
      const cookieToken = getCsrfTokenFromCookies();
      if (cookieToken) {
        console.log('Using CSRF token from cookies');
        csrfToken = cookieToken;
        resolve(cookieToken);
        return;
      }

      // If not in cookies, fetch a new one from the server
      console.log('Fetching new CSRF token from server...');
      
      const response = await axios.get(`${API_BASE_URL}/auth/csrf-token`, {
        withCredentials: true,
        headers: {
          'Cache-Control': 'no-cache',
          'Pragma': 'no-cache',
          'X-Requested-With': 'XMLHttpRequest'
        }
      });
      
      const { token, xsrfToken } = response.data || {};
      const newToken = token || xsrfToken;
      
      if (!newToken) {
        throw new Error('No CSRF token found in response');
      }
      
      console.log('New CSRF token received from server');
      csrfToken = newToken;
      
      // Store in localStorage as fallback
      localStorage.setItem('xsrf-token', newToken);
      
      resolve(newToken);
      
    } catch (error) {
      console.error('Error fetching CSRF token:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status
      });
      
      // If we have a token in localStorage, use it as fallback
      const storedToken = localStorage.getItem('xsrf-token');
      if (storedToken) {
        console.warn('Using stored CSRF token as fallback');
        csrfToken = storedToken;
        resolve(storedToken);
        return;
      }
      
      reject(error);
      
    } finally {
      isFetchingCsrfToken = false;
      csrfTokenPromise = null;
    }
  });
  
  return csrfTokenPromise;
}

// Response interceptor to handle CSRF token updates and authentication errors
api.interceptors.response.use(
  (response) => {
    // Check for new CSRF token in response headers or data
    const newToken = response.headers['x-csrf-token'] || 
                    response.headers['xsrf-token'] ||
                    (response.data && (response.data.csrfToken || response.data.xsrfToken));
    
    if (newToken) {
      console.log('Updating CSRF token from response');
      csrfToken = newToken;
      // Also store in localStorage as fallback
      localStorage.setItem('xsrf-token', newToken);
    }
    
    return response;
  },
  async (error) => {
    const originalRequest = error.config;
    
    // If this is a retry request, don't try again
    if (originalRequest?._retry) {
      return Promise.reject(error);
    }
    
    // Log the error for debugging
    console.error('Response error:', {
      url: originalRequest?.url,
      method: originalRequest?.method,
      status: error.response?.status,
      message: error.message,
      response: error.response?.data
    });
    
    // Handle CSRF token errors (403)
    if (error.response?.status === 403) {
      console.log('CSRF token validation failed, attempting to refresh...');
      
      try {
        // Mark this request as retried
        originalRequest._retry = true;
        
        // Get a new CSRF token
        const newToken = await fetchCsrfToken();
        
        if (newToken) {
          console.log('Retrying request with new CSRF token');
          
          // Update the headers with the new token
          originalRequest.headers['X-XSRF-TOKEN'] = newToken;
          
          // Also set the X-XSRF-TOKEN header for compatibility
          originalRequest.headers['XSRF-TOKEN'] = newToken;
          
          // Retry the original request
          return api(originalRequest);
        }
      } catch (tokenError) {
        console.error('Failed to refresh CSRF token:', tokenError);
        // If we can't get a new token, redirect to login
        window.location.href = '/login';
      }
    }
    
    // Handle unauthorized errors (401)
    if (error.response?.status === 401) {
      console.log('Unauthorized, redirecting to login...');
      // Clear any existing auth state
      localStorage.removeItem('token');
      // Redirect to login page
      window.location.href = '/login';
    }
    
    // For all other errors, just reject with the error
    return Promise.reject(error);
  }
);

// Request interceptor to add auth token and CSRF token
api.interceptors.request.use(
  async (config) => {
    // Skip for CSRF token endpoint to avoid infinite loop
    if (config.url.includes('/auth/csrf-token')) {
      return config;
    }

    // Add auth token if available
    const token = getAuthToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // For all requests, try to get CSRF token from cookies first
    const cookieToken = getCsrfTokenFromCookies();
    if (cookieToken) {
      csrfToken = cookieToken;
    }

    // For mutating requests, ensure we have a CSRF token
    const isMutating = ['post', 'put', 'patch', 'delete'].includes(config.method.toLowerCase());
    if (isMutating) {
      try {
        // If we don't have a token, try to get one
        if (!csrfToken) {
          console.log('No CSRF token available, fetching...');
          csrfToken = await fetchCsrfToken();
        }
        
        // Add CSRF token to headers
        if (csrfToken) {
          config.headers['X-XSRF-TOKEN'] = csrfToken;
          console.log('Added CSRF token to request headers');
        } else {
          console.warn('No CSRF token available for request');
        }
        
      } catch (error) {
        console.error('Failed to get CSRF token:', error);
        // Continue without CSRF token if we can't get one
        // The server will reject the request if CSRF is required
      }
    }

    return config;
  },
  (error) => {
    console.error('Request interceptor error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor to handle CSRF token errors and authentication
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const { response } = error;
    const status = response?.status;
    const data = response?.data;

    console.error('API Error:', {
      status,
      message: data?.message || error.message,
      url: originalRequest?.url,
    });
    
    // Handle 401 Unauthorized
    if (status === 401) {
      // Clear any existing token
      localStorage.removeItem('token');
      
      // If this is not a login request, redirect to login
      if (!originalRequest.url.includes('/auth/signin')) {
        window.location.href = '/login';
      }
    }
    
    // Handle 403 Forbidden (CSRF token invalid/expired)
    if (status === 403 && data?.message?.toLowerCase().includes('csrf')) {
      console.log('CSRF token invalid, attempting to refresh...');
      
      try {
        // Clear any existing CSRF token
        document.cookie = 'XSRF-TOKEN=; Path=/; Expires=Thu, 01 Jan 1970 00:00:01 GMT;';
        
        // Fetch a new CSRF token
        const newToken = await fetchCsrfToken();
        
        if (newToken) {
          // Update the original request with the new token
          originalRequest.headers['X-XSRF-TOKEN'] = newToken;
          
          // Retry the original request
          return api(originalRequest);
        }
      } catch (refreshError) {
        console.error('Failed to refresh CSRF token:', refreshError);
        // If we can't refresh the CSRF token, redirect to login
        window.location.href = '/login';
      }
    }
    
    return Promise.reject(error);
  }
);

export default api;
