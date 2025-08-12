import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import apiService from '../services/api';

interface User {
  id: string;
  name: string;
  email: string;
  role: 'user' | 'facility_owner' | 'admin';
  phone?: string;
  avatar?: string;
  isVerified: boolean;
  lastLogin?: Date;
  createdAt: Date;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  signup: (userData: SignupData) => Promise<boolean>;
  logout: () => Promise<void>;
}

interface SignupData {
  name: string;
  email: string;
  password: string;
  confirmPassword?: string;
  role?: 'user' | 'facility_owner';
  phone?: string;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const isAuthenticated = !!user && apiService.isAuthenticated();

  useEffect(() => {
    initializeAuth();
  }, []);

  const initializeAuth = async () => {
    try {
      setIsLoading(true);
      console.log('Initializing auth...');
      
      if (apiService.isAuthenticated()) {
        console.log('Token found, fetching user...');
        const storedUser = apiService.getStoredUser();
        if (storedUser) {
          setUser(storedUser);
          console.log('User loaded from storage:', storedUser);
        } else {
          // Try to fetch from server
          try {
            const response = await apiService.getCurrentUser();
            if (response.success && response.data?.user) {
              setUser(response.data.user);
              console.log('User fetched from server:', response.data.user);
            }
          } catch (error) {
            console.error('Failed to fetch user:', error);
            apiService.clearToken();
          }
        }
      } else {
        console.log('No token found');
      }
    } catch (error) {
      console.error('Auth initialization error:', error);
      apiService.clearToken();
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (email: string, password: string): Promise<boolean> => {
    try {
      setIsLoading(true);
      console.log('Login attempt:', { email });
      
      const response = await apiService.login(email, password);
      
      if (response.success && response.data?.user) {
        setUser(response.data.user);
        console.log('Login successful:', response.data.user);
        return true;
      } else {
        console.error('Login failed:', response.message);
        return false;
      }
    } catch (error: any) {
      console.error('Login error:', error);
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const signup = async (userData: SignupData): Promise<boolean> => {
    try {
      setIsLoading(true);
      console.log('Signup attempt:', userData);
      
      // Remove confirmPassword before sending to API
      const { confirmPassword, ...signupData } = userData;
      
      const response = await apiService.signup(signupData);
      
      if (response.success && response.data?.user) {
        setUser(response.data.user);
        console.log('Signup successful:', response.data.user);
        return true;
      } else {
        console.error('Signup failed:', response.message);
        return false;
      }
    } catch (error: any) {
      console.error('Signup error:', error);
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async (): Promise<void> => {
    try {
      setIsLoading(true);
      console.log('Logout attempt');
      await apiService.logout();
      setUser(null);
      console.log('Logout successful');
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const value: AuthContextType = {
    user,
    isAuthenticated,
    isLoading,
    login,
    signup,
    logout
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;
