import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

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
        const storedUser = localStorage.getItem('require_ng_user');
        const token = localStorage.getItem('require_ng_token');
        
        if (storedUser && token) {
          const userData = JSON.parse(storedUser);
          setUser(userData);
        }
      } catch (error) {
        console.error('Error checking auth status:', error);
        localStorage.removeItem('require_ng_user');
        localStorage.removeItem('require_ng_token');
      } finally {
        setIsLoading(false);
      }
    };

    checkAuthStatus();
  }, []);

  const login = async (email: string, password: string): Promise<boolean> => {
    setIsLoading(true);
    try {
      // Simulate API call - In production, replace with actual API
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      // Demo users for testing
      const demoUsers = [
        {
          id: '1',
          email: 'demo@require.ng',
          firstName: 'John',
          lastName: 'Doe',
          phone: '+234 805 123 4567',
          isVerified: true,
          createdAt: '2024-01-15',
          lastLogin: new Date().toISOString(),
          profileImage: undefined
        },
        {
          id: '2', 
          email: 'jane@require.ng',
          firstName: 'Jane',
          lastName: 'Smith',
          phone: '+234 806 987 6543',
          isVerified: true,
          createdAt: '2024-02-01',
          lastLogin: new Date().toISOString(),
          profileImage: undefined
        }
      ];

      // Check credentials (demo logic)
      const foundUser = demoUsers.find(u => u.email === email);
      
      if (foundUser && password === 'demo123') {
        // Generate demo token
        const token = 'demo_token_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
        
        // Store user and token
        localStorage.setItem('require_ng_user', JSON.stringify(foundUser));
        localStorage.setItem('require_ng_token', token);
        
        setUser(foundUser);
        setIsLoading(false);
        return true;
      } else {
        setIsLoading(false);
        return false;
      }
    } catch (error) {
      console.error('Login error:', error);
      setIsLoading(false);
      return false;
    }
  };

  const register = async (userData: RegisterData): Promise<boolean> => {
    setIsLoading(true);
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Create new user
      const newUser: User = {
        id: Date.now().toString(),
        email: userData.email,
        firstName: userData.firstName,
        lastName: userData.lastName,
        phone: userData.phone,
        isVerified: false, // Would need email verification in production
        createdAt: new Date().toISOString(),
        lastLogin: new Date().toISOString()
      };

      // Generate token
      const token = 'demo_token_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
      
      // Store user and token
      localStorage.setItem('require_ng_user', JSON.stringify(newUser));
      localStorage.setItem('require_ng_token', token);
      
      setUser(newUser);
      setIsLoading(false);
      return true;
    } catch (error) {
      console.error('Registration error:', error);
      setIsLoading(false);
      return false;
    }
  };

  const logout = () => {
    // Clear storage
    localStorage.removeItem('require_ng_user');
    localStorage.removeItem('require_ng_token');
    setUser(null);
  };

  const updateUser = (userData: Partial<User>) => {
    if (user) {
      const updatedUser = { ...user, ...userData };
      setUser(updatedUser);
      localStorage.setItem('require_ng_user', JSON.stringify(updatedUser));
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
