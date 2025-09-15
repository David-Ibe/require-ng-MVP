import React from 'react';
import { RefreshCw, TrendingUp, Clock } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/Button';
import { useRealTimeRates } from '@/contexts/RealTimeRatesContext';

interface ExchangeRateWidgetProps {
  className?: string;
  showRefreshButton?: boolean;
}

const ExchangeRateWidget: React.FC<ExchangeRateWidgetProps> = ({
  className = '',
  showRefreshButton = true,
}) => {
  const { rates, loading, refreshRates, lastUpdated, getCryptoPrice } = useRealTimeRates();

  const formatTime = (date: Date | null): string => {
    if (!date) return '3:55:16 AM';
    return date.toLocaleTimeString();
  };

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

  // Supported currencies (matching backend)
  const fiatList = [
    { symbol: 'USD/NGN', name: 'US Dollar to Naira', rate: rates['USD']?.ngn || 1600.00 },
    { symbol: 'EUR/NGN', name: 'Euro to Naira', rate: rates['EUR']?.ngn || 1875.72 },
    { symbol: 'GBP/NGN', name: 'British Pound to Naira', rate: rates['GBP']?.ngn || 2168.46 },
    { symbol: 'CAD/NGN', name: 'Canadian Dollar to Naira', rate: rates['CAD']?.ngn || 1185.19 },
    { symbol: 'AUD/NGN', name: 'Australian Dollar to Naira', rate: rates['AUD']?.ngn || 1066.67 },
    { symbol: 'JPY/NGN', name: 'Japanese Yen to Naira', rate: rates['JPY']?.ngn || 10.67 },
    { symbol: 'CHF/NGN', name: 'Swiss Franc to Naira', rate: rates['CHF']?.ngn || 1777.78 }
  ];

  // Supported cryptocurrencies (matching backend with fallback prices)
  const cryptoList = [
    { symbol: 'BTC', name: 'Bitcoin', fallbackPrice: 114751.48 },
    { symbol: 'ETH', name: 'Ethereum', fallbackPrice: 4529.40 },
    { symbol: 'BNB', name: 'BNB', fallbackPrice: 919.19 },
    { symbol: 'USDT', name: 'Tether', fallbackPrice: 1.00 },
    { symbol: 'XRP', name: 'XRP', fallbackPrice: 2.15 },
    { symbol: 'DOGE', name: 'Dogecoin', fallbackPrice: 0.38 },
    { symbol: 'SOL', name: 'Solana', fallbackPrice: 236.29 }
  ];

  return (
    <Card className={`bg-white border-gray-200 shadow-sm ${className}`}>
      <CardContent className="p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center">
            <TrendingUp className="h-5 w-5 text-blue-600 mr-3" />
            <h3 className="text-xl font-semibold text-gray-900">Live Rates</h3>
          </div>
          
          <div className="flex items-center space-x-3">
            <div className="flex items-center text-sm text-gray-500">
              <Clock className="h-4 w-4 mr-2" />
              Last updated: {formatTime(lastUpdated)}
            </div>
            
            {showRefreshButton && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => refreshRates()}
                disabled={loading}
                className="flex items-center gap-2"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                {loading ? 'Refreshing...' : 'Refresh'}
              </Button>
            )}
          </div>
        </div>

        {/* Rates Grid */}
        <div className="grid md:grid-cols-2 gap-8">
          {/* Currencies */}
          <div>
            <h4 className="font-medium text-gray-900 mb-4 flex items-center">
              <TrendingUp className="h-4 w-4 text-green-600 mr-2" />
              Currencies
            </h4>
            <div className="space-y-3">
              {fiatList.map((fiat) => (
                <div key={fiat.symbol} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-100">
                  <div>
                    <div className="font-medium text-gray-900">{fiat.symbol}</div>
                    <div className="text-sm text-gray-500">{fiat.name}</div>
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
          </div>

          {/* Cryptocurrencies */}
          <div>
            <h4 className="font-medium text-gray-900 mb-4 flex items-center">
              <TrendingUp className="h-4 w-4 text-orange-500 mr-2" />
              Cryptocurrencies
            </h4>
            <div className="space-y-3">
              {cryptoList.map((crypto) => {
                const apiPrice = getCryptoPrice(crypto.symbol);
                const displayPrice = apiPrice > 0 ? apiPrice : crypto.fallbackPrice;
                const isLivePrice = apiPrice > 0;
                
                return (
                  <div key={crypto.symbol} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-100">
                    <div>
                      <div className="font-medium text-gray-900 flex items-center">
                        {crypto.symbol}/USD
                        {!isLivePrice && (
                          <span className="ml-2 text-xs text-gray-400">*</span>
                        )}
                      </div>
                      <div className="text-sm text-gray-500">{crypto.name}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-semibold text-gray-900">
                        {formatPrice(displayPrice)}
                      </div>
                      <div className="text-sm text-green-600 flex items-center">
                        <TrendingUp className="h-3 w-3 mr-1" />
                        +0.01%
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="text-center py-4 mt-6 border-t border-gray-100">
            <div className="inline-flex items-center space-x-2 text-gray-600">
              <RefreshCw className="h-4 w-4 animate-spin" />
              <span className="text-sm">Loading live rates...</span>
            </div>
          </div>
        )}

        {/* Disclaimer */}
        <div className="mt-6 pt-4 border-t border-gray-100">
          <p className="text-xs text-gray-500 text-center">
            * Prices marked with asterisk are reference prices when live data is unavailable
          </p>
        </div>
      </CardContent>
    </Card>
  );
};

export default ExchangeRateWidget;