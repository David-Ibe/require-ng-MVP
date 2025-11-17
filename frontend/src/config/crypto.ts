import { FEATURE_FLAGS } from '@/config/featureFlags';

export type CryptoAsset = {
  symbol: 'BTC' | 'ETH' | 'BNB' | 'USDT' | 'SOL' | 'XRP' | 'LTC';
  name: string;
  network: 'Bitcoin' | 'Ethereum' | 'BSC' | 'Solana' | 'XRP Ledger' | 'Litecoin';
  color: string;
};

export const CRYPTO_CONFIG: Record<string, CryptoAsset> = {
  BTC: { symbol: 'BTC', name: 'Bitcoin', network: 'Bitcoin', color: 'orange' },
  ETH: { symbol: 'ETH', name: 'Ethereum', network: 'Ethereum', color: 'blue' },
  BNB: { symbol: 'BNB', name: 'Binance Coin', network: 'BSC', color: 'yellow' },
  USDT: { symbol: 'USDT', name: 'Tether', network: 'Ethereum', color: 'green' },
  SOL: { symbol: 'SOL', name: 'Solana', network: 'Solana', color: 'purple' },
  XRP: { symbol: 'XRP', name: 'XRP', network: 'XRP Ledger', color: 'indigo' },
  LTC: { symbol: 'LTC', name: 'Litecoin', network: 'Litecoin', color: 'gray' },
};

export const getEnabledAssets = () => {
  return Object.values(CRYPTO_CONFIG).filter(a => {
    // Support both enableBTC and enableBitcoin flag styles
    const symbolFlag = `enable${a.symbol}` as keyof typeof FEATURE_FLAGS;
    const nameFlag = a.symbol === 'BTC' ? 'enableBitcoin' : a.symbol === 'ETH' ? 'enableEthereum' : symbolFlag;
    return Boolean((FEATURE_FLAGS as any)[symbolFlag] ?? (FEATURE_FLAGS as any)[nameFlag]);
  });
};


