import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { authAPI, profileAPI } from '@/services/api';
import { toast } from 'sonner';

// User interface
export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  isVerified: boolean;
  kycStatus?: string;
  kycLevel?: string;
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
  refreshUser: () => Promise<void>;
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
  updateUser: () => {},
  refreshUser: async () => {}
});

// Auth provider component
export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  
  // TEMPORARY: Demo mode check
  const isDemoMode = window.location.search.includes('demo=true') || window.location.pathname.includes('/demo');

  // Check for existing session on app load
  useEffect(() => {
    const checkAuthStatus = () => {
      try {
        // TEMPORARY: Demo mode bypass
        if (isDemoMode) {
          const demoUser: User = {
            id: 'demo-user-123',
            email: 'demo@require.ng',
            firstName: 'Demo',
            lastName: 'User',
            phone: '+234-800-DEMO',
            isVerified: true,
            createdAt: new Date().toISOString(),
            lastLogin: new Date().toISOString(),
            profileImage: undefined
          };
          setUser(demoUser);
          setIsLoading(false);
          return;
        }
        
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
  }, [isDemoMode]);

  const login = async (email: string, password: string): Promise<boolean> => {
    setIsLoading(true);
    try {
      const response = await authAPI.login({ email, password });
      const { data } = response;
      
      if (data.success) {
        // Store user and token
        // Normalize possible backend fields
        const normalizedUser: User = {
          id: data.user?.id,
          email: data.user?.email,
          firstName: data.user?.firstName || data.user?.first_name || '',
          lastName: data.user?.lastName || data.user?.last_name || '',
          phone: data.user?.phone,
          isVerified: data.user?.isVerified ?? ['approved', 'verified'].includes(data.user?.kyc_status || data.user?.kycStatus),
          kycStatus: data.user?.kycStatus || data.user?.kyc_status,
          kycLevel: data.user?.kycLevel || data.user?.kyc_level,
          createdAt: data.user?.createdAt || data.user?.created_at || new Date().toISOString(),
          lastLogin: data.user?.lastLogin || data.user?.last_login,
          profileImage: data.user?.profileImage
        } as User;
        localStorage.setItem('user', JSON.stringify(normalizedUser));
        localStorage.setItem('token', data.token);
        
        setUser(normalizedUser);
        toast.success('Login successful!');
        return true;
      } else {
        toast.error(data.message || 'Login failed');
        return false;
      }
    } catch (error: any) {
      console.error('Login error:', error);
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

  // Global logout function that can be called from anywhere
  const globalLogout = () => {
    // Clear storage
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    setUser(null);
    
    // Show notification
    toast.info('Your session has expired. Please log in again.');
    
    // Redirect to login page
    if (typeof window !== 'undefined') {
      window.location.href = '/signin';
    }
  };

  // Make globalLogout available globally
  if (typeof window !== 'undefined') {
    (window as any).globalLogout = globalLogout;
  }

  const updateUser = (userData: Partial<User>) => {
    if (user) {
      const updatedUser = { ...user, ...userData };
      setUser(updatedUser);
      localStorage.setItem('user', JSON.stringify(updatedUser));
    }
  };

  const refreshUser = async (): Promise<void> => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('No token found');
      }

      // Prefer profile endpoint to reflect latest KYC status
      const prof = await profileAPI.getProfile();
      const raw = prof.data?.data || prof.data;
      if (raw) {
        const updated: User = {
          id: raw.id ?? user?.id ?? '',
          email: raw.email ?? user?.email ?? '',
          firstName: raw.first_name ?? (user as any)?.firstName ?? '',
          lastName: raw.last_name ?? (user as any)?.lastName ?? '',
          phone: raw.phone ?? (user as any)?.phone,
          isVerified: ['approved','verified'].includes(raw.kyc_status || raw.kycStatus || (user as any)?.kycStatus),
          kycStatus: raw.kyc_status ?? raw.kycStatus ?? (user as any)?.kycStatus,
          kycLevel: raw.kyc_level ?? raw.kycLevel ?? (user as any)?.kycLevel,
          createdAt: raw.created_at ?? (user as any)?.createdAt ?? new Date().toISOString(),
          lastLogin: raw.last_login ?? (user as any)?.lastLogin,
          profileImage: raw.profile_image ?? (user as any)?.profileImage
        } as User;
        setUser(updated);
        localStorage.setItem('user', JSON.stringify(updated));
        console.log('✅ User profile refreshed (KYC synced)');
        return;
      }

      // Fallback to auth me if profile not available
      const response = await authAPI.me();
      if (response.data?.success) {
        const me = response.data.user;
        const updated: User = {
          id: me?.id ?? user?.id ?? '',
          email: me?.email ?? user?.email ?? '',
          firstName: me?.firstName || me?.first_name || (user as any)?.firstName || '',
          lastName: me?.lastName || me?.last_name || (user as any)?.lastName || '',
          phone: me?.phone || (user as any)?.phone,
          isVerified: me?.isVerified ?? ['approved','verified'].includes(me?.kyc_status || me?.kycStatus || (user as any)?.kycStatus),
          kycStatus: me?.kycStatus || me?.kyc_status || (user as any)?.kycStatus,
          kycLevel: me?.kycLevel || me?.kyc_level || (user as any)?.kycLevel,
          createdAt: me?.createdAt || me?.created_at || (user as any)?.createdAt || new Date().toISOString(),
          lastLogin: me?.lastLogin || me?.last_login || (user as any)?.lastLogin,
          profileImage: me?.profileImage || (user as any)?.profileImage
        } as User;
        setUser(updated);
        localStorage.setItem('user', JSON.stringify(updated));
        console.log('✅ User data refreshed successfully');
      }
    } catch (error) {
      console.error('Failed to refresh user data:', error);
      // If refresh fails, user might need to login again
      toast.error('Failed to refresh user data. Please login again.');
    }
  };

  const value: AuthContextType = {
    user,
    isAuthenticated: !!user,
    isLoading,
    login,
    register,
    logout,
    updateUser,
    refreshUser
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
