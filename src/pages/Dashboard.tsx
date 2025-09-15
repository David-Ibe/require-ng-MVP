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
import { walletAPI } from '@/services/api';
import { toast } from 'sonner';

const Wallet = () => {
  const { user: authUser } = useAuth();
  const { getRate, getCryptoPrice } = useRealTimeRates();
  const [showBalance, setShowBalance] = useState(true);
  const [loading, setLoading] = useState(false);
  const [walletData, setWalletData] = useState<any>(null);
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
    if (!walletData) {
      console.log('🔍 DEBUG: No wallet data available');
      return 0;
    }
    
    console.log('🔍 DEBUG: Wallet data received:', walletData);
    
    let total = 0;
    
    // Calculate total from crypto wallets
    if (Array.isArray(walletData.wallets)) {
      console.log('🔍 DEBUG: Processing', walletData.wallets.length, 'wallets');
      
      const cryptoTotal = walletData.wallets.reduce((sum: number, wallet: any) => {
        console.log(`🔍 DEBUG: ${wallet.currency} wallet:`, {
          balance: wallet.balance,
          balanceUSD: wallet.balanceUSD,
          type: typeof wallet.balance
        });
        
        // Use backend balanceUSD if available
        if (typeof wallet.balanceUSD === 'number' && wallet.balanceUSD > 0) {
          console.log(`🔍 DEBUG: Using balanceUSD: ${wallet.balanceUSD} for ${wallet.currency}`);
          return sum + wallet.balanceUSD;
        }
        
        // Fallback: calculate from balance and live rate
        const balance = parseFloat(wallet.balance || 0);
        if (balance > 0) {
          const livePrice = getCryptoPrice(wallet.currency);
          const calculatedValue = balance * livePrice;
          console.log(`🔍 DEBUG: ${wallet.currency}: ${balance} × $${livePrice} = $${calculatedValue}`);
          return sum + (calculatedValue || 0);
        } else {
          console.log(`🔍 DEBUG: ${wallet.currency} has zero balance: ${wallet.balance}`);
        }
        
        return sum;
      }, 0);
      total += cryptoTotal;
      console.log('🔍 DEBUG: Total calculated USD value:', total);
    } else {
      console.log('🔍 DEBUG: No wallets array found');
    }
    
    return total;
  };

  const getTotalBalanceNGN = () => {
    return getTotalBalanceUSD() * getRate('USD', 'NGN');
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

        {/* My Wallets Section */}
        <div className="mb-6">
          <MyWallets 
            wallets={walletData?.wallets || []}
            showBalance={showBalance}
            onToggleBalance={() => setShowBalance(!showBalance)}
            onCreateWallets={createDefaultWallets}
            loading={loading}
          />
        </div>

        {/* Main Content - Wallet Actions */}
        <div className="flex-1">
          <WalletActions />
        </div>
      </main>
      
      <Footer />
    </div>
  );
};

export default Wallet;
