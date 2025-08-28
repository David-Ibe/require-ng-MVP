import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { authAPI } from '@/services/api';
import { toast } from 'sonner';

// User interface
export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  isVerified: boolean;
  createdAt: string;
  lastLogin?: string;
  profileImage?: string;
}

// Auth context interface
interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  register: (userData: RegisterData) => Promise<boolean>;
  logout: () => void;
  updateUser: (userData: Partial<User>) => void;
}

interface RegisterData {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
}

// Create the context with a default value
const AuthContext = createContext<AuthContextType>({
  user: null,
  isAuthenticated: false,
  isLoading: false,
  login: async () => false,
  register: async () => false,
  logout: () => {},
  updateUser: () => {}
});

// Auth provider component
export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Check for existing session on app load
  useEffect(() => {
    const checkAuthStatus = () => {
      try {
        // Check if user is stored in localStorage (in production, use secure storage)
        const storedUser = localStorage.getItem('user');
        const token = localStorage.getItem('token');
        
        if (storedUser && token) {
          const userData = JSON.parse(storedUser);
          setUser(userData);
        }
      } catch (error) {
        console.error('Error checking auth status:', error);
        localStorage.removeItem('user');
        localStorage.removeItem('token');
      } finally {
        setIsLoading(false);
      }
    };

    checkAuthStatus();
  }, []);

  const login = async (email: string, password: string): Promise<boolean> => {
    setIsLoading(true);
    try {
      // Demo login bypass for development
      if (email === 'demo@require.ng' && password === 'demo123') {
        const demoUser = {
          id: 'demo-user-123',
          email: 'demo@require.ng',
          firstName: 'Demo',
          lastName: 'User',
          phone: '+2348012345678',
          isVerified: true,
          createdAt: new Date().toISOString(),
          lastLogin: new Date().toISOString(),
          profileImage: undefined
        };
        
        localStorage.setItem('user', JSON.stringify(demoUser));
        localStorage.setItem('token', 'demo-token-123');
        
        setUser(demoUser);
        toast.success('Demo login successful!');
        return true;
      }

      // Try backend login
      const response = await authAPI.login({ email, password });
      const { data } = response;
      
      if (data.success) {
        // Store user and token
        localStorage.setItem('user', JSON.stringify(data.user));
        localStorage.setItem('token', data.token);
        
        setUser(data.user);
        toast.success('Login successful!');
        return true;
      } else {
        toast.error(data.message || 'Login failed');
        return false;
      }
    } catch (error: any) {
      console.error('Login error:', error);
      // If backend is not available, suggest demo credentials
      if (error.code === 'ERR_NETWORK' || error.response?.status === 500) {
        toast.error('Backend server not available. Use demo credentials: demo@require.ng / demo123');
        return false;
      }
      const errorMessage = error.response?.data?.message || 'An unexpected error occurred during login.';
      toast.error(errorMessage);
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (userData: RegisterData): Promise<boolean> => {
    setIsLoading(true);
    try {
      // Demo registration bypass for development
      if (userData.email === 'demo@require.ng') {
        const demoUser = {
          id: 'demo-user-123',
          email: userData.email,
          firstName: userData.firstName,
          lastName: userData.lastName,
          phone: userData.phone || '+2348012345678',
          isVerified: true,
          createdAt: new Date().toISOString(),
          lastLogin: new Date().toISOString(),
          profileImage: undefined
        };
        
        localStorage.setItem('user', JSON.stringify(demoUser));
        localStorage.setItem('token', 'demo-token-123');
        
        setUser(demoUser);
        toast.success('Demo registration successful!');
        return true;
      }

      // Try backend registration
      const response = await authAPI.register(userData);
      const { data } = response;
      
      if (data.success) {
        // Store user and token
        localStorage.setItem('user', JSON.stringify(data.user));
        localStorage.setItem('token', data.token);
        
        setUser(data.user);
        toast.success('Registration successful!');
        return true;
      } else {
        toast.error(data.message || 'Registration failed');
        return false;
      }
    } catch (error: any) {
      console.error('Registration error:', error);
      // If backend is not available, suggest demo credentials
      if (error.code === 'ERR_NETWORK' || error.response?.status === 500) {
        toast.error('Backend server not available. Use demo credentials: demo@require.ng / demo123');
        return false;
      }
      const errorMessage = error.response?.data?.message || 'An unexpected error occurred during registration.';
      toast.error(errorMessage);
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    // Clear storage
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    setUser(null);
    toast.info('Logged out successfully!');
  };

  const updateUser = (userData: Partial<User>) => {
    if (user) {
      const updatedUser = { ...user, ...userData };
      setUser(updatedUser);
      localStorage.setItem('user', JSON.stringify(updatedUser));
    }
  };

  const value: AuthContextType = {
    user,
    isAuthenticated: !!user,
    isLoading,
    login,
    register,
    logout,
    updateUser
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

// Custom hook to use auth context
export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;
