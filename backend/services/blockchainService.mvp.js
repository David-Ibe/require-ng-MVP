// Minimal blockchain service for MVP: BTC and USDT on TRON (TRC-20)
// Notes:
// - Keep code narrow in scope and highly readable
// - No dynamic network expansion; fail fast on unsupported currencies

const fetch = (...args) => import('node-fetch').then(({default: fetch}) => fetch(...args));
const { ethers } = require('ethers');

class BlockchainServiceMVP {
  constructor(options = {}) {
    this.config = {
      tronApiUrl: options.tronApiUrl || 'https://api.trongrid.io',
      // Public BTC API (read-only)
      bitcoinApiUrl: options.bitcoinApiUrl || 'https://blockstream.info/api',
      // USDT (TRC-20) mainnet contract
      trc20USDTContract: options.trc20USDTContract || 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t',
    };
  }

  // Guard supported assets
  assertSupported(symbol) {
    const supported = ['BTC', 'USDT-TRON'];
    if (!supported.includes(symbol)) {
      throw new Error(`Unsupported asset for MVP: ${symbol}`);
    }
  }

  // Address validation (basic but safe for MVP)
  isValidAddress(symbol, address) {
    if (symbol === 'BTC') {
      return typeof address === 'string' && (address.startsWith('1') || address.startsWith('3') || address.startsWith('bc1')) && address.length >= 26;
    }
    if (symbol === 'USDT-TRON') {
      return typeof address === 'string' && address.startsWith('T') && address.length >= 26;
    }
    return false;
  }

  // Read balance
  async getBalance(symbol, address) {
    this.assertSupported(symbol);
    if (!this.isValidAddress(symbol, address)) {
      throw new Error('Invalid address');
    }

    if (symbol === 'BTC') {
      // Use Blockstream API
      const res = await fetch(`${this.config.bitcoinApiUrl}/address/${address}`);
      if (!res.ok) throw new Error(`BTC balance fetch failed: ${res.status}`);
      const data = await res.json();
      const received = data.chain_stats?.funded_txo_sum || 0;
      const spent = data.chain_stats?.spent_txo_sum || 0;
      const balance = (received - spent) / 1e8;
      return balance.toString();
    }

    if (symbol === 'USDT-TRON') {
      // TRON TRC-20 token balance
      const res = await fetch(`${this.config.tronApiUrl}/v1/accounts/${address}/tokens/trc20/${this.config.trc20USDTContract}`);
      if (!res.ok) throw new Error(`TRON balance fetch failed: ${res.status}`);
      const data = await res.json();
      const raw = data?.data?.[0]?.balance || '0';
      const balance = Number(raw) / 1e6; // USDT has 6 decimals
      return balance.toString();
    }

    throw new Error('Unsupported asset');
  }

  // Build simple send skeletons (not broadcasting on-chain here; handled elsewhere)
  async buildTransfer({ symbol, fromAddress, toAddress, amount }) {
    this.assertSupported(symbol);
    if (!this.isValidAddress(symbol, toAddress)) throw new Error('Invalid recipient address');
    if (Number(amount) <= 0) throw new Error('Invalid amount');

    if (symbol === 'BTC') {
      // For MVP, we just return a transfer intent
      return {
        network: 'bitcoin',
        symbol: 'BTC',
        fromAddress,
        toAddress,
        amount: Number(amount),
        feeEstimate: 0.0001,
        note: 'BTC send prepared (sign/broadcast handled by higher-level service)'
      };
    }

    if (symbol === 'USDT-TRON') {
      return {
        network: 'tron',
        symbol: 'USDT',
        tokenStandard: 'TRC-20',
        contract: this.config.trc20USDTContract,
        fromAddress,
        toAddress,
        amount: Number(amount),
        decimals: 6,
        feeEstimate: 1, // in TRX-equivalent for guidance only
        note: 'USDT-TRON send prepared (sign/broadcast handled by higher-level service)'
      };
    }

    throw new Error('Unsupported asset');
  }
}

module.exports = new BlockchainServiceMVP();


