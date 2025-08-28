// Simplified blockchain service without Web3.js dependency
// This provides demo functionality for wallet creation and transactions

interface WalletAccount {
  address: string;
  privateKey: string;
  publicKey: string;
}

interface TransactionResult {
  transactionHash: string;
  blockNumber: number;
  gasUsed: string;
}

class BlockchainService {
  private isDemoMode: boolean;

  constructor(network: 'mainnet' | 'testnet' | 'local' = 'testnet') {
    this.isDemoMode = true; // Always use demo mode for now
  }

  // Generate a demo Ethereum address
  private generateDemoAddress(): string {
    const chars = '0123456789abcdef';
    let address = '0x';
    for (let i = 0; i < 40; i++) {
      address += chars[Math.floor(Math.random() * chars.length)];
    }
    return address;
  }

  // Generate a demo private key
  private generateDemoPrivateKey(): string {
    const chars = '0123456789abcdef';
    let privateKey = '0x';
    for (let i = 0; i < 64; i++) {
      privateKey += chars[Math.floor(Math.random() * chars.length)];
    }
    return privateKey;
  }

  // Generate new wallet
  async createWallet(): Promise<WalletAccount> {
    try {
      const address = this.generateDemoAddress();
      const privateKey = this.generateDemoPrivateKey();
      
      return {
        address,
        privateKey,
        publicKey: address // Simplified for demo
      };
    } catch (error) {
      console.error('Error creating wallet:', error);
      throw new Error('Failed to create wallet');
    }
  }

  // Get wallet balance
  async getBalance(address: string): Promise<string> {
    try {
      // Return demo balance
      return '0.5';
    } catch (error) {
      console.error('Error getting balance:', error);
      throw new Error('Failed to get balance');
    }
  }

  // Send transaction
  async sendTransaction(fromAddress: string, toAddress: string, amount: string, privateKey: string): Promise<TransactionResult> {
    try {
      // Simulate transaction for demo
      await new Promise(resolve => setTimeout(resolve, 2000)); // Simulate network delay
      
      return {
        transactionHash: `0x${Math.random().toString(36).substring(2, 15)}${Math.random().toString(36).substring(2, 15)}`,
        blockNumber: Math.floor(Math.random() * 1000000),
        gasUsed: '21000'
      };
    } catch (error) {
      console.error('Error sending transaction:', error);
      throw new Error('Failed to send transaction');
    }
  }

  // Get transaction history
  async getTransactionHistory(address: string, limit: number = 10) {
    try {
      // Return demo transaction history
      return [
        {
          hash: '0x1234567890abcdef1234567890abcdef12345678',
          from: address,
          to: '0xabcdef1234567890abcdef1234567890abcdef12',
          value: '0.1',
          timestamp: Date.now() - 86400000, // 1 day ago
          status: 'confirmed'
        },
        {
          hash: '0xabcdef1234567890abcdef1234567890abcdef12',
          from: '0xabcdef1234567890abcdef1234567890abcdef12',
          to: address,
          value: '0.05',
          timestamp: Date.now() - 172800000, // 2 days ago
          status: 'confirmed'
        }
      ];
    } catch (error) {
      console.error('Error getting transaction history:', error);
      throw new Error('Failed to get transaction history');
    }
  }

  // Validate address (simple Ethereum address format check)
  isValidAddress(address: string): boolean {
    try {
      return /^0x[a-fA-F0-9]{40}$/.test(address);
    } catch (error) {
      return false;
    }
  }

  // Convert to checksum address (simplified)
  toChecksumAddress(address: string): string {
    try {
      // Simple checksum conversion for demo
      return address.toLowerCase();
    } catch (error) {
      return address; // Return original if conversion fails
    }
  }

  // Get current gas price
  async getGasPrice(): Promise<string> {
    try {
      // Return demo gas price
      return '20';
    } catch (error) {
      console.error('Error getting gas price:', error);
      throw new Error('Failed to get gas price');
    }
  }
}

export default BlockchainService;
