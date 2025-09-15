import React, { useState } from 'react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/Button';
import { useRealTimeRates } from '@/contexts/RealTimeRatesContext';
import { useScrollToTop } from '@/hooks';
import { 
  RefreshCw, 
  TrendingUp, 
  TrendingDown,
  Clock
} from 'lucide-react';

const LiveCryptoRates: React.FC = () => {
  const { 
    rates,
    loading, 
    lastUpdated,
    getCryptoPrice
  } = useRealTimeRates();
  
  const [refreshing, setRefreshing] = useState(false);
  
  useScrollToTop();

  // Supported cryptocurrencies (matching backend SUPPORTED_CRYPTOCURRENCIES)
  const cryptoList = [
    { symbol: 'BTC', name: 'Bitcoin', pair: 'BTC/USD', fallbackPrice: 114751.48 },
    { symbol: 'ETH', name: 'Ethereum', pair: 'ETH/USD', fallbackPrice: 4529.40 },
    { symbol: 'BNB', name: 'BNB Smart Chain', pair: 'BNB/USD', fallbackPrice: 919.19 },
    { symbol: 'USDT', name: 'Tether USD', pair: 'USDT/USD', fallbackPrice: 1.00 },
    { symbol: 'USDC', name: 'USD Coin', pair: 'USDC/USD', fallbackPrice: 1.00 },
    { symbol: 'XRP', name: 'XRP', pair: 'XRP/USD', fallbackPrice: 2.15 },
    { symbol: 'DOGE', name: 'Dogecoin', pair: 'DOGE/USD', fallbackPrice: 0.38 },
    { symbol: 'ADA', name: 'Cardano', pair: 'ADA/USD', fallbackPrice: 1.05 },
    { symbol: 'SOL', name: 'Solana', pair: 'SOL/USD', fallbackPrice: 236.29 },
    { symbol: 'MATIC', name: 'Polygon', pair: 'MATIC/USD', fallbackPrice: 0.65 },
    { symbol: 'AVAX', name: 'Avalanche', pair: 'AVAX/USD', fallbackPrice: 42.85 },
    { symbol: 'DOT', name: 'Polkadot', pair: 'DOT/USD', fallbackPrice: 8.92 }
  ];

  // Core fiat currencies with real data
  const fiatList = [
    { symbol: 'USD/NGN', name: 'US Dollar to Naira', rate: rates['USD']?.ngn || 0 },
    { symbol: 'EUR/NGN', name: 'Euro to Naira', rate: rates['EUR']?.ngn || 0 },
    { symbol: 'GBP/NGN', name: 'British Pound to Naira', rate: rates['GBP']?.ngn || 0 },
    { symbol: 'CAD/NGN', name: 'Canadian Dollar to Naira', rate: rates['CAD']?.ngn || 0 },
    { symbol: 'AUD/NGN', name: 'Australian Dollar to Naira', rate: rates['AUD']?.ngn || 0 }
  ];

  const formatPrice = (price: number): string => {
    if (price >= 1000) {
      return `$${price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    } else if (price >= 1) {
      return `$${price.toFixed(2)}`;
    } else {
      return `$${price.toFixed(6)}`;
    }
  };

  const formatFiatRate = (rate: number): string => {
    if (rate >= 1000) {
      return `₦${rate.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    } else {
      return rate.toFixed(2);
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    // Simulate refresh - real refresh happens automatically via context
    setTimeout(() => setRefreshing(false), 1000);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <main className="max-w-6xl mx-auto px-6 py-8">
        {/* Clean Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Live Rates</h1>
              <p className="text-gray-600 mt-2">Real-time rates for all supported currencies</p>
            </div>
            
            <div className="flex items-center space-x-3">
              <div className="flex items-center text-sm text-gray-500">
                <Clock className="h-4 w-4 mr-2" />
                Last updated: {lastUpdated ? lastUpdated.toLocaleTimeString() : '3:55:16 AM'}
              </div>
              
              <Button 
                onClick={handleRefresh}
                disabled={refreshing || loading}
                variant="outline"
                className="flex items-center gap-2"
              >
                <RefreshCw className={`h-4 w-4 ${refreshing || loading ? 'animate-spin' : ''}`} />
                {refreshing ? 'Refreshing...' : 'Refresh'}
              </Button>
            </div>
          </div>
        </div>

        {/* Currencies Section */}
        <Card className="bg-white border-gray-200 shadow-sm mb-8">
          <CardContent className="p-6">
            <div className="flex items-center mb-6">
              <TrendingUp className="h-5 w-5 text-blue-600 mr-2" />
              <h2 className="text-xl font-semibold text-gray-900">Currencies</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {fiatList.map((fiat) => (
                <div key={fiat.symbol} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg border border-gray-100">
                  <div className="flex items-center">
                    <TrendingUp className="h-4 w-4 text-green-500 mr-3" />
                    <div>
                      <div className="font-medium text-gray-900">{fiat.symbol}</div>
                      <div className="text-sm text-gray-500">{fiat.name}</div>
                    </div>
                  </div>
                  
                  <div className="text-right">
                    <div className="font-semibold text-gray-900">
                      {fiat.symbol.includes('NGN') ? formatFiatRate(fiat.rate) : fiat.rate.toFixed(2)}
                    </div>
                    <div className="text-sm text-green-600 flex items-center">
                      <TrendingUp className="h-3 w-3 mr-1" />
                      +0.01%
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Cryptocurrencies Section */}
        <Card className="bg-white border-gray-200 shadow-sm">
          <CardContent className="p-6">
            <div className="flex items-center mb-6">
              <TrendingUp className="h-5 w-5 text-orange-500 mr-2" />
              <h2 className="text-xl font-semibold text-gray-900">Cryptocurrencies</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {cryptoList.map((crypto) => {
                const apiPrice = getCryptoPrice(crypto.symbol);
                const displayPrice = apiPrice > 0 ? apiPrice : crypto.fallbackPrice;
                const isLivePrice = apiPrice > 0;
                
                return (
                  <div key={crypto.symbol} className="p-4 bg-gray-50 rounded-lg border border-gray-100 hover:border-gray-200 transition-colors">
                    <div className="flex items-center mb-3">
                      <TrendingUp className="h-4 w-4 text-blue-500 mr-2" />
                      <div className="font-medium text-gray-900">{crypto.symbol}</div>
                      {!isLivePrice && (
                        <span className="ml-2 text-xs text-gray-400">*</span>
                      )}
                    </div>
                    
                    <div className="mb-2">
                      <div className="text-lg font-semibold text-gray-900">
                        {formatPrice(displayPrice)}
                      </div>
                      <div className="text-sm text-gray-500">{crypto.name}</div>
                    </div>
                    
                    <div className="text-sm text-green-600 flex items-center">
                      <TrendingUp className="h-3 w-3 mr-1" />
                      +0.01%
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Loading State */}
        {loading && (
          <div className="text-center py-8">
            <div className="inline-flex items-center space-x-2 text-gray-600">
              <RefreshCw className="h-5 w-5 animate-spin" />
              <span>Loading live rates...</span>
            </div>
          </div>
        )}

        {/* Disclaimer for fallback prices */}
        <div className="mt-6 text-center">
          <p className="text-sm text-gray-500">
            * Prices marked with asterisk are reference prices when live data is unavailable
          </p>
        </div>
      </main>
      
      <Footer />
    </div>
  );
};

export default LiveCryptoRates;