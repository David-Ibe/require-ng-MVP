import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/Button';
import { 
  TrendingUp,
  Eye,
  EyeOff,
  RefreshCw,
  Coins,
  Wallet as WalletIcon,
  ArrowRight
} from 'lucide-react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { useRealTimeRates } from '@/contexts/RealTimeRatesContext';
import { useAuth } from '@/contexts/AuthContext';
import { useScrollToTop } from '@/hooks';
import { walletAPI } from '@/services/api';
import { toast } from 'sonner';

const Wallet = () => {
  const { user: authUser } = useAuth();
  const { getRate, getCryptoPrice } = useRealTimeRates();
  const [showBalance, setShowBalance] = useState(true);
  const [loading, setLoading] = useState(false);
  const [walletData, setWalletData] = useState<any>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [showNonZeroOnly, setShowNonZeroOnly] = useState(false);

  useScrollToTop();

  // Initialize wallet data
  useEffect(() => {
    if (authUser?.id) {
      initializeWallet();
    }
  }, [authUser]);

  const initializeWallet = async () => {
    try {
      setLoading(true);
      const walletResponse = await walletAPI.getMe();
      
      console.log('🔍 Raw API response:', walletResponse);
      console.log('🔍 Response data:', walletResponse.data);
      
      if (walletResponse.data?.success) {
        const api = walletResponse.data.data;
        console.log('🔍 API data structure:', api);
        
        // Transform backend shape {wallets:[...], totalUSD, totalNGN} -> UI shape
        const cryptoAssets = (api?.wallets || []).map((w: any) => {
          console.log('🔍 Processing wallet from API:', w);
          return {
            symbol: (w?.cryptoType || '').toUpperCase(),
            name: w?.displayName || w?.cryptoType || 'Asset',
            balance: parseFloat(w?.balance || w?.cryptoBalance || 0),
            usdValue: Number(w?.usdValue || 0)
          };
        });
        
        console.log('🔍 Transformed crypto assets:', cryptoAssets);
        
        const transformed = {
          usdBalance: Number(api?.totalUSD || 0),
          ngnBalance: Number(api?.totalNGN || 0),
          cryptoAssets
        };
        
        console.log('🔍 Final transformed data:', transformed);
        setWalletData(transformed);
      } else {
        // No mock data fallback; show zeros/empty lists only
        setWalletData({ usdBalance: 0, ngnBalance: 0, cryptoAssets: [] });
      }
    } catch (error) {
      console.error('Error initializing wallet:', error);
      toast.error('Failed to load wallet data');
    } finally {
      setLoading(false);
    }
  };

  const refreshData = async () => {
    try {
      setRefreshing(true);
      await initializeWallet();
      toast.success('Wallet updated successfully');
    } catch (error) {
      toast.error('Failed to refresh data');
    } finally {
      setRefreshing(false);
    }
  };

  const getTotalBalanceUSD = () => {
    if (!walletData) return 0;
    
    let total = 0;
    
    console.log('🔍 Debugging Total Portfolio Value calculation:');
    console.log('🔍 Wallet data:', walletData);
    
    // Add USD Account balance
    if (typeof walletData.usdBalance === 'number') {
      total += Number(walletData.usdBalance) || 0;
      console.log('🔍 USD Balance added:', Number(walletData.usdBalance) || 0);
    }
    
    // Add NGN Account balance converted to USD
    if (typeof walletData.ngnBalance === 'number') {
      const ngnInUSD = (Number(walletData.ngnBalance) || 0) / getRate('USD', 'NGN');
      total += ngnInUSD;
      console.log('🔍 NGN Balance converted to USD:', ngnInUSD);
    }
    
    // Add all crypto assets USD values using backend-provided usdValue
    if (Array.isArray(walletData.cryptoAssets)) {
      console.log('🔍 Processing crypto assets:', walletData.cryptoAssets);
      const cryptoTotal = walletData.cryptoAssets.reduce((sum: number, asset: any) => {
        console.log('🔍 Processing asset:', asset);
        
        // Use backend usdValue if available, otherwise calculate from balance and live rate
        if (typeof asset.usdValue === 'number' && asset.usdValue > 0) {
          console.log(`🔍 Using backend usdValue for ${asset.symbol}: ${asset.usdValue}`);
          return sum + asset.usdValue;
        }
        
        // Fallback: calculate from balance and live rate
        const balance = parseFloat(asset.balance || 0);
        if (balance > 0) {
          const livePrice = getCryptoPrice((asset.symbol || '').toUpperCase());
          const calculatedValue = balance * livePrice;
          console.log(`🔍 Calculated value for ${asset.symbol}: balance=${balance}, livePrice=${livePrice}, calculatedValue=${calculatedValue}`);
          return sum + (calculatedValue || 0);
        }
        
        return sum;
      }, 0);
      total += cryptoTotal;
      console.log('🔍 Total crypto value added:', cryptoTotal);
    }
    
    console.log('🔍 Final total USD:', total);
    return total;
  };

  const getTotalBalanceNGN = () => {
    return getTotalBalanceUSD() * getRate('USD', 'NGN');
  };

  const formatCurrency = (amount: number, currency: string) => {
    if (!showBalance) return '***';
    
    const formatter = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    
    return formatter.format(amount);
  };

  const formatCrypto = (amount: number, symbol: string) => {
    if (!showBalance) return '***';
    return `${amount.toFixed(4)} ${symbol}`;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <main className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">Digital Wallet</h1>
              <p className="text-gray-600">Manage your multi-currency assets</p>
            </div>
            <div className="flex items-center gap-3">
              <Button
                onClick={refreshData}
                disabled={refreshing}
                variant="outline"
                size="sm"
                className="flex items-center gap-2"
              >
                <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
                {refreshing ? 'Updating...' : 'Refresh'}
              </Button>
              <Button
                onClick={() => setShowNonZeroOnly(!showNonZeroOnly)}
                variant="outline"
                size="sm"
                className="flex items-center gap-2"
              >
                {showNonZeroOnly ? 'Show All' : 'Hide Zero'}
              </Button>
              <Button
                onClick={() => setShowBalance(!showBalance)}
                variant="outline"
                size="sm"
                className="flex items-center gap-2"
              >
                {showBalance ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                {showBalance ? 'Hide' : 'Show'} Balance
              </Button>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Total Portfolio Value */}
            <Card className="bg-gradient-to-r from-blue-600 to-blue-700 text-white border-0 shadow-lg">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-medium text-blue-100 mb-1">Total Portfolio Value</h2>
                    <div className="text-3xl font-bold mb-1">
                      {formatCurrency(getTotalBalanceUSD(), 'USD')}
                    </div>
                    <div className="text-blue-200">
                      {formatCurrency(getTotalBalanceNGN(), 'NGN')}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm text-blue-200">
                      Last updated: {new Date().toLocaleTimeString()}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>



            {/* Crypto Assets */}
            <Card className="border-0 shadow-sm">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-lg font-semibold text-gray-900">Crypto Assets</h3>
                  <div className="flex items-center gap-2">
                    <WalletIcon className="h-4 w-4 text-gray-400" />
                    <span className="text-sm text-gray-500">
                      {(() => {
                        const all = walletData?.cryptoAssets || [];
                        const visible = showNonZeroOnly ? all.filter((a: any) => Number(a.balance) > 0) : all;
                        return `${visible.length} assets`;
                      })()}
                    </span>
                    {/* Send BTC button removed; access via Send Crypto page only */}
                  </div>
                </div>

                {(() => {
                  const all = walletData?.cryptoAssets || [];
                  const assetsToShow = (showNonZeroOnly ? all.filter((a: any) => Number(a.balance) > 0) : all)
                    .slice()
                    .sort((a: any, b: any) => {
                      const usdA = Number(a.usdValue || 0);
                      const usdB = Number(b.usdValue || 0);
                      if (usdB !== usdA) return usdB - usdA; // highest USD first
                      const balA = Number(a.balance || 0);
                      const balB = Number(b.balance || 0);
                      return balB - balA; // tiebreaker by balance
                    });
                  return assetsToShow.length > 0 ? (
                  <div className="space-y-4">
                    {assetsToShow.map((asset: any, index: number) => (
                      <div
                        key={index}
                        className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
                            <Coins className="h-5 w-5 text-purple-600" />
                          </div>
                          <div>
                            <h4 className="font-medium text-gray-900">{asset.name}</h4>
                            <p className="text-sm text-gray-500">{asset.symbol}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-semibold text-gray-900">
                            {formatCrypto(asset.balance, asset.symbol)}
                          </div>
                          <div className="text-sm text-gray-500">
                            {formatCurrency(asset.usdValue, 'USD')}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  ) : (
                  <div className="text-center py-8">
                    <WalletIcon className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500">No crypto assets found</p>
                    <p className="text-sm text-gray-400 mt-1">Start by buying some crypto</p>
                  </div>
                  );
                })()}
              </CardContent>
            </Card>
          </div>
        )}
      </main>
      
      <Footer />
    </div>
  );
};

export default Wallet;
