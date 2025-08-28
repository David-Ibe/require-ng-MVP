import BlockchainService from './blockchain';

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
  private blockchainService: BlockchainService;

  constructor() {
    this.blockchainService = new BlockchainService('testnet');
  }

  // Create new wallet
  async createWallet(userId: string): Promise<WalletData> {
    try {
      // Generate blockchain wallet
      const blockchainWallet = await this.blockchainService.createWallet();
      
      const walletData: WalletData = {
        id: userId,
        userId,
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

      wallets.set(userId, walletData);
      transactions.set(userId, []);
      
      return walletData;
    } catch (error) {
      console.error('Error creating wallet:', error);
      throw new Error('Failed to create wallet');
    }
  }

  // Get wallet by user ID
  async getWallet(userId: string): Promise<WalletData | null> {
    try {
      return wallets.get(userId) || null;
    } catch (error) {
      console.error('Error getting wallet:', error);
      throw new Error('Failed to get wallet');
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
  async getTransactionHistory(walletId: string, limit: number = 20): Promise<Transaction[]> {
    try {
      const userTransactions = transactions.get(walletId) || [];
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

      // Execute blockchain transaction if it's a crypto currency
      if (fromCurrency === 'ETH' || fromCurrency === 'USDT') {
        try {
          const wallet = await this.getWallet(walletId);
          if (!wallet) throw new Error('Wallet not found');

          const result = await this.blockchainService.sendTransaction(
            wallet.address,
            recipientAddress,
            amount.toString(),
            wallet.privateKey
          );

          // Update transaction with blockchain details
          transaction.status = 'completed';
          transaction.transactionHash = result.transactionHash;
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
}

export default WalletService;
