import { useState, useEffect } from 'react';

interface ExchangeRateData {
  [key: string]: number;
}

interface UseExchangeRateReturn {
  exchangeRate: number;
  loading: boolean;
  error: string;
  fetchRate: () => Promise<void>;
}

export const useExchangeRate = (
  fromCurrency: string,
  toCurrency: string
): UseExchangeRateReturn => {
  const [exchangeRate, setExchangeRate] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  const fetchRate = async () => {
    setLoading(true);
    setError('');
    
    try {
      // Using exchangerate-api.com (free tier)
      const response = await fetch(`https://api.exchangerate-api.com/v4/latest/${fromCurrency}`);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      
      if (data.rates && data.rates[toCurrency]) {
        setExchangeRate(data.rates[toCurrency]);
      } else {
        throw new Error(`Exchange rate not available for ${toCurrency}`);
      }
    } catch (err) {
      console.error('Error fetching exchange rate:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch exchange rate');
      
      // Fallback to a default rate if available
      if (fromCurrency === 'NGN' && toCurrency === 'USD') {
        setExchangeRate(768.50); // Fallback rate
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (fromCurrency && toCurrency) {
      fetchRate();
    }
  }, [fromCurrency, toCurrency]);

  return {
    exchangeRate,
    loading,
    error,
    fetchRate
  };
};
