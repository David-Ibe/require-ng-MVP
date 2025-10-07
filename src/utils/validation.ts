export function validateCryptoAddress(address: string, network: string): boolean {
  if (!address || typeof address !== 'string') return false;
  const net = network.toLowerCase();
  switch (net) {
    case 'bitcoin':
      return address.startsWith('1') || address.startsWith('3') || address.startsWith('bc1');
    case 'ethereum':
      return /^0x[a-fA-F0-9]{40}$/.test(address);
    case 'bsc':
    case 'binance smart chain':
      return /^0x[a-fA-F0-9]{40}$/.test(address);
    case 'tron (trc-20)':
    case 'tron':
    case 'trc20':
      return /^T[1-9A-HJ-NP-Za-km-z]{25,34}$/.test(address);
    default:
      // Fallback minimal length check
      return address.length >= 26;
  }
}


