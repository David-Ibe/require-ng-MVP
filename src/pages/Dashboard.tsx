import { useState, useEffect } from "react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { 
  Wallet, 
  Send, 
  ArrowDownRight,
  ArrowUpRight,
  Eye,
  EyeOff,
  DollarSign,
  Activity,
  RefreshCw,
  LogOut,
  Clock,
  Shield,
  Repeat,
  User,
  TrendingUp,
  TrendingDown
} from "lucide-react";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { useRealTimeRates } from "@/contexts/RealTimeRatesContext";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { useScrollToTop } from "@/hooks";
import { walletAPI } from "@/services/api";
import { toast } from "sonner";

const Dashboard = () => {
  const { user: authUser, logout } = useAuth();
  const { formatCurrency, usdToNgnRate, rates, convertToUSD, convertToNGN, refreshRates, getRate, getCryptoPrice } = useRealTimeRates();
  const navigate = useNavigate();
  const [showBalance, setShowBalance] = useState(true);
  const [loading, setLoading] = useState(false);
  const [walletData, setWalletData] = useState<any>(null);
  const [recentTransactions, setRecentTransactions] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [lastRefreshTime, setLastRefreshTime] = useState<Date>(new Date());

  useScrollToTop();

  // Initialize wallet data
  useEffect(() => {
    if (authUser?.id) {
      initializeWallet();
    }
  }, [authUser]);

  // Listen for wallet transaction events to refresh data
  useEffect(() => {
    const handleTransactionCompleted = () => {
      refreshData();
    };

    window.addEventListener('wallet-transaction-completed', handleTransactionCompleted);
    
    return () => {
      window.removeEventListener('wallet-transaction-completed', handleTransactionCompleted);
    };
  }, []);

  // Auto-refresh data every 30 minutes
  useEffect(() => {
    if (!authUser?.id) return;

    const refreshInterval = setInterval(() => {
      console.log('🔄 Auto-refreshing dashboard data...');
      refreshData(true);
    }, 30 * 60 * 1000); // 30 minutes

    return () => {
      clearInterval(refreshInterval);
    };
  }, [authUser?.id]);

  const initializeWallet = async () => {
    try {
      setLoading(true);
      console.log('🔄 Initializing wallet...');
      
      // Get real wallet data from API
      console.log('📡 Fetching wallet data from API...');
      const walletResponse = await walletAPI.getMe();
      console.log('📦 Wallet response:', walletResponse);
      
      if (walletResponse.data?.success) {
        console.log('✅ Wallet data loaded successfully:', walletResponse.data.data);
        setWalletData(walletResponse.data.data);
      } else {
        console.log('❌ Wallet response not successful:', walletResponse.data);
      }

      // Get recent transactions
      console.log('📡 Fetching transactions...');
      try {
        const transactionsResponse = await walletAPI.getTransactions(authUser.id, 5);
        console.log('📦 Transactions response:', transactionsResponse);
        
        if (transactionsResponse.data?.success) {
          console.log('✅ Transactions loaded successfully:', transactionsResponse.data.data);
          setRecentTransactions(transactionsResponse.data.data || []);
        } else {
          console.log('❌ Transactions response not successful:', transactionsResponse.data);
          setRecentTransactions([]);
        }
      } catch (error) {
        console.log('⚠️ No transactions found or error occurred:', error);
        setRecentTransactions([]);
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

  const refreshData = async (isAutoRefresh = false) => {
    setRefreshing(true);
    try {
      // Refresh rates first to ensure we have the latest exchange rates
      await refreshRates();
      
      // Then refresh wallet data
      await initializeWallet();
      setLastRefreshTime(new Date());
      if (!isAutoRefresh) {
        toast.success('Data refreshed successfully');
      } else {
        toast.info('Dashboard data auto-refreshed', { duration: 2000 });
      }
    } catch (error) {
      console.error('Error refreshing data:', error);
      if (!isAutoRefresh) {
        toast.error('Failed to refresh data');
      }
    } finally {
      setRefreshing(false);
    }
  };

  const formatCryptoCurrency = (amount: number, currency: string) => {
    if (currency === 'NGN') return `₦${amount.toLocaleString()}`;
    if (currency === 'USD') return `$${amount.toLocaleString()}`;
    if (currency === 'USDT') return `${amount.toLocaleString(undefined, { maximumFractionDigits: 6 })} USDT`;
    if (currency === 'ETH') return `${amount.toLocaleString(undefined, { maximumFractionDigits: 6 })} ETH`;
    if (currency === 'BTC') return `${amount.toLocaleString(undefined, { maximumFractionDigits: 8 })} BTC`;
    return `${amount.toLocaleString()} ${currency}`;
  };

  const getTotalBalanceUSD = () => {
    // Calculate total USD from individual wallet balances using real-time rates
    if (!walletData?.wallets) return 0;
    
    let totalUSD = 0;
    walletData.wallets.forEach(wallet => {
      const balance = parseFloat(wallet.balance || '0');
      const baseCrypto = wallet.cryptoType.split('-')[0]; // Get base crypto (USDC, USDT, etc.)
      const usdValue = balance * getCryptoPrice(baseCrypto);
      totalUSD += usdValue;
    });
    
    return totalUSD;
  };

  const getTotalBalanceNGN = () => {
    // Calculate total NGN from USD total using real-time rates
    const totalUSD = getTotalBalanceUSD();
    return totalUSD * getRate('USD', 'NGN');
  };

  const getTransactionIcon = (type: string) => {
    switch (type) {
      case 'send': return <ArrowUpRight className="h-4 w-4 text-red-500" />;
      case 'receive': return <ArrowDownRight className="h-4 w-4 text-green-500" />;
      case 'swap': return <Repeat className="h-4 w-4 text-blue-500" />;
      case 'deposit': return <ArrowDownRight className="h-4 w-4 text-green-500" />;
      case 'withdrawal': return <ArrowUpRight className="h-4 w-4 text-red-500" />;
      default: return <Activity className="h-4 w-4 text-gray-500" />;
    }
  };

  const getTransactionStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-100 text-green-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'failed': return 'bg-red-100 text-red-800';
      case 'cancelled': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const formatTransactionDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Helper function to unify USDT wallets by currency type
  const getUnifiedWallets = () => {
    if (!walletData?.wallets) return [];
    
    const walletMap = new Map();
    
    walletData.wallets.forEach((wallet: any) => {
      // Extract base currency (remove network suffix)
      const baseCurrency = wallet.cryptoType.split('-')[0];
      
      if (walletMap.has(baseCurrency)) {
        // Aggregate balances for same currency
        const existing = walletMap.get(baseCurrency);
        const currentBalance = parseFloat(wallet.cryptoBalance || wallet.balance || 0);
        const existingBalance = parseFloat(existing.balance || 0);
        const newBalance = existingBalance + currentBalance;
        
        existing.balance = newBalance.toString();
        // Calculate USD and NGN values using real-time rates for consistency
        const usdValue = currentBalance * getCryptoPrice(baseCurrency);
        const ngnValue = usdValue * getRate('USD', 'NGN');
        existing.usdValue = (existing.usdValue || 0) + usdValue;
        existing.ngnValue = (existing.ngnValue || 0) + ngnValue;
      } else {
        // Create new entry
        const balance = wallet.cryptoBalance || wallet.balance || '0';
        const balanceNum = parseFloat(balance);
        // Calculate USD and NGN values using real-time rates for consistency
        const usdValue = balanceNum * getCryptoPrice(baseCurrency);
        const ngnValue = usdValue * getRate('USD', 'NGN');
        walletMap.set(baseCurrency, {
          ...wallet,
          cryptoType: baseCurrency, // Use base currency without network
          balance: balance,
          usdValue: usdValue,
          ngnValue: ngnValue,
          network: wallet.network || 'Multiple Networks'
        });
      }
    });
    
    return Array.from(walletMap.values());
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <main className="container mx-auto px-4 py-8 max-w-6xl">
        {/* Welcome Section */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                Welcome back, {authUser?.firstName || 'User'}!
              </h1>
            </div>
            <div className="flex items-center gap-3">
              <Button
                onClick={() => refreshData(false)}
                disabled={refreshing}
                variant="outline"
                size="sm"
                className="flex items-center gap-2 bg-blue-50 hover:bg-blue-100 border-blue-200 text-blue-700 hover:text-blue-800"
              >
                <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
              <Button
                onClick={() => setShowBalance(!showBalance)}
                variant="outline"
                size="sm"
                className="flex items-center gap-2 bg-gray-50 hover:bg-gray-100 border-gray-200 text-gray-700 hover:text-gray-800"
              >
                {showBalance ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                {showBalance ? 'Hide' : 'Show'} Balance
              </Button>
            </div>
          </div>
        </div>

        {/* Balance Overview */}
        <Card className="bg-gradient-to-r from-brand-blue to-brand-blue-dark text-white border-0 shadow-lg mb-8">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-medium text-white/90 mb-2">Total Balance</h2>
                <div className="text-4xl font-bold mb-1">
                  {showBalance ? `$${getTotalBalanceUSD().toFixed(2)}` : '***'}
                </div>
                <div className="text-lg text-white/80">
                  {showBalance ? `₦${getTotalBalanceNGN().toLocaleString()}` : '***'}
                </div>
              </div>
              <div className="text-right">
                <div className="flex items-center gap-2 text-white/80">
                  <TrendingUp className="h-4 w-4" />
                  <span className="text-sm">+2.5% today</span>
                </div>
                <div className="text-sm text-white/60 mt-1">
                  Last updated: {lastRefreshTime.toLocaleTimeString()}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Core Action Buttons */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <Button 
            onClick={() => navigate('/send-money')}
            className="h-16 flex flex-col items-center justify-center gap-2 bg-white hover:bg-gray-50 text-gray-900 border-2 border-gray-200 hover:border-brand-blue shadow-sm"
          >
            <Send className="h-5 w-5 text-brand-blue" />
            <span className="text-sm font-medium">Send Money</span>
          </Button>

          <Button 
            onClick={() => navigate('/sell-crypto')}
            className="h-16 flex flex-col items-center justify-center gap-2 bg-white hover:bg-gray-50 text-gray-900 border-2 border-gray-200 hover:border-red-300 shadow-sm"
          >
            <Activity className="h-5 w-5 text-red-500" />
            <span className="text-sm font-medium">Sell Crypto</span>
          </Button>

          <Button 
            onClick={() => navigate('/wallet')}
            className="h-16 flex flex-col items-center justify-center gap-2 bg-white hover:bg-gray-50 text-gray-900 border-2 border-gray-200 hover:border-brand-green shadow-sm"
          >
            <Wallet className="h-5 w-5 text-brand-green" />
            <span className="text-sm font-medium">Wallet</span>
          </Button>

          <Button 
            onClick={() => navigate('/transactions')}
            className="h-16 flex flex-col items-center justify-center gap-2 bg-white hover:bg-gray-50 text-gray-900 border-2 border-gray-200 hover:border-brand-orange shadow-sm"
          >
            <Activity className="h-5 w-5 text-brand-orange" />
            <span className="text-sm font-medium">Transactions</span>
          </Button>
        </div>

        {/* Asset Overview and Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Asset Overview */}
          <Card className="bg-white border-0 shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Wallet className="h-5 w-5 text-brand-blue" />
                Your Assets
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center justify-center gap-2 py-8 text-gray-600">
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  Loading assets...
                </div>
              ) : walletData?.wallets && walletData.wallets.length > 0 ? (
                <div className="space-y-3">
                                     {getUnifiedWallets().map((wallet) => (
                     <div key={wallet.id || wallet.cryptoType} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-brand-blue/10 rounded-lg flex items-center justify-center">
                          <Wallet className="h-4 w-4 text-brand-blue" />
                        </div>
                        <div>
                          <div className="font-medium text-sm text-gray-900">
                            {wallet.cryptoType}
                          </div>
                          <div className="text-xs text-gray-600">
                            {wallet.network}
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-medium text-sm text-gray-900">
                          {showBalance ? formatCryptoCurrency(parseFloat(wallet.balance), wallet.cryptoType) : '***'}
                        </div>
                        {showBalance && wallet.usdValue && (
                          <div className="text-xs text-gray-600">
                            ${wallet.usdValue.toFixed(2)}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <Wallet className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                  <p className="text-sm">No assets found</p>
                  <Button 
                    onClick={() => navigate('/wallet')}
                    variant="outline" 
                    size="sm" 
                    className="mt-2"
                  >
                    Initialize Wallet
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recent Activity */}
          <Card className="bg-white border-0 shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5 text-brand-green" />
                Recent Activity
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center justify-center gap-2 py-8 text-gray-600">
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  Loading transactions...
                </div>
              ) : recentTransactions.length > 0 ? (
                <div className="space-y-3">
                  {recentTransactions.map((transaction) => (
                    <div key={transaction.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center gap-3">
                        {getTransactionIcon(transaction.type)}
                        <div>
                          <div className="font-medium text-sm text-gray-900">
                            {transaction.type === 'swap' 
                              ? `Swapped ${transaction.currency} → ${transaction.swap_to_currency}`
                              : transaction.type.charAt(0).toUpperCase() + transaction.type.slice(1)
                            }
                          </div>
                          <div className="text-xs text-gray-600">
                            {formatTransactionDate(transaction.created_at)}
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-medium text-sm text-gray-900">
                          {formatCryptoCurrency(parseFloat(transaction.amount), transaction.currency)}
                        </div>
                        <Badge 
                          variant="secondary" 
                          className={`text-xs ${getTransactionStatusColor(transaction.status)}`}
                        >
                          {transaction.status}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <Activity className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                  <p className="text-sm">No recent transactions</p>
                </div>
              )}
              
              <Button 
                variant="outline" 
                className="w-full mt-4 border-gray-200 hover:border-brand-blue hover:text-brand-blue"
                onClick={() => navigate('/transactions')}
              >
                View Full History
              </Button>
            </CardContent>
          </Card>
        </div>
      </main>
      
      <Footer />
    </div>
  );
};

export default Dashboard;
