import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface CryptoData {
  usd: number;
  ngn: number;
  symbol: string;
  market_cap?: number;
  volume_24h?: number;
  price_change_24h?: number;
  price_change_percentage_24h?: number;
}

interface CryptoPrices {
  [key: string]: CryptoData;
}

interface RealTimeRatesContextType {
  rates: CryptoPrices;
  cryptoPrices: CryptoPrices;
  usdToNgnRate: number;
  loading: boolean;
  error: string | null;
  lastUpdated: Date | null;
  refreshCooldown: number;
  refreshRates: () => Promise<void>;
  forceRefreshRates: () => Promise<void>;
  fetchCryptoPrices: () => Promise<void>;
  convertToUSD: (cryptoType: string, amount: number) => number;
  convertToNGN: (cryptoType: string, amount: number) => number;
  formatCurrency: (amount: number, currency: 'USD' | 'NGN') => string;
  getCryptoPrice: (symbol: string) => number;
  getCryptoPriceChange: (symbol: string) => number;
  getCryptoMarketCap: (symbol: string) => number;
  getCryptoVolume: (symbol: string) => number;
  formatCryptoPrice: (price: number, currency: 'USD' | 'NGN') => string;
  getFormattedCryptoPrice: (symbol: string, currency: 'USD' | 'NGN') => string;
  getRate: (fromCurrency: string, toCurrency: string) => number;
}

const RealTimeRatesContext = createContext<RealTimeRatesContextType | undefined>(undefined);

export const useRealTimeRates = () => {
  const context = useContext(RealTimeRatesContext);
  if (!context) {
    throw new Error('useRealTimeRates must be used within a RealTimeRatesProvider');
  }
  return context;
};

interface RealTimeRatesProviderProps {
  children: ReactNode;
}

export const RealTimeRatesProvider: React.FC<RealTimeRatesProviderProps> = ({ children }) => {
  const [rates, setRates] = useState<CryptoPrices>({});
  const [cryptoPrices, setCryptoPrices] = useState<CryptoPrices>({});
  const [usdToNgnRate, setUsdToNgnRate] = useState<number>(1600);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [lastRefreshTime, setLastRefreshTime] = useState<number>(0);
  const [refreshCooldown, setRefreshCooldown] = useState<number>(0);

  const fetchRates = async () => {
    // Skip API calls if we're on the Firebase wallet page (it has its own rates)
    if (window.location.pathname === '/firebase-wallet') {
      console.log('🚫 Skipping exchange rates API call on Firebase wallet page');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      // Use our new ExchangeRate API endpoint with force refresh to ensure real-time data
      const response = await fetch('/api/exchange-rates/live?refresh=true', {
        headers: {
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch exchange rates');
      }

      const data = await response.json();
      
      if (data.success && data.data) {
        const { fiat, crypto } = data.data;
        
        // Transform the data to our format
        const transformedRates: CryptoPrices = {};
        
        // Add fiat rates
        Object.entries(fiat).forEach(([currency, rateData]) => {
          const data = rateData as any;
          transformedRates[currency] = {
            usd: currency === 'USD' ? 1 : data, // For non-USD currencies, the rate is already in USD terms
            ngn: currency === 'NGN' ? data : (data * fiat.NGN), // Convert to NGN using the NGN rate
            symbol: currency
          };
        });
        
        // Add crypto rates
        Object.entries(crypto).forEach(([symbol, cryptoData]) => {
          const data = cryptoData as any;
          transformedRates[symbol] = {
            usd: data.USD || 0,
            ngn: data.NGN || 0,
            symbol: symbol,
            price_change_24h: data.change_24h || 0,
            price_change_percentage_24h: data.change_24h || 0
          };
        });
        
        setRates(transformedRates);
        setCryptoPrices(transformedRates);
        setUsdToNgnRate(fiat.NGN || 1600);
        setLastUpdated(new Date());
        
        console.log('✅ Real-time rates updated successfully:', {
          fiatCount: Object.keys(fiat).length,
          cryptoCount: Object.keys(crypto).length,
          usdToNgn: fiat.NGN,
          timestamp: new Date().toISOString()
        });
        
        // Log API quota conservation message
        console.log('💡 API Quota Conservation: Rates will refresh automatically every 30 minutes');
      } else {
        throw new Error(data.message || 'Failed to fetch rates');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
      console.error('Error fetching exchange rates:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchCryptoPrices = async () => {
    await fetchRates();
  };

  const refreshRates = async () => {
    // Skip API calls if we're on the Firebase wallet page (it has its own rates)
    if (window.location.pathname === '/firebase-wallet') {
      console.log('🚫 Skipping exchange rates refresh on Firebase wallet page');
      return;
    }

    const now = Date.now();
    const cooldownMs = 60000; // 1 minute cooldown between manual refreshes for uniform rates
    
    if (now - lastRefreshTime < cooldownMs) {
      const remainingCooldown = Math.ceil((cooldownMs - (now - lastRefreshTime)) / 1000);
      setRefreshCooldown(remainingCooldown);
      console.log(`⏳ Manual refresh cooldown: ${remainingCooldown}s remaining (uniform rate protection)`);
      return;
    }
    
    setLastRefreshTime(now);
    setRefreshCooldown(0);
    await fetchRates();
  };

  // Force refresh rates for critical operations (wallet calculations, etc.)
  const forceRefreshRates = async () => {
    console.log('🚀 Force refreshing rates for critical operation...');
    setLastRefreshTime(Date.now());
    setRefreshCooldown(0);
    await fetchRates();
  };

  const convertToUSD = (cryptoType: string, amount: number): number => {
    const rate = rates[cryptoType];
    if (rate && rate.usd) {
      return amount * rate.usd;
    }
    return 0;
  };

  const convertToNGN = (cryptoType: string, amount: number): number => {
    const rate = rates[cryptoType];
    if (rate && rate.ngn) {
      return amount * rate.ngn;
    }
    return 0;
  };

  const formatCurrency = (amount: number, currency: 'USD' | 'NGN'): string => {
    if (currency === 'USD') {
      return `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    } else {
      return `₦${amount.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    }
  };

  const getCryptoPrice = (symbol: string): number => {
    const crypto = cryptoPrices[symbol];
    return crypto ? crypto.usd : 0;
  };

  const getCryptoPriceChange = (symbol: string): number => {
    const crypto = cryptoPrices[symbol];
    return crypto ? (crypto.price_change_percentage_24h || 0) : 0;
  };

  const getCryptoMarketCap = (symbol: string): number => {
    const crypto = cryptoPrices[symbol];
    return crypto ? (crypto.market_cap || 0) : 0;
  };

  const getCryptoVolume = (symbol: string): number => {
    const crypto = cryptoPrices[symbol];
    return crypto ? (crypto.volume_24h || 0) : 0;
  };

  const formatCryptoPrice = (price: number, currency: 'USD' | 'NGN'): string => {
    // Ensure price is a valid number
    const numericPrice = typeof price === 'number' ? price : parseFloat(price) || 0;
    
    if (currency === 'USD') {
      if (numericPrice >= 1) {
        return `$${numericPrice.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
      } else {
        return `$${numericPrice.toFixed(6)}`;
      }
    } else {
      if (numericPrice >= 1) {
        return `₦${numericPrice.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
      } else {
        return `₦${numericPrice.toFixed(6)}`;
      }
    }
  };

  // Helper function to get formatted crypto price by symbol
  const getFormattedCryptoPrice = (symbol: string, currency: 'USD' | 'NGN'): string => {
    const price = getCryptoPrice(symbol);
    return formatCryptoPrice(price, currency);
  };

  // Get exchange rate between two currencies
  const getRate = (fromCurrency: string, toCurrency: string): number => {
    if (fromCurrency === toCurrency) return 1;
    
    // Handle fiat to fiat conversions
    if (fromCurrency === 'USD' && toCurrency === 'NGN') {
      return usdToNgnRate;
    }
    if (fromCurrency === 'NGN' && toCurrency === 'USD') {
      return 1 / usdToNgnRate;
    }
    if (fromCurrency === 'EUR' && toCurrency === 'NGN') {
      const eurRate = rates['EUR']?.usd || 1;
      return eurRate * usdToNgnRate;
    }
    if (fromCurrency === 'GBP' && toCurrency === 'NGN') {
      const gbpRate = rates['GBP']?.usd || 1;
      return gbpRate * usdToNgnRate;
    }
    
    // Handle crypto conversions
    const fromCrypto = cryptoPrices[fromCurrency];
    const toCrypto = cryptoPrices[toCurrency];
    
    if (fromCrypto && toCrypto) {
      // Convert through USD
      return fromCrypto.usd / toCrypto.usd;
    }
    
    // Handle crypto to fiat conversions
    if (fromCrypto && toCurrency === 'USD') {
      return fromCrypto.usd;
    }
    if (fromCrypto && toCurrency === 'NGN') {
      return fromCrypto.ngn;
    }
    if (toCrypto && fromCurrency === 'USD') {
      return 1 / toCrypto.usd;
    }
    if (toCrypto && fromCurrency === 'NGN') {
      return 1 / toCrypto.ngn;
    }
    
    // Default fallback
    return 0;
  };

  useEffect(() => {
    fetchRates();

    // Refresh rates every 5 minutes to match backend cache TTL for uniform rates
    const interval = setInterval(fetchRates, 300000);

    return () => clearInterval(interval);
  }, []);

  // Cooldown countdown effect
  useEffect(() => {
    if (refreshCooldown > 0) {
      const countdown = setInterval(() => {
        setRefreshCooldown(prev => {
          if (prev <= 1) {
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      return () => clearInterval(countdown);
    }
  }, [refreshCooldown]);

  const value: RealTimeRatesContextType = {
    rates,
    cryptoPrices,
    usdToNgnRate,
    loading,
    error,
    lastUpdated,
    refreshCooldown,
    refreshRates,
    forceRefreshRates,
    fetchCryptoPrices,
    convertToUSD,
    convertToNGN,
    formatCurrency,
    getCryptoPrice,
    getCryptoPriceChange,
    getCryptoMarketCap,
    getCryptoVolume,
    formatCryptoPrice,
    getFormattedCryptoPrice,
    getRate
  };

  return (
    <RealTimeRatesContext.Provider value={value}>
      {children}
    </RealTimeRatesContext.Provider>
  );
};
