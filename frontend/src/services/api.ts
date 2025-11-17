import axios from 'axios';
import { supabase } from '@/lib/supabase';

// Create axios instance with environment-based URL
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 30000,
});



// Function to handle automatic logout on 401 errors
const handleUnauthorized = () => {
  // Use the global logout function if available
  if (typeof window !== 'undefined' && (window as any).globalLogout) {
    (window as any).globalLogout();
  } else {
    // Fallback: Clear localStorage and redirect
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    
    // Show notification
    if (typeof window !== 'undefined') {
      alert('Your session has expired. Please log in again.');
    }
    
    // Redirect to login page
    if (typeof window !== 'undefined') {
      window.location.href = '/signin';
    }
  }
};

// Add auth interceptor
api.interceptors.request.use(
  async (config) => {
    console.log('📤 API Request:', config.method?.toUpperCase(), config.url);
    try {
      // Try to get Supabase session first
      const { data: { session } } = await supabase.auth.getSession();
      
      if (session?.access_token) {
        config.headers.Authorization = `Bearer ${session.access_token}`;
        console.log('🔑 Using Supabase auth token');
      } else {
        // Fallback to localStorage token for backward compatibility
        const token = localStorage.getItem('token');
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
          console.log('🔑 Using localStorage token');
        } else {
          console.log('⚠️ No auth token found');
        }
      }
    } catch (_) {
      // ignore, fallback to unauthenticated request
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Add response interceptor for error handling
api.interceptors.response.use(
  (response) => {
    console.log('✅ API Response:', response.config.url, response.status);
    return response;
  },
  (error) => {
    console.error('❌ API Error:', error.config?.url, error.response?.status, error.response?.data || error.message);
    
    // Handle 401 Unauthorized errors automatically
    if (error.response?.status === 401) {
      // Don't auto-logout for public endpoints that don't require authentication
      const publicEndpoints = ['/health', '/auth/login', '/auth/register', '/exchange-rates/live'];
      const isPublicEndpoint = publicEndpoints.some(endpoint => 
        error.config?.url?.includes(endpoint)
      );
      
      if (!isPublicEndpoint) {
        console.log('🔒 Unauthorized access detected, logging out automatically...');
        handleUnauthorized();
      }
    }
    
    return Promise.reject(error);
  }
);

// Auth API - Using Supabase
export const authAPI = {
  login: async (credentials: { email: string; password: string }) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: credentials.email,
      password: credentials.password,
    });

    if (error) throw error;

    // Also call backend to get user data
    return api.post('/auth/login', credentials);
  },
  register: async (userData: { email: string; password: string; firstName: string; lastName: string }) => {
    // Register via backend which handles Supabase auth
    return api.post('/auth/register', userData);
  },
  verifyEmail: (token: string) => api.post('/auth/verify-email', { token }),
  forgotPassword: async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) throw error;
    return { success: true };
  },
  resetPassword: async (token: string, password: string) => {
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw error;
    return { success: true };
  },
  refreshToken: async () => {
    const { data, error } = await supabase.auth.refreshSession();
    if (error) throw error;
    return data;
  },
  logout: async () => {
    await supabase.auth.signOut();
    return api.post('/auth/logout');
  },
};

// User API
export const userAPI = {
  getProfile: () => api.get('/users/profile'),
  updateProfile: (data: any) => api.put('/users/profile', data),
  uploadKYC: (formData: FormData) =>
    api.post('/users/kyc', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  getKYCStatus: () => api.get('/users/kyc/status'),
};

// Exchange Rates API
export const exchangeRatesAPI = {
  getAllRates: (refresh?: boolean) => 
    api.get(`/exchange-rates${refresh ? '?refresh=true' : ''}`),
  getLiveRates: () => api.get('/exchange-rates/live'),
  updateRates: (rates: any) => api.post('/exchange-rates/update', rates),
};



// Wallet API
export const walletAPI = {
  getMe: async () => {
    
    console.log('🔄 Fetching wallet data from API...');
    const response = await api.get('/wallets/me');
    return response;
  },
  createWallet: (cryptoType: string) => api.post('/wallets/create', { cryptoType }),
  getBalance: (cryptoType: string) => api.get(`/wallets/balance/${cryptoType}`),
  send: (fromCurrency: string, toAddress: string, amount: string | number) => {
    return api.post('/wallets/send', { 
      currency: fromCurrency, 
      recipientAddress: toAddress, 
      amount: amount.toString() 
    });
  },
  swap: (data: { fromCurrency: string; toCurrency: string; amount: number; rate: number }) =>
    api.post('/wallets/swap', data),
  getSupportedCryptos: () => api.get('/wallets/supported-cryptos'),
  validateAddress: (address: string, cryptoType: string) =>
    api.post('/wallets/validate-address', { address, cryptoType }),
  confirmDeposit: (currency: string, amount: number, txHash?: string) => 
    api.post('/wallets/confirm-deposit', { currency, amount, txHash }),
  getTransactions: async (userId: string, limit = 50, filters?: any) => {
    console.log('🔄 Fetching transactions from API...');
    const params = new URLSearchParams({ limit: limit.toString() });
    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value && value !== 'all') params.append(key, value.toString());
      });
    }
    return api.get(`/transactions/user/${userId}?${params.toString()}`);
  },
  getTransaction: (transactionId: string) => api.get(`/transactions/${transactionId}`),
  getTransactionStats: (userId: string, period = '30d') => 
    api.get(`/transactions/user/${userId}/stats?period=${period}`),
  // CRITICAL: Wallet address permanence endpoints for Require.ng consistency
  getPermanentAddress: (cryptoType: string) => api.get(`/wallets/permanent-address/${cryptoType}`),
  validatePermanence: () => api.get('/wallets/validate-permanence'),
  lockAddresses: (cryptoTypes: string[]) => api.post('/wallets/lock-addresses', { cryptoTypes }),
  // Convenience: ensure permanent address exists and return it
  ensureAddress: async (cryptoType: string) => {
    try {
      const res = await api.get(`/wallets/permanent-address/${cryptoType}`);
      return res;
    } catch (e) {
      // Fallback: try create then fetch
      await api.post('/wallets/create', { cryptoType });
      return api.get(`/wallets/permanent-address/${cryptoType}`);
    }
  },
  getDepositInstructions: (cryptoType: string) => api.get(`/wallets/deposit-instructions/${cryptoType}`),
  
  // Multi-currency wallet endpoints
  getSupportedAssets: () => api.get('/wallets/supported-assets'),
  getFiatWallets: () => api.get('/wallets/fiat'),
  processFiatDeposit: (data: { currency: string; amount: number; paymentMethod: string; paymentReference: string }) =>
    api.post('/wallets/fiat/deposit', data),
  buyCryptoWithFiat: (data: { fromCurrency: string; toCurrency: string; amount: number }) =>
    api.post('/wallets/buy-crypto', data),
  convertCurrency: (data: { fromCurrency: string; toCurrency: string; amount: number }) =>
    api.post('/wallets/convert', data),
  getExchangeRates: (fromCurrency?: string, toCurrency?: string) => {
    const params = new URLSearchParams();
    if (fromCurrency) params.append('from', fromCurrency);
    if (toCurrency) params.append('to', toCurrency);
    return api.get(`/wallets/exchange-rates?${params.toString()}`);
  },
  createDefaultWallets: () => {
    return api.post('/wallets/create-defaults');
  },
  createDefaults: () => {
    return api.post('/wallets/create-defaults');
  },
  simulateDeposit: (currency: string, amount: number) => {
    return api.post('/wallets/simulate-deposit', { currency, amount });
  }
};

// Transactions API
export const transactionsAPI = {
  getMyTransactions: (limit = 20) => api.get(`/transactions/me?limit=${limit}`),
};

// Deposits API
export const depositsAPI = {
  getRecent: (limit = 20) => api.get(`/deposits/recent?limit=${limit}`),
};

// Swap API
export const swapAPI = {
  getRate: (fromCurrency: string, toCurrency: string) =>
    api.get(`/swap/rate/${fromCurrency}/${toCurrency}`),
  calculate: (data: { fromCurrency: string; toCurrency: string; amount: number }) =>
    api.post('/swap/calculate', data),
  execute: (data: { fromCurrency: string; toCurrency: string; amount: number }) =>
    api.post('/swap/execute', data),
  getHistory: (limit = 20) => api.get(`/swap/history?limit=${limit}`),
  getPairs: () => api.get('/swap/pairs'),
  validate: (data: { fromCurrency: string; toCurrency: string; amount: number }) =>
    api.post('/swap/validate', data)
};

// Crypto API
export const cryptoAPI = {
  getPrices: () => api.get('/crypto/prices'),
  getMarketData: () => api.get('/crypto/market-data'),
  getPriceHistory: (symbol: string, days: number) =>
    api.get(`/crypto/price-history/${symbol}?days=${days}`),
  buy: (currency: string, amount: number, paymentMethod: string) => 
    api.post('/crypto/buy', { currency, amount, paymentMethod }),
  // Align with backend: POST /transactions/sell-crypto
  sell: (data: { currency: string; amount: string | number; network: string; bankAccount: any }) => 
    api.post('/transactions/sell-crypto', data),
  swap: (fromCurrency: string, toCurrency: string, amount: number) => 
    api.post('/crypto/swap', { fromCurrency, toCurrency, amount })
};

// Payments API
export const paymentsAPI = {
  createPayment: (data: any) => api.post('/payments/create', data),
  getPaymentStatus: (paymentId: string) => api.get(`/payments/${paymentId}/status`),
  getPaymentHistory: () => api.get('/payments/history'),
};

// KYC API
export const kycAPI = {
  submitDocument: (formData: FormData) =>
    api.post('/kyc/submit', formData),
  getStatus: () => api.get('/kyc/status'),
  getDocuments: () => api.get('/kyc/documents'),
};

// Profile API
export const profileAPI = {
  getProfile: () => api.get('/profile/me'),
  updateProfile: (data: any) => api.put('/profile/me', data),
  getBankAccounts: () => api.get('/profile/bank-accounts'),
  addBankAccount: (data: any) => api.post('/profile/bank-accounts', data),
  deleteBankAccount: (accountId: string) => api.delete(`/profile/bank-accounts/${accountId}`),
  setDefaultBankAccount: (accountId: string) => api.put(`/profile/bank-accounts/${accountId}/default`),
};

// Financial Ledger API
export const financialLedgerAPI = {
  getPortfolioSummary: () => api.get('/financial-ledger/portfolio'),
  getAccounts: () => api.get('/financial-ledger/accounts'),
  getTransactions: () => api.get('/financial-ledger/transactions'),
  getSystemConfig: (key: string) => api.get(`/financial-ledger/config/${key}`),
  getHealth: () => api.get('/financial-ledger/health'),
};

export default api;
