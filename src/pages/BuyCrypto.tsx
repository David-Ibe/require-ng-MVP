import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/input';
import { ArrowLeft, ShoppingCart, Check, AlertTriangle, RefreshCw, CreditCard, Search, TrendingUp } from 'lucide-react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { useScrollToTop } from '@/hooks';
import { useRealTimeRates } from '@/contexts/RealTimeRatesContext';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';
import { walletAPI, cryptoAPI } from '@/services/api';
import { formatBalance } from '@/utils/formatBalance';

const BuyCrypto = () => {
  useScrollToTop();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { getCryptoPrice } = useRealTimeRates();
  
  const [selectedCrypto, setSelectedCrypto] = useState('BTC');
  const [userWallets, setUserWallets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [buyAmount, setBuyAmount] = useState('');
  const [buyLoading, setBuyLoading] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('wallet');

  // Supported cryptocurrencies - clean, focused list
  const supportedCryptocurrencies = [
    { symbol: 'BTC', name: 'Bitcoin', network: 'Bitcoin', color: 'orange' },
    { symbol: 'ETH', name: 'Ethereum', network: 'Ethereum', color: 'blue' },
    { symbol: 'USDT', name: 'Tether', network: 'ERC-20', color: 'green' },
    { symbol: 'USDC', name: 'USD Coin', network: 'ERC-20', color: 'blue' },
    { symbol: 'BNB', name: 'BNB', network: 'BSC', color: 'yellow' },
    { symbol: 'SOL', name: 'Solana', network: 'Solana', color: 'purple' },
    { symbol: 'ADA', name: 'Cardano', network: 'Cardano', color: 'blue' },
    { symbol: 'DOT', name: 'Polkadot', network: 'Polkadot', color: 'pink' },
    { symbol: 'MATIC', name: 'Polygon', network: 'Polygon', color: 'purple' },
    { symbol: 'AVAX', name: 'Avalanche', network: 'Avalanche', color: 'red' }
  ];

  // Payment methods
  const paymentMethods = [
    { id: 'wallet', name: 'NGN Wallet', icon: TrendingUp, fee: '0.5%', balance: userWallets.find(w => w.currency === 'NGN')?.balance || 0 },
    { id: 'card', name: 'Credit/Debit Card', icon: CreditCard, fee: '3.99%' },
    { id: 'bank', name: 'Bank Transfer', icon: TrendingUp, fee: '1.49%' }
  ];

  // Filtered cryptocurrencies based on search
  const filteredCryptocurrencies = supportedCryptocurrencies.filter(crypto => 
    crypto.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    crypto.symbol.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Load user wallets
  const loadUserWallets = async () => {
    try {
      setLoading(true);
      const response = await walletAPI.getMe();
      if (response.data?.wallets) {
        setUserWallets(response.data.data?.wallets || []);
      }
    } catch (error) {
      console.error('❌ Error loading wallets:', error);
      toast.error('Failed to load wallets');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      loadUserWallets();
    }
  }, [user]);

  // Buy crypto function
  const buyCrypto = async () => {
    if (!buyAmount || !selectedCrypto) return;
    
    try {
      setBuyLoading(true);
      console.log(`🔄 Buying ₦${buyAmount} of ${selectedCrypto} from NGN balance...`);
      
      const currentPrice = getCryptoPrice(selectedCrypto) || 0; // USD
      const usdToNgnRate = 1600; // keep in sync with backend fallback
      const cryptoAmount = (parseFloat(buyAmount) / usdToNgnRate) / currentPrice;
      
      const response = await cryptoAPI.buy(selectedCrypto, cryptoAmount, paymentMethod);
      
      if (response.data?.success) {
        console.log('✅ Buy successful:', response.data);
        const tx = response.data.transaction;
        toast.success(`Purchased ${tx.cryptoAmount.toFixed(6)} ${selectedCrypto}. Debited ₦${tx.totalNgnDebit.toLocaleString()} (Fee ₦${tx.platformFee.toFixed(2)})`);
        setBuyAmount('');
        await loadUserWallets(); // Reload wallets to show updated balance
      }
      
    } catch (error) {
      console.error('❌ Error buying crypto:', error);
      toast.error('Failed to buy crypto');
    } finally {
      setBuyLoading(false);
    }
  };

  // Get selected crypto data
  const selectedCryptoConfig = supportedCryptocurrencies.find(crypto => crypto.symbol === selectedCrypto);
  const selectedWallet = userWallets.find(wallet => wallet.cryptoType === selectedCrypto || wallet.currency === selectedCrypto);
  const ngnWallet = userWallets.find(wallet => wallet.currency === 'NGN');
  const currentPrice = getCryptoPrice(selectedCrypto) || 0;
  const usdToNgnRatePreview = 1600;
  const cryptoAmount = buyAmount && currentPrice ? ((parseFloat(buyAmount) / usdToNgnRatePreview) / currentPrice).toFixed(8) : '0';
  const selectedPaymentMethod = paymentMethods.find(method => method.id === paymentMethod);
  const feeRate = paymentMethod === 'wallet' ? 0.005 : (paymentMethod === 'card' ? 0.0399 : 0.0149);
  const fee = buyAmount ? (parseFloat(buyAmount) * feeRate).toFixed(2) : '0.00';
  const total = buyAmount ? (parseFloat(buyAmount) + parseFloat(fee)).toFixed(2) : '0.00';
  const ngnAvailable = ngnWallet?.balance ?? 0;
  const insufficientFunds = paymentMethod === 'wallet' && parseFloat(total || '0') > ngnAvailable;

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <main className="max-w-6xl mx-auto px-6 py-8">
        {/* Clean Header */}
        <div className="mb-8">
          <Button
            variant="ghost"
            onClick={() => navigate(-1)}
            className="mb-6 text-gray-700 hover:text-gray-900 p-2 h-auto font-medium hover:bg-gray-100 rounded-lg border border-gray-200 hover:border-gray-300"
          >
            <ArrowLeft className="h-4 w-4 mr-2 text-gray-600" />
            Back
          </Button>
          <div className="mb-6">
            <h1 className="text-2xl font-semibold text-gray-900 mb-2">Buy</h1>
            <p className="text-gray-600">Purchase crypto with fiat currency</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          {/* Asset Selection */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
            <div className="p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Select Asset</h2>
              
              {/* Search */}
              <div className="relative mb-4">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search assets..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 bg-gray-50 border-gray-200 focus:border-green-500 focus:ring-1 focus:ring-green-500 text-gray-900 placeholder:text-gray-500"
                />
              </div>

              {/* Asset List */}
              <div className="space-y-1 max-h-96 overflow-y-auto">
                {loading ? (
                  <div className="flex items-center justify-center py-8">
                    <RefreshCw className="h-5 w-5 animate-spin text-gray-400" />
                  </div>
                ) : (
                  filteredCryptocurrencies.map((crypto) => {
                    const userWallet = userWallets.find(w => w.cryptoType === crypto.symbol || w.currency === crypto.symbol);
                    const balance = userWallet?.balance || 0;
                    const isSelected = selectedCrypto === crypto.symbol;
                    const price = getCryptoPrice(crypto.symbol) || 0;
                    
                    return (
                      <div
                        key={crypto.symbol}
                        onClick={() => setSelectedCrypto(crypto.symbol)}
                        className={`flex items-center justify-between p-4 rounded-lg cursor-pointer transition-all duration-200 ${
                          isSelected 
                            ? 'bg-green-50 border border-green-300 shadow-sm' 
                            : 'hover:bg-gray-50 border border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <div className="flex items-center space-x-3">
                          <div className={`w-10 h-10 rounded-full bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center border border-gray-200`}>
                            <span className="text-sm font-bold text-gray-700">{crypto.symbol.slice(0, 2)}</span>
                          </div>
                          <div>
                            <div className="font-semibold text-gray-900">{crypto.symbol}</div>
                            <div className="text-sm text-gray-500">{crypto.name}</div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-sm text-gray-900 font-medium">
                            ${price.toLocaleString()}
                          </div>
                          {userWallet && balance > 0 && (
                            <div className="text-xs text-gray-500">
                              Balance: {formatBalance(balance, crypto.symbol)}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* Buy Details */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
            <div className="p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Purchase Details</h2>
              
              <div className="space-y-6">
                {/* Amount to Spend */}
                <div>
                  <label className="text-sm font-medium text-gray-900 mb-2 block">
                    Amount to Spend (NGN)
                  </label>
                  <div className="relative">
                    <Input
                      type="number"
                      placeholder="0.00"
                      value={buyAmount}
                      onChange={(e) => setBuyAmount(e.target.value)}
                      className="bg-gray-50 border-gray-200 focus:border-green-500 focus:ring-1 focus:ring-green-500 text-gray-900 placeholder:text-gray-500 pl-8"
                      step="0.01"
                    />
                    <div className="absolute left-3 top-1/2 transform -translate-y-1/2 text-sm text-gray-500">
                      ₦
                    </div>
                  </div>
                  {buyAmount && currentPrice > 0 && (
                    <div className="text-xs text-gray-500 mt-1">
                      ≈ {cryptoAmount} {selectedCrypto}
                    </div>
                  )}
                  {paymentMethod === 'wallet' && (
                    <div className="text-xs text-gray-500 mt-1">
                      Available: ₦{formatBalance(ngnAvailable, 'NGN')}
                    </div>
                  )}
                  {insufficientFunds && (
                    <div className="text-xs mt-2 text-red-600">
                      Insufficient NGN balance. Total ₦{parseFloat(total).toLocaleString()} exceeds available ₦{formatBalance(ngnAvailable, 'NGN')}.
                    </div>
                  )}
                </div>

                {/* Payment Method */}
                <div>
                  <label className="text-sm font-medium text-gray-900 mb-3 block">
                    Payment Method
                  </label>
                  <div className="space-y-2">
                    {paymentMethods.map((method) => {
                      const Icon = method.icon;
                      return (
                        <div
                          key={method.id}
                          onClick={() => setPaymentMethod(method.id)}
                          className={`flex items-center justify-between p-3 rounded-lg cursor-pointer transition-all duration-200 ${
                            paymentMethod === method.id
                              ? 'bg-green-50 border border-green-300 shadow-sm'
                              : 'border border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                          }`}
                        >
                          <div className="flex items-center space-x-3">
                            <Icon className="h-5 w-5 text-gray-600" />
                            <div>
                              <span className="font-medium text-gray-900">{method.name}</span>
                              {method.balance !== undefined && (
                                <div className="text-xs text-gray-500">
                                  Balance: ₦{formatBalance(method.balance, 'NGN')}
                                </div>
                              )}
                            </div>
                          </div>
                          <span className="text-sm text-gray-500">Fee: {method.fee}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Order Summary */}
                {buyAmount && (
                  <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                    <h3 className="font-semibold text-gray-900 mb-3">Order Summary</h3>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Subtotal</span>
                        <span className="text-gray-900">₦{buyAmount}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Fee ({selectedPaymentMethod?.fee})</span>
                        <span className="text-gray-900">₦{fee}</span>
                      </div>
                      <div className="border-t border-gray-200 pt-2 flex justify-between font-semibold">
                        <span className="text-gray-900">Total</span>
                        <span className="text-gray-900">₦{total}</span>
                      </div>
                      <div className="text-xs text-gray-500 pt-1">
                        You will receive ≈ {cryptoAmount} {selectedCrypto}
                      </div>
                    </div>
                  </div>
                )}

                {/* Buy Button */}
                <Button
                  onClick={buyCrypto}
                  disabled={buyLoading || !buyAmount || insufficientFunds}
                  className="w-full bg-green-600 hover:bg-green-700 text-white font-medium shadow-sm"
                >
                  {buyLoading ? (
                    <RefreshCw className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <ShoppingCart className="h-4 w-4 mr-2" />
                  )}
                  {buyLoading ? 'Processing...' : `Buy ${selectedCrypto}`}
                </Button>

                {/* Real transactions enabled: no demo notice */}
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default BuyCrypto;