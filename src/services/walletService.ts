// Removed blockchain import - functionality moved to this service

interface WalletData {
  id: string;
  userId: string;
  address: string;
  privateKey: string; // Encrypted in production
  balances: {
    USD: number;
    NGN: number;
    USDT: number;
    ETH: number;
  };
  createdAt: Date;
  updatedAt: Date;
}

interface Transaction {
  id: string;
  walletId: string;
  type: 'send' | 'receive' | 'swap' | 'arbitrage';
  fromCurrency: string;
  toCurrency: string;
  amount: number;
  rate?: number;
  recipientAddress?: string;
  senderAddress?: string;
  status: 'pending' | 'completed' | 'failed';
  transactionHash?: string;
  createdAt: Date;
  updatedAt: Date;
}

// In-memory storage for demo purposes
const wallets = new Map<string, WalletData>();
const transactions = new Map<string, Transaction[]>();

class WalletService {
  constructor() {
    // Blockchain functionality moved to this service
  }

  // Create new wallet
  async createWallet(userId: string | number): Promise<WalletData> {
    try {
      const userIdStr = userId.toString();
      
      // Generate demo wallet address
      const blockchainWallet = {
        address: '0x' + Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15),
        privateKey: '0x' + Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15)
      };
      
      const walletData: WalletData = {
        id: userIdStr,
        userId: userIdStr,
        address: blockchainWallet.address,
        privateKey: blockchainWallet.privateKey, // In production, encrypt this
        balances: {
          USD: 1000, // Demo balance
          NGN: 750000, // Demo balance
          USDT: 500, // Demo balance
          ETH: 0.5 // Demo balance
        },
        createdAt: new Date(),
        updatedAt: new Date()
      };

      wallets.set(userIdStr, walletData);
      transactions.set(userIdStr, []);
      
      return walletData;
    } catch (error) {
      console.error('Error creating wallet:', error);
      throw new Error('Failed to create wallet');
    }
  }

  // Get wallet by user ID
  async getWallet(userId: string | number): Promise<WalletData | null> {
    try {
      const userIdStr = userId.toString();
      
      // Try to get from API first
      const response = await fetch('/api/wallets/me', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success && data.data) {
                     // Transform API response to match our interface
           const apiData = data.data;
           const walletData: WalletData = {
             id: userIdStr,
             userId: userIdStr,
             address: apiData.wallets[0]?.address || '',
             privateKey: '', // Not returned by API for security
             balances: {
               USD: apiData.totalUSD || 0,
               NGN: apiData.totalNGN || 0, // Now supported with real-time rates
               USDT: 0, // Will be calculated from individual wallets
               ETH: 0   // Will be calculated from individual wallets
             },
             createdAt: new Date(),
             updatedAt: new Date()
           };

          // Calculate individual crypto balances
          apiData.wallets.forEach((wallet: any) => {
            const balance = parseFloat(wallet.balance) || 0;
            switch (wallet.cryptoType) {
              case 'ETH':
                walletData.balances.ETH = balance;
                break;
              case 'USDT-ETH':
              case 'USDT-TRON':
              case 'USDT-BSC':
                walletData.balances.USDT += balance;
                break;
            }
          });

          return walletData;
        }
      }

      // Fallback to mock data
      return wallets.get(userIdStr) || null;
    } catch (error) {
      console.error('Error getting wallet:', error);
      // Fallback to mock data
      return wallets.get(userIdStr) || null;
    }
  }

  // Update wallet balances
  async updateBalances(walletId: string, balances: Partial<WalletData['balances']>): Promise<void> {
    try {
      const wallet = wallets.get(walletId);
      if (wallet) {
        wallet.balances = { ...wallet.balances, ...balances };
        wallet.updatedAt = new Date();
        wallets.set(walletId, wallet);
      }
    } catch (error) {
      console.error('Error updating balances:', error);
      throw new Error('Failed to update balances');
    }
  }

  // Create transaction
  async createTransaction(transactionData: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>): Promise<Transaction> {
    try {
      const transaction: Transaction = {
        id: Date.now().toString(),
        ...transactionData,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      const userTransactions = transactions.get(transactionData.walletId) || [];
      userTransactions.push(transaction);
      transactions.set(transactionData.walletId, userTransactions);
      
      return transaction;
    } catch (error) {
      console.error('Error creating transaction:', error);
      throw new Error('Failed to create transaction');
    }
  }

  // Get transaction history
  async getTransactionHistory(walletId: string | number, limit: number = 20): Promise<Transaction[]> {
    try {
      const walletIdStr = walletId.toString();
      const userTransactions = transactions.get(walletIdStr) || [];
      return userTransactions.slice(0, limit);
    } catch (error) {
      console.error('Error getting transaction history:', error);
      throw new Error('Failed to get transaction history');
    }
  }

  // Real-time wallet updates (simulated)
  subscribeToWalletUpdates(walletId: string, callback: (wallet: WalletData) => void): () => void {
    const wallet = wallets.get(walletId);
    if (wallet) {
      callback(wallet);
    }
    
    // Simulate real-time updates
    const interval = setInterval(() => {
      const updatedWallet = wallets.get(walletId);
      if (updatedWallet) {
        callback(updatedWallet);
      }
    }, 5000);

    return () => clearInterval(interval);
  }

  // Real-time transaction updates (simulated)
  subscribeToTransactionUpdates(walletId: string, callback: (transactions: Transaction[]) => void): () => void {
    const userTransactions = transactions.get(walletId) || [];
    callback(userTransactions);
    
    // Simulate real-time updates
    const interval = setInterval(() => {
      const updatedTransactions = transactions.get(walletId) || [];
      callback(updatedTransactions);
    }, 5000);

    return () => clearInterval(interval);
  }

  // Send money
  async sendMoney(
    walletId: string,
    fromCurrency: string,
    toCurrency: string,
    amount: number,
    recipientAddress: string
  ): Promise<Transaction> {
    try {
      // Create pending transaction
      const transaction = await this.createTransaction({
        walletId,
        type: 'send',
        fromCurrency,
        toCurrency,
        amount,
        recipientAddress,
        status: 'pending'
      });

      // Simulate blockchain transaction for crypto currencies
      if (fromCurrency === 'ETH' || fromCurrency === 'USDT') {
        try {
          const wallet = await this.getWallet(walletId);
          if (!wallet) throw new Error('Wallet not found');

          // Simulate blockchain transaction
          await new Promise(resolve => setTimeout(resolve, 2000));
          
          // Generate mock transaction hash
          const mockTransactionHash = '0x' + Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);

          // Update transaction with mock blockchain details
          transaction.status = 'completed';
          transaction.transactionHash = mockTransactionHash;
          transaction.updatedAt = new Date();

          // Update balances
          const newBalance = wallet.balances[fromCurrency as keyof WalletData['balances']] - amount;
          await this.updateBalances(walletId, { [fromCurrency]: newBalance });

        } catch (error) {
          // Update transaction as failed
          transaction.status = 'failed';
          transaction.updatedAt = new Date();
          throw error;
        }
      }

      return transaction;
    } catch (error) {
      console.error('Error sending money:', error);
      throw new Error('Failed to send money');
    }
  }

  // Execute currency swap
  async executeSwap(
    walletId: string,
    fromCurrency: string,
    toCurrency: string,
    amount: number,
    rate: number
  ): Promise<Transaction> {
    try {
      // Get current wallet
      const wallet = await this.getWallet(walletId);
      if (!wallet) {
        throw new Error('Wallet not found');
      }

      // Validate balance
      const currentBalance = wallet.balances[fromCurrency as keyof WalletData['balances']];
      if (amount > currentBalance) {
        throw new Error(`Insufficient ${fromCurrency} balance`);
      }

      // Calculate swap fee (0.5% for demo)
      const fee = amount * 0.005;
      const netAmount = amount - fee;
      const resultAmount = netAmount * rate;

      // Create swap transaction
      const transaction = await this.createTransaction({
        walletId,
        type: 'swap',
        fromCurrency,
        toCurrency,
        amount: netAmount,
        rate,
        status: 'pending'
      });

      // Simulate swap processing
      await new Promise(resolve => setTimeout(resolve, 1500));

      // Update transaction as completed
      transaction.status = 'completed';
      transaction.updatedAt = new Date();

      // Update balances
      const newFromBalance = currentBalance - amount;
      const newToBalance = wallet.balances[toCurrency as keyof WalletData['balances']] + resultAmount;
      
      await this.updateBalances(walletId, {
        [fromCurrency]: newFromBalance,
        [toCurrency]: newToBalance
      });

      return transaction;
    } catch (error) {
      console.error('Error executing swap:', error);
      throw new Error('Failed to execute swap');
    }
  }

  // Execute arbitrage trade
  async executeArbitrage(
    walletId: string,
    fromCurrency: string,
    toCurrency: string,
    amount: number,
    buyRate: number,
    sellRate: number
  ): Promise<Transaction> {
    try {
      // Create arbitrage transaction
      const transaction = await this.createTransaction({
        walletId,
        type: 'arbitrage',
        fromCurrency,
        toCurrency,
        amount,
        rate: buyRate,
        status: 'pending'
      });

      // Simulate arbitrage execution
      await new Promise(resolve => setTimeout(resolve, 2000));

      // Update transaction as completed
      transaction.status = 'completed';
      transaction.updatedAt = new Date();

      // Update balances (simplified calculation)
      const wallet = await this.getWallet(walletId);
      if (wallet) {
        const newFromBalance = wallet.balances[fromCurrency as keyof WalletData['balances']] - amount;
        const newToBalance = wallet.balances[toCurrency as keyof WalletData['balances']] + (amount * buyRate);
        
        await this.updateBalances(walletId, {
          [fromCurrency]: newFromBalance,
          [toCurrency]: newToBalance
        });
      }

      return transaction;
    } catch (error) {
      console.error('Error executing arbitrage:', error);
      throw new Error('Failed to execute arbitrage');
    }
  }

  // Subscribe to wallet updates (demo implementation)
  subscribeToWalletUpdates(walletId: string | number, callback: (wallet: WalletData) => void): () => void {
    // In a real app, this would set up WebSocket or polling
    const interval = setInterval(async () => {
      try {
        const wallet = await this.getWallet(walletId);
        if (wallet) {
          callback(wallet);
        }
      } catch (error) {
        console.error('Error in wallet update subscription:', error);
      }
    }, 30000); // Update every 30 seconds

    return () => clearInterval(interval);
  }

  // Subscribe to transaction updates (demo implementation)
  subscribeToTransactionUpdates(walletId: string | number, callback: (transactions: Transaction[]) => void): () => void {
    // In a real app, this would set up WebSocket or polling
    const interval = setInterval(async () => {
      try {
        const transactions = await this.getTransactionHistory(walletId, 10);
        callback(transactions);
      } catch (error) {
        console.error('Error in transaction update subscription:', error);
      }
    }, 30000); // Update every 30 seconds

    return () => clearInterval(interval);
  }
}

export default WalletService;
