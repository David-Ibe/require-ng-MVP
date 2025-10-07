export interface RatePair {
  from: string;
  to: string;
  label: string;
}

// Major fiat pairs we care about in the app (prioritize NGN)
export const MAJOR_FIAT_PAIRS: RatePair[] = [
  { from: 'USD', to: 'NGN', label: 'USD ➜ NGN' },
  { from: 'EUR', to: 'NGN', label: 'EUR ➜ NGN' },
  { from: 'GBP', to: 'NGN', label: 'GBP ➜ NGN' },
  { from: 'USD', to: 'EUR', label: 'USD ➜ EUR' },
  { from: 'USD', to: 'GBP', label: 'USD ➜ GBP' },
  { from: 'EUR', to: 'USD', label: 'EUR ➜ USD' },
  { from: 'GBP', to: 'USD', label: 'GBP ➜ USD' },
];

// Popular crypto pairs shown in the UI
// We include both USD and NGN pairs to feed each section in Rates.tsx
export const POPULAR_CRYPTO_PAIRS: RatePair[] = [
  // USD pairs
  { from: 'BTC', to: 'USD', label: 'BTC/USD' },
  { from: 'ETH', to: 'USD', label: 'ETH/USD' },
  { from: 'BNB', to: 'USD', label: 'BNB/USD' },
  { from: 'SOL', to: 'USD', label: 'SOL/USD' },
  { from: 'XRP', to: 'USD', label: 'XRP/USD' },
  { from: 'USDT', to: 'USD', label: 'USDT/USD' },

  // NGN pairs
  { from: 'BTC', to: 'NGN', label: 'BTC/NGN' },
  { from: 'ETH', to: 'NGN', label: 'ETH/NGN' },
  { from: 'BNB', to: 'NGN', label: 'BNB/NGN' },
  { from: 'SOL', to: 'NGN', label: 'SOL/NGN' },
  { from: 'XRP', to: 'NGN', label: 'XRP/NGN' },
  { from: 'USDT', to: 'NGN', label: 'USDT/NGN' },
];

