export const FEATURE_FLAGS = {
  // Symbol-based flags (used by UI filtering)
  enableBTC: true,
  enableETH: true,
  enableBNB: true,
  enableUSDT: true,
  enableSOL: true,
  enableXRP: true,
  enableLTC: true,

  // Legacy name-based flags (kept for backward compatibility)
  enableBitcoin: true,
  enableEthereum: true,
  enableUSDT: true,
  enableRipple: false,
  enableBatchTransactions: false,
} as const;

export type FeatureFlags = typeof FEATURE_FLAGS;


