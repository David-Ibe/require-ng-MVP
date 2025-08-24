const { Web3 } = require('web3');
const logger = require('../utils/logger');

class EthereumService {
  constructor() {
    this.web3 = null;
    this.usdtContract = null;
    this.usdtContractAddress = process.env.USDT_CONTRACT_ADDRESS_ERC20 || '0xdAC17F958D2ee523a2206206994597C13D831ec7';
    
    // USDT Contract ABI (simplified - only the methods we need)
    this.usdtAbi = [
      {
        "constant": true,
        "inputs": [{"name": "_owner", "type": "address"}],
        "name": "balanceOf",
        "outputs": [{"name": "balance", "type": "uint256"}],
        "type": "function"
      },
      {
        "constant": false,
        "inputs": [
          {"name": "_to", "type": "address"},
          {"name": "_value", "type": "uint256"}
        ],
        "name": "transfer",
        "outputs": [{"name": "", "type": "bool"}],
        "type": "function"
      },
      {
        "constant": true,
        "inputs": [],
        "name": "decimals",
        "outputs": [{"name": "", "type": "uint8"}],
        "type": "function"
      }
    ];
  }

  initialize() {
    if (!this.web3) {
      this.web3 = new Web3(process.env.ETHEREUM_NETWORK_URL || 'https://mainnet.infura.io/v3/your-project-id');
      this.usdtContract = new this.web3.eth.Contract(this.usdtAbi, this.usdtContractAddress);
    }
  }

  // Generate new wallet
  generateWallet() {
    try {
      this.initialize();
      const account = this.web3.eth.accounts.create();
      
      return {
        success: true,
        data: {
          address: account.address,
          privateKey: account.privateKey
        }
      };
    } catch (error) {
      logger.error('Ethereum wallet generation error:', error);
      return {
        success: false,
        error: 'Failed to generate wallet'
      };
    }
  }

  // Get ETH balance
  async getEthBalance(address) {
    try {
      this.initialize();
      const balanceWei = await this.web3.eth.getBalance(address);
      const balanceEth = this.web3.utils.fromWei(balanceWei, 'ether');
      
      return {
        success: true,
        data: {
          balance: balanceEth,
          balanceWei: balanceWei
        }
      };
    } catch (error) {
      logger.error('Ethereum ETH balance error:', error);
      return {
        success: false,
        error: 'Failed to get ETH balance'
      };
    }
  }

  // Get USDT balance
  async getUsdtBalance(address) {
    try {
      this.initialize();
      const balance = await this.usdtContract.methods.balanceOf(address).call();
      const decimals = await this.usdtContract.methods.decimals().call();
      const balanceUsdt = (parseFloat(balance) / Math.pow(10, decimals)).toFixed(6);
      
      return {
        success: true,
        data: {
          balance: balanceUsdt,
          balanceRaw: balance
        }
      };
    } catch (error) {
      logger.error('Ethereum USDT balance error:', error);
      return {
        success: false,
        error: 'Failed to get USDT balance'
      };
    }
  }

  // Send ETH
  async sendEth(fromPrivateKey, toAddress, amount) {
    try {
      const account = this.web3.eth.accounts.privateKeyToAccount(fromPrivateKey);
      const fromAddress = account.address;
      
      // Get nonce
      const nonce = await this.web3.eth.getTransactionCount(fromAddress, 'pending');
      
      // Get gas price
      const gasPrice = await this.web3.eth.getGasPrice();
      
      // Create transaction
      const transaction = {
        from: fromAddress,
        to: toAddress,
        value: this.web3.utils.toWei(amount.toString(), 'ether'),
        gas: 21000,
        gasPrice: gasPrice,
        nonce: nonce
      };
      
      // Sign transaction
      const signedTransaction = await account.signTransaction(transaction);
      
      // Send transaction
      const receipt = await this.web3.eth.sendSignedTransaction(signedTransaction.rawTransaction);
      
      logger.info('Ethereum ETH transfer successful:', {
        txHash: receipt.transactionHash,
        from: fromAddress,
        to: toAddress,
        amount
      });
      
      return {
        success: true,
        data: {
          txHash: receipt.transactionHash,
          from: fromAddress,
          to: toAddress,
          amount,
          blockNumber: receipt.blockNumber,
          gasUsed: receipt.gasUsed
        }
      };
    } catch (error) {
      logger.error('Ethereum ETH transfer error:', error);
      return {
        success: false,
        error: error.message || 'Failed to send ETH'
      };
    }
  }

  // Send USDT
  async sendUsdt(fromPrivateKey, toAddress, amount) {
    try {
      const account = this.web3.eth.accounts.privateKeyToAccount(fromPrivateKey);
      const fromAddress = account.address;
      
      // Get decimals
      const decimals = await this.usdtContract.methods.decimals().call();
      const amountWei = this.web3.utils.toBN(amount * Math.pow(10, decimals));
      
      // Get nonce
      const nonce = await this.web3.eth.getTransactionCount(fromAddress, 'pending');
      
      // Get gas price
      const gasPrice = await this.web3.eth.getGasPrice();
      
      // Estimate gas
      const gasEstimate = await this.usdtContract.methods
        .transfer(toAddress, amountWei)
        .estimateGas({ from: fromAddress });
      
      // Create transaction data
      const txData = this.usdtContract.methods
        .transfer(toAddress, amountWei)
        .encodeABI();
      
      // Create transaction
      const transaction = {
        from: fromAddress,
        to: this.usdtContractAddress,
        data: txData,
        gas: Math.floor(gasEstimate * 1.2), // Add 20% buffer
        gasPrice: gasPrice,
        nonce: nonce
      };
      
      // Sign transaction
      const signedTransaction = await account.signTransaction(transaction);
      
      // Send transaction
      const receipt = await this.web3.eth.sendSignedTransaction(signedTransaction.rawTransaction);
      
      logger.info('Ethereum USDT transfer successful:', {
        txHash: receipt.transactionHash,
        from: fromAddress,
        to: toAddress,
        amount
      });
      
      return {
        success: true,
        data: {
          txHash: receipt.transactionHash,
          from: fromAddress,
          to: toAddress,
          amount,
          blockNumber: receipt.blockNumber,
          gasUsed: receipt.gasUsed
        }
      };
    } catch (error) {
      logger.error('Ethereum USDT transfer error:', error);
      return {
        success: false,
        error: error.message || 'Failed to send USDT'
      };
    }
  }

  // Get transaction details
  async getTransaction(txHash) {
    try {
      const transaction = await this.web3.eth.getTransaction(txHash);
      const receipt = await this.web3.eth.getTransactionReceipt(txHash);
      
      return {
        success: true,
        data: {
          transaction,
          receipt
        }
      };
    } catch (error) {
      logger.error('Ethereum get transaction error:', error);
      return {
        success: false,
        error: 'Failed to get transaction details'
      };
    }
  }

  // Get current block number
  async getCurrentBlockNumber() {
    try {
      const blockNumber = await this.web3.eth.getBlockNumber();
      
      return {
        success: true,
        data: { blockNumber }
      };
    } catch (error) {
      logger.error('Ethereum get block number error:', error);
      return {
        success: false,
        error: 'Failed to get current block number'
      };
    }
  }

  // Validate Ethereum address
  isValidAddress(address) {
    this.initialize();
    return this.web3.utils.isAddress(address);
  }

  // Get gas price in gwei
  async getGasPrice() {
    try {
      this.initialize();
      const gasPrice = await this.web3.eth.getGasPrice();
      const gasPriceGwei = this.web3.utils.fromWei(gasPrice, 'gwei');
      
      return {
        success: true,
        data: {
          gasPrice: gasPriceGwei,
          gasPriceWei: gasPrice
        }
      };
    } catch (error) {
      logger.error('Ethereum gas price error:', error);
      return {
        success: false,
        error: 'Failed to get gas price'
      };
    }
  }

  // Estimate gas for ETH transfer
  async estimateEthGas(fromAddress, toAddress, amount) {
    try {
      this.initialize();
      const gasEstimate = await this.web3.eth.estimateGas({
        from: fromAddress,
        to: toAddress,
        value: this.web3.utils.toWei(amount.toString(), 'ether')
      });
      
      return {
        success: true,
        data: { gasEstimate }
      };
    } catch (error) {
      logger.error('Ethereum gas estimation error:', error);
      return {
        success: false,
        error: 'Failed to estimate gas'
      };
    }
  }

  // Estimate gas for USDT transfer
  async estimateUsdtGas(fromAddress, toAddress, amount) {
    try {
      this.initialize();
      const decimals = await this.usdtContract.methods.decimals().call();
      const amountWei = this.web3.utils.toBN(amount * Math.pow(10, decimals));
      
      const gasEstimate = await this.usdtContract.methods
        .transfer(toAddress, amountWei)
        .estimateGas({ from: fromAddress });
      
      return {
        success: true,
        data: { gasEstimate }
      };
    } catch (error) {
      logger.error('Ethereum USDT gas estimation error:', error);
      return {
        success: false,
        error: 'Failed to estimate gas for USDT transfer'
      };
    }
  }

  // Get ETH price (placeholder - would typically call a price API)
  async getEthPrice() {
    try {
      // This would typically call a price API like CoinGecko
      return {
        success: true,
        data: {
          price: 2000, // USD placeholder
          currency: 'USD'
        }
      };
    } catch (error) {
      logger.error('Ethereum price fetch error:', error);
      return {
        success: false,
        error: 'Failed to get ETH price'
      };
    }
  }
}

module.exports = new EthereumService();
