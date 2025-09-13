class Standards {
  static getDepositStandard(symbol, network) {
    // Return basic deposit standards for different cryptocurrencies
    const standards = {
      'BTC': {
        network: 'Bitcoin',
        type: 'UTXO',
        confirmations: 6,
        minAmount: 0.00001,
        maxAmount: 10,
        fee: 'Dynamic'
      },
      'ETH': {
        network: 'Ethereum',
        type: 'Account',
        confirmations: 12,
        minAmount: 0.001,
        maxAmount: 100,
        fee: 'Gas-based'
      },
      'USDT': {
        network: network || 'Ethereum',
        type: 'ERC-20',
        confirmations: 12,
        minAmount: 10,
        maxAmount: 100000,
        fee: 'Gas-based'
      },
      'USDC': {
        network: network || 'Ethereum',
        type: 'ERC-20',
        confirmations: 12,
        minAmount: 10,
        maxAmount: 100000,
        fee: 'Gas-based'
      },
      'BNB': {
        network: 'Binance Smart Chain',
        type: 'BEP-20',
        confirmations: 3,
        minAmount: 0.1,
        maxAmount: 1000,
        fee: 'Gas-based'
      },
      'TRX': {
        network: 'TRON',
        type: 'TRC-20',
        confirmations: 19,
        minAmount: 100,
        maxAmount: 1000000,
        fee: 'Energy-based'
      }
    };

    return standards[symbol] || {
      network: network || 'Unknown',
      type: 'Unknown',
      confirmations: 12,
      minAmount: 0.001,
      maxAmount: 1000,
      fee: 'Variable'
    };
  }
}

module.exports = Standards;
