import React from 'react';
import { RefreshCw, TrendingUp, TrendingDown } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/badge';
import { useRealTimeRates } from '@/contexts/RealTimeRatesContext';

interface ExchangeRateWidgetProps {
  className?: string;
  showRefreshButton?: boolean;
}

const ExchangeRateWidget: React.FC<ExchangeRateWidgetProps> = ({
  className = '',
  showRefreshButton = true,
}) => {
  const { rates, loading, error, refreshRates, lastUpdated, refreshCooldown, getRate, getCryptoPrice, formatCurrency } = useRealTimeRates();

  const formatRate = (rate: number): string => {
    return rate.toFixed(2);
  };

  const formatTime = (date: Date | null): string => {
    if (!date) return 'Never';
    return date.toLocaleTimeString();
  };

  const formatCryptoPrice = (symbol: string, currency: string = 'USD'): string => {
    const price = currency === 'USD' ? getCryptoPrice(symbol) : getRate(symbol, currency);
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
  };

  return (
    <Card className={`rounded-3xl shadow-2xl border border-gray-100 backdrop-blur-sm ${className}`}>
      <CardHeader className="bg-gradient-to-r from-brand-blue/5 via-brand-green/5 to-brand-blue/5 rounded-t-3xl border-b border-gray-100 p-6">
        <div className="flex items-center justify-between">
          <CardTitle className="text-xl font-bold text-brand-charcoal-dark flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-r from-brand-blue to-brand-green rounded-xl flex items-center justify-center">
              <TrendingUp className="h-5 w-5 text-white" />
            </div>
            Live Exchange Rates
          </CardTitle>
          {showRefreshButton && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => refreshRates()}
              disabled={loading || refreshCooldown > 0}
              className="h-10 w-10 p-0 hover:bg-brand-blue/10 rounded-xl"
              title={refreshCooldown > 0 ? `Refresh available in ${refreshCooldown}s` : 'Refresh rates'}
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''} text-brand-blue`} />
              {refreshCooldown > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                  {refreshCooldown}
                </span>
              )}
            </Button>
          )}
        </div>
        {lastUpdated && (
          <p className="text-xs text-muted-foreground">
            Last updated: {formatTime(lastUpdated)}
          </p>
        )}
      </CardHeader>
      
      <CardContent className="space-y-4 p-6">
        {error && (
          <div className="text-sm text-red-600 bg-red-50 p-2 rounded">
            {error}
          </div>
        )}
        
        <div className="grid md:grid-cols-2 gap-6">
          {/* 5 Currencies */}
          <div>
            <h3 className="font-semibold mb-3 text-brand-charcoal-dark">Currencies</h3>
            <div className="space-y-3">
              {[
                { from: 'USD', to: 'NGN', label: 'USD/NGN' },
                { from: 'EUR', to: 'NGN', label: 'EUR/NGN' },
                { from: 'GBP', to: 'NGN', label: 'GBP/NGN' },
                { from: 'USD', to: 'EUR', label: 'USD/EUR' },
                { from: 'USD', to: 'GBP', label: 'USD/GBP' },
              ].map(({ from, to, label }) => {
                const rate = getRate(from, to);
                const previousRate = rate * 0.999; // Simulate previous rate for demo
                const isUp = rate > previousRate;
                
                return (
                  <div key={`${from}-${to}`} className="flex items-center justify-between p-2 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-sm">
                        {label || `${from}/${to}`}
                      </span>
                      <div className="flex items-center gap-1">
                        {isUp ? (
                          <TrendingUp className="h-3 w-3 text-green-600" />
                        ) : (
                          <TrendingDown className="h-3 w-3 text-red-600" />
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-lg">
                        {formatRate(rate)}
                      </span>
                      <Badge 
                        variant={isUp ? "default" : "secondary"}
                        className={`text-xs ${isUp ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}
                      >
                        {isUp ? '+' : '-'}0.01%
                      </Badge>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 5 Cryptocurrencies */}
          <div>
            <h3 className="font-semibold mb-3 text-brand-charcoal-dark">Cryptocurrencies</h3>
            <div className="space-y-3">
              {[
                { symbol: 'BTC', name: 'Bitcoin' },
                { symbol: 'ETH', name: 'Ethereum' },
                { symbol: 'USDT', name: 'Tether' },
                { symbol: 'BNB', name: 'Binance Coin' },
                { symbol: 'SOL', name: 'Solana' },
              ].map(({ symbol, name }) => {
                const price = getCryptoPrice(symbol);
                const previousPrice = price * 0.999; // Simulate previous price for demo
                const isUp = price > previousPrice;
                
                return (
                  <div key={symbol} className="flex items-center justify-between p-2 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-sm">
                        {symbol}/USD
                      </span>
                      <div className="flex items-center gap-1">
                        {isUp ? (
                          <TrendingUp className="h-3 w-3 text-green-600" />
                        ) : (
                          <TrendingDown className="h-3 w-3 text-red-600" />
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-lg">
                        {formatCurrency(getCryptoPrice(symbol), 'USD')}
                      </span>
                      <Badge 
                        variant={isUp ? "default" : "secondary"}
                        className={`text-xs ${isUp ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}
                      >
                        {isUp ? '+' : '-'}0.01%
                      </Badge>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
        
        {loading && (
          <div className="text-center py-2">
            <RefreshCw className="h-4 w-4 animate-spin mx-auto" />
            <span className="text-sm text-muted-foreground ml-2">Updating rates...</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default ExchangeRateWidget;
