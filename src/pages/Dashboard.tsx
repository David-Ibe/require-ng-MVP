import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import CountUp from "react-countup";
import { LineChart, Line, AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { 
  Wallet, 
  History, 
  TrendingUp, 
  TrendingDown,
  Send, 
  Receive, 
  Settings,
  LogOut,
  User,
  Shield,
  AlertCircle,
  CheckCircle2,
  Clock,
  DollarSign,
  Activity,
  Eye,
  EyeOff,
  BarChart3,
  ArrowUpRight,
  ArrowDownRight,
  Globe,
  Smartphone,
  CreditCard,
  RefreshCw,
  Calendar,
  Target,
  Zap
} from "lucide-react";
import TransactionDashboard from "@/components/features/TransactionDashboard";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { useExchangeRate } from "@/contexts/ExchangeRateContext";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { useScrollToTop } from "@/hooks";

const Dashboard = () => {
  const { user: authUser, logout } = useAuth();
  const [showBalance, setShowBalance] = useState(true);
  const [activeAnalytics, setActiveAnalytics] = useState('overview');
  const [refreshing, setRefreshing] = useState(false);
  
  const [walletData] = useState({
    ngnBalance: 150000.00,
    usdBalance: 250.50,
    cryptoBalance: 0.25,
    pendingTransfers: 2,
    completedTransfers: 15
  });

  // Enhanced Analytics Data
  const [analyticsData] = useState({
    transactionVolume: [
      { month: 'Jan', sent: 45000, received: 32000, crypto: 18000 },
      { month: 'Feb', sent: 52000, received: 38000, crypto: 22000 },
      { month: 'Mar', sent: 48000, received: 35000, crypto: 25000 },
      { month: 'Apr', sent: 61000, received: 42000, crypto: 28000 },
      { month: 'May', sent: 55000, received: 45000, crypto: 30000 },
      { month: 'Jun', sent: 67000, received: 48000, crypto: 35000 },
    ],
    spendingCategories: [
      { name: 'International Transfers', value: 45, color: 'hsl(var(--brand-blue))' },
      { name: 'Crypto Trading', value: 30, color: 'hsl(var(--brand-green))' },
      { name: 'Local Payments', value: 15, color: 'hsl(var(--brand-orange))' },
      { name: 'Savings', value: 10, color: 'hsl(var(--brand-charcoal))' },
    ],
    weeklyActivity: [
      { day: 'Mon', transactions: 12, amount: 85000 },
      { day: 'Tue', transactions: 8, amount: 65000 },
      { day: 'Wed', transactions: 15, amount: 95000 },
      { day: 'Thu', transactions: 10, amount: 72000 },
      { day: 'Fri', transactions: 18, amount: 125000 },
      { day: 'Sat', transactions: 6, amount: 45000 },
      { day: 'Sun', transactions: 4, amount: 28000 },
    ],
    monthlyGrowth: [
      { period: 'Q1', growth: 12.5 },
      { period: 'Q2', growth: 18.3 },
      { period: 'Q3', growth: 25.7 },
      { period: 'Q4', growth: 32.1 },
    ],
    quickStats: {
      totalTransferred: 2450000,
      avgTransaction: 15600,
      successRate: 99.2,
      countries: 12,
      monthlyIncrease: 23.5,
      cryptoGain: 15.7
    }
  });

  const { 
    getRate, 
    getCryptoPrice, 
    getCryptoPriceChange, 
    formatCryptoPrice, 
    loading 
  } = useExchangeRate();
  const usdToNgn = getRate('USD', 'NGN');
  const btcUsdPrice = getCryptoPrice('BTC');
  const btcChange = getCryptoPriceChange('BTC');
  const ethPrice = getCryptoPrice('ETH');
  const ethChange = getCryptoPriceChange('ETH');
  const btcNgnValue = walletData.cryptoBalance * btcUsdPrice * usdToNgn;
  const navigate = useNavigate();

  // Get user initials for avatar
  const getUserInitials = () => {
    if (authUser) {
      return `${authUser.firstName.charAt(0)}${authUser.lastName.charAt(0)}`.toUpperCase();
    }
    return "U";
  };

  const getFullName = () => {
    if (authUser) {
      return `${authUser.firstName} ${authUser.lastName}`;
    }
    return "User";
  };
  
  // Scroll to top when component mounts
  useScrollToTop();

  // Refresh analytics data
  const handleRefreshAnalytics = async () => {
    setRefreshing(true);
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 2000));
    setRefreshing(false);
  };

  // Animation variants
  const cardVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5 } }
  };

  const staggerContainer = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const handleUpdateProfile = () => {
    alert('Profile updated successfully!');
  };

  const handleSecurityAction = (action: string) => {
    alert(`${action} functionality will be implemented soon!`);
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const handleSettingsAction = (action: string) => {
    alert(`${action} functionality will be implemented soon!`);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <main className="container mx-auto px-4 py-8">
        {/* Enhanced Welcome Section */}
        <motion.div 
          className="mb-8"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-brand-blue to-brand-green bg-clip-text text-transparent mb-3 font-heading">
                Welcome back, {getFullName()}! 🇳🇬
              </h1>
              <p className="text-lg text-brand-charcoal-light mb-2">
                Your financial command center for international transfers and crypto trading
              </p>
              <div className="flex items-center gap-4 text-sm text-gray-500">
                <span className="flex items-center gap-1">
                  <Calendar className="h-4 w-4" />
                  Member since {authUser?.createdAt ? new Date(authUser.createdAt).toLocaleDateString() : 'Recently'}
                </span>
                <span className="flex items-center gap-1">
                  <Activity className="h-4 w-4" />
                  Last login: Today
                </span>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <Badge variant={authUser?.isVerified ? 'default' : 'secondary'} className="flex items-center space-x-2 px-3 py-1 bg-brand-green text-white">
                {authUser?.isVerified ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : (
                  <AlertCircle className="h-4 w-4" />
                )}
                <span className="font-medium">{authUser?.isVerified ? 'Account Verified' : 'Verification Pending'}</span>
              </Badge>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={handleRefreshAnalytics}
                disabled={refreshing}
                className="flex items-center space-x-2 border-brand-blue text-brand-blue hover:bg-brand-blue hover:text-white"
              >
                <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </Button>
              <Button variant="ghost" size="sm" onClick={handleLogout} className="flex items-center space-x-2 text-gray-600 hover:text-brand-orange">
                <LogOut className="h-4 w-4" />
                <span>Sign Out</span>
              </Button>
            </div>
          </div>
        </motion.div>

        {/* Enhanced Analytics Dashboard */}
        <motion.div 
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8"
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
        >
          {/* Portfolio Balance Card */}
          <motion.div variants={cardVariants}>
            <Card className="bg-gradient-to-br from-brand-blue to-brand-blue-dark text-white border-0 shadow-lg hover:shadow-xl transition-all duration-300">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-white/90">Portfolio Balance</CardTitle>
                <div className="flex items-center space-x-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowBalance(!showBalance)}
                    className="text-white/80 hover:text-white hover:bg-white/10 p-1 h-auto"
                  >
                    {showBalance ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                  </Button>
                  <Wallet className="h-5 w-5 text-white/80" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold mb-2">
                  {showBalance ? (
                    <CountUp 
                      end={walletData.ngnBalance + (walletData.usdBalance * usdToNgn) + btcNgnValue} 
                      duration={2} 
                      separator="," 
                      prefix="₦"
                      decimals={0}
                    />
                  ) : '₦••••••'}
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-xs text-white/80">
                    vs last month
                  </span>
                  <div className="flex items-center text-green-300">
                    <ArrowUpRight className="h-3 w-3 mr-1" />
                    <span className="text-xs font-semibold">+{analyticsData.quickStats.monthlyIncrease}%</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Total Transferred Card */}
          <motion.div variants={cardVariants}>
            <Card className="bg-gradient-to-br from-brand-green to-brand-green-dark text-white border-0 shadow-lg hover:shadow-xl transition-all duration-300">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-white/90">Total Transferred</CardTitle>
                <Send className="h-5 w-5 text-white/80" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold mb-2">
                  <CountUp 
                    end={analyticsData.quickStats.totalTransferred} 
                    duration={2.5} 
                    separator="," 
                    prefix="₦"
                    decimals={0}
                  />
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-xs text-white/80">
                    Across {analyticsData.quickStats.countries} countries
                  </span>
                  <Globe className="h-3 w-3 text-white/80" />
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Success Rate Card */}
          <motion.div variants={cardVariants}>
            <Card className="bg-gradient-to-br from-brand-orange to-brand-orange-dark text-white border-0 shadow-lg hover:shadow-xl transition-all duration-300">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-white/90">Success Rate</CardTitle>
                <Target className="h-5 w-5 text-white/80" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold mb-2">
                  <CountUp 
                    end={analyticsData.quickStats.successRate} 
                    duration={2} 
                    suffix="%" 
                    decimals={1}
                  />
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-xs text-white/80">
                    99.8% uptime this month
                  </span>
                  <Zap className="h-3 w-3 text-white/80" />
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Crypto Performance Card */}
          <motion.div variants={cardVariants}>
            <Card className="bg-gradient-to-br from-brand-charcoal to-brand-charcoal-dark text-white border-0 shadow-lg hover:shadow-xl transition-all duration-300">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-white/90">Crypto Holdings</CardTitle>
                <div className="flex items-center space-x-1">
                  {btcChange >= 0 ? (
                    <TrendingUp className="h-4 w-4 text-green-300" />
                  ) : (
                    <TrendingDown className="h-4 w-4 text-red-300" />
                  )}
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold mb-1">{walletData.cryptoBalance} BTC</div>
                <div className="text-sm text-white/80 mb-2">
                  ≈ ₦{loading ? '...' : btcNgnValue.toLocaleString()}
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-xs text-white/80">24h change:</span>
                  <div className={`flex items-center ${btcChange >= 0 ? 'text-green-300' : 'text-red-300'}`}>
                    {btcChange >= 0 ? <ArrowUpRight className="h-3 w-3 mr-1" /> : <ArrowDownRight className="h-3 w-3 mr-1" />}
                    <span className="text-xs font-semibold">
                      {btcChange >= 0 ? '+' : ''}{btcChange.toFixed(2)}%
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </motion.div>

        {/* Enhanced Analytics Tabs */}
        <Tabs defaultValue="analytics" className="space-y-6">
          <TabsList className="grid w-full grid-cols-5 bg-white border border-gray-200 p-1 rounded-xl">
            <TabsTrigger value="analytics" className="flex items-center gap-2 text-sm font-medium data-[state=active]:bg-brand-blue data-[state=active]:text-white">
              <BarChart3 className="h-4 w-4" />
              Analytics
            </TabsTrigger>
            <TabsTrigger value="transactions" className="flex items-center gap-2 text-sm font-medium data-[state=active]:bg-brand-green data-[state=active]:text-white">
              <History className="h-4 w-4" />
              Transactions
            </TabsTrigger>
            <TabsTrigger value="profile" className="flex items-center gap-2 text-sm font-medium data-[state=active]:bg-brand-orange data-[state=active]:text-white">
              <User className="h-4 w-4" />
              Profile
            </TabsTrigger>
            <TabsTrigger value="security" className="flex items-center gap-2 text-sm font-medium data-[state=active]:bg-brand-charcoal data-[state=active]:text-white">
              <Shield className="h-4 w-4" />
              Security
            </TabsTrigger>
            <TabsTrigger value="settings" className="flex items-center gap-2 text-sm font-medium data-[state=active]:bg-gray-600 data-[state=active]:text-white">
              <Settings className="h-4 w-4" />
              Settings
            </TabsTrigger>
          </TabsList>

          {/* Analytics Tab - NEW */}
          <TabsContent value="analytics" className="space-y-6">
            <motion.div 
              className="grid lg:grid-cols-2 gap-6"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5 }}
            >
              {/* Transaction Volume Chart */}
              <Card className="lg:col-span-2">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="flex items-center gap-2 text-brand-blue">
                        <TrendingUp className="h-5 w-5" />
                        Transaction Volume Trends
                      </CardTitle>
                      <CardDescription>Monthly breakdown of your financial activities</CardDescription>
                    </div>
                    <Button variant="outline" size="sm" className="border-brand-blue text-brand-blue">
                      <Calendar className="h-4 w-4 mr-2" />
                      Last 6 months
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="h-80">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={analyticsData.transactionVolume}>
                        <defs>
                          <linearGradient id="colorSent" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="hsl(var(--brand-blue))" stopOpacity={0.3}/>
                            <stop offset="95%" stopColor="hsl(var(--brand-blue))" stopOpacity={0}/>
                          </linearGradient>
                          <linearGradient id="colorReceived" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="hsl(var(--brand-green))" stopOpacity={0.3}/>
                            <stop offset="95%" stopColor="hsl(var(--brand-green))" stopOpacity={0}/>
                          </linearGradient>
                          <linearGradient id="colorCrypto" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="hsl(var(--brand-orange))" stopOpacity={0.3}/>
                            <stop offset="95%" stopColor="hsl(var(--brand-orange))" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                        <XAxis dataKey="month" stroke="#666" fontSize={12} />
                        <YAxis stroke="#666" fontSize={12} />
                        <Tooltip 
                          contentStyle={{
                            backgroundColor: 'white',
                            border: '1px solid #e5e7eb',
                            borderRadius: '8px',
                            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                          }}
                          formatter={(value: number) => [`₦${value.toLocaleString()}`, '']}
                        />
                        <Legend />
                        <Area 
                          type="monotone" 
                          dataKey="sent" 
                          stackId="1"
                          stroke="hsl(var(--brand-blue))" 
                          fill="url(#colorSent)"
                          name="Money Sent"
                        />
                        <Area 
                          type="monotone" 
                          dataKey="received" 
                          stackId="1"
                          stroke="hsl(var(--brand-green))" 
                          fill="url(#colorReceived)"
                          name="Money Received"
                        />
                        <Area 
                          type="monotone" 
                          dataKey="crypto" 
                          stackId="1"
                          stroke="hsl(var(--brand-orange))" 
                          fill="url(#colorCrypto)"
                          name="Crypto Trades"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              {/* Spending Distribution */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-brand-green">
                    <Activity className="h-5 w-5" />
                    Spending Distribution
                  </CardTitle>
                  <CardDescription>Breakdown of your financial activities</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={analyticsData.spendingCategories}
                          cx="50%"
                          cy="50%"
                          outerRadius={80}
                          fill="#8884d8"
                          dataKey="value"
                          label={({ value }) => `${value}%`}
                        >
                          {analyticsData.spendingCategories.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value: number) => [`${value}%`, 'Percentage']} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="mt-4 space-y-2">
                    {analyticsData.spendingCategories.map((category, index) => (
                      <div key={index} className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div 
                            className="w-3 h-3 rounded-full" 
                            style={{ backgroundColor: category.color }}
                          ></div>
                          <span className="text-sm text-gray-600">{category.name}</span>
                        </div>
                        <span className="text-sm font-semibold">{category.value}%</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Weekly Activity */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-brand-orange">
                    <Zap className="h-5 w-5" />
                    Weekly Activity
                  </CardTitle>
                  <CardDescription>Transaction patterns this week</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={analyticsData.weeklyActivity}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                        <XAxis dataKey="day" stroke="#666" fontSize={12} />
                        <YAxis stroke="#666" fontSize={12} />
                        <Tooltip 
                          contentStyle={{
                            backgroundColor: 'white',
                            border: '1px solid #e5e7eb',
                            borderRadius: '8px',
                            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                          }}
                          formatter={(value: number, name: string) => [
                            name === 'transactions' ? `${value} transactions` : `₦${value.toLocaleString()}`,
                            name === 'transactions' ? 'Count' : 'Amount'
                          ]}
                        />
                        <Bar 
                          dataKey="transactions" 
                          fill="hsl(var(--brand-orange))" 
                          radius={[4, 4, 0, 0]}
                          name="transactions"
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </TabsContent>

          <TabsContent value="transactions" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <History className="h-5 w-5" />
                  Transaction History
                </CardTitle>
                <CardDescription>
                  View all your recent transactions and transfer history
                </CardDescription>
              </CardHeader>
              <CardContent>
                <TransactionDashboard />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="profile" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="h-5 w-5" />
                  Personal Information
                </CardTitle>
                <CardDescription>
                  Manage your account details and personal information
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center space-x-4">
                  <Avatar className="h-16 w-16">
                    <AvatarImage src={authUser?.profileImage} />
                    <AvatarFallback className="bg-gradient-to-br from-brand-blue to-brand-green text-white text-lg font-bold">
                      {getUserInitials()}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <h3 className="text-lg font-semibold">{getFullName()}</h3>
                    <p className="text-muted-foreground">{authUser?.email}</p>
                    <p className="text-muted-foreground">{authUser?.phone || 'Phone not provided'}</p>
                    <Badge variant={authUser?.isVerified ? 'default' : 'secondary'} className="text-xs">
                      {authUser?.isVerified ? 'Verified Account' : 'Unverified'}
                    </Badge>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium">First Name</label>
                    <input 
                      type="text" 
                      defaultValue={authUser?.firstName}
                      className="w-full mt-1 px-3 py-2 border border-input rounded-md bg-background"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Last Name</label>
                    <input 
                      type="text" 
                      defaultValue={authUser?.lastName}
                      className="w-full mt-1 px-3 py-2 border border-input rounded-md bg-background"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Email Address</label>
                    <input 
                      type="email" 
                      defaultValue={authUser?.email}
                      className="w-full mt-1 px-3 py-2 border border-input rounded-md bg-background"
                      disabled
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Phone Number</label>
                    <input 
                      type="tel" 
                      defaultValue={authUser?.phone || ''}
                      placeholder="Add your phone number"
                      className="w-full mt-1 px-3 py-2 border border-input rounded-md bg-background"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">KYC Status</label>
                    <div className="mt-1">
                                    <Badge variant={authUser?.isVerified ? "default" : "secondary"}>
                {authUser?.isVerified ? "Verified" : "Pending"}
              </Badge>
                    </div>
                  </div>
                </div>

                <Button 
                  onClick={handleUpdateProfile}
                  className="w-full text-sm sm:text-base px-4 py-2 sm:px-6 sm:py-3"
                >
                  Update Profile
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="security" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5" />
                  Security Settings
                </CardTitle>
                <CardDescription>
                  Manage your account security and authentication settings
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between p-4 border rounded-lg">
                  <div>
                    <h4 className="font-medium">Two-Factor Authentication</h4>
                    <p className="text-sm text-muted-foreground">Add an extra layer of security</p>
                  </div>
                  <Button 
                    onClick={() => handleSecurityAction('Two-Factor Authentication')}
                    variant="outline" 
                    className="text-sm sm:text-base px-3 py-2 sm:px-4 sm:py-2"
                  >
                    Enable
                  </Button>
                </div>

                <div className="flex items-center justify-between p-4 border rounded-lg">
                  <div>
                    <h4 className="font-medium">Change Password</h4>
                    <p className="text-sm text-muted-foreground">Update your account password</p>
                  </div>
                  <Button 
                    onClick={() => handleSecurityAction('Change Password')}
                    variant="outline" 
                    className="text-sm sm:text-base px-3 py-2 sm:px-4 sm:py-2"
                  >
                    Change
                  </Button>
                </div>

                <div className="flex items-center justify-between p-4 border rounded-lg">
                  <div>
                    <h4 className="font-medium">Login History</h4>
                    <p className="text-sm text-muted-foreground">View recent login activity</p>
                  </div>
                  <Button 
                    onClick={() => handleSecurityAction('Login History')}
                    variant="outline" 
                    className="text-sm sm:text-base px-3 py-2 sm:px-4 sm:py-2"
                  >
                    View
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="settings" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Settings className="h-5 w-5" />
                  Account Settings
                </CardTitle>
                <CardDescription>
                  Customize your account preferences and notifications
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between p-4 border rounded-lg">
                  <div>
                    <h4 className="font-medium">Email Notifications</h4>
                    <p className="text-sm text-muted-foreground">Receive email updates about transactions</p>
                  </div>
                  <Button 
                    onClick={() => handleSettingsAction('Email Notifications')}
                    variant="outline" 
                    className="text-sm sm:text-base px-3 py-2 sm:px-4 sm:py-2"
                  >
                    Configure
                  </Button>
                </div>

                <div className="flex items-center justify-between p-4 border rounded-lg">
                  <div>
                    <h4 className="font-medium">SMS Notifications</h4>
                    <p className="text-sm text-muted-foreground">Receive SMS updates about transactions</p>
                  </div>
                  <Button 
                    onClick={() => handleSettingsAction('SMS Notifications')}
                    variant="outline" 
                    className="text-sm sm:text-base px-3 py-2 sm:px-4 sm:py-2"
                  >
                    Configure
                  </Button>
                </div>

                <div className="flex items-center justify-between p-4 border rounded-lg">
                  <div>
                    <h4 className="font-medium text-red-600">Delete Account</h4>
                    <p className="text-sm text-muted-foreground">Permanently delete your account</p>
                  </div>
                  <Button 
                    onClick={() => handleSettingsAction('Delete Account')}
                    variant="destructive" 
                    className="text-sm sm:text-base px-3 py-2 sm:px-4 sm:py-2"
                  >
                    Delete
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
      <Footer />
    </div>
  );
};

export default Dashboard;
