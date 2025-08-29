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
  TrendingUp,
  TrendingDown,
  Clock,
  Shield,
  Zap,
  Repeat
} from "lucide-react";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { useRealTimeRates } from "@/contexts/RealTimeRatesContext";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { useScrollToTop } from "@/hooks";
import WalletService from "@/services/walletService";

const Dashboard = () => {
  const { user: authUser, logout } = useAuth();
  const { formatCurrency, usdToNgnRate, rates, convertToUSD, convertToNGN } = useRealTimeRates();
  const navigate = useNavigate();
  const [showBalance, setShowBalance] = useState(true);
  const [loading, setLoading] = useState(false);
  const [walletData, setWalletData] = useState<any>(null);
  const [recentTransactions, setRecentTransactions] = useState<any[]>([]);
  const [walletService] = useState(new WalletService());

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
      let wallet = await walletService.getWallet(authUser.id);
      

      
      if (!wallet) {
        wallet = await walletService.createWallet(authUser.id);
      }

      setWalletData(wallet);

      // Load recent transactions
      const transactions = await walletService.getTransactionHistory(wallet.id, 5);
      setRecentTransactions(transactions);

      // Subscribe to real-time updates
      const unsubscribeWallet = walletService.subscribeToWalletUpdates(wallet.id, (updatedWallet) => {
        setWalletData(updatedWallet);
      });

      const unsubscribeTransactions = walletService.subscribeToTransactionUpdates(wallet.id, (updatedTransactions) => {
        setRecentTransactions(updatedTransactions.slice(0, 5));
      });

      return () => {
        unsubscribeWallet();
        unsubscribeTransactions();
      };
    } catch (error) {
      console.error('Error initializing wallet:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatCryptoCurrency = (amount: number, currency: string) => {
    if (currency === 'NGN') return `₦${amount.toLocaleString()}`;
    if (currency === 'USD') return `$${amount.toLocaleString()}`;
    if (currency === 'USDT') return `${amount.toLocaleString()} USDT`;
    return `${amount.toLocaleString()} ${currency}`;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getTransactionIcon = (type: string) => {
    switch (type) {
      case 'sent': return <ArrowUpRight className="h-4 w-4 text-red-500" />;
      case 'received': return <ArrowDownRight className="h-4 w-4 text-green-500" />;
      case 'swap': return <Repeat className="h-4 w-4 text-blue-500" />;
      default: return <Activity className="h-4 w-4 text-gray-500" />;
    }
  };

  const getTransactionLabel = (transaction: any) => {
    switch (transaction.type) {
      case 'sent': return `Sent to ${transaction.recipient || 'Unknown'}`;
      case 'received': return `Received from ${transaction.sender || 'Unknown'}`;
      case 'swap': return `Swapped ${transaction.fromCurrency} to ${transaction.toCurrency}`;
      default: return 'Transaction';
    }
  };

  // Calculate total portfolio value using real-time rates
  const calculateTotalPortfolioValue = () => {
    if (!walletData?.wallets || !rates) return { totalUSD: 0, totalNGN: 0 };
    
    let totalUSD = 0;
    let totalNGN = 0;
    
    walletData.wallets.forEach((wallet: any) => {
      const balance = parseFloat(wallet.balance) || 0;
      const cryptoType = wallet.cryptoType;
      
      // Use real-time rates to convert to USD and NGN
      const usdValue = convertToUSD(cryptoType, balance);
      const ngnValue = convertToNGN(cryptoType, balance);
      
      totalUSD += usdValue;
      totalNGN += ngnValue;
    });
    
    return { totalUSD, totalNGN };
  };
  
  const portfolioValue = calculateTotalPortfolioValue();
  const totalBalanceUSD = portfolioValue.totalUSD;
  


  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const getBalanceChange = () => {
    // Mock data - in real app, this would come from historical data
    return { percentage: 2.5, isPositive: true };
  };

  const balanceChange = getBalanceChange();

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <Header />
      
      <main className="container mx-auto px-4 py-6 max-w-5xl">
        {/* Command Center Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 mb-1">
                {`Hi, ${[authUser?.firstName, authUser?.lastName].filter(Boolean).join(' ')}!`}
              </h1>
              <p className="text-gray-600 text-sm">
                Secure • Transparent • User-Controlled
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => setShowBalance(!showBalance)}
                className="flex items-center gap-2 text-gray-600 hover:text-gray-900"
              >
                {showBalance ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                <span className="hidden sm:inline">{showBalance ? 'Hide' : 'Show'}</span>
              </Button>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={handleLogout}
                className="flex items-center gap-2 text-gray-600 hover:text-red-600"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Sign Out</span>
              </Button>
            </div>
          </div>
        </div>

        {/* Primary Balance Display */}
        <Card className="mb-6 bg-gradient-to-r from-brand-blue to-brand-blue-dark text-white border-0 shadow-lg">
          <CardContent className="p-8">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <Shield className="h-6 w-6 text-white/80" />
                <span className="text-sm font-medium text-white/80">Total Portfolio Value</span>
              </div>
              <Badge variant="secondary" className="bg-white/20 text-white border-0">
                <Clock className="h-3 w-3 mr-1" />
                Live
              </Badge>
            </div>
            <div className="text-4xl font-bold mb-2">
              {showBalance ? (
                <div>
                  <div>{formatCurrency(portfolioValue.totalUSD, 'USD')}</div>
                  <div className="text-2xl text-white/80 mt-1">
                    {formatCurrency(portfolioValue.totalNGN, 'NGN')}
                  </div>
                </div>
              ) : (
                '****'
              )}
            </div>
            <div className="flex items-center gap-2 text-sm">
              {balanceChange.isPositive ? (
                <TrendingUp className="h-4 w-4 text-green-300" />
              ) : (
                <TrendingDown className="h-4 w-4 text-red-300" />
              )}
              <span className="text-white/80">
                {balanceChange.isPositive ? '+' : ''}{balanceChange.percentage}% this month
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Core Action Buttons */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          <Button 
            onClick={() => navigate('/wallet')}
            className="h-16 flex flex-col items-center justify-center gap-2 bg-white hover:bg-gray-50 text-gray-900 border-2 border-gray-200 hover:border-brand-blue shadow-sm"
          >
            <Wallet className="h-5 w-5 text-brand-blue" />
            <span className="text-sm font-medium">Send & Receive</span>
          </Button>
          
          <Button 
            onClick={() => navigate('/wallet')}
            className="h-16 flex flex-col items-center justify-center gap-2 bg-white hover:bg-gray-50 text-gray-900 border-2 border-gray-200 hover:border-brand-green shadow-sm"
          >
            <Repeat className="h-5 w-5 text-brand-green" />
            <span className="text-sm font-medium">Currency Swap</span>
          </Button>
          
          <Button 
            onClick={() => navigate('/transactions')}
            className="h-16 flex flex-col items-center justify-center gap-2 bg-white hover:bg-gray-50 text-gray-900 border-2 border-gray-200 hover:border-brand-orange shadow-sm"
          >
            <Activity className="h-5 w-5 text-brand-orange" />
            <span className="text-sm font-medium">Transaction History</span>
          </Button>
        </div>

        {/* Asset Overview and Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Multi-Currency Portfolio */}
          <Card className="bg-white shadow-sm border-0">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-lg">
                <DollarSign className="h-5 w-5 text-brand-blue" />
                Your Assets
              </CardTitle>
              <p className="text-sm text-gray-600">Multi-currency portfolio for global transactions</p>
            </CardHeader>
            <CardContent className="space-y-4">
              {walletData ? Object.entries(walletData.balances).map(([currency, amount]) => (
                <div key={currency} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      currency === 'USD' ? 'bg-green-100' :
                      currency === 'NGN' ? 'bg-blue-100' :
                      currency === 'USDT' ? 'bg-purple-100' : 'bg-gray-100'
                    }`}>
                      <span className={`font-bold text-sm ${
                        currency === 'USD' ? 'text-green-600' :
                        currency === 'NGN' ? 'text-blue-600' :
                        currency === 'USDT' ? 'text-purple-600' : 'text-gray-600'
                      }`}>
                        {currency === 'USD' ? '$' : currency === 'NGN' ? '₦' : '₮'}
                      </span>
                    </div>
                    <div>
                      <div className="font-semibold text-gray-900">{currency}</div>
                      <div className="text-sm text-gray-600">
                        {currency === 'USD' ? 'US Dollar' : 
                         currency === 'NGN' ? 'Nigerian Naira' : 
                         currency === 'USDT' ? 'Tether USD' : currency}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                                         <div className="font-bold text-gray-900">
                       {showBalance ? formatCryptoCurrency(amount as number, currency) : '****'}
                     </div>
                    {currency !== 'USD' && (
                      <div className="text-xs text-gray-500">
                        ≈ ${((amount as number) / (rates[currency]?.usd || 1)).toFixed(2)}
                      </div>
                    )}
                  </div>
                </div>
              )) : (
                <div className="text-center py-8 text-gray-500">
                  {loading ? (
                    <div className="flex items-center justify-center gap-2">
                      <RefreshCw className="h-4 w-4 animate-spin" />
                      Loading assets...
                    </div>
                  ) : (
                    'No wallet data available'
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recent Activity */}
          <Card className="bg-white shadow-sm border-0">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-lg">
                <Activity className="h-5 w-5 text-brand-orange" />
                Recent Activity
              </CardTitle>
              <p className="text-sm text-gray-600">Your latest financial transactions</p>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {recentTransactions.length > 0 ? recentTransactions.map((transaction) => (
                  <div key={transaction.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                    <div className="flex items-center gap-3">
                      {getTransactionIcon(transaction.type)}
                      <div>
                        <div className="font-medium text-sm text-gray-900">
                          {getTransactionLabel(transaction)}
                        </div>
                        <div className="text-xs text-gray-600">
                          {formatDate(transaction.date)}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-medium text-sm text-gray-900">
                        {formatCurrency(transaction.amount, transaction.currency)}
                      </div>
                      <Badge 
                        variant="secondary" 
                        className={`text-xs ${
                          transaction.status === 'completed' ? 'bg-green-100 text-green-700' :
                          transaction.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                          'bg-gray-100 text-gray-700'
                        }`}
                      >
                        {transaction.status}
                      </Badge>
                    </div>
                  </div>
                )) : (
                  <div className="text-center py-8 text-gray-500">
                    <Activity className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                    <p className="text-sm">No recent transactions</p>
                  </div>
                )}
              </div>
              
              <Button 
                variant="outline" 
                className="w-full mt-4 border-gray-200 hover:border-brand-blue hover:text-brand-blue"
                onClick={() => navigate('/wallet')}
              >
                View Full History
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Security Status */}
        <Card className="mt-6 bg-white shadow-sm border-0">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Shield className="h-5 w-5 text-green-600" />
                <div>
                  <div className="font-semibold text-gray-900">Account Security</div>
                  <div className="text-sm text-gray-600">Your assets are protected by blockchain technology</div>
                </div>
              </div>
              <Badge variant="secondary" className="bg-green-100 text-green-700 border-0">
                <Zap className="h-3 w-3 mr-1" />
                Secure
              </Badge>
            </div>
          </CardContent>
        </Card>
      </main>
      
      <Footer />
    </div>
  );
};

export default Dashboard;
