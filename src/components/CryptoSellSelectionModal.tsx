import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/input';
import { TrendingDown, X, RefreshCw } from 'lucide-react';
import { cryptoPriceService } from '@/services/cryptoPriceService';

interface CryptoSellSelectionModalProps {
  onSelect: (crypto: any) => void;
  onCancel: () => void;
}

const CryptoSellSelectionModal: React.FC<CryptoSellSelectionModalProps> = ({ onSelect, onCancel }) => {
  const [cryptos, setCryptos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Crypto metadata (logos, colors, etc.)
  const cryptoMetadata = {
    bitcoin: { logo: '₿', color: 'bg-orange-500', name: 'Bitcoin' },
    ethereum: { logo: 'Ξ', color: 'bg-blue-500', name: 'Ethereum' },
    'usd-coin': { logo: '$', color: 'bg-blue-600', name: 'USD Coin' },
    tether: { logo: '₮', color: 'bg-green-500', name: 'Tether' }
  };

  const fetchLivePrices = async () => {
    try {
      setRefreshing(true);
      console.log('🔄 Fetching live crypto prices...');
      
      const cryptoIds = ['bitcoin', 'ethereum', 'usd-coin', 'tether'];
      const response = await cryptoPriceService.getLivePrices(cryptoIds);
      
      console.log('📊 API Response:', response);
      
      if (response.success && response.data) {
        console.log('✅ Live prices fetched successfully:', response.data);
        const cryptosWithMetadata = response.data.map(crypto => ({
          ...crypto,
          ...cryptoMetadata[crypto.id as keyof typeof cryptoMetadata],
          isPopular: true
        }));
        setCryptos(cryptosWithMetadata);
      } else {
        console.warn('⚠️ API failed, using fallback prices:', response.error);
        // Fallback to static prices if API fails
        const fallbackData = cryptoPriceService.getFallbackPrices();
        const cryptosWithMetadata = fallbackData.map(crypto => ({
          ...crypto,
          ...cryptoMetadata[crypto.id as keyof typeof cryptoMetadata],
          isPopular: true
        }));
        setCryptos(cryptosWithMetadata);
      }
    } catch (error) {
      console.error('❌ Error fetching live prices:', error);
      // Fallback to static prices
      const fallbackData = cryptoPriceService.getFallbackPrices();
      const cryptosWithMetadata = fallbackData.map(crypto => ({
        ...crypto,
        ...cryptoMetadata[crypto.id as keyof typeof cryptoMetadata],
        isPopular: true
      }));
      setCryptos(cryptosWithMetadata);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchLivePrices();
  }, []);

  const popularCryptos = cryptos.filter(crypto => crypto.isPopular);
  const otherCryptos = cryptos.filter(crypto => !crypto.isPopular);

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={onCancel}>
      <div className="bg-white rounded-lg shadow-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
                 <div className="bg-gradient-to-r from-brand-blue to-brand-blue-dark text-white p-6 rounded-t-lg">
           <div className="flex items-center justify-between mb-4">
             <div className="flex items-center gap-3">
               <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                 <TrendingDown className="h-5 w-5 text-white" />
               </div>
               <div>
                 <h2 className="text-xl font-bold">Sell Crypto for NGN</h2>
                 <p className="text-white/80 text-sm">Choose which cryptocurrency you want to sell</p>
                                   <p className="text-white/70 text-xs mt-1">Minimum withdrawal: $1 equivalent</p>
               </div>
             </div>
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
         </div>

                 {/* Content */}
         <div className="p-6">
           {loading ? (
             <div className="flex items-center justify-center py-12">
               <RefreshCw className="h-8 w-8 animate-spin text-brand-blue" />
               <span className="ml-3 text-gray-600">Loading live rates...</span>
             </div>
           ) : (
             <>
               {/* Popular Cryptocurrencies */}
               {popularCryptos.length > 0 && (
            <div className="mb-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Popular</h3>
              <div className="grid gap-3">
                {popularCryptos.map((crypto) => (
                  <Card
                    key={crypto.id}
                    className="cursor-pointer hover:shadow-md transition-shadow border-gray-200 hover:border-brand-blue/30"
                    onClick={() => onSelect(crypto)}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className={`w-12 h-12 ${crypto.color} rounded-lg flex items-center justify-center text-white font-bold text-lg`}>
                            {crypto.logo}
                          </div>
                          <div>
                            <div className="font-semibold text-gray-900">{crypto.name}</div>
                            <div className="text-sm text-gray-500">{crypto.symbol}</div>
                          </div>
                        </div>
                                                 <div className="text-right">
                           <div className="font-semibold text-gray-900">
                             {new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' }).format(crypto.current_price)}
                           </div>
                           <div className={`text-xs ${crypto.price_change_percentage_24h >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                             {crypto.price_change_percentage_24h >= 0 ? '+' : ''}{crypto.price_change_percentage_24h.toFixed(2)}%
                           </div>
                         </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}

                         {/* Other Cryptocurrencies */}
               {otherCryptos.length > 0 && (
                 <div>
                   <h3 className="text-lg font-semibold text-gray-900 mb-4">Other</h3>
                   <div className="grid gap-3">
                     {otherCryptos.map((crypto) => (
                       <Card
                         key={crypto.id}
                         className="cursor-pointer hover:shadow-md transition-shadow border-gray-200 hover:border-brand-blue/30"
                         onClick={() => onSelect(crypto)}
                       >
                         <CardContent className="p-4">
                           <div className="flex items-center justify-between">
                             <div className="flex items-center gap-4">
                               <div className={`w-12 h-12 ${crypto.color} rounded-lg flex items-center justify-center text-white font-bold text-lg`}>
                                 {crypto.logo}
                               </div>
                               <div>
                                 <div className="font-semibold text-gray-900">{crypto.name}</div>
                                 <div className="text-sm text-gray-500">{crypto.symbol}</div>
                               </div>
                             </div>
                             <div className="text-right">
                               <div className="font-semibold text-gray-900">
                                 {new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' }).format(crypto.current_price)}
                               </div>
                               <div className={`text-xs ${crypto.price_change_percentage_24h >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                 {crypto.price_change_percentage_24h >= 0 ? '+' : ''}{crypto.price_change_percentage_24h.toFixed(2)}%
                               </div>
                             </div>
                           </div>
                         </CardContent>
                       </Card>
                     ))}
                   </div>
                 </div>
               )}
             </>
           )}
         </div>
      </div>
    </div>
  );
};

export default CryptoSellSelectionModal;
