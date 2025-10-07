export type FeeContext = {
  fromCurrency: string;
  toCurrency: string;
  amount: number;
  paymentMethod?: 'bank' | 'card' | 'wallet' | '';
};

// NOTE: In production, fetch fee schedule from backend. This is a front-end shim.
export const calculateTransferFee = ({ amount, fromCurrency, paymentMethod }: FeeContext): number => {
  const baseFee = fromCurrency === 'NGN' ? 150 : 2.5;
  const pct = 0.015; // 1.5%

  // Simple payment-method adjustments (illustrative only)
  const methodMultiplier = paymentMethod === 'card' ? 1.2 : paymentMethod === 'wallet' ? 1.1 : 1.0;

  const percentageFee = amount * pct;
  return (baseFee + percentageFee) * methodMultiplier;
};


