import React, { useState, useEffect } from 'react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/badge';
import { useRealTimeRates } from '@/contexts/RealTimeRatesContext';
import { useScrollToTop } from '@/hooks';
import { 
  RefreshCw, 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  Bitcoin,
  Coins,
  BarChart3,
  Clock,
  Globe
} from 'lucide-react';

const LiveCryptoRates: React.FC = () => {
  const { 
    cryptoPrices, 
    loading, 
    error, 
    lastUpdated,
    fetchCryptoPrices,
    getCryptoPrice,
    getCryptoPriceChange,
    getCryptoMarketCap,
    getCryptoVolume,
    getFormattedCryptoPrice
  } = useRealTimeRates();
  
  const [currency, setCurrency] = useState<'USD' | 'NGN'>('USD');
  const [sortBy, setSortBy] = useState<'price' | 'change' | 'market_cap'>('market_cap');
  const [refreshing, setRefreshing] = useState(false);
  
  useScrollToTop();

  // List of cryptocurrencies to display
  const cryptoList = [
    { symbol: 'BTC', name: 'Bitcoin', icon: '₿' },
    { symbol: 'ETH', name: 'Ethereum', icon: 'Ξ' },
    { symbol: 'BNB', name: 'Binance Coin', icon: 'BNB' },
    { symbol: 'ADA', name: 'Cardano', icon: 'ADA' },
    { symbol: 'SOL', name: 'Solana', icon: 'SOL' },
    { symbol: 'DOT', name: 'Polkadot', icon: 'DOT' },
    { symbol: 'LINK', name: 'Chainlink', icon: 'LINK' },
    { symbol: 'LTC', name: 'Litecoin', icon: 'Ł' },
    { symbol: 'BCH', name: 'Bitcoin Cash', icon: 'BCH' },
    { symbol: 'AVAX', name: 'Avalanche', icon: 'AVAX' },
    { symbol: 'XLM', name: 'Stellar', icon: '★' },
    { symbol: 'XRP', name: 'Ripple', icon: '✕' },
    { symbol: 'EOS', name: 'EOS', icon: 'ε' },
    { symbol: 'DOGE', name: 'Dogecoin', icon: 'Ð' },
    { symbol: 'SHIB', name: 'Shiba Inu', icon: 'SHIB' },
    { symbol: 'USDT', name: 'Tether', icon: '₮' },
    { symbol: 'USDC', name: 'USD Coin', icon: 'USDC' },
  ];

  // Sort cryptocurrencies based on selected criteria
  const sortedCryptos = [...cryptoList].sort((a, b) => {
    switch (sortBy) {
      case 'price':
        return getCryptoPrice(b.symbol) - getCryptoPrice(a.symbol);
      case 'change':
        return getCryptoPriceChange(b.symbol) - getCryptoPriceChange(a.symbol);
      case 'market_cap':
        return getCryptoMarketCap(b.symbol) - getCryptoMarketCap(a.symbol);
      default:
        return 0;
    }
  });

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await fetchCryptoPrices();
    } finally {
      setRefreshing(false);
    }
  };

  const formatMarketCap = (marketCap: number): string => {
    if (marketCap >= 1e12) {
      return `$${(marketCap / 1e12).toFixed(2)}T`;
    } else if (marketCap >= 1e9) {
      return `$${(marketCap / 1e9).toFixed(2)}B`;
    } else if (marketCap >= 1e6) {
      return `$${(marketCap / 1e6).toFixed(2)}M`;
    } else {
      return `$${marketCap.toLocaleString()}`;
    }
  };

  const formatVolume = (volume: number): string => {
    if (volume >= 1e9) {
      return `$${(volume / 1e9).toFixed(2)}B`;
    } else if (volume >= 1e6) {
      return `$${(volume / 1e6).toFixed(2)}M`;
    } else {
      return `$${volume.toLocaleString()}`;
    }
  };

  return (
    <div className="min-h-screen bg-white">
      <Header />
      
      {/* Modern Hero Section */}
      <div className="bg-brand-blue py-20 relative overflow-hidden">
        <div className="absolute inset-0 bg-black/5"></div>
        
        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-4xl mx-auto text-center">
            <div className="flex items-center justify-center mb-8">
              <div className="w-20 h-20 bg-white/20 backdrop-blur-sm rounded-3xl flex items-center justify-center shadow-2xl">
                <TrendingUp className="w-10 h-10 text-white" />
              </div>
            </div>
            
            <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold text-white mb-8 font-inter leading-tight">
              Live <span className="text-brand-green">Crypto Rates</span>
            </h1>
            
            <p className="text-xl md:text-2xl text-white/90 mb-12 max-w-2xl mx-auto font-light leading-relaxed">
              Real-time cryptocurrency prices and exchange rates updated every minute
            </p>
          </div>
        </div>
      </div>

      <main className="container mx-auto px-4 py-16 -mt-12 relative z-20">
        {/* Page Header */}
        <div className="mb-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-4">
            <div>
              <h1 className="text-3xl md:text-4xl font-inter font-bold text-brand-blue mb-2">
                Live Cryptocurrency Rates
              </h1>
              <p className="text-muted-foreground text-lg">
                Real-time prices, market caps, and 24h changes for top cryptocurrencies
              </p>
            </div>
            
            <div className="flex items-center space-x-3 mt-4 md:mt-0">
              {/* Currency Toggle */}
              <div className="flex items-center bg-white rounded-lg border border-gray-200 p-1">
                <Button
                  variant={currency === 'USD' ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setCurrency('USD')}
                  className="text-xs"
                >
                  USD
                </Button>
                <Button
                  variant={currency === 'NGN' ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setCurrency('NGN')}
                  className="text-xs"
                >
                  NGN
                </Button>
              </div>
              
              {/* Refresh Button */}
              <Button 
                onClick={handleRefresh}
                disabled={refreshing || loading}
                variant="outline"
                size="sm"
                className="flex items-center gap-2"
              >
                <RefreshCw className={`h-4 w-4 ${refreshing || loading ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
            </div>
          </div>

          {/* Status Indicators */}
          <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4" />
              <span>
                Last updated: {lastUpdated ? lastUpdated.toLocaleTimeString() : 'Never'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Globe className="h-4 w-4" />
              <span>Data from CoinGecko API</span>
            </div>
            {error && (
              <Badge variant="secondary" className="text-red-600">
                ⚠️ {error}
              </Badge>
            )}
          </div>
        </div>

        {/* Sort Controls */}
        <div className="mb-6">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-sm font-medium text-gray-700">Sort by:</span>
            <div className="flex gap-2">
              <Button
                variant={sortBy === 'market_cap' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSortBy('market_cap')}
              >
                Market Cap
              </Button>
              <Button
                variant={sortBy === 'price' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSortBy('price')}
              >
                Price
              </Button>
              <Button
                variant={sortBy === 'change' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSortBy('change')}
              >
                24h Change
              </Button>
            </div>
          </div>
        </div>

        {/* Crypto Grid */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {sortedCryptos.map((crypto) => {
            const price = getCryptoPrice(crypto.symbol);
            const priceChange = getCryptoPriceChange(crypto.symbol);
            const marketCap = getCryptoMarketCap(crypto.symbol);
            const volume = getCryptoVolume(crypto.symbol);
            const isPositive = priceChange >= 0;

            return (
              <Card key={crypto.symbol} className="border-0 shadow-lg hover:shadow-xl transition-all duration-300 bridge-hover">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-gradient-to-br from-brand-blue to-brand-green rounded-full flex items-center justify-center text-white font-bold text-sm">
                        {crypto.icon}
                      </div>
                      <div>
                        <CardTitle className="text-lg font-bold">{crypto.symbol}</CardTitle>
                        <CardDescription className="text-xs">{crypto.name}</CardDescription>
                      </div>
                    </div>
                    <Badge 
                      variant={isPositive ? 'default' : 'secondary'}
                      className={`flex items-center gap-1 ${
                        isPositive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {isPositive ? (
                        <TrendingUp className="h-3 w-3" />
                      ) : (
                        <TrendingDown className="h-3 w-3" />
                      )}
                      {Math.abs(priceChange).toFixed(2)}%
                    </Badge>
                  </div>
                </CardHeader>
                
                <CardContent className="space-y-4">
                  {/* Price */}
                  <div className="text-center">
                    <div className="text-2xl font-bold text-brand-blue">
                      {getFormattedCryptoPrice(crypto.symbol, currency)}
                    </div>
                    <div className={`text-sm ${isPositive ? 'text-green-600' : 'text-red-600'}`}>
                      {isPositive ? '+' : ''}{priceChange.toFixed(2)}% (24h)
                    </div>
                  </div>

                  {/* Market Data */}
                  <div className="space-y-2 pt-2 border-t border-gray-100">
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-gray-600 flex items-center gap-1">
                        <BarChart3 className="h-3 w-3" />
                        Market Cap
                      </span>
                      <span className="font-medium">{formatMarketCap(marketCap)}</span>
                    </div>
                    
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-gray-600 flex items-center gap-1">
                        <DollarSign className="h-3 w-3" />
                        24h Volume
                      </span>
                      <span className="font-medium">{formatVolume(volume)}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Loading State */}
        {loading && (
          <div className="text-center py-12">
            <div className="inline-flex items-center space-x-2 text-brand-blue">
              <RefreshCw className="h-5 w-5 animate-spin" />
              <span>Fetching live crypto rates...</span>
            </div>
          </div>
        )}

        {/* Call to Action */}
        <div className="mt-12 text-center">
          <Card className="bg-gradient-to-r from-brand-blue to-brand-green text-white border-0 shadow-2xl">
            <CardContent className="p-8">
              <div className="max-w-2xl mx-auto">
                <div className="flex justify-center mb-4">
                  <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center">
                    <Bitcoin className="h-8 w-8" />
                  </div>
                </div>
                <h3 className="text-2xl font-bold mb-2">Ready to sell your crypto?</h3>
                <p className="text-lg text-white/90 mb-6">
                  Convert your cryptocurrencies to Naira at the best rates. Fast, secure, and reliable.
                </p>
                <Button 
                  size="lg"
                  className="bg-brand-orange hover:bg-brand-orange/90 text-white font-semibold px-8 py-3"
                  onClick={() => window.location.href = '/sell-crypto'}
                >
                  Start Selling Crypto
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default LiveCryptoRates;
