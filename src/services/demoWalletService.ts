// TEMPORARY: Demo wallet service for showcasing the platform
// This provides mock data when backend is not available

export const demoWallets = [
  {
    id: 0,
    userId: 'demo-user-123',
    currency: 'NGN',
    name: 'Nigerian Naira',
    network: 'fiat',
    address: '30A1B2C3D4',
    balance: 125750.50,
    balanceUSD: 0,
    createdAt: '2024-01-15T10:30:00Z',
    updatedAt: new Date().toISOString()
  },
  {
    id: 1,
    userId: 'demo-user-123',
    currency: 'BTC',
    name: 'Bitcoin',
    network: 'bitcoin',
    address: '1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa',
    balance: 0.00156789,
    balanceUSD: 0,
    createdAt: '2024-01-15T10:30:00Z',
    updatedAt: new Date().toISOString()
  },
  {
    id: 2,
    userId: 'demo-user-123',
    currency: 'ETH',
    name: 'Ethereum',
    network: 'ethereum',
    address: '0x742d35Cc6634C0532925a3b8D9C9F0F4d8D4b0B4',
    balance: 0.12345,
    balanceUSD: 0,
    createdAt: '2024-01-15T10:30:00Z',
    updatedAt: new Date().toISOString()
  },
  {
    id: 3,
    userId: 'demo-user-123',
    currency: 'USDT',
    name: 'Tether USD',
    network: 'ethereum',
    address: '0x742d35Cc6634C0532925a3b8D9C9F0F4d8D4b0B4',
    balance: 250.50,
    balanceUSD: 0,
    createdAt: '2024-01-15T10:30:00Z',
    updatedAt: new Date().toISOString()
  },
  {
    id: 4,
    userId: 'demo-user-123',
    currency: 'BNB',
    name: 'BNB Smart Chain',
    network: 'bsc',
    address: '0x742d35Cc6634C0532925a3b8D9C9F0F4d8D4b0B4',
    balance: 0.5678,
    balanceUSD: 0,
    createdAt: '2024-01-15T10:30:00Z',
    updatedAt: new Date().toISOString()
  },
  {
    id: 5,
    userId: 'demo-user-123',
    currency: 'XRP',
    name: 'XRP',
    network: 'xrpl',
    address: 'rN7n7otQDd6FczFgLdSqtcsAUxDkw6fzRH',
    balance: 100.25,
    balanceUSD: 0,
    createdAt: '2024-01-15T10:30:00Z',
    updatedAt: new Date().toISOString()
  },
  {
    id: 6,
    userId: 'demo-user-123',
    currency: 'DOGE',
    name: 'Dogecoin',
    network: 'dogecoin',
    address: 'DH5yaieqoZN36fDVciNyRueRGvGLR3mr7L',
    balance: 1250.75,
    balanceUSD: 0,
    createdAt: '2024-01-15T10:30:00Z',
    updatedAt: new Date().toISOString()
  },
  {
    id: 7,
    userId: 'demo-user-123',
    currency: 'SOL',
    name: 'Solana',
    network: 'solana',
    address: '7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU',
    balance: 2.345,
    balanceUSD: 0,
    createdAt: '2024-01-15T10:30:00Z',
    updatedAt: new Date().toISOString()
  }
];

export const demoWalletAPI = {
  getMe: async () => {
    return Promise.resolve({
      data: {
        success: true,
        wallets: demoWallets,
        user: {
          id: 'demo-user-123',
          email: 'demo@require.ng',
          firstName: 'Demo',
          lastName: 'User'
        }
      }
    });
  },
  
  createDefaultWallets: async () => {
    return Promise.resolve({
      data: {
        success: true,
        message: 'Demo wallets already created',
        wallets: demoWallets
      }
    });
  },
  
  simulateDeposit: async (currency: string, amount: number) => {
    return Promise.resolve({
      data: {
        success: true,
        message: `Demo: Simulated deposit of ${amount} ${currency}`,
        wallet: demoWallets.find(w => w.currency === currency)
      }
    });
  },
  
  send: async (fromCurrency: string, toAddress: string, amount: number) => {
    return Promise.resolve({
      data: {
        success: true,
        message: `Demo: Simulated send of ${amount} ${fromCurrency} to ${toAddress}`,
        transaction: {
          txHash: '0x' + Math.random().toString(16).substr(2, 64),
          amount,
          currency: fromCurrency,
          to: toAddress,
          status: 'confirmed'
        }
      }
    });
  }
};
