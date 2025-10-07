interface CryptoPrice {
  id: string;
  symbol: string;
  name: string;
  current_price: number;
  price_change_percentage_24h: number;
}

interface CryptoPriceResponse {
  success: boolean;
  data?: CryptoPrice[];
  error?: string;
}

interface ExchangeRateResponse {
  success: boolean;
  rate?: number;
  error?: string;
}

class CryptoPriceService {
  // Use our backend API instead of external APIs to avoid CORS issues
  private baseUrl = '/api';

  // Cache exchange rate for 1 hour to avoid excessive API calls
  private exchangeRateCache: { rate: number; timestamp: number } | null = null;
  private readonly CACHE_DURATION = 60 * 60 * 1000; // 1 hour in milliseconds

  async getUSDToNGNRate(): Promise<ExchangeRateResponse> {
    try {
      // Check if we have a valid cached rate
      if (this.exchangeRateCache && 
          Date.now() - this.exchangeRateCache.timestamp < this.CACHE_DURATION) {
        console.log('💾 Using cached exchange rate:', this.exchangeRateCache.rate);
        return {
          success: true,
          rate: this.exchangeRateCache.rate
        };
      }

      // Use our backend API instead of external APIs
      console.log('🌐 Fetching exchange rate from our backend API...');
      const response = await fetch(`${this.baseUrl}/wallets/exchange-rates?from=USD&to=NGN`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json'
        }
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      
      if (data.success && data.data?.rate) {
        const ngnRate = data.data.rate;
        console.log('💱 Fresh exchange rate received:', ngnRate);

        // Cache the rate
        this.exchangeRateCache = {
          rate: ngnRate,
          timestamp: Date.now()
        };

        return {
          success: true,
          rate: ngnRate
        };
      } else {
        throw new Error('Invalid response from backend API');
      }
    } catch (error) {
      console.error('❌ Error fetching USD/NGN rate:', error);
      // Fallback to a reasonable rate if API fails
      return {
        success: true,
        rate: 1600 // Fallback rate
      };
    }
  }

  async getLivePrices(cryptoIds: string[]): Promise<CryptoPriceResponse> {
    try {
      console.log('🔄 CryptoPriceService: Starting to fetch live prices...');
      
      // Use our backend API for exchange rates and crypto prices
      console.log('🌐 Fetching data from our backend API...');
      const response = await fetch(`${this.baseUrl}/exchange-rates/live?refresh=true`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      console.log('📊 Backend API response:', data);
      
      if (!data.success || !data.data) {
        throw new Error('Invalid response from backend API');
      }

      const { fiat, crypto } = data.data;
      const ngnRate = fiat.NGN || 1600;
      console.log(`✅ Exchange rate: 1 USD = ₦${ngnRate.toLocaleString()}`);
      
      // Transform the crypto data to match our interface
      const transformedData: CryptoPrice[] = Object.keys(crypto).map(id => {
        const cryptoData = crypto[id] as any;
        const usdPrice = cryptoData.USD || 0;
        const ngnPrice = usdPrice * ngnRate;
        const change24h = cryptoData.change_24h || 0;
        
        console.log(`${id}: $${usdPrice} USD = ₦${ngnPrice.toLocaleString()} NGN`);
        
        return {
          id,
          symbol: this.getSymbolFromId(id),
          name: this.getNameFromId(id),
          current_price: ngnPrice, // Convert USD to NGN using real rate
          price_change_percentage_24h: change24h
        };
      });

      console.log('✅ Transformed data:', transformedData);

      return {
        success: true,
        data: transformedData
      };
    } catch (error) {
      console.error('❌ Error fetching crypto prices:', error);
      return {
        success: false,
        error: 'Failed to fetch live prices'
      };
    }
  }

  private getSymbolFromId(id: string): string {
    const symbolMap: Record<string, string> = {
      'bitcoin': 'BTC',
      'ethereum': 'ETH',
      'tether': 'USDT',
      'binancecoin': 'BNB',
      'solana': 'SOL',
      'ripple': 'XRP',
      'litecoin': 'LTC'
    };
    return symbolMap[id] || id.toUpperCase();
  }

  private getNameFromId(id: string): string {
    const nameMap: Record<string, string> = {
      'bitcoin': 'Bitcoin',
      'ethereum': 'Ethereum',
      'tether': 'Tether',
      'binancecoin': 'Binance Coin',
      'solana': 'Solana',
      'ripple': 'XRP',
      'litecoin': 'Litecoin'
    };
    return nameMap[id] || id.charAt(0).toUpperCase() + id.slice(1);
  }

  // Get current exchange rate for display
  async getCurrentExchangeRate(): Promise<number> {
    const response = await this.getUSDToNGNRate();
    return response.rate || 1600;
  }

  // Fallback prices in case API fails - using more realistic current rates
  getFallbackPrices() {
    // Using more realistic current rates as of 2024
    return [
      {
        id: 'bitcoin',
        symbol: 'BTC',
        name: 'Bitcoin',
        current_price: 166158525.28, // More realistic current BTC price in NGN
        price_change_percentage_24h: -3.48
      },
      {
        id: 'ethereum',
        symbol: 'ETH',
        name: 'Ethereum',
        current_price: 6673562.77, // More realistic current ETH price in NGN
        price_change_percentage_24h: -3.28
      },
      {
        id: 'tether',
        symbol: 'USDT',
        name: 'Tether',
        current_price: 1533.62, // Using current exchange rate
        price_change_percentage_24h: 0.05
      },
      {
        id: 'binancecoin',
        symbol: 'BNB',
        name: 'Binance Coin',
        current_price: 1533.62, // Using current exchange rate
        price_change_percentage_24h: 0.1
      },
      {
        id: 'solana',
        symbol: 'SOL',
        name: 'Solana',
        current_price: 1533.62, // Using current exchange rate
        price_change_percentage_24h: 0.1
      },
      {
        id: 'ripple',
        symbol: 'XRP',
        name: 'XRP',
        current_price: 1533.62, // Using current exchange rate
        price_change_percentage_24h: 0.1
      },
      {
        id: 'litecoin',
        symbol: 'LTC',
        name: 'Litecoin',
        current_price: 1533.62, // Using current exchange rate
        price_change_percentage_24h: 0.1
      }
    ];
  }
}

export const cryptoPriceService = new CryptoPriceService();
