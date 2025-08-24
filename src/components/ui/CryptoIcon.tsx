import React from 'react';

interface CryptoIconProps {
  symbol: string;
  size?: number;
  className?: string;
}

const CryptoIcon: React.FC<CryptoIconProps> = ({ symbol, size = 24, className = "" }) => {
  return (
    <div 
      className={`inline-flex items-center justify-center font-bold text-brand-charcoal-dark bg-gray-100 rounded-md ${className}`}
      style={{ 
        width: `${size}px`, 
        height: `${size}px`,
        fontSize: `${Math.max(10, size * 0.4)}px`
      }}
    >
      {symbol}
    </div>
  );
};

export default CryptoIcon;
