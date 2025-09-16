import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/Button';
import { 
  TrendingUp,
  Wallet as WalletIcon,
  Eye,
  EyeOff,
  RefreshCw
} from 'lucide-react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import WalletActions from '@/components/WalletActions';
import MyWallets from '@/components/MyWallets';
import { useRealTimeRates } from '@/contexts/RealTimeRatesContext';
import { useAuth } from '@/contexts/AuthContext';
import { useScrollToTop } from '@/hooks';
import { walletAPI, transactionsAPI } from '@/services/api';
import { toast } from 'sonner';

const Wallet = () => {
  const { user: authUser } = useAuth();
  const { getRate, getCryptoPrice } = useRealTimeRates();
  const [showBalance, setShowBalance] = useState(true);
  const [loading, setLoading] = useState(false);
  const [walletData, setWalletData] = useState<any>(null);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [lastRefreshTime, setLastRefreshTime] = useState<Date>(new Date());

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
      console.log('🔄 Initializing wallet...');
      
      // Get real wallet data from API
      console.log('📡 Fetching wallet data from API...');
      const walletResponse = await walletAPI.getMe();
      console.log('📦 Wallet response:', walletResponse);
      
      if (walletResponse.data?.success) {
        const walletData = walletResponse.data;
        console.log('✅ Wallet data loaded successfully:', walletData);
        
        // If user has no wallets, automatically create default wallets
        if (!walletData.wallets || walletData.wallets.length === 0) {
          console.log('🔄 No wallets found, creating default wallets automatically...');
          await createDefaultWallets();
          return; // createDefaultWallets will call initializeWallet again
        }
        
        setWalletData(walletData);

        // Load recent transactions
        try {
          const txRes = await transactionsAPI.getMyTransactions(10);
          if (txRes.data?.success) {
            setTransactions(txRes.data.transactions || []);
          }
        } catch (e) {
          console.warn('⚠️ Failed to load recent transactions');
        }
      } else {
        console.log('❌ Wallet response not successful:', walletResponse.data);
      }

    } catch (error) {
      console.error('❌ Error initializing wallet:', error);
      console.error('❌ Error details:', error.response?.data || error.message);
      toast.error('Failed to load wallet data');
    } finally {
      setLoading(false);
      console.log('🏁 Wallet initialization complete');
    }
  };

  const refreshData = async () => {
    try {
      setRefreshing(true);
      console.log('🔄 Refreshing wallet data...');
      
      // Refresh wallet data
      if (authUser?.id) {
        const walletResponse = await walletAPI.getMe();
        if (walletResponse.data?.success) {
          setWalletData(walletResponse.data);
        }
        const txRes = await transactionsAPI.getMyTransactions(10);
        if (txRes.data?.success) setTransactions(txRes.data.transactions || []);
      }
      
      setLastRefreshTime(new Date());
      toast.success('Wallet updated successfully');
    } catch (error) {
      console.error('❌ Error refreshing data:', error);
      toast.error('Failed to refresh data');
    } finally {
      setRefreshing(false);
    }
  };

  const getTotalBalanceUSD = () => {
    if (!walletData || !Array.isArray(walletData.wallets)) return 0;

    let totalUsd = 0;

    for (const wallet of walletData.wallets) {
      const rawBalance = wallet?.balance ?? 0;
      const balance = typeof rawBalance === 'number' ? rawBalance : parseFloat(rawBalance);
      if (!balance || balance <= 0) continue;

      // Prefer backend-provided USD if present
      if (typeof wallet.balanceUSD === 'number' && wallet.balanceUSD > 0) {
        totalUsd += wallet.balanceUSD;
        continue;
      }

      // Fiat: NGN -> USD using rates
      if (wallet.currency === 'NGN') {
        const usdPerNgn = getRate('NGN', 'USD') || (1 / (getRate('USD', 'NGN') || 1));
        totalUsd += balance * usdPerNgn;
        continue;
      }

      // Crypto: use live crypto price in USD
      const priceUsd = getCryptoPrice(wallet.currency) || 0;
      totalUsd += balance * priceUsd;
    }

    return totalUsd;
  };

  const getTotalBalanceNGN = () => {
    const usdToNgn = getRate('USD', 'NGN') || 0;
    return getTotalBalanceUSD() * usdToNgn;
  };

  const createDefaultWallets = async () => {
    try {
      setLoading(true);
      console.log('🔄 Creating default wallets...');
      
      const response = await walletAPI.createDefaultWallets();
      
      if (response.data?.success) {
        console.log('✅ Default wallets created:', response.data);
        const createdCount = response.data.wallets?.length || 0;
        toast.success(`Created ${createdCount} wallets successfully!`);
        
        // Refresh wallet data
        await initializeWallet();
      } else {
        toast.error('Failed to create wallets');
      }
    } catch (error) {
      console.error('❌ Error creating default wallets:', error);
      toast.error('Failed to create default wallets');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-screen bg-gray-50 flex flex-col">
      <Header />
      
      <main className="flex-1 container mx-auto px-4 py-4 max-w-4xl flex flex-col">
        {/* Portfolio Value Banner */}
        <Card className="bg-gradient-to-r from-brand-blue via-brand-blue-light to-brand-blue-dark text-white border-0 shadow-xl mb-4">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-medium text-white/90 mb-1">Total Portfolio Value (Crypto + Fiat)</h2>
                <div className="text-3xl font-bold mb-1">
                  {showBalance ? `$${getTotalBalanceUSD().toFixed(2)}` : '***'}
                </div>
                <div className="text-sm text-white/80">
                  {showBalance ? `₦${getTotalBalanceNGN().toLocaleString()}` : '***'}
                </div>
              </div>
                              <div className="text-right">
                  <div className="text-sm text-white/60">
                  Last updated: {lastRefreshTime.toLocaleTimeString('en-US', { 
                    hour: '2-digit', 
                    minute: '2-digit',
                    hour12: true 
                  })}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <div className="flex items-center justify-end mb-4">
          <div className="flex items-center gap-3">
            <Button
              onClick={refreshData}
              disabled={refreshing}
              variant="outline"
              size="sm"
              className="flex items-center gap-2 bg-white/80 hover:bg-white border-white/20 text-brand-blue hover:text-brand-blue-dark backdrop-blur-sm transition-all duration-200"
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
              {refreshing ? 'Updating...' : 'Refresh'}
            </Button>
            <Button
              onClick={() => setShowBalance(!showBalance)}
              variant="outline"
              size="sm"
              className="flex items-center gap-2 bg-white/80 hover:bg-white border-white/20 text-brand-blue hover:text-brand-blue-dark backdrop-blur-sm transition-all duration-200"
            >
              {showBalance ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              {showBalance ? 'Hide' : 'Show'} Balance
            </Button>
          </div>
        </div>

        {/* Quick Actions - Primary CTA */}
        <div className="mb-6">
          <WalletActions />
        </div>

        {/* My Wallets Section */}
        <div className="flex-1">
          <MyWallets 
            wallets={walletData?.wallets || []}
            showBalance={showBalance}
            onToggleBalance={() => setShowBalance(!showBalance)}
            onCreateWallets={createDefaultWallets}
            loading={loading}
          />
        </div>

        {/* Recent Transactions */}
        <div className="mt-6">
          <Card className="border-gray-200 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-gray-900">Recent Transactions</h3>
                <span className="text-xs text-gray-500">Last 10</span>
              </div>
              {transactions.length === 0 ? (
                <div className="text-sm text-gray-500">No recent transactions</div>
              ) : (
                <div className="divide-y divide-gray-100">
                  {transactions.map((tx) => (
                    <div key={tx.id} className="py-2 flex items-center justify-between text-sm">
                      <div className="flex items-center gap-3">
                        <div className={`w-2 h-2 rounded-full ${tx.type === 'crypto_sell' ? 'bg-green-500' : 'bg-gray-400'}`} />
                        <div>
                          <div className="font-medium text-gray-900">
                            {tx.type === 'crypto_sell' ? `Sold ${tx.cryptoAmount} ${tx.fromCurrency}` : tx.type}
                          </div>
                          <div className="text-xs text-gray-500">{new Date(tx.createdAt).toLocaleString()}</div>
                        </div>
                      </div>
                      <div className="text-right">
                        {tx.toCurrency === 'NGN' && typeof tx.ngnAmount === 'number' ? (
                          <div className="font-semibold text-green-600">+₦{tx.ngnAmount.toLocaleString()}</div>
                        ) : null}
                        <div className="text-xs text-gray-500 uppercase">{tx.status || 'completed'}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
      
      <Footer />
    </div>
  );
};

export default Wallet;
