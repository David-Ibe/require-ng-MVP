import axios from 'axios';

// Payment processor configurations
const PAYSTACK_SECRET_KEY = import.meta.env.VITE_PAYSTACK_SECRET_KEY;
const FLUTTERWAVE_SECRET_KEY = import.meta.env.VITE_FLUTTERWAVE_SECRET_KEY;

export interface PaymentMethod {
  id: string;
  type: 'card' | 'bank_transfer' | 'mobile_money';
  name: string;
  icon: string;
  minAmount: number;
  maxAmount: number;
  fee: number;
  processingTime: string;
}

export interface BankAccount {
  id: string;
  accountNumber: string;
  accountName: string;
  bankCode: string;
  bankName: string;
  isVerified: boolean;
}

export interface FiatOnRampRequest {
  amount: number; // NGN amount
  paymentMethod: string;
  recipientAddress: string; // USDT address
  recipientNetwork: string; // USDT network
  userEmail: string;
  userPhone?: string;
}

export interface FiatOffRampRequest {
  usdtAmount: number;
  usdtNetwork: string;
  bankAccountId: string;
  userEmail: string;
}

export interface PaymentResponse {
  success: boolean;
  data?: any;
  message?: string;
  reference?: string;
  status?: string;
}

// Mock data for development
const MOCK_PAYMENT_METHODS: PaymentMethod[] = [
  {
    id: 'card_paystack',
    type: 'card',
    name: 'Credit/Debit Card (Paystack)',
    icon: '💳',
    minAmount: 1000,
    maxAmount: 1000000,
    fee: 150,
    processingTime: '5-15 minutes'
  },
  {
    id: 'bank_transfer_paystack',
    type: 'bank_transfer',
    name: 'Bank Transfer (Paystack)',
    icon: '🏦',
    minAmount: 1000,
    maxAmount: 10000000,
    fee: 50,
    processingTime: '1-3 hours'
  },
  {
    id: 'card_flutterwave',
    type: 'card',
    name: 'Credit/Debit Card (Flutterwave)',
    icon: '💳',
    minAmount: 1000,
    maxAmount: 1000000,
    fee: 150,
    processingTime: '5-15 minutes'
  }
];

const MOCK_BANK_ACCOUNTS: BankAccount[] = [
  {
    id: 'bank_1',
    accountNumber: '1234567890',
    accountName: 'John Doe',
    bankCode: '044',
    bankName: 'Access Bank',
    isVerified: true
  }
];

class PaymentService {
  private baseURL = '/api';
  private useMockData = false; // Set to false to use real API data

  // Get available payment methods
  async getPaymentMethods(): Promise<PaymentMethod[]> {
    if (this.useMockData) {
      return MOCK_PAYMENT_METHODS;
    }
    
    try {
      const response = await axios.get(`${this.baseURL}/payments/methods`);
      return response.data.data;
    } catch (error) {
      console.error('Error fetching payment methods:', error);
      return MOCK_PAYMENT_METHODS; // Fallback to mock data
    }
  }

  // Get user's bank accounts
  async getBankAccounts(): Promise<BankAccount[]> {
    if (this.useMockData) {
      return MOCK_BANK_ACCOUNTS;
    }
    
    try {
      const response = await axios.get(`${this.baseURL}/payments/bank-accounts`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`
        }
      });
      return response.data.data;
    } catch (error) {
      console.error('Error fetching bank accounts:', error);
      return MOCK_BANK_ACCOUNTS; // Fallback to mock data
    }
  }

  // Add new bank account
  async addBankAccount(accountData: Omit<BankAccount, 'id' | 'isVerified'>): Promise<BankAccount | null> {
    if (this.useMockData) {
      const newAccount: BankAccount = {
        ...accountData,
        id: `bank_${Date.now()}`,
        isVerified: true
      };
      MOCK_BANK_ACCOUNTS.push(newAccount);
      return newAccount;
    }
    
    try {
      const response = await axios.post(`${this.baseURL}/payments/bank-accounts`, accountData, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`
        }
      });
      return response.data.data;
    } catch (error) {
      console.error('Error adding bank account:', error);
      return null;
    }
  }

  // Verify bank account
  async verifyBankAccount(accountNumber: string, bankCode: string): Promise<{ accountName: string } | null> {
    if (this.useMockData) {
      return {
        accountName: 'John Doe'
      };
    }
    
    try {
      const response = await axios.post(`${this.baseURL}/payments/verify-account`, {
        accountNumber,
        bankCode
      });
      return response.data.data;
    } catch (error) {
      console.error('Error verifying bank account:', error);
      return null;
    }
  }

  // Initiate NGN to USDT conversion (Fiat On-Ramp)
  async initiateFiatOnRamp(request: FiatOnRampRequest): Promise<PaymentResponse> {
    if (this.useMockData) {
      return {
        success: true,
        data: {
          reference: `ONRAMP_${Date.now()}`,
          authorizationUrl: 'https://checkout.paystack.com/mock-payment',
          accessCode: 'mock_access_code'
        },
        message: 'Payment initiated successfully'
      };
    }
    
    try {
      const response = await axios.post(`${this.baseURL}/payments/fiat-onramp`, request, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`
        }
      });
      return response.data;
    } catch (error) {
      console.error('Error initiating fiat on-ramp:', error);
      return {
        success: false,
        message: 'Failed to initiate payment'
      };
    }
  }

  // Initiate USDT to NGN conversion (Fiat Off-Ramp)
  async initiateFiatOffRamp(request: FiatOffRampRequest): Promise<PaymentResponse> {
    if (this.useMockData) {
      return {
        success: true,
        data: {
          reference: `OFFRAMP_${Date.now()}`,
          transferId: `transfer_${Date.now()}`,
          status: 'pending'
        },
        message: 'Withdrawal initiated successfully'
      };
    }
    
    try {
      const response = await axios.post(`${this.baseURL}/payments/fiat-offramp`, request, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`
        }
      });
      return response.data;
    } catch (error) {
      console.error('Error initiating fiat off-ramp:', error);
      return {
        success: false,
        message: 'Failed to initiate withdrawal'
      };
    }
  }

  // Verify payment status
  async verifyPayment(reference: string): Promise<PaymentResponse> {
    if (this.useMockData) {
      return {
        success: true,
        data: {
          reference,
          status: 'success',
          amount: 100000,
          currency: 'NGN',
          gateway_response: 'Approved'
        }
      };
    }
    
    try {
      const response = await axios.get(`${this.baseURL}/payments/verify/${reference}`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`
        }
      });
      return response.data;
    } catch (error) {
      console.error('Error verifying payment:', error);
      return {
        success: false,
        message: 'Failed to verify payment'
      };
    }
  }

  // Get exchange rates for fiat conversions
  async getExchangeRates(): Promise<{ usdt_ngn: number; ngn_usdt: number }> {
    if (this.useMockData) {
      return {
        usdt_ngn: 1600, // ₦1,600 per USDT
        ngn_usdt: 1/1600
      };
    }
    
    try {
      const response = await axios.get(`${this.baseURL}/payments/exchange-rates`);
      return response.data.data;
    } catch (error) {
      console.error('Error fetching exchange rates:', error);
      return {
        usdt_ngn: 1600, // Fallback rate
        ngn_usdt: 1/1600
      };
    }
  }

  // Get transaction history
  async getTransactionHistory(): Promise<any[]> {
    if (this.useMockData) {
      return [
        {
          id: 'ONRAMP_1234567890_1',
          type: 'fiat_onramp',
          status: 'completed',
          ngnAmount: 100000,
          usdtAmount: 62.5,
          recipientAddress: '0x123...',
          recipientNetwork: 'ethereum',
          paymentMethod: 'card_paystack',
          createdAt: new Date(Date.now() - 86400000) // 1 day ago
        },
        {
          id: 'OFFRAMP_1234567891_1',
          type: 'fiat_offramp',
          status: 'pending',
          usdtAmount: 50,
          ngnAmount: 80000,
          usdtNetwork: 'ethereum',
          bankAccountId: 'bank_123',
          createdAt: new Date()
        }
      ];
    }
    
    try {
      const response = await axios.get(`${this.baseURL}/payments/transactions`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`
        }
      });
      return response.data.data;
    } catch (error) {
      console.error('Error fetching transaction history:', error);
      return [];
    }
  }
}

export const paymentService = new PaymentService();
