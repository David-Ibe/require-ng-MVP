import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/input';
import { ArrowLeft, DollarSign, Check, AlertTriangle, RefreshCw, Wallet, Search, TrendingDown } from 'lucide-react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { useScrollToTop } from '@/hooks';
import { useRealTimeRates } from '@/contexts/RealTimeRatesContext';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';
import { walletAPI, cryptoAPI } from '@/services/api';
import { formatBalance } from '@/utils/formatBalance';

const SellCrypto = () => {
  useScrollToTop();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { getCryptoPrice } = useRealTimeRates();
  
  const [selectedCrypto, setSelectedCrypto] = useState('BTC');
  const [userWallets, setUserWallets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [sellAmount, setSellAmount] = useState('');
  const [sellLoading, setSellLoading] = useState(false);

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

  // Sell crypto function
  const sellCrypto = async () => {
    if (!sellAmount || !selectedCrypto) return;
    
    const selectedWallet = userWallets.find(w => w.cryptoType === selectedCrypto || w.currency === selectedCrypto);
    const availableBalance = selectedWallet?.availableBalance ?? selectedWallet?.balance ?? 0;
    if (!selectedWallet || availableBalance < parseFloat(sellAmount)) {
      toast.error(`Insufficient balance. Available: ${availableBalance} ${selectedCrypto}`);
      return;
    }
    
    try {
      setSellLoading(true);
      console.log(`🔄 Selling ${sellAmount} ${selectedCrypto}...`);
      
      const response = await cryptoAPI.sell(selectedCrypto, parseFloat(sellAmount));
      
      if (response.data?.success) {
        console.log('✅ Crypto-to-NGN conversion successful:', response.data);
        const transaction = response.data.transaction;
        const ngnReceived = transaction?.ngnAmount || 0;
        const platformFee = transaction?.platformFee || 0;
        const grossAmount = transaction?.grossNgnAmount || ngnReceived;
        
        toast.success(
          `Successfully converted ${sellAmount} ${selectedCrypto} to ₦${ngnReceived.toLocaleString()}! (Fee: ₦${platformFee.toFixed(2)})`
        );
        setSellAmount('');
        await loadUserWallets(); // Reload wallets to show updated balances
      }
      
    } catch (error) {
      console.error('❌ Error selling crypto:', error);
      toast.error('Failed to sell crypto');
    } finally {
      setSellLoading(false);
    }
  };

  // Get selected crypto data
  const selectedCryptoConfig = supportedCryptocurrencies.find(crypto => crypto.symbol === selectedCrypto);
  const selectedWallet = userWallets.find(wallet => wallet.cryptoType === selectedCrypto || wallet.currency === selectedCrypto);
  const ngnWallet = userWallets.find(wallet => wallet.currency === 'NGN');
  const currentPrice = getCryptoPrice(selectedCrypto) || 0;
  const usdToNgnRate = 1600; // This should come from live rates - simplified for now
  const grossNgnValue = sellAmount && currentPrice ? (parseFloat(sellAmount) * currentPrice * usdToNgnRate).toFixed(2) : '0.00';
  const platformFee = grossNgnValue ? (parseFloat(grossNgnValue) * 0.005).toFixed(2) : '0.00'; // 0.5% platform fee
  const netNgnAmount = grossNgnValue ? (parseFloat(grossNgnValue) - parseFloat(platformFee)).toFixed(2) : '0.00';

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
            <h1 className="text-2xl font-semibold text-gray-900 mb-2">Sell Crypto</h1>
            <p className="text-gray-600">Convert cryptocurrency to Nigerian Naira (₦)</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          {/* Asset Selection */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
            <div className="p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Select Asset to Sell</h2>
              
              {/* Search */}
              <div className="relative mb-4">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search assets..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 bg-gray-50 border-gray-200 focus:border-red-500 focus:ring-1 focus:ring-red-500 text-gray-900 placeholder:text-gray-500"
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
                    const portfolioValue = balance * price;
                    
                    return (
                      <div
                        key={crypto.symbol}
                        onClick={() => setSelectedCrypto(crypto.symbol)}
                        className={`flex items-center justify-between p-4 rounded-lg cursor-pointer transition-all duration-200 ${
                          isSelected 
                            ? 'bg-red-50 border border-red-300 shadow-sm' 
                            : 'hover:bg-gray-50 border border-gray-200 hover:border-gray-300'
                        } ${balance === 0 ? 'opacity-50' : ''}`}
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
                          {balance > 0 ? (
                            <>
                              <div className="text-sm text-gray-900 font-medium">
                                {formatBalance(balance, crypto.symbol)}
                              </div>
                              <div className="text-xs text-gray-500">
                                ≈ ${portfolioValue.toFixed(2)}
                              </div>
                            </>
                          ) : (
                            <div className="text-xs text-gray-400">
                              No balance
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

          {/* Sell Details */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
            <div className="p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Sell Details</h2>
              
              {selectedWallet && selectedWallet.balance > 0 ? (
                <div className="space-y-4">
                  {/* Available Balance */}
                  <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-red-700">Available to Sell</span>
                      <span className="text-sm font-semibold text-red-900">
                        {formatBalance(selectedWallet.balance, selectedCrypto)}
                      </span>
                    </div>
                    <div className="text-xs text-red-600 mt-1">
                      Current price: ${currentPrice.toLocaleString()}
                    </div>
                  </div>

                  {/* Amount to Sell */}
                  <div>
                    <label className="text-sm font-medium text-gray-900 mb-2 block">
                      Amount to Sell
                    </label>
                    <div className="relative">
                      <Input
                        type="number"
                        placeholder="0.00"
                        value={sellAmount}
                        onChange={(e) => setSellAmount(e.target.value)}
                        className="bg-gray-50 border-gray-200 focus:border-red-500 focus:ring-1 focus:ring-red-500 text-gray-900 placeholder:text-gray-500 pr-16"
                        step="0.000001"
                      />
                      <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-sm text-gray-500">
                        {selectedCrypto}
                      </div>
                    </div>
                    {sellAmount && (
                      <div className="text-xs text-green-600 mt-1">
                        ≈ ₦{parseFloat(netNgnAmount).toLocaleString()} NGN
                      </div>
                    )}
                  </div>

                  {/* NGN Wallet Info */}
                  {ngnWallet && (
                    <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-green-700">Your NGN Wallet</span>
                        <span className="text-sm font-semibold text-green-900">
                          ₦{formatBalance(ngnWallet.balance, 'NGN')}
                        </span>
                      </div>
                      <div className="text-xs text-green-600 mt-1">
                        Sold crypto will be added to this wallet
                      </div>
                    </div>
                  )}

                  {/* Max Button */}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSellAmount(selectedWallet.balance.toString())}
                    className="text-xs border-red-200 text-red-700 hover:bg-red-50"
                  >
                    Sell Max
                  </Button>

                  {/* Sale Summary */}
                  {sellAmount && (
                    <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                      <h3 className="font-semibold text-gray-900 mb-3">Crypto-to-NGN Conversion</h3>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-gray-600">Crypto Amount</span>
                          <span className="text-gray-900">{sellAmount} {selectedCrypto}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Rate</span>
                          <span className="text-gray-900">₦{(currentPrice * usdToNgnRate).toLocaleString()}/{selectedCrypto}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Gross NGN Amount</span>
                          <span className="text-gray-900">₦{parseFloat(grossNgnValue).toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Platform Fee (0.5%)</span>
                          <span className="text-red-600">-₦{parseFloat(platformFee).toLocaleString()}</span>
                        </div>
                        <div className="border-t border-gray-200 pt-2 flex justify-between font-semibold">
                          <span className="text-gray-900">NGN to Receive</span>
                          <span className="text-green-600">₦{parseFloat(netNgnAmount).toLocaleString()}</span>
                        </div>
                        <div className="text-xs text-gray-500 mt-2">
                          Funds will be added to your NGN wallet instantly
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Sell Button */}
                  <Button
                    onClick={sellCrypto}
                    disabled={sellLoading || !sellAmount || parseFloat(sellAmount) > selectedWallet.balance}
                    className="w-full bg-green-600 hover:bg-green-700 text-white font-medium shadow-sm"
                  >
                    {sellLoading ? (
                      <RefreshCw className="h-4 w-4 animate-spin mr-2" />
                    ) : (
                      <DollarSign className="h-4 w-4 mr-2" />
                    )}
                    {sellLoading ? 'Converting...' : `Convert to NGN`}
                  </Button>

                  {/* Notice */}
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <div className="flex items-start space-x-3">
                      <AlertTriangle className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
                      <div className="text-sm text-blue-800">
                        <p className="font-semibold mb-1">How it works</p>
                        <p>• Crypto is instantly converted to NGN at market rates</p>
                        <p>• NGN is added to your NGN wallet immediately</p>
                        <p>• Withdraw NGN to your bank account anytime</p>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="border border-gray-200 rounded-lg p-8 text-center bg-gray-50">
                  <Wallet className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">No {selectedCrypto} to Sell</h3>
                  <p className="text-sm text-gray-600 mb-6">
                    You don't have any {selectedCrypto} in your wallet to sell.
                  </p>
                  <Button
                    onClick={() => navigate('/buy-crypto')}
                    variant="outline"
                    className="border-gray-300 hover:border-gray-400"
                  >
                    <TrendingDown className="h-4 w-4 mr-2" />
                    Buy {selectedCrypto} First
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default SellCrypto;