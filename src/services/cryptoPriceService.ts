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
  private baseUrl = 'https://api.coingecko.com/api/v3';
  private exchangeRateUrl = 'https://api.exchangerate-api.com/v4/latest/USD';
  
  // Alternative APIs that work better in browsers
  private alternativeExchangeRateUrl = 'https://open.er-api.com/v6/latest/USD';
  private alternativeCryptoUrl = 'https://api.coingecko.com/api/v3/simple/price';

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

      // Try multiple exchange rate APIs for better reliability
      const apis = [
        this.exchangeRateUrl,
        this.alternativeExchangeRateUrl
      ];

      for (const apiUrl of apis) {
        try {
          console.log('🌐 Fetching fresh exchange rate from:', apiUrl);
          const response = await fetch(apiUrl, {
            method: 'GET',
            headers: {
              'Accept': 'application/json',
              'Content-Type': 'application/json'
            }
          });
          
          if (!response.ok) {
            console.warn(`API ${apiUrl} returned status: ${response.status}`);
            continue;
          }

          const data = await response.json();
          let ngnRate;
          
          if (data.rates && data.rates.NGN) {
            ngnRate = data.rates.NGN;
          } else if (data.rates && data.rates.NGN) {
            ngnRate = data.rates.NGN;
          } else {
            console.warn('No NGN rate found in response:', data);
            continue;
          }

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
        } catch (apiError) {
          console.warn(`Failed to fetch from ${apiUrl}:`, apiError);
          continue;
        }
      }

      throw new Error('All exchange rate APIs failed');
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
      
      // First get the current USD/NGN exchange rate
      console.log('💱 Fetching USD/NGN exchange rate...');
      const rateResponse = await this.getUSDToNGNRate();
      if (!rateResponse.success || !rateResponse.rate) {
        throw new Error('Failed to get exchange rate');
      }

      const ngnRate = rateResponse.rate;
      console.log(`✅ Exchange rate: 1 USD = ₦${ngnRate.toLocaleString()}`);

      // Fetch crypto prices in USD
      const ids = cryptoIds.join(',');
      const url = `${this.baseUrl}/simple/price?ids=${ids}&vs_currencies=usd&include_24hr_change=true`;
      console.log('🪙 Fetching crypto prices from:', url);
      
      const response = await fetch(url, {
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
      console.log('📊 Raw crypto data:', data);
      
      // Transform the data to match our interface with accurate NGN conversion
      const transformedData: CryptoPrice[] = Object.keys(data).map(id => {
        const usdPrice = data[id].usd;
        const ngnPrice = usdPrice * ngnRate;
        const change24h = data[id].usd_24h_change || 0;
        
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
      'usd-coin': 'USDC',
      'cardano': 'ADA',
      'solana': 'SOL',
      'stellar': 'XLM',
      'ripple': 'XRP',
      'matic-network': 'MATIC',
      'celo': 'CUSD',
      'binancecoin': 'BNB',
      'chainlink': 'LINK',
      'uniswap': 'UNI',
      'litecoin': 'LTC',
      'polkadot': 'DOT'
    };
    return symbolMap[id] || id.toUpperCase();
  }

  private getNameFromId(id: string): string {
    const nameMap: Record<string, string> = {
      'bitcoin': 'Bitcoin',
      'ethereum': 'Ethereum',
      'tether': 'Tether',
      'usd-coin': 'USD Coin',
      'cardano': 'Cardano',
      'solana': 'Solana',
      'stellar': 'Stellar',
      'ripple': 'Ripple',
      'matic-network': 'Polygon',
      'celo': 'Celo Dollar',
      'binancecoin': 'Binance Coin',
      'chainlink': 'Chainlink',
      'uniswap': 'Uniswap',
      'litecoin': 'Litecoin',
      'polkadot': 'Polkadot'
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
        id: 'usd-coin',
        symbol: 'USDC',
        name: 'USD Coin',
        current_price: 1533.62, // Using current exchange rate
        price_change_percentage_24h: 0.1
      }
    ];
  }
}

export const cryptoPriceService = new CryptoPriceService();
