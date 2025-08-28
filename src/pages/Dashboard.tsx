import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { 
  Wallet, 
  Send, 
  TrendingUp, 
  ArrowUpRight,
  ArrowDownRight,
  Eye,
  EyeOff,
  DollarSign,
  Activity,
  RefreshCw,
  LogOut
} from "lucide-react";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { useExchangeRate } from "@/contexts/ExchangeRateContext";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { useScrollToTop } from "@/hooks";

const Dashboard = () => {
  const { user: authUser, logout } = useAuth();
  const { getRate } = useExchangeRate();
  const navigate = useNavigate();
  const [showBalance, setShowBalance] = useState(true);
  
  const walletData = {
    ngnBalance: 187500.00,
    usdBalance: 1250.75,
    usdtBalance: 500.00,
    totalTransactions: 47,
    thisMonth: 12
  };

  const recentTransactions = [
    {
      id: 1,
      type: 'sent',
      amount: 50000,
      currency: 'NGN',
      recipient: 'John Doe',
      date: '2024-01-15T10:30:00Z',
      status: 'completed'
    },
    {
      id: 2,
      type: 'received',
      amount: 250,
      currency: 'USD',
      sender: 'Sarah Smith',
      date: '2024-01-14T15:45:00Z',
      status: 'completed'
    }
  ];

  useScrollToTop();

  const formatCurrency = (amount: number, currency: string) => {
    if (currency === 'NGN') return `₦${amount.toLocaleString()}`;
    if (currency === 'USD') return `$${amount.toLocaleString()}`;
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
      default: return <Activity className="h-4 w-4 text-gray-500" />;
    }
  };

  const totalBalanceUSD = walletData.usdBalance + (walletData.ngnBalance / getRate('USD', 'NGN')) + walletData.usdtBalance;

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <main className="container mx-auto px-4 py-8 max-w-6xl">
        {/* Welcome Section */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">
                Hi, {authUser?.firstName}!
              </h1>
              <p className="text-gray-600">
                Here's what's happening with your account today
              </p>
            </div>
            <div className="flex items-center gap-3">
                             <Button 
                 variant="outline" 
                 size="sm" 
                 onClick={() => setShowBalance(!showBalance)}
                 className="flex items-center gap-2 text-gray-900 font-medium"
               >
                 {showBalance ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                 {showBalance ? 'Hide' : 'Show'} Balance
               </Button>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={handleLogout}
                className="flex items-center gap-2 text-gray-600 hover:text-red-600"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </Button>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <Button 
            onClick={() => navigate('/wallet')}
            className="h-20 flex flex-col items-center justify-center gap-2 bg-white hover:bg-gray-50 text-gray-900 border-2 border-gray-200 hover:border-brand-blue"
          >
            <Wallet className="h-6 w-6 text-brand-blue" />
            <span className="font-medium">Open Wallet</span>
          </Button>
          
          <Button 
            onClick={() => navigate('/send-money')}
            className="h-20 flex flex-col items-center justify-center gap-2 bg-white hover:bg-gray-50 text-gray-900 border-2 border-gray-200 hover:border-brand-green"
          >
            <Send className="h-6 w-6 text-brand-green" />
            <span className="font-medium">Send Money</span>
          </Button>
          
          <Button 
            onClick={() => navigate('/sell-crypto')}
            className="h-20 flex flex-col items-center justify-center gap-2 bg-white hover:bg-gray-50 text-gray-900 border-2 border-gray-200 hover:border-brand-orange"
          >
            <TrendingUp className="h-6 w-6 text-brand-orange" />
            <span className="font-medium">Sell Crypto</span>
          </Button>
        </div>

        {/* Balance Overview */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* Total Balance */}
          <Card className="bg-gradient-to-br from-brand-blue to-brand-blue-dark text-white">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-white">Total Balance</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold mb-2">
                {showBalance ? `$${totalBalanceUSD.toLocaleString()}` : '****'}
              </div>
              <div className="flex items-center gap-2 text-sm text-white">
                <TrendingUp className="h-4 w-4" />
                <span>+2.5% this month</span>
              </div>
            </CardContent>
          </Card>

          {/* Transaction Stats */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">This Month</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold mb-2 text-gray-900">
                {walletData.thisMonth}
              </div>
                              <div className="text-sm text-gray-700">
                  transactions completed
                </div>
            </CardContent>
          </Card>

          {/* Account Status */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Account Status</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2 mb-2">
                <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                <span className="font-medium text-gray-900">Verified</span>
              </div>
              <div className="text-sm text-gray-700">
                All features unlocked
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Balances and Recent Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Currency Balances */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <DollarSign className="h-5 w-5" />
                Your Balances
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                    <span className="text-green-600 font-bold text-sm">$</span>
                  </div>
                  <div>
                    <div className="font-medium">USD</div>
                    <div className="text-sm text-gray-700">US Dollar</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-bold">
                    {showBalance ? formatCurrency(walletData.usdBalance, 'USD') : '****'}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                    <span className="text-blue-600 font-bold text-sm">₦</span>
                  </div>
                  <div>
                    <div className="font-medium">NGN</div>
                    <div className="text-sm text-gray-700">Nigerian Naira</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-bold">
                    {showBalance ? formatCurrency(walletData.ngnBalance, 'NGN') : '****'}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center">
                    <span className="text-purple-600 font-bold text-sm">₮</span>
                  </div>
                  <div>
                    <div className="font-medium">USDT</div>
                    <div className="text-sm text-gray-700">Tether USD</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-bold">
                    {showBalance ? formatCurrency(walletData.usdtBalance, 'USDT') : '****'}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Recent Transactions */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5" />
                Recent Activity
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {recentTransactions.map((transaction) => (
                  <div key={transaction.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-3">
                      {getTransactionIcon(transaction.type)}
                      <div>
                        <div className="font-medium text-sm">
                          {transaction.type === 'sent' && `Sent to ${transaction.recipient}`}
                          {transaction.type === 'received' && `Received from ${transaction.sender}`}
                        </div>
                        <div className="text-xs text-gray-700">
                          {formatDate(transaction.date)}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-medium text-sm">
                        {formatCurrency(transaction.amount, transaction.currency)}
                      </div>
                      <Badge variant="secondary" className="text-xs">
                        {transaction.status}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
              
              <Button 
                variant="outline" 
                className="w-full mt-4"
                onClick={() => navigate('/wallet')}
              >
                View All Transactions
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
