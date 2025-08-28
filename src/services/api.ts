import axios from 'axios';

// API base URL
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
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

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/signin';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  register: (data: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    phone?: string;
  }) => api.post('/auth/register', data),

  login: (data: { email: string; password: string }) =>
    api.post('/auth/login', data),

  getProfile: () => api.get('/auth/profile'),

  verifyKYC: (data: {
    userId: string;
    idNumber: string;
    idType: string;
  }) => api.post('/auth/kyc/verify', data),

  getKYCStatus: (userId: string) => api.get(`/auth/kyc/status/${userId}`),
};

// Exchange Rates API
export const exchangeRatesAPI = {
  getAllRates: (refresh?: boolean) => 
    api.get(`/exchange-rates${refresh ? '?refresh=true' : ''}`),
  
  getLiveRates: () => api.get('/exchange-rates/live'),
  
  getRate: (fromCurrency: string, toCurrency: string) => 
    api.get(`/exchange-rates/${fromCurrency}/${toCurrency}`),
  
  updateRate: (data: {
    from_currency: string;
    to_currency: string;
    rate: number;
    source: string;
  }) => api.post('/exchange-rates/update', data),
};

// Trade API (Crypto to Naira)
export const tradeAPI = {
  sellCrypto: (data: {
    userId: string;
    cryptoType: string;
    amount: number;
    bankAccount: string;
    bankCode: string;
  }) => api.post('/trade/sell-crypto', data),

  getTransactionStatus: (transactionId: string) =>
    api.get(`/trade/transaction/${transactionId}`),

  getUserTransactions: (userId: string) =>
    api.get(`/trade/user/${userId}/transactions`),

  // Webhook endpoint (for testing)
  confirmDeposit: (data: {
    address: string;
    amount: number;
    txid: string;
    confirmations: number;
  }) => api.post('/trade/webhook/deposit-confirmed', data),
};

// Pay API (Naira to Global)
export const payAPI = {
  sendMoney: (data: {
    userId: string;
    amount: number;
    recipientName: string;
    recipientBank: string;
    recipientAccount: string;
    recipientCountry: string;
    paymentMethod: string;
  }) => api.post('/pay/send-money', data),

  getTransferStatus: (transferId: string) =>
    api.get(`/pay/transfer/${transferId}`),

  getUserTransfers: (userId: string) =>
    api.get(`/pay/user/${userId}/transfers`),

  getCountries: () => api.get('/pay/countries'),

  getExchangeRates: () => api.get('/pay/exchange-rates'),

  // Payment callback (for testing)
  paymentCallback: (data: {
    transferId: string;
    paymentStatus: string;
    transactionId: string;
  }) => api.post('/pay/payment/callback', data),
};

// Utility functions
export const formatCurrency = (amount: number, currency: string = 'NGN') => {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency,
  }).format(amount);
};

export const formatDate = (date: string | Date) => {
  return new Intl.DateTimeFormat('en-NG', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(date));
};

export default api;
