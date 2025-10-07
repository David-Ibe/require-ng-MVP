const { ethers } = require('ethers');
const logger = require('../utils/logger');

class RpcFailoverService {
  constructor(name, endpoints, options = {}) {
    this.name = name;
    this.endpoints = endpoints.filter(Boolean);
    this.timeoutMs = options.timeoutMs || 8000;
    this.circuitOpenMs = options.circuitOpenMs || 30000;
    this.failCounts = new Map();
    this.circuitUntil = new Map();
    this.currentIndex = 0;
  }

  isCircuitOpen(url) {
    const until = this.circuitUntil.get(url) || 0;
    return Date.now() < until;
  }

  openCircuit(url) {
    this.circuitUntil.set(url, Date.now() + this.circuitOpenMs);
  }

  async withProvider(fn) {
    const tried = new Set();
    let lastError;
    for (let i = 0; i < this.endpoints.length; i++) {
      const idx = (this.currentIndex + i) % this.endpoints.length;
      const url = this.endpoints[idx];
      if (!url || tried.has(url) || this.isCircuitOpen(url)) continue;
      tried.add(url);
      try {
        const provider = new ethers.JsonRpcProvider(url, undefined, { staticNetwork: null });
        const result = await Promise.race([
          fn(provider),
          new Promise((_, rej) => setTimeout(() => rej(new Error('RPC timeout')), this.timeoutMs)),
        ]);
        this.currentIndex = idx; // stick to successful endpoint
        this.failCounts.set(url, 0);
        return result;
      } catch (e) {
        lastError = e;
        const fails = (this.failCounts.get(url) || 0) + 1;
        this.failCounts.set(url, fails);
        if (fails >= 2) this.openCircuit(url);
        logger.warn(`[RPC Failover:${this.name}] endpoint failed ${url}: ${e.message}`);
      }
    }
    throw lastError || new Error('No RPC endpoints available');
  }
}

module.exports = RpcFailoverService;




