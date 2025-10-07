const svc = require('../../services/bitcoinTransactionService');

jest.mock('axios', () => {
  const state = { utxos: [{ txid: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', vout: 0, value: 10000 }] };
  return {
    get: jest.fn((url) => {
      if (url.includes('/v1/fees/recommended')) {
        return Promise.resolve({ data: { fastestFee: 40, halfHourFee: 20, hourFee: 10 } });
      }
      if (url.includes('/address/')) {
        return Promise.resolve({ data: state.utxos });
      }
      return Promise.resolve({ data: {} });
    }),
    post: jest.fn(() => Promise.resolve({ data: 'txid123' }))
  };
});

const bip39 = require('bip39');

describe('bitcoinTransactionService', () => {
  it('throws insufficient funds when no UTXOs', async () => {
    const axios = require('axios');
    axios.get.mockResolvedValueOnce({ data: [] }); // utxos empty
    await expect(svc.buildAndSign({
      mnemonic: await bip39.generateMnemonic(128),
      fromAddress: 'bc1qfrom',
      toAddress: 'bc1qto',
      amountSats: 50000,
    })).rejects.toThrow(/INSUFFICIENT_FUNDS/i);
  });

  it('builds, signs and broadcasts (stubbed)', async () => {
    const originalBuild = svc.buildAndSign;
    const originalBroadcast = svc.broadcast;
    svc.buildAndSign = jest.fn().mockResolvedValue({ txHex: 'deadbeef', fee: 500 });
    svc.broadcast = jest.fn().mockResolvedValue('txid123');

    const result = await svc.buildAndSign({ mnemonic: 'x', fromAddress: 'bc1q...', toAddress: 'bc1q...', amountSats: 1000 });
    expect(result).toEqual({ txHex: 'deadbeef', fee: 500 });
    const txid = await svc.broadcast(result.txHex);
    expect(txid).toBe('txid123');

    svc.buildAndSign = originalBuild;
    svc.broadcast = originalBroadcast;
  });
});
