import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/input';
import { Wallet, CreditCard, TrendingUp, BarChart3, Send, ArrowRight, RefreshCw, Eye, EyeOff, Coins, Building2, Smartphone, ArrowUpRight, ArrowDownLeft, Plus, Minus, Copy, Check, ExternalLink, History, Filter, Search } from 'lucide-react';
import WalletPage from './Wallet'; // Your existing crypto wallet
import FiatWalletInterface from '../components/FiatWalletInterface';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { useScrollToTop } from '@/hooks';
import { useRealTimeRates } from '@/contexts/RealTimeRatesContext';
import { useAuth } from '@/contexts/AuthContext';
import { walletAPI } from '@/services/api';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';

// Crypto Wallet Data Types
interface CryptoAsset {
  id: string;
  symbol: string;
  name: string;
  balance: number;
  usdValue: number;
  price: number;
  change24h: number;
  icon: string;
  color: string;
}

interface Transaction {
  id: string;
  type: 'send' | 'receive' | 'buy' | 'sell';
  asset: string;
  amount: number;
  usdValue: number;
  status: 'completed' | 'pending' | 'failed';
  timestamp: Date;
  hash?: string;
  to?: string;
  from?: string;
}

// Crypto Wallet Content Component
const CryptoWalletContent = () => {
  const { user } = useAuth();
  const { getCryptoPrice } = useRealTimeRates();
  const navigate = useNavigate();
  const [showBalance, setShowBalance] = useState(true);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [cryptoAssets, setCryptoAssets] = useState<CryptoAsset[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'send' | 'receive' | 'buy' | 'sell'>('all');
  const [activeAction, setActiveAction] = useState<'send' | 'receive' | 'buy' | 'sell' | 'convert' | null>(null);
  const [selectedAsset, setSelectedAsset] = useState<CryptoAsset | null>(null);
  const [lastLoadTime, setLastLoadTime] = useState(0);

  // Cache time: 1 minute
  const cacheTime = 60000;

  // Load wallet data with fallback for instant display
  const loadWalletDataWithFallback = async () => {
    // Set fallback data immediately for instant UI
    const fallbackAssets: CryptoAsset[] = [
      {
        id: 'btc',
        symbol: 'BTC',
        name: 'Bitcoin',
        balance: 0,
        usdValue: 0,
        price: getCryptoPrice('BTC') || 43000,
        change24h: 2.5,
        icon: '₿',
        color: 'text-orange-500'
      },
      {
        id: 'eth',
        symbol: 'ETH',
        name: 'Ethereum',
        balance: 0,
        usdValue: 0,
        price: getCryptoPrice('ETH') || 2600,
        change24h: -1.2,
        icon: 'Ξ',
        color: 'text-blue-500'
      },
      {
        id: 'usdt',
        symbol: 'USDT',
        name: 'Tether',
        balance: 0,
        usdValue: 0,
        price: getCryptoPrice('USDT') || 1.00,
        change24h: 0.1,
        icon: '₮',
        color: 'text-green-500'
      }
    ];

    setCryptoAssets(fallbackAssets);
    setLoading(false);

    // Load real data in background
    setTimeout(async () => {
      try {
        const response = await walletAPI.getMe();
        if (response.success && response.data) {
          const assets: CryptoAsset[] = response.data.map((wallet: any) => ({
            id: wallet.cryptoType.toLowerCase(),
            symbol: wallet.cryptoType,
            name: wallet.cryptoType === 'BTC' ? 'Bitcoin' : 
                  wallet.cryptoType === 'ETH' ? 'Ethereum' : 
                  wallet.cryptoType === 'USDT' ? 'Tether' : wallet.cryptoType,
            balance: wallet.balance || 0,
            usdValue: wallet.usdValue || 0,
            price: getCryptoPrice(wallet.cryptoType) || 0,
            change24h: Math.random() * 10 - 5, // Mock 24h change
            icon: wallet.cryptoType === 'BTC' ? '₿' : 
                  wallet.cryptoType === 'ETH' ? 'Ξ' : 
                  wallet.cryptoType === 'USDT' ? '₮' : '₿',
            color: wallet.cryptoType === 'BTC' ? 'text-orange-500' : 
                   wallet.cryptoType === 'ETH' ? 'text-blue-500' : 
                   wallet.cryptoType === 'USDT' ? 'text-green-500' : 'text-gray-500'
          }));
          setCryptoAssets(assets);
        }
        setLastLoadTime(Date.now());
      } catch (error) {
        console.error('Error loading wallet data:', error);
      }
    }, 100);
  };

  // Load transactions
  const loadTransactions = async () => {
    try {
      const response = await walletAPI.getTransactions(5); // Reduced limit for performance
      if (response.success && response.data) {
        const formattedTransactions: Transaction[] = response.data.map((tx: any) => ({
          id: tx.id,
          type: tx.type,
          asset: tx.cryptoType,
          amount: tx.amount,
          usdValue: tx.usdValue || 0,
          status: tx.status,
          timestamp: new Date(tx.createdAt),
          hash: tx.transactionHash,
          to: tx.toAddress,
          from: tx.fromAddress
        }));
        setTransactions(formattedTransactions);
      }
    } catch (error) {
      console.error('Error loading transactions:', error);
    }
  };

  // Initial load
  useEffect(() => {
    const now = Date.now();
    if (now - lastLoadTime > cacheTime) {
      setLoading(true);
      loadWalletDataWithFallback();
      loadTransactions();
    }
  }, []);

  // Periodic refresh (every 5 minutes)
  useEffect(() => {
    if (cryptoAssets.length > 0) {
      const interval = setInterval(() => {
        loadWalletDataWithFallback();
        loadTransactions();
      }, 300000); // 5 minutes

      return () => clearInterval(interval);
    }
  }, [cryptoAssets.length]);

  // Handle refresh
  const handleRefresh = async () => {
    setRefreshing(true);
    await loadWalletDataWithFallback();
    await loadTransactions();
    setRefreshing(false);
    toast.success('Wallet data refreshed');
  };

  // Handle action clicks
  const handleActionClick = (action: 'send' | 'receive' | 'buy' | 'sell' | 'convert') => {
    setActiveAction(action);
    if (action === 'buy') {
      navigate('/buy-crypto');
    } else if (action === 'convert') {
      toast.info('Convert functionality coming soon!');
    } else {
      toast.info(`${action.charAt(0).toUpperCase() + action.slice(1)} functionality coming soon!`);
    }
  };

  // Filter transactions
  const filteredTransactions = transactions.filter(tx => {
    const matchesSearch = tx.asset.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         tx.type.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filterType === 'all' || tx.type === filterType;
    return matchesSearch && matchesFilter;
  });

  // Calculate total portfolio value
  const totalValue = cryptoAssets.reduce((sum, asset) => sum + asset.usdValue, 0);

  return (
    <div className="space-y-6">
      {/* Portfolio Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-gradient-to-r from-blue-50 to-blue-100 border-blue-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-blue-600">Total Portfolio</p>
                <p className="text-2xl font-bold text-blue-900">
                  {showBalance ? `$${totalValue.toFixed(2)}` : '••••••'}
                </p>
              </div>
              <div className="p-2 bg-blue-200 rounded-full">
                <Wallet className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-r from-green-50 to-green-100 border-green-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-green-600">Active Assets</p>
                <p className="text-2xl font-bold text-green-900">
                  {cryptoAssets.filter(asset => asset.balance > 0).length}
                </p>
              </div>
              <div className="p-2 bg-green-200 rounded-full">
                <Coins className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-r from-purple-50 to-purple-100 border-purple-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-purple-600">24h Change</p>
                <p className="text-2xl font-bold text-purple-900">
                  +$45.20
                </p>
              </div>
              <div className="p-2 bg-purple-200 rounded-full">
                <TrendingUp className="h-6 w-6 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5 text-blue-600" />
            Quick Actions
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            <Button
              onClick={() => handleActionClick('send')}
              className="h-20 flex flex-col items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700"
            >
              <Send className="h-6 w-6" />
              <span className="text-sm font-medium">Send</span>
            </Button>
            <Button
              onClick={() => handleActionClick('receive')}
              className="h-20 flex flex-col items-center justify-center gap-2 bg-green-600 hover:bg-green-700"
            >
              <ArrowDownLeft className="h-6 w-6" />
              <span className="text-sm font-medium">Deposit</span>
            </Button>
            <Button
              onClick={() => handleActionClick('buy')}
              className="h-20 flex flex-col items-center justify-center gap-2 bg-orange-600 hover:bg-orange-700"
            >
              <Plus className="h-6 w-6" />
              <span className="text-sm font-medium">Buy</span>
            </Button>
            <Button
              onClick={() => handleActionClick('sell')}
              className="h-20 flex flex-col items-center justify-center gap-2 bg-red-600 hover:bg-red-700"
            >
              <Minus className="h-6 w-6" />
              <span className="text-sm font-medium">Sell</span>
            </Button>
            <Button
              onClick={() => handleActionClick('convert')}
              className="h-20 flex flex-col items-center justify-center gap-2 bg-purple-600 hover:bg-purple-700"
            >
              <ArrowRight className="h-6 w-6" />
              <span className="text-sm font-medium">Convert</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Balance Visibility Toggle */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowBalance(!showBalance)}
            className="flex items-center gap-2"
          >
            {showBalance ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            {showBalance ? 'Hide' : 'Show'} Balance
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={refreshing}
            className="flex items-center gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Crypto Assets */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Coins className="h-5 w-5 text-yellow-600" />
            Your Crypto Assets
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading && cryptoAssets.length === 0 && lastLoadTime === 0 ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              <span className="ml-2 text-gray-600">Initializing...</span>
            </div>
          ) : (
            <div className="space-y-3">
              {cryptoAssets.map((asset) => (
                <div
                  key={asset.id}
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className={`text-2xl ${asset.color}`}>
                      {asset.icon}
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">{asset.name}</h3>
                      <p className="text-sm text-gray-500">{asset.symbol}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-gray-900">
                      {showBalance ? `${asset.balance.toFixed(6)} ${asset.symbol}` : '••••••'}
                    </p>
                    <p className="text-sm text-gray-500">
                      {showBalance ? `$${asset.usdValue.toFixed(2)}` : '••••••'}
                    </p>
                    <p className={`text-xs ${asset.change24h >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {asset.change24h >= 0 ? '+' : ''}{asset.change24h.toFixed(2)}%
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Recent Activity */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <History className="h-5 w-5 text-gray-600" />
            Recent Activity
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {filteredTransactions.length > 0 ? (
              filteredTransactions.map((tx) => (
                <div
                  key={tx.id}
                  className="flex items-center justify-between p-3 border rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-full ${
                      tx.type === 'send' ? 'bg-red-100' :
                      tx.type === 'receive' ? 'bg-green-100' :
                      tx.type === 'buy' ? 'bg-blue-100' : 'bg-orange-100'
                    }`}>
                      {tx.type === 'send' ? <ArrowUpRight className="h-4 w-4 text-red-600" /> :
                       tx.type === 'receive' ? <ArrowDownLeft className="h-4 w-4 text-green-600" /> :
                       tx.type === 'buy' ? <Plus className="h-4 w-4 text-blue-600" /> :
                       <Minus className="h-4 w-4 text-orange-600" />}
                    </div>
                    <div>
                      <p className="font-medium text-gray-900 capitalize">{tx.type} {tx.asset}</p>
                      <p className="text-sm text-gray-500">
                        {tx.timestamp.toLocaleDateString()} {tx.timestamp.toLocaleTimeString()}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-gray-900">
                      {tx.type === 'send' ? '-' : '+'}{tx.amount.toFixed(6)} {tx.asset}
                    </p>
                    <p className="text-sm text-gray-500">${tx.usdValue.toFixed(2)}</p>
                    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                      tx.status === 'completed' ? 'bg-green-100 text-green-800' :
                      tx.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-red-100 text-red-800'
                    }`}>
                      {tx.status}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-gray-500">
                <History className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                <p>No recent transactions</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

const Wallets = () => {
  useScrollToTop();

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Digital Wallet</h1>
          <p className="text-gray-600">Manage your multi-currency assets</p>
        </div>

        <Tabs defaultValue="crypto" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="crypto" className="flex items-center gap-2">
              <Coins className="h-4 w-4" />
              Crypto
            </TabsTrigger>
            <TabsTrigger value="fiat" className="flex items-center gap-2">
              <CreditCard className="h-4 w-4" />
              Fiat
            </TabsTrigger>
          </TabsList>

          <TabsContent value="crypto" className="space-y-6">
            <CryptoWalletContent />
          </TabsContent>

          <TabsContent value="fiat" className="space-y-6">
            <FiatWalletInterface />
          </TabsContent>
        </Tabs>
      </main>
      <Footer />
    </div>
  );
};

export default Wallets;
