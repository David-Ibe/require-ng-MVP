import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

// Interface for cryptocurrency data
interface CryptoData {
  usd: number;
  ngn: number;
  symbol: string;
  market_cap: number;
  volume_24h: number;
  price_change_24h: number;
  price_change_percentage_24h: number;
}

// Interface for rates object
interface CryptoPrices {
  [key: string]: CryptoData;
}

// Interface for context value
interface RealTimeRatesContextType {
  rates: CryptoPrices;
  usdToNgnRate: number;
  loading: boolean;
  error: string | null;
  lastUpdated: Date | null;
  refreshCooldown: number;
  refreshRates: () => Promise<void>;
  forceRefreshRates: () => Promise<void>;
  convertToUSD: (symbol: string, amount: number) => number;
  convertToNGN: (symbol: string, amount: number) => number;
  formatCurrency: (amount: number, currency: 'USD' | 'NGN') => string;
  getCryptoPrice: (symbol: string) => number;
  getCryptoPriceChange: (symbol: string) => number;
  getCryptoMarketCap: (symbol: string) => number;
  getCryptoVolume: (symbol: string) => number;
  formatCryptoPrice: (price: number, currency: 'USD' | 'NGN') => string;
  getFormattedCryptoPrice: (symbol: string, currency: 'USD' | 'NGN') => string;
  getRate: (fromCurrency: string, toCurrency: string) => number;
}

// Create context
const RealTimeRatesContext = createContext<RealTimeRatesContextType | undefined>(undefined);

// Custom hook to access context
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
  const [usdToNgnRate, setUsdToNgnRate] = useState<number>(0); // No hardcoded fallback
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [lastRefreshTime, setLastRefreshTime] = useState<number>(0);

  // Fetch exchange rates from API
  const fetchRates = async (force = false) => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(`/api/exchange-rates/live${force ? '?refresh=true' : ''}`, {
        headers: { 'Content-Type': 'application/json' },
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `API error: ${response.status}`);
      }

      const { success, data } = await response.json();
      if (!success || !data?.fiat || !data?.crypto) {
        throw new Error('Invalid API response format');
      }

      const { fiat, crypto } = data;
      const transformedRates: CryptoPrices = {};

      // Process fiat rates
      Object.entries(fiat as Record<string, number>).forEach(([currency, rate]) => {
        transformedRates[currency] = {
          usd: currency === 'USD' ? 1 : rate,
          ngn: currency === 'NGN' ? rate : rate * fiat.NGN,
          symbol: currency,
          market_cap: 0,
          volume_24h: 0,
          price_change_24h: 0,
          price_change_percentage_24h: 0,
        };
      });

      // Process crypto rates
      Object.entries(crypto as Record<string, {
        USD: number;
        NGN: number;
        change_24h: number;
        market_cap?: number;
        volume_24h?: number;
      }>).forEach(([symbol, cryptoData]) => {
        transformedRates[symbol] = {
          usd: cryptoData.USD || 0,
          ngn: cryptoData.NGN || 0,
          symbol,
          market_cap: cryptoData.market_cap ?? 0,
          volume_24h: cryptoData.volume_24h ?? 0,
          price_change_24h: cryptoData.change_24h || 0,
          price_change_percentage_24h: cryptoData.change_24h || 0,
        };
      });

      setRates(transformedRates);
      setUsdToNgnRate(fiat.NGN || 0);
      setLastUpdated(new Date());
      setLastRefreshTime(Date.now());

      console.log('✅ Rates updated:', {
        fiatCount: Object.keys(fiat).length,
        cryptoCount: Object.keys(crypto).length,
        usdToNgn: fiat.NGN,
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch rates';
      setError(message);
      console.error('Error fetching rates:', err);
    } finally {
      setLoading(false);
    }
  };

  // Refresh rates with cooldown
  const refreshRates = async () => {
    const now = Date.now();
    const cooldownMs = 60_000; // 1 minute cooldown
    if (now - lastRefreshTime < cooldownMs) {
      const remaining = Math.ceil((cooldownMs - (now - lastRefreshTime)) / 1000);
      console.log(`⏳ Refresh cooldown: ${remaining}s remaining`);
      return;
    }
    await fetchRates();
  };

  // Force refresh for critical operations
  const forceRefreshRates = async () => {
    console.log('🚀 Force refreshing rates...');
    await fetchRates(true);
  };

  // Convert crypto amount to USD
  const convertToUSD = (symbol: string, amount: number): number => {
    return (rates[symbol]?.usd ?? 0) * amount;
  };

  // Convert crypto amount to NGN
  const convertToNGN = (symbol: string, amount: number): number => {
    return (rates[symbol]?.ngn ?? 0) * amount;
  };

  // Format currency amount
  const formatCurrency = (amount: number, currency: 'USD' | 'NGN'): string => {
    const formatter = new Intl.NumberFormat(currency === 'USD' ? 'en-US' : 'en-NG', {
      style: 'currency',
      currency,
      minimumFractionDigits: amount >= 1 ? 2 : 6,
      maximumFractionDigits: amount >= 1 ? 2 : 6,
    });
    return formatter.format(amount);
  };

  // Get crypto price in USD
  const getCryptoPrice = (symbol: string): number => {
    return rates[symbol]?.usd ?? 0;
  };

  // Get 24h price change percentage
  const getCryptoPriceChange = (symbol: string): number => {
    return rates[symbol]?.price_change_percentage_24h ?? 0;
  };

  // Get market cap
  const getCryptoMarketCap = (symbol: string): number => {
    return rates[symbol]?.market_cap ?? 0;
  };

  // Get 24h volume
  const getCryptoVolume = (symbol: string): number => {
    return rates[symbol]?.volume_24h ?? 0;
  };

  // Format crypto price
  const formatCryptoPrice = (price: number, currency: 'USD' | 'NGN'): string => {
    return formatCurrency(price, currency);
  };

  // Get formatted crypto price by symbol
  const getFormattedCryptoPrice = (symbol: string, currency: 'USD' | 'NGN'): string => {
    return formatCurrency(getCryptoPrice(symbol), currency);
  };

  // Get exchange rate between two currencies
  const getRate = (fromCurrency: string, toCurrency: string): number => {
    if (fromCurrency === toCurrency) return 1;

    const fromRate = rates[fromCurrency];
    const toRate = rates[toCurrency];

    if (!fromRate || !toRate) return 0;

    if (fromCurrency === 'USD' && toCurrency === 'NGN') return usdToNgnRate;
    if (fromCurrency === 'NGN' && toCurrency === 'USD') return usdToNgnRate ? 1 / usdToNgnRate : 0;

    // Convert through USD
    return fromRate.usd && toRate.usd ? fromRate.usd / toRate.usd : 0;
  };

  // Initial fetch and periodic refresh
  useEffect(() => {
    // Skip initial fetch for specific routes if needed (configurable)
    if (window.location.pathname === '/firebase-wallet') {
      console.log('🚫 Skipping rates fetch on Firebase wallet page');
      return;
    }

    fetchRates();

    const interval = setInterval(() => fetchRates(), 300_000); // 5 minutes
    return () => clearInterval(interval);
  }, []);

  // Cooldown countdown
  const refreshCooldown = lastRefreshTime
    ? Math.max(0, Math.ceil((60_000 - (Date.now() - lastRefreshTime)) / 1000))
    : 0;

  const value: RealTimeRatesContextType = {
    rates,
    usdToNgnRate,
    loading,
    error,
    lastUpdated,
    refreshCooldown,
    refreshRates,
    forceRefreshRates,
    convertToUSD,
    convertToNGN,
    formatCurrency,
    getCryptoPrice,
    getCryptoPriceChange,
    getCryptoMarketCap,
    getCryptoVolume,
    formatCryptoPrice,
    getFormattedCryptoPrice,
    getRate,
  };

  return <RealTimeRatesContext.Provider value={value}>{children}</RealTimeRatesContext.Provider>;
};