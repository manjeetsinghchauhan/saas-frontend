import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { authAPI } from '../services/api';

interface User {
  id: string;
  email: string;
  name?: string;
  display_name?: string;
  role?: string;
  avatar?: string;
  createdAt?: string;
  updatedAt?: string;
}

interface AuthContextType {
  user: User | null;
  authToken: string | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Check if user is logged in on app start
    const token = localStorage.getItem('authToken');
    if (token) {
      setAuthToken(token);
      // Validate token with backend
      validateToken();
    } else {
      setIsLoading(false);
    }
  }, []);

  const validateToken = async () => {
    try {
      console.log('Validating token...');
      const response = await authAPI.getProfile();
      console.log('Profile API response:', response.data);
      
      // Extract user data from response
      let userData = response.data.user;
      if (!userData && response.data.data && response.data.data.user) {
        userData = response.data.data.user;
      }
      if (!userData && response.data.data) {
        userData = response.data.data;
      }
      
      // If we have user data, set it
      if (userData) {
        console.log('Token valid, setting user:', userData);
        setUser(userData);
        // Update localStorage with fresh user data
        localStorage.setItem('userData', JSON.stringify(userData));
      } else {
        console.log('No user data in profile response, clearing token');
        localStorage.removeItem('authToken');
        localStorage.removeItem('userData');
        setUser(null);
        setAuthToken(null);
      }
    } catch (error: any) {
      console.error('Token validation failed:', error);
      // Only clear token if it's an authentication error (401, 403)
      if (error.response && (error.response.status === 401 || error.response.status === 403)) {
        console.log('Authentication error, clearing token');
        localStorage.removeItem('authToken');
        localStorage.removeItem('userData');
        setUser(null);
        setAuthToken(null);
      } else {
        console.log('Non-auth error, keeping token and user data');
        // For other errors (network, server errors), try to restore user from localStorage
        const savedUserData = localStorage.getItem('userData');
        if (savedUserData) {
          try {
            const userData = JSON.parse(savedUserData);
            setUser(userData);
            console.log('Restored user from localStorage:', userData);
          } catch (parseError) {
            console.error('Failed to parse saved user data:', parseError);
          }
        }
      }
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (email: string, password: string) => {
    try {
      console.log('Starting login process...');
      const response = await authAPI.login(email, password);
      console.log('Login API response:', response.data);
      console.log('Response data keys:', Object.keys(response.data));
      console.log('Response data type:', typeof response.data);
      
      // Try different ways to extract user data
      let userData = response.data.user;
      if (!userData && response.data.data && response.data.data.user) {
        userData = response.data.data.user;
      }
      if (!userData && response.data.data) {
        userData = response.data.data;
      }
      
      // If still no user data, try to create it from available information
      if (!userData) {
        console.log('No user data found, trying to create from available info...');
        if (response.data.email) {
          userData = {
            id: response.data.id || response.data.user_id || 'temp-id',
            email: response.data.email,
            name: response.data.name || response.data.username || email.split('@')[0]
          };
        } else if (response.data.data && response.data.data.email) {
          userData = {
            id: response.data.data.id || response.data.data.user_id || 'temp-id',
            email: response.data.data.email,
            name: response.data.data.name || response.data.data.username || email.split('@')[0]
          };
        }
      }
      
      const token = response.data.token || response.data.access_token || response.data.data?.token;
      
      console.log('Extracted user data:', userData);
      console.log('Extracted token:', token);
      
      if (!userData) {
        console.error('Could not extract user data from response:', response.data);
        throw new Error('User data not found in API response');
      }
      
      setUser(userData);
      setAuthToken(token);
      localStorage.setItem('authToken', token);
      localStorage.setItem('userData', JSON.stringify(userData));
      
      console.log('User state updated, user should be redirected to dashboard');
    } catch (error) {
      console.error('Login error:', error);
      throw error;
    }
  };

  const logout = async () => {
    try {
      // Call logout API to invalidate token on server
      await authAPI.logout();
    } catch (error) {
      console.error('Logout API error:', error);
    } finally {
      // Clear local data regardless of API call success
      setUser(null);
      setAuthToken(null);
      localStorage.removeItem('authToken');
      localStorage.removeItem('userData');
    }
  };

  const value = {
    user,
    authToken,
    login,
    logout,
    isLoading,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}; 