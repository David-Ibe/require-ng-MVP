/**
 * Format cryptocurrency and fiat balance with smart decimal places
 * Removes unnecessary trailing zeros and provides clean display
 */
export const formatBalance = (balance: number | undefined | null, currency: string): string => {
  // Handle undefined, null, or NaN values
  const safeBalance = balance ?? 0;
  
  // For zero balances, show clean format
  if (safeBalance === 0) {
    return `0 ${currency}`;
  }
  
  // Format based on currency with smart decimal places
  if (currency === 'NGN') {
    return `NGN ${safeBalance.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  } else if (currency === 'USD') {
    return `$${safeBalance.toFixed(2)}`;
  } else if (currency === 'BTC') {
    // For BTC, show up to 8 decimals but remove trailing zeros
    return `${parseFloat(safeBalance.toFixed(8))} BTC`;
  } else if (currency === 'USDT' || currency === 'USDC') {
    // For stablecoins, show 2-4 decimals based on value
    if (safeBalance >= 1) {
      return `${safeBalance.toFixed(2)} ${currency}`;
    } else {
      return `${parseFloat(safeBalance.toFixed(4))} ${currency}`;
    }
  } else if (currency === 'ETH') {
    // For ETH, show up to 6 decimals but remove trailing zeros
    return `${parseFloat(safeBalance.toFixed(6))} ETH`;
  } else if (currency === 'BNB' || currency === 'SOL' || currency === 'DOT' || currency === 'MATIC' || currency === 'AVAX') {
    // For major altcoins, show up to 4 decimals but remove trailing zeros
    if (safeBalance >= 1) {
      return `${safeBalance.toFixed(2)} ${currency}`;
    } else {
      return `${parseFloat(safeBalance.toFixed(4))} ${currency}`;
    }
  } else if (currency === 'ADA') {
    // For ADA, show 2 decimals or more if needed
    if (safeBalance >= 1) {
      return `${safeBalance.toFixed(2)} ADA`;
    } else {
      return `${parseFloat(safeBalance.toFixed(4))} ADA`;
    }
  } else {
    // For other currencies, smart formatting
    if (safeBalance >= 1) {
      return `${safeBalance.toFixed(2)} ${currency}`;
    } else {
      return `${parseFloat(safeBalance.toFixed(6))} ${currency}`;
    }
  }
};

/**
 * Format balance for display in compact form (for cards, lists)
 */
export const formatBalanceCompact = (balance: number | undefined | null, currency: string): string => {
  const safeBalance = balance ?? 0;
  
  if (safeBalance === 0) {
    return `0 ${currency}`;
  }
  
  // For very large numbers, use compact notation
  if (safeBalance >= 1000000) {
    return `${(safeBalance / 1000000).toFixed(2)}M ${currency}`;
  } else if (safeBalance >= 1000) {
    return `${(safeBalance / 1000).toFixed(2)}K ${currency}`;
  }
  
  return formatBalance(balance, currency);
};

/**
 * Format USD value with proper currency symbol
 */
export const formatUSDValue = (value: number | undefined | null): string => {
  const safeValue = value ?? 0;
  
  if (safeValue === 0) {
    return '$0.00';
  }
  
  if (safeValue >= 1000000) {
    return `$${(safeValue / 1000000).toFixed(2)}M`;
  } else if (safeValue >= 1000) {
    return `$${(safeValue / 1000).toFixed(2)}K`;
  } else if (safeValue >= 1) {
    return `$${safeValue.toFixed(2)}`;
  } else {
    return `$${safeValue.toFixed(4)}`;
  }
};
