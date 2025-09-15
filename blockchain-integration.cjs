const { Web3 } = require('web3');
const { Transaction } = require('@ethereumjs/tx');
const { Common, Chain } = require('@ethereumjs/common');
const crypto = require('crypto');
const bip39 = require('bip39');
const HDKey = require('hdkey');
const secp256k1 = require('secp256k1');
const axios = require('axios');

// Blockchain Configuration
const BLOCKCHAIN_CONFIG = {
  BSC_MAINNET: {
    name: 'BSC Mainnet',
    chainId: 56,
    rpcUrl: 'https://bsc-dataseed1.binance.org/',
    explorerUrl: 'https://bscscan.com',
    nativeCurrency: { symbol: 'BNB', decimals: 18 }
  },
  BSC_TESTNET: {
    name: 'BSC Testnet',
    chainId: 97,
    rpcUrl: 'https://data-seed-prebsc-1-s1.binance.org:8545/',
    explorerUrl: 'https://testnet.bscscan.com',
    nativeCurrency: { symbol: 'BNB', decimals: 18 }
  },
  ETHEREUM_MAINNET: {
    name: 'Ethereum Mainnet',
    chainId: 1,
    rpcUrl: 'https://mainnet.infura.io/v3/YOUR_INFURA_PROJECT_ID',
    explorerUrl: 'https://etherscan.io',
    nativeCurrency: { symbol: 'ETH', decimals: 18 }
  },
  POLYGON_MAINNET: {
    name: 'Polygon Mainnet',
    chainId: 137,
    rpcUrl: 'https://polygon-rpc.com/',
    explorerUrl: 'https://polygonscan.com',
    nativeCurrency: { symbol: 'MATIC', decimals: 18 }
  }
};

// Use testnet for development, mainnet for production
const NETWORK_CONFIG = process.env.NODE_ENV === 'production' 
  ? BLOCKCHAIN_CONFIG.BSC_MAINNET 
  : BLOCKCHAIN_CONFIG.BSC_TESTNET;

class BlockchainWallet {
  constructor() {
    this.web3 = new Web3(NETWORK_CONFIG.rpcUrl);
    this.common = new Common({ chain: Chain.Mainnet, hardfork: 'london' });
    this.wallets = new Map(); // Store wallet private keys securely
  }

  /**
   * Generate a new wallet with real private key
   */
  generateWallet(userId, currency) {
    try {
      // Generate a random mnemonic for the wallet
      const mnemonic = bip39.generateMnemonic(256); // 24 words for maximum security
      
      // Derive HD wallet from mnemonic
      const seed = bip39.mnemonicToSeedSync(mnemonic);
      const hdkey = HDKey.fromMasterSeed(seed);
      
      // Use BIP44 derivation path: m/44'/coin_type'/0'/0/0
      const coinType = this.getCoinType(currency);
      const derivationPath = `m/44'/${coinType}'/0'/0/0`;
      const wallet = hdkey.derive(derivationPath);
      
      const privateKey = wallet.privateKey;
      const publicKey = wallet.publicKey;
      
      // Generate address based on currency
      const address = this.generateAddress(currency, publicKey, privateKey);
      
      // Store wallet securely (in production, encrypt this!)
      const walletId = `${userId}-${currency}`;
      this.wallets.set(walletId, {
        privateKey: privateKey.toString('hex'),
        publicKey: publicKey.toString('hex'),
        mnemonic: mnemonic, // Store securely!
        address: address,
        currency: currency,
        userId: userId
      });
      
      console.log(`🔑 Generated real ${currency} wallet for user ${userId}: ${address}`);
      
      return {
        address: address,
        currency: currency,
        network: this.getNetworkForCurrency(currency)
      };
      
    } catch (error) {
      console.error(`❌ Error generating ${currency} wallet:`, error);
      throw error;
    }
  }

  /**
   * Generate blockchain address based on currency
   */
  generateAddress(currency, publicKey, privateKey) {
    switch (currency) {
      case 'BNB':
      case 'ETH':
      case 'USDT':
      case 'USDC':
      case 'MATIC':
        // Ethereum-based addresses (including BSC, Polygon)
        const publicKeyBuffer = publicKey.length === 65 ? publicKey.slice(1) : publicKey;
        const hash = this.web3.utils.keccak256(publicKeyBuffer);
        return this.web3.utils.toChecksumAddress('0x' + hash.slice(-40));
      
      case 'BTC':
        // Bitcoin address generation (simplified)
        return this.generateBitcoinAddress(publicKey);
      
      case 'SOL':
        // Solana address generation
        return this.generateSolanaAddress(publicKey);
      
      default:
        throw new Error(`Unsupported currency: ${currency}`);
    }
  }

  /**
   * Generate Bitcoin address (P2PKH)
   */
  generateBitcoinAddress(publicKey) {
    // Simplified Bitcoin address generation
    // In production, use proper Bitcoin libraries
    const hash = crypto.createHash('sha256').update(publicKey).digest();
    const ripemd = crypto.createHash('ripemd160').update(hash).digest();
    return '1' + ripemd.toString('hex').substring(0, 33); // Simplified
  }

  /**
   * Generate Solana address
   */
  generateSolanaAddress(publicKey) {
    // Simplified Solana address generation
    return publicKey.toString('base64').substring(0, 44);
  }

  /**
   * Get BIP44 coin type for currency
   */
  getCoinType(currency) {
    const coinTypes = {
      'BTC': 0,
      'ETH': 60,
      'BNB': 60, // Uses Ethereum coin type
      'USDT': 60,
      'USDC': 60,
      'MATIC': 60,
      'SOL': 501,
      'ADA': 1815,
      'DOT': 354,
      'AVAX': 60
    };
    return coinTypes[currency] || 60;
  }

  /**
   * Get network for currency
   */
  getNetworkForCurrency(currency) {
    const networks = {
      'BNB': 'bsc',
      'ETH': 'ethereum',
      'USDT': 'ethereum',
      'USDC': 'ethereum',
      'MATIC': 'polygon',
      'BTC': 'bitcoin',
      'SOL': 'solana',
      'ADA': 'cardano',
      'DOT': 'polkadot',
      'AVAX': 'avalanche'
    };
    return networks[currency] || 'ethereum';
  }

  /**
   * Get real balance from blockchain
   */
  async getRealBalance(address, currency) {
    try {
      switch (currency) {
        case 'BNB':
          // Get BNB balance from BSC
          const balanceWei = await this.web3.eth.getBalance(address);
          return parseFloat(this.web3.utils.fromWei(balanceWei, 'ether'));
        
        case 'ETH':
          // Get ETH balance from Ethereum
          const ethWeb3 = new Web3(BLOCKCHAIN_CONFIG.ETHEREUM_MAINNET.rpcUrl);
          const ethBalanceWei = await ethWeb3.eth.getBalance(address);
          return parseFloat(ethWeb3.utils.fromWei(ethBalanceWei, 'ether'));
        
        case 'USDT':
        case 'USDC':
          // Get ERC-20 token balance
          return await this.getERC20Balance(address, currency);
        
        case 'BTC':
          // Get Bitcoin balance from API
          return await this.getBitcoinBalance(address);
        
        default:
          console.warn(`⚠️ Balance check not implemented for ${currency}`);
          return 0;
      }
    } catch (error) {
      console.error(`❌ Error getting ${currency} balance for ${address}:`, error.message);
      return 0;
    }
  }

  /**
   * Get ERC-20 token balance
   */
  async getERC20Balance(address, currency) {
    try {
      const tokenContracts = {
        'USDT': '0xdAC17F958D2ee523a2206206994597C13D831ec7', // Ethereum USDT
        'USDC': '0xA0b86a33E6441b8e8b0F8A8A4e0b0e5B9F0b0e5B' // Ethereum USDC
      };
      
      const contractAddress = tokenContracts[currency];
      if (!contractAddress) return 0;
      
      // ERC-20 balanceOf function signature
      const balanceOfABI = [{
        "constant": true,
        "inputs": [{"name": "_owner", "type": "address"}],
        "name": "balanceOf",
        "outputs": [{"name": "balance", "type": "uint256"}],
        "type": "function"
      }];
      
      const contract = new this.web3.eth.Contract(balanceOfABI, contractAddress);
      const balance = await contract.methods.balanceOf(address).call();
      
      // USDT/USDC have 6 decimals
      return parseFloat(balance) / Math.pow(10, 6);
      
    } catch (error) {
      console.error(`❌ Error getting ${currency} token balance:`, error);
      return 0;
    }
  }

  /**
   * Get Bitcoin balance from BlockCypher API
   */
  async getBitcoinBalance(address) {
    try {
      const response = await axios.get(`https://api.blockcypher.com/v1/btc/main/addrs/${address}/balance`);
      return response.data.balance / 100000000; // Convert satoshis to BTC
    } catch (error) {
      console.error(`❌ Error getting Bitcoin balance:`, error);
      return 0;
    }
  }

  /**
   * Send real blockchain transaction
   */
  async sendTransaction(fromUserId, currency, toAddress, amount) {
    try {
      const walletId = `${fromUserId}-${currency}`;
      const wallet = this.wallets.get(walletId);
      
      if (!wallet) {
        throw new Error(`Wallet not found for user ${fromUserId} and currency ${currency}`);
      }
      
      console.log(`🚀 Initiating REAL ${currency} transaction: ${amount} to ${toAddress}`);
      
      switch (currency) {
        case 'BNB':
          return await this.sendBNBTransaction(wallet, toAddress, amount);
        
        case 'ETH':
          return await this.sendETHTransaction(wallet, toAddress, amount);
        
        case 'USDT':
        case 'USDC':
          return await this.sendERC20Transaction(wallet, currency, toAddress, amount);
        
        default:
          throw new Error(`Sending ${currency} not implemented yet`);
      }
      
    } catch (error) {
      console.error(`❌ Error sending ${currency} transaction:`, error);
      throw error;
    }
  }

  /**
   * Send BNB transaction on BSC
   */
  async sendBNBTransaction(wallet, toAddress, amount) {
    try {
      const fromAddress = wallet.address;
      const privateKey = Buffer.from(wallet.privateKey, 'hex');
      
      // Get current nonce
      const nonce = await this.web3.eth.getTransactionCount(fromAddress, 'pending');
      
      // Get gas price
      const gasPrice = await this.web3.eth.getGasPrice();
      
      // Convert amount to wei
      const amountWei = this.web3.utils.toWei(amount.toString(), 'ether');
      
      // Estimate gas
      const gasEstimate = await this.web3.eth.estimateGas({
        from: fromAddress,
        to: toAddress,
        value: amountWei
      });
      
      // Create transaction object
      const txObject = {
        nonce: this.web3.utils.toHex(nonce),
        gasLimit: this.web3.utils.toHex(gasEstimate),
        gasPrice: this.web3.utils.toHex(gasPrice),
        to: toAddress,
        value: this.web3.utils.toHex(amountWei),
        data: '0x'
      };
      
      // Sign transaction
      const tx = Transaction.fromTxData(txObject, { common: this.common });
      const signedTx = tx.sign(privateKey);
      
      // Broadcast transaction
      const serializedTx = signedTx.serialize();
      const txHash = await this.web3.eth.sendSignedTransaction('0x' + serializedTx.toString('hex'));
      
      console.log(`✅ BNB transaction sent! Hash: ${txHash.transactionHash}`);
      
      return {
        success: true,
        txHash: txHash.transactionHash,
        blockNumber: txHash.blockNumber,
        gasUsed: txHash.gasUsed,
        from: fromAddress,
        to: toAddress,
        amount: amount,
        currency: 'BNB',
        network: 'bsc',
        explorerUrl: `${NETWORK_CONFIG.explorerUrl}/tx/${txHash.transactionHash}`
      };
      
    } catch (error) {
      console.error('❌ BNB transaction failed:', error);
      throw error;
    }
  }

  /**
   * Send ETH transaction
   */
  async sendETHTransaction(wallet, toAddress, amount) {
    try {
      // Similar to BNB but on Ethereum network
      const ethWeb3 = new Web3(BLOCKCHAIN_CONFIG.ETHEREUM_MAINNET.rpcUrl);
      const fromAddress = wallet.address;
      const privateKey = Buffer.from(wallet.privateKey, 'hex');
      
      const nonce = await ethWeb3.eth.getTransactionCount(fromAddress, 'pending');
      const gasPrice = await ethWeb3.eth.getGasPrice();
      const amountWei = ethWeb3.utils.toWei(amount.toString(), 'ether');
      
      const gasEstimate = await ethWeb3.eth.estimateGas({
        from: fromAddress,
        to: toAddress,
        value: amountWei
      });
      
      const txObject = {
        nonce: ethWeb3.utils.toHex(nonce),
        gasLimit: ethWeb3.utils.toHex(gasEstimate),
        gasPrice: ethWeb3.utils.toHex(gasPrice),
        to: toAddress,
        value: ethWeb3.utils.toHex(amountWei),
        data: '0x'
      };
      
      const ethCommon = new Common({ chain: Chain.Mainnet, hardfork: 'london' });
      const tx = Transaction.fromTxData(txObject, { common: ethCommon });
      const signedTx = tx.sign(privateKey);
      
      const serializedTx = signedTx.serialize();
      const txHash = await ethWeb3.eth.sendSignedTransaction('0x' + serializedTx.toString('hex'));
      
      console.log(`✅ ETH transaction sent! Hash: ${txHash.transactionHash}`);
      
      return {
        success: true,
        txHash: txHash.transactionHash,
        blockNumber: txHash.blockNumber,
        gasUsed: txHash.gasUsed,
        from: fromAddress,
        to: toAddress,
        amount: amount,
        currency: 'ETH',
        network: 'ethereum',
        explorerUrl: `https://etherscan.io/tx/${txHash.transactionHash}`
      };
      
    } catch (error) {
      console.error('❌ ETH transaction failed:', error);
      throw error;
    }
  }

  /**
   * Send ERC-20 token transaction
   */
  async sendERC20Transaction(wallet, currency, toAddress, amount) {
    try {
      const tokenContracts = {
        'USDT': '0xdAC17F958D2ee523a2206206994597C13D831ec7',
        'USDC': '0xA0b86a33E6441b8e8b0F8A8A4e0b0e5B9F0b0e5B'
      };
      
      const contractAddress = tokenContracts[currency];
      if (!contractAddress) {
        throw new Error(`Contract address not found for ${currency}`);
      }
      
      // ERC-20 transfer function
      const transferABI = [{
        "constant": false,
        "inputs": [
          {"name": "_to", "type": "address"},
          {"name": "_value", "type": "uint256"}
        ],
        "name": "transfer",
        "outputs": [{"name": "", "type": "bool"}],
        "type": "function"
      }];
      
      const ethWeb3 = new Web3(BLOCKCHAIN_CONFIG.ETHEREUM_MAINNET.rpcUrl);
      const contract = new ethWeb3.eth.Contract(transferABI, contractAddress);
      
      // Convert amount to token decimals (USDT/USDC = 6 decimals)
      const amountInDecimals = Math.floor(amount * Math.pow(10, 6));
      
      // Encode transfer function call
      const data = contract.methods.transfer(toAddress, amountInDecimals).encodeABI();
      
      const fromAddress = wallet.address;
      const privateKey = Buffer.from(wallet.privateKey, 'hex');
      
      const nonce = await ethWeb3.eth.getTransactionCount(fromAddress, 'pending');
      const gasPrice = await ethWeb3.eth.getGasPrice();
      
      const gasEstimate = await ethWeb3.eth.estimateGas({
        from: fromAddress,
        to: contractAddress,
        data: data
      });
      
      const txObject = {
        nonce: ethWeb3.utils.toHex(nonce),
        gasLimit: ethWeb3.utils.toHex(gasEstimate),
        gasPrice: ethWeb3.utils.toHex(gasPrice),
        to: contractAddress,
        value: '0x0',
        data: data
      };
      
      const ethCommon = new Common({ chain: Chain.Mainnet, hardfork: 'london' });
      const tx = Transaction.fromTxData(txObject, { common: ethCommon });
      const signedTx = tx.sign(privateKey);
      
      const serializedTx = signedTx.serialize();
      const txHash = await ethWeb3.eth.sendSignedTransaction('0x' + serializedTx.toString('hex'));
      
      console.log(`✅ ${currency} transaction sent! Hash: ${txHash.transactionHash}`);
      
      return {
        success: true,
        txHash: txHash.transactionHash,
        blockNumber: txHash.blockNumber,
        gasUsed: txHash.gasUsed,
        from: fromAddress,
        to: toAddress,
        amount: amount,
        currency: currency,
        network: 'ethereum',
        explorerUrl: `https://etherscan.io/tx/${txHash.transactionHash}`
      };
      
    } catch (error) {
      console.error(`❌ ${currency} transaction failed:`, error);
      throw error;
    }
  }

  /**
   * Get transaction status and confirmations
   */
  async getTransactionStatus(txHash, currency) {
    try {
      let web3Instance;
      
      switch (currency) {
        case 'BNB':
          web3Instance = this.web3; // BSC
          break;
        case 'ETH':
        case 'USDT':
        case 'USDC':
          web3Instance = new Web3(BLOCKCHAIN_CONFIG.ETHEREUM_MAINNET.rpcUrl);
          break;
        default:
          throw new Error(`Transaction status check not supported for ${currency}`);
      }
      
      const receipt = await web3Instance.eth.getTransactionReceipt(txHash);
      if (!receipt) {
        return { status: 'pending', confirmations: 0 };
      }
      
      const currentBlock = await web3Instance.eth.getBlockNumber();
      const confirmations = currentBlock - receipt.blockNumber;
      
      return {
        status: receipt.status ? 'confirmed' : 'failed',
        confirmations: confirmations,
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed,
        transactionHash: txHash
      };
      
    } catch (error) {
      console.error(`❌ Error getting transaction status for ${txHash}:`, error);
      return { status: 'error', error: error.message };
    }
  }
}

module.exports = { BlockchainWallet, BLOCKCHAIN_CONFIG, NETWORK_CONFIG };
