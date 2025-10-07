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
import KYCVerificationBanner from '@/components/KYCVerificationBanner';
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
  const [isCreatingWallets, setIsCreatingWallets] = useState(false);
  const [walletCreationAttempts, setWalletCreationAttempts] = useState(0);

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
        
        // Check if we need to create default wallets (only once)
        const wallets = walletData.data?.wallets || [];
        const walletsWithoutAddresses = wallets.filter(wallet => !wallet.walletAddress);
        const needsDefaultWallets = (!wallets || wallets.length === 0 || walletsWithoutAddresses.length > 0);
        
        if (needsDefaultWallets && !isCreatingWallets && walletCreationAttempts === 0) {
          console.log('🔄 No wallets or wallets without addresses found, creating default wallets automatically...');
          console.log('📊 Wallets found:', wallets.length, 'Wallets without addresses:', walletsWithoutAddresses.length);
          console.log('🔄 Attempt:', walletCreationAttempts + 1, 'of 1');
          setWalletCreationAttempts(1); // Increment attempts BEFORE calling createDefaultWallets
          await createDefaultWallets();
          // After creating wallets, reload the wallet data
          const updatedWalletResponse = await walletAPI.getMe();
          if (updatedWalletResponse.data?.success) {
            setWalletData(updatedWalletResponse.data.data);
            console.log('✅ Wallet data updated after creation:', updatedWalletResponse.data.data);
          }
          return;
        } else if (walletCreationAttempts > 0) {
          console.log('⚠️ Wallet creation already attempted. Skipping to prevent infinite loop.');
        } else if (wallets.length > 0 && walletsWithoutAddresses.length === 0) {
          console.log('✅ All wallets have addresses. No creation needed.');
        }
        
        setWalletData(walletData.data);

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
          // Normalize to match initializeWallet shape
          setWalletData(walletResponse.data.data);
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
    if (!walletData) return 0;
    // Prefer backend totals when available
    if (typeof walletData.totalValueUSD === 'number') {
      return walletData.totalValueUSD;
    }
    if (!Array.isArray(walletData.wallets)) return 0;

    let totalUsd = 0;

    for (const wallet of walletData.wallets) {
      const rawBalance = wallet?.availableBalance ?? wallet?.balance ?? 0;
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
      const cryptoType = wallet.cryptoType || wallet.currency;
      const priceUsd = getCryptoPrice(cryptoType) || 0;
      totalUsd += balance * priceUsd;
    }

    return totalUsd;
  };

  const getTotalBalanceNGN = () => {
    if (walletData && typeof walletData.totalValueNGN === 'number') {
      return walletData.totalValueNGN;
    }
    const usdToNgn = getRate('USD', 'NGN') || 0;
    return getTotalBalanceUSD() * usdToNgn;
  };

  const getTotalsByCurrency = () => {
    const totals: Record<string, number> = {};
    const wallets = walletData?.wallets || [];
    for (const w of wallets) {
      const currency = (w.currency || w.cryptoType || '').toUpperCase();
      const raw = w?.availableBalance ?? w?.balance ?? 0;
      const amt = typeof raw === 'number' ? raw : parseFloat(raw);
      if (!currency || !Number.isFinite(amt)) continue;
      totals[currency] = (totals[currency] || 0) + amt;
    }
    return totals;
  };

  const createDefaultWallets = async () => {
    if (isCreatingWallets) {
      console.log('🔄 Wallet creation already in progress, skipping...');
      return;
    }
    
    try {
      setIsCreatingWallets(true);
      setLoading(true);
      setWalletCreationAttempts(prev => prev + 1);
      console.log('🔄 Creating default wallets...');
      
      const response = await walletAPI.createDefaultWallets();
      
      if (response.data?.success) {
        console.log('✅ Default wallets created:', response.data);
        const createdCount = response.data.data?.walletsCreated || 0;
        
        // Only show notification if wallets were actually created
        if (createdCount > 0) {
          toast.success(`Created ${createdCount} wallets successfully!`);
        } else {
          console.log('ℹ️ No new wallets created (they already exist)');
        }
        
        // Don't refresh wallet data here to prevent infinite loop
        // The wallets will be loaded on next component mount or manual refresh
      } else {
        console.log('❌ Wallet creation failed:', response.data);
        // Don't show error notification - this is expected when wallets already exist
      }
    } catch (error) {
      console.error('❌ Error creating default wallets:', error);
      // Don't show error notification - wallet creation is optional
    } finally {
      setLoading(false);
      setIsCreatingWallets(false);
    }
  };

  return (
    <div className="h-screen bg-gray-50 flex flex-col">
      <Header />
      
      <main className="flex-1 container mx-auto px-4 py-4 max-w-4xl flex flex-col">
        {/* KYC Verification Banner for new users */}
        <KYCVerificationBanner variant="dashboard" />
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
          {/* Totals by currency + empty state */}
          <div className="mt-4">
            {(!walletData?.wallets || walletData.wallets.length === 0) ? (
              <Card className="border-dashed border-2 border-gray-200 bg-white">
                <CardContent className="p-6 text-center text-gray-600">
                  No wallets yet. Click "Create wallets" to get started.
                </CardContent>
              </Card>
            ) : (
              <Card className="bg-white border-gray-200 shadow-sm">
                <CardContent className="p-4">
                  <div className="text-sm font-semibold text-gray-900 mb-2">Totals by Currency</div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {Object.entries(getTotalsByCurrency()).map(([cur, amt]) => (
                      <div key={cur} className="flex items-center justify-between border border-gray-100 rounded-md px-3 py-2 text-sm bg-gray-50">
                        <div className="text-gray-700">{cur}</div>
                        <div className="font-semibold text-gray-900">{showBalance ? amt.toLocaleString(undefined, { maximumFractionDigits: 8 }) : '***'}</div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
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
                  {transactions.map((tx) => {
                    // Normalize fields to support both JSON (camelCase) and Postgres (snake_case)
                    const type = (tx.type || '').toString().toLowerCase();
                    const createdAt = tx.createdAt || tx.created_at || new Date().toISOString();
                    const fromCurrency = tx.fromCurrency || tx.from_currency || '';
                    const toCurrency = tx.toCurrency || tx.to_currency || '';
                    const cryptoAmount = tx.cryptoAmount || tx.amount || 0;
                    const ngnAmount = tx.ngnAmount || tx.grossNgnAmount || tx.gross_ngn_amount || null;
                    const status = tx.status || tx.state || 'completed';
                    const isSell = type === 'crypto_sell' || type === 'sell';
                    const isBuy = type === 'crypto_buy' || type === 'buy';
                    const isDeposit = type === 'deposit' || type === 'receive';

                    return (
                      <div key={tx.id || `${type}-${createdAt}`} className="py-2 flex items-center justify-between text-sm">
                        <div className="flex items-center gap-3">
                          <div className={`w-2 h-2 rounded-full ${isSell ? 'bg-green-500' : isBuy ? 'bg-blue-500' : isDeposit ? 'bg-emerald-500' : 'bg-gray-400'}`} />
                          <div>
                            <div className="font-medium text-gray-900">
                              {isSell && fromCurrency
                                ? `Sold ${Number(cryptoAmount).toFixed(6)} ${fromCurrency}`
                                : isBuy && toCurrency
                                  ? `Bought ${Number(cryptoAmount).toFixed(6)} ${toCurrency}`
                                  : isDeposit && tx.currency
                                    ? `Received ${Number(cryptoAmount).toFixed(6)} ${tx.currency}`
                                    : (tx.description || type)}
                            </div>
                            <div className="text-xs text-gray-500">{new Date(createdAt).toLocaleString()}</div>
                          </div>
                        </div>
                        <div className="text-right">
                          {isSell && (toCurrency === 'NGN' || toCurrency === 'ngn') && typeof ngnAmount === 'number' ? (
                            <div className="font-semibold text-green-600">+₦{Number(ngnAmount).toLocaleString()}</div>
                          ) : null}
                          <div className="text-xs text-gray-500 uppercase">{status}</div>
                        </div>
                      </div>
                    );
                  })}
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
