const axios = require('axios');
const bitcoin = require('bitcoinjs-lib');
const ECPairFactory = require('ecpair').ECPairFactory;
const tinysecp = require('tiny-secp256k1');
const bip32 = require('bip32');
const bip39 = require('bip39');
const { networks } = bitcoin;
const logger = require('../utils/logger');

const ECPair = ECPairFactory(tinysecp);

class BitcoinTransactionService {
  constructor() {
    this.blockstreamApi = 'https://blockstream.info/api';
    this.mempoolApi = 'https://mempool.space/api';
    this.network = networks.bitcoin; // TODO: support testnet via env
  }

  async estimateFeeRate() {
    try {
      const { data } = await axios.get(`${this.mempoolApi}/v1/fees/recommended`);
      // Use half-hour fee as a balance between speed and cost
      return data.halfHourFee; // sats/vB
    } catch (error) {
      logger.warn('Fee estimation failed, defaulting to 20 sats/vB');
      return 20; // default sats/vB
    }
  }

  async fetchUtxos(address) {
    try {
      const { data } = await axios.get(`${this.blockstreamApi}/address/${address}/utxo`);
      return data || [];
    } catch (error) {
      logger.error('Failed to fetch UTXOs:', error.message);
      return [];
    }
  }

  async buildAndSign({ mnemonic, derivationPath = "m/84'/0'/0'/0/0", fromAddress, toAddress, amountSats, changeAddress }) {
    const seed = await bip39.mnemonicToSeed(mnemonic);
    const root = bip32.BIP32Factory(tinysecp).fromSeed(seed, this.network);
    const child = root.derivePath(derivationPath);
    const keyPair = ECPair.fromPrivateKey(child.privateKey);

    const utxos = await this.fetchUtxos(fromAddress);
    if (!utxos.length) {
      throw new Error('INSUFFICIENT_FUNDS: No UTXOs available');
    }

    const feeRate = await this.estimateFeeRate(); // sats/vB
    const psbt = new bitcoin.Psbt({ network: this.network });

    let totalIn = 0;
    for (const utxo of utxos) {
      // Assume P2WPKH witness UTXOs for modern bech32 addresses
      const p2wpkh = bitcoin.payments.p2wpkh({ pubkey: child.publicKey, network: this.network });
      psbt.addInput({
        hash: utxo.txid,
        index: utxo.vout,
        witnessUtxo: {
          script: p2wpkh.output,
          value: utxo.value,
        },
      });
      totalIn += utxo.value;
      if (totalIn >= amountSats) break;
    }

    if (totalIn < amountSats) {
      throw new Error('INSUFFICIENT_FUNDS: Not enough balance');
    }

    // Rough fee estimate: assume ~200 vbytes per input/output
    const inputs = psbt.data.inputs.length;
    const outputs = 2; // send + change
    const vbytes = inputs * 148 + outputs * 34 + 10;
    const fee = Math.ceil(vbytes * feeRate);

    const change = totalIn - amountSats - fee;
    if (change < 0) {
      throw new Error('INSUFFICIENT_FUNDS: Not enough to cover fees');
    }

    psbt.addOutput({ address: toAddress, value: amountSats });
    if (change > 546) {
      psbt.addOutput({ address: changeAddress || fromAddress, value: change });
    }

    for (let i = 0; i < psbt.data.inputs.length; i++) {
      const signer = {
        publicKey: keyPair.publicKey,
        sign: (hash) => {
          const sig = keyPair.sign(hash);
          return Buffer.isBuffer(sig) ? sig : Buffer.from(sig);
        },
      };
      psbt.signInput(i, signer);
    }
    psbt.finalizeAllInputs();
    const txHex = psbt.extractTransaction().toHex();
    return { txHex, fee };
  }

  async broadcast(txHex) {
    try {
      const { data } = await axios.post(`${this.blockstreamApi}/tx`, txHex, {
        headers: { 'Content-Type': 'text/plain' },
      });
      return data; // txid
    } catch (error) {
      logger.error('Broadcast failed:', error.response?.data || error.message);
      throw new Error('BROADCAST_FAILED');
    }
  }
}

module.exports = new BitcoinTransactionService();


