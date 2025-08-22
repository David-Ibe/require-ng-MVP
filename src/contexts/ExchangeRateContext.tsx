import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface ExchangeRateData {
  [key: string]: number;
}

interface CryptoPriceData {
  [key: string]: number;
}

interface ExchangeRateContextType {
  rates: ExchangeRateData;
  cryptoPrices: CryptoPriceData;
  loading: boolean;
  error: string;
  lastUpdated: Date | null;
  fetchRates: (baseCurrency?: string) => Promise<void>;
  fetchCryptoPrices: () => Promise<void>;
  getRate: (fromCurrency: string, toCurrency: string) => number;
  getCryptoPrice: (cryptoId: string) => number;
  getCryptoPriceChange: (cryptoId: string) => number;
  getCryptoMarketCap: (cryptoId: string) => number;
  getCryptoVolume: (cryptoId: string) => number;
  formatCryptoPrice: (cryptoId: string, currency?: string) => string;
  convertAmount: (amount: number, fromCurrency: string, toCurrency: string) => number;
}

const ExchangeRateContext = createContext<ExchangeRateContextType | undefined>(undefined);

interface ExchangeRateProviderProps {
  children: ReactNode;
}

export const ExchangeRateProvider: React.FC<ExchangeRateProviderProps> = ({ children }) => {
  const [rates, setRates] = useState<ExchangeRateData>({});
  const [cryptoPrices, setCryptoPrices] = useState<CryptoPriceData>({});
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const fetchRates = async (baseCurrency: string = 'USD') => {
    setLoading(true);
    setError('');
    
    try {
      // Using exchangerate-api.com (free tier)
      const response = await fetch(`https://api.exchangerate-api.com/v4/latest/${baseCurrency}`);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      
      if (data.rates) {
        setRates(data.rates);
        setLastUpdated(new Date());
      } else {
        throw new Error('Invalid response format');
      }
    } catch (err) {
      console.error('Error fetching exchange rates:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch exchange rates');
      
      // Set fallback rates for common currencies (using current market rates)
      setRates({
        USD: 1,
        EUR: 0.85,
        GBP: 0.73,
        NGN: 1600.00,  // Updated to current market rate
        CAD: 1.25,
        AUD: 1.35,
        JPY: 110.0,
        CHF: 0.92,
        CNY: 6.45,
        INR: 74.0,
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchCryptoPrices = async () => {
    try {
      // Enhanced CoinGecko API call with more cryptocurrencies and data
      const cryptoIds = [
        'bitcoin',
        'ethereum', 
        'tether',
        'usd-coin',
        'binancecoin',
        'cardano',
        'solana',
        'polkadot',
        'chainlink',
        'litecoin',
        'bitcoin-cash',
        'avalanche-2',
        'polygon',
        'shiba-inu',
        'dogecoin'
      ].join(',');
      
      const response = await fetch(
        `https://api.coingecko.com/api/v3/simple/price?ids=${cryptoIds}&vs_currencies=usd,ngn&include_24hr_change=true&include_market_cap=true&include_24hr_vol=true`
      );
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      
      if (data) {
        const cryptoPriceData: CryptoPriceData = {};
        
        // Map API data to our crypto symbols with enhanced data
        const cryptoMapping = {
          'bitcoin': 'BTC',
          'ethereum': 'ETH', 
          'tether': 'USDT',
          'usd-coin': 'USDC',
          'binancecoin': 'BNB',
          'cardano': 'ADA',
          'solana': 'SOL',
          'polkadot': 'DOT',
          'chainlink': 'LINK',
          'litecoin': 'LTC',
          'bitcoin-cash': 'BCH',
          'avalanche-2': 'AVAX',
          'polygon': 'MATIC',
          'shiba-inu': 'SHIB',
          'dogecoin': 'DOGE'
        };
        
        Object.entries(cryptoMapping).forEach(([apiId, symbol]) => {
          const coinData = data[apiId];
          if (coinData) {
            cryptoPriceData[symbol] = coinData.usd || 0;
            cryptoPriceData[`${symbol}_NGN`] = coinData.ngn || 0;
            cryptoPriceData[`${symbol}_CHANGE_24H`] = coinData.usd_24h_change || 0;
            cryptoPriceData[`${symbol}_MARKET_CAP`] = coinData.usd_market_cap || 0;
            cryptoPriceData[`${symbol}_VOLUME_24H`] = coinData.usd_24h_vol || 0;
          }
        });
        
        setCryptoPrices(cryptoPriceData);
        console.log('✅ Live crypto prices updated:', Object.keys(cryptoPriceData).length, 'data points');
      } else {
        throw new Error('Invalid response format');
      }
    } catch (err) {
      console.error('❌ Error fetching crypto prices:', err);
      
      // Enhanced fallback prices with current market approximations
      const fallbackPrices: CryptoPriceData = {
        BTC: 67500,     // Bitcoin
        ETH: 3800,      // Ethereum
        USDT: 1.00,     // Tether
        USDC: 1.00,     // USD Coin
        BNB: 645,       // Binance Coin
        ADA: 0.58,      // Cardano
        SOL: 195,       // Solana
        DOT: 7.85,      // Polkadot
        LINK: 18.50,    // Chainlink
        LTC: 105,       // Litecoin
        BCH: 520,       // Bitcoin Cash
        AVAX: 42,       // Avalanche
        MATIC: 1.15,    // Polygon
        SHIB: 0.000028, // Shiba Inu
        DOGE: 0.165,    // Dogecoin
        
        // NGN prices (approximate using USD * 1600 NGN/USD rate)
        BTC_NGN: 67500 * 1600,
        ETH_NGN: 3800 * 1600,
        USDT_NGN: 1600,
        USDC_NGN: 1600,
        BNB_NGN: 645 * 1600,
        ADA_NGN: 0.58 * 1600,
        SOL_NGN: 195 * 1600,
        
        // 24h changes (placeholder values)
        BTC_CHANGE_24H: 1.5,
        ETH_CHANGE_24H: 2.1,
        BNB_CHANGE_24H: -0.8,
        ADA_CHANGE_24H: 3.2,
        SOL_CHANGE_24H: 4.5,
        USDT_CHANGE_24H: 0.01,
        USDC_CHANGE_24H: 0.02,
      };
      
      setCryptoPrices(fallbackPrices);
    }
  };

  const getRate = (fromCurrency: string, toCurrency: string): number => {
    if (fromCurrency === toCurrency) return 1;
    
    // If we have rates for the base currency (USD), we can calculate cross-rates
    if (rates[fromCurrency] && rates[toCurrency]) {
      return rates[toCurrency] / rates[fromCurrency];
    }
    
    // Fallback rates for common pairs
    const fallbackRates: { [key: string]: { [key: string]: number } } = {
      NGN: {
        USD: 1 / 1600.00,
        EUR: 1 / 1700.0,
        GBP: 1 / 2100.0,
      },
      USD: {
        NGN: 1600.00,
        EUR: 0.85,
        GBP: 0.73,
      },
      EUR: {
        NGN: 1700.0,
        USD: 1.18,
        GBP: 0.86,
      },
    };
    
    return fallbackRates[fromCurrency]?.[toCurrency] || 1;
  };

  const getCryptoPrice = (cryptoId: string): number => {
    return cryptoPrices[cryptoId] || 1;
  };

  const getCryptoPriceChange = (cryptoId: string): number => {
    return cryptoPrices[`${cryptoId}_CHANGE_24H`] || 0;
  };

  const getCryptoMarketCap = (cryptoId: string): number => {
    return cryptoPrices[`${cryptoId}_MARKET_CAP`] || 0;
  };

  const getCryptoVolume = (cryptoId: string): number => {
    return cryptoPrices[`${cryptoId}_VOLUME_24H`] || 0;
  };

  const formatCryptoPrice = (cryptoId: string, currency: string = 'USD'): string => {
    const priceKey = currency === 'NGN' ? `${cryptoId}_NGN` : cryptoId;
    const price = cryptoPrices[priceKey] || 0;
    
    if (currency === 'NGN') {
      return `₦${price.toLocaleString('en-NG', { 
        minimumFractionDigits: 0, 
        maximumFractionDigits: 0 
      })}`;
    } else {
      // Format USD prices with appropriate decimal places
      if (price < 0.01) {
        return `$${price.toFixed(8)}`;
      } else if (price < 1) {
        return `$${price.toFixed(6)}`;
      } else if (price < 100) {
        return `$${price.toFixed(2)}`;
      } else {
        return `$${price.toLocaleString('en-US', { 
          minimumFractionDigits: 0, 
          maximumFractionDigits: 0 
        })}`;
      }
    }
  };

  const convertAmount = (amount: number, fromCurrency: string, toCurrency: string): number => {
    const rate = getRate(fromCurrency, toCurrency);
    return amount * rate;
  };

  // Fetch rates and crypto prices on mount
  useEffect(() => {
    const fetchAllData = async () => {
      await Promise.all([
        fetchRates(),
        fetchCryptoPrices()
      ]);
    };
    
    fetchAllData();
    
    // Refresh rates every 5 minutes
    const ratesInterval = setInterval(() => {
      fetchRates();
    }, 5 * 60 * 1000);
    
    // Refresh crypto prices every 2 minutes
    const cryptoInterval = setInterval(() => {
      fetchCryptoPrices();
    }, 2 * 60 * 1000);
    
    return () => {
      clearInterval(ratesInterval);
      clearInterval(cryptoInterval);
    };
  }, []);

  const value: ExchangeRateContextType = {
    rates,
    cryptoPrices,
    loading,
    error,
    lastUpdated,
    fetchRates,
    fetchCryptoPrices,
    getRate,
    getCryptoPrice,
    getCryptoPriceChange,
    getCryptoMarketCap,
    getCryptoVolume,
    formatCryptoPrice,
    convertAmount,
  };

  return (
    <ExchangeRateContext.Provider value={value}>
      {children}
    </ExchangeRateContext.Provider>
  );
};

export const useExchangeRate = (): ExchangeRateContextType => {
  const context = useContext(ExchangeRateContext);
  if (context === undefined) {
    throw new Error('useExchangeRate must be used within an ExchangeRateProvider');
  }
  return context;
};
