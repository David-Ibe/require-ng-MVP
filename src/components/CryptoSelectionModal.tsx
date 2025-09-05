import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/Button';
import { X, TrendingUp, TrendingDown, RefreshCw } from 'lucide-react';
import { cryptoPriceService } from '@/services/cryptoPriceService';

interface Crypto {
  id: string;
  name: string;
  symbol: string;
  price: number;
  change24h: number;
  logo: string;
  color: string;
}

interface CryptoSelectionModalProps {
  onSelect: (crypto: Crypto) => void;
  onCancel: () => void;
}

const CryptoSelectionModal: React.FC<CryptoSelectionModalProps> = ({ onSelect, onCancel }) => {
  const [cryptos, setCryptos] = useState<Crypto[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Crypto metadata (logos, colors, etc.)
  const cryptoMetadata = {
    bitcoin: { logo: '₿', color: 'bg-orange-500', name: 'Bitcoin' },
    ethereum: { logo: '◆', color: 'bg-purple-500', name: 'Ethereum' },
    tether: { logo: '₮', color: 'bg-teal-500', name: 'Tether' },
    'usd-coin': { logo: '$', color: 'bg-blue-500', name: 'USD Coin' },
    cardano: { logo: '★', color: 'bg-blue-600', name: 'Cardano' },
    solana: { logo: '◎', color: 'bg-purple-600', name: 'Solana' },
    stellar: { logo: '✶', color: 'bg-purple-400', name: 'Stellar' },
    ripple: { logo: '✧', color: 'bg-blue-400', name: 'Ripple' },
    'matic-network': { logo: '⬡', color: 'bg-purple-500', name: 'Polygon' },
    celo: { logo: '$', color: 'bg-green-500', name: 'Celo Dollar' },
    binancecoin: { logo: '⚡', color: 'bg-yellow-500', name: 'Binance Coin' },
    chainlink: { logo: '🔗', color: 'bg-blue-500', name: 'Chainlink' },
    uniswap: { logo: '🦄', color: 'bg-pink-500', name: 'Uniswap' },
    litecoin: { logo: 'Ł', color: 'bg-gray-500', name: 'Litecoin' },
    polkadot: { logo: '●', color: 'bg-pink-600', name: 'Polkadot' },
    'bitcoin-cash': { logo: '₿', color: 'bg-green-500', name: 'Bitcoin Cash' },
    eos: { logo: 'ε', color: 'bg-black-500', name: 'EOS' }
  };

  const fetchLivePrices = async () => {
    try {
      setRefreshing(true);
      const cryptoIds = [
        'bitcoin', 'ethereum', 'tether', 'usd-coin', 'cardano', 'solana',
        'stellar', 'ripple', 'matic-network', 'celo', 'binancecoin',
        'chainlink', 'uniswap', 'litecoin', 'polkadot', 'bitcoin-cash', 'eos'
      ];
      const response = await cryptoPriceService.getLivePrices(cryptoIds);
      
      if (response.success && response.data) {
        const cryptosWithMetadata = response.data.map(crypto => ({
          id: crypto.id,
          name: crypto.name,
          symbol: crypto.symbol,
          price: crypto.current_price,
          change24h: crypto.price_change_percentage_24h,
          logo: cryptoMetadata[crypto.id as keyof typeof cryptoMetadata]?.logo || '●',
          color: cryptoMetadata[crypto.id as keyof typeof cryptoMetadata]?.color || 'bg-gray-500'
        }));
        setCryptos(cryptosWithMetadata);
      } else {
        // Fallback to static prices if API fails
        setCryptos([
          {
            id: 'bitcoin',
            name: 'Bitcoin',
            symbol: 'BTC',
            price: 1704357.89,
            change24h: -2.23,
            logo: '₿',
            color: 'bg-orange-500'
          },
          {
            id: 'ethereum',
            name: 'Ethereum',
            symbol: 'ETH',
            price: 678576.93,
            change24h: -4.22,
            logo: '◆',
            color: 'bg-purple-500'
          },
          {
            id: 'usdt',
            name: 'USDT',
            symbol: 'USDT',
            price: 1600.00,
            change24h: 0.02,
            logo: '₮',
            color: 'bg-teal-500'
          },
          {
            id: 'usdc',
            name: 'USD Coin',
            symbol: 'USDC',
            price: 1600.00,
            change24h: 0.00,
            logo: '$',
            color: 'bg-blue-500'
          }
        ]);
      }
    } catch (error) {
      console.error('Error fetching live prices:', error);
      // Fallback to static prices
      setCryptos([
        {
          id: 'bitcoin',
          name: 'Bitcoin',
          symbol: 'BTC',
          price: 1704357.89,
          change24h: -2.23,
          logo: '₿',
          color: 'bg-orange-500'
        },
        {
          id: 'ethereum',
          name: 'Ethereum',
          symbol: 'ETH',
          price: 678576.93,
          change24h: -4.22,
          logo: '◆',
          color: 'bg-purple-500'
        },
        {
          id: 'usdt',
          name: 'USDT',
          symbol: 'USDT',
          price: 1600.00,
          change24h: 0.02,
          logo: '₮',
          color: 'bg-teal-500'
        },
        {
          id: 'usdc',
          name: 'USD Coin',
          symbol: 'USDC',
          price: 1600.00,
          change24h: 0.00,
          logo: '$',
          color: 'bg-blue-500'
        }
      ]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchLivePrices();
  }, []);

  const popularCryptos = cryptos.slice(0, 6);
  const otherCryptos = cryptos.slice(6);

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(price);
  };

  const renderCryptoItem = (crypto: Crypto) => (
    <div
      key={crypto.id}
      onClick={() => onSelect(crypto)}
      className="flex items-center justify-between p-4 hover:bg-gray-50 cursor-pointer transition-colors border-b border-gray-100 last:border-b-0"
    >
      <div className="flex items-center gap-3">
        <div className={`w-10 h-10 ${crypto.color} rounded-lg flex items-center justify-center text-white font-bold text-lg`}>
          {crypto.logo}
        </div>
        <div>
          <div className="font-semibold text-gray-900">{crypto.name}</div>
          <div className="text-sm text-gray-500">{crypto.symbol}</div>
        </div>
      </div>
      <div className="text-right">
        <div className="font-semibold text-gray-900">{formatPrice(crypto.price)}</div>
        <div className={`text-sm flex items-center gap-1 ${
          crypto.change24h >= 0 ? 'text-green-600' : 'text-red-600'
        }`}>
          {crypto.change24h >= 0 ? (
            <TrendingUp className="h-3 w-3" />
          ) : (
            <TrendingDown className="h-3 w-3" />
          )}
          {Math.abs(crypto.change24h).toFixed(2)}%
        </div>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={onCancel}>
      <div className="bg-white rounded-lg shadow-lg max-w-md w-full max-h-[80vh] overflow-hidden" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
                 <div className="bg-gradient-to-r from-brand-blue to-brand-blue-dark text-white p-6">
           <div className="flex items-center justify-between mb-4">
             <h2 className="text-xl font-bold">What do you want to buy?</h2>
             <div className="flex items-center gap-2">
               <button
                 onClick={fetchLivePrices}
                 disabled={refreshing}
                 className="p-2 text-white/80 hover:text-white transition-colors disabled:opacity-50"
               >
                 <RefreshCw className={`h-5 w-5 ${refreshing ? 'animate-spin' : ''}`} />
               </button>
               <button
                 onClick={onCancel}
                 className="p-2 text-white/80 hover:text-white transition-colors"
               >
                 <X className="h-5 w-5" />
               </button>
             </div>
           </div>
                       <p className="text-sm text-white/80">Minimum purchase: $1 equivalent</p>
          

        </div>

                 {/* Content */}
         <div className="overflow-y-auto max-h-[60vh]">
           {loading ? (
             <div className="flex items-center justify-center py-12">
               <RefreshCw className="h-8 w-8 animate-spin text-brand-blue" />
               <span className="ml-3 text-gray-600">Loading live rates...</span>
             </div>
           ) : (
             <>
               {/* Popular Section */}
               <div className="p-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">Popular</h3>
            <div className="space-y-1">
              {popularCryptos.map(renderCryptoItem)}
            </div>
          </div>

                         {/* Other Section */}
               <div className="p-4 border-t border-gray-100">
                 <h3 className="text-lg font-semibold text-gray-900 mb-3">Other</h3>
                 <div className="space-y-1">
                   {otherCryptos.map(renderCryptoItem)}
                 </div>
               </div>
             </>
           )}
         </div>
      </div>
    </div>
  );
};

export default CryptoSelectionModal;
