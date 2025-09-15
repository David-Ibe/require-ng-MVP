import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/input';
import { ArrowLeft, ArrowUpDown, Check, AlertTriangle, RefreshCw, Wallet, Search, RotateCcw } from 'lucide-react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { useScrollToTop } from '@/hooks';
import { useRealTimeRates } from '@/contexts/RealTimeRatesContext';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';
import { walletAPI, cryptoAPI } from '@/services/api';
import { formatBalance } from '@/utils/formatBalance';

const SwapCrypto = () => {
  useScrollToTop();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { getCryptoPrice } = useRealTimeRates();
  
  const [fromCrypto, setFromCrypto] = useState('BTC');
  const [toCrypto, setToCrypto] = useState('ETH');
  const [userWallets, setUserWallets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [swapAmount, setSwapAmount] = useState('');
  const [swapLoading, setSwapLoading] = useState(false);
  const [activeSelector, setActiveSelector] = useState<'from' | 'to' | null>(null);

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
        setUserWallets(response.data.wallets);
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

  // Swap crypto function
  const swapCrypto = async () => {
    if (!swapAmount || !fromCrypto || !toCrypto) return;
    
    const fromWallet = userWallets.find(w => w.currency === fromCrypto);
    if (!fromWallet || fromWallet.balance < parseFloat(swapAmount)) {
      toast.error('Insufficient balance');
      return;
    }
    
    try {
      setSwapLoading(true);
      console.log(`🔄 Swapping ${swapAmount} ${fromCrypto} to ${toCrypto}...`);
      
      const fromPrice = getCryptoPrice(fromCrypto) || 0;
      const toPrice = getCryptoPrice(toCrypto) || 0;
      const rate = fromPrice / toPrice;
      
      const response = await cryptoAPI.swap(fromCrypto, toCrypto, parseFloat(swapAmount));
      
      if (response.data?.success) {
        console.log('✅ Swap successful:', response.data);
        toast.success(`Successfully swapped ${swapAmount} ${fromCrypto} to ${toCrypto}!`);
        setSwapAmount('');
        await loadUserWallets(); // Reload wallets to show updated balances
      }
    } catch (error) {
      console.error('❌ Error swapping crypto:', error);
      toast.error('Failed to swap crypto');
    } finally {
      setSwapLoading(false);
    }
  };

  // Swap from/to currencies
  const swapCurrencies = () => {
    const temp = fromCrypto;
    setFromCrypto(toCrypto);
    setToCrypto(temp);
    setSwapAmount(''); // Clear amount when swapping
  };

  // Handle crypto selection
  const handleCryptoSelection = (crypto: string) => {
    if (activeSelector === 'from') {
      setFromCrypto(crypto);
    } else if (activeSelector === 'to') {
      setToCrypto(crypto);
    }
    setActiveSelector(null);
    setSearchTerm('');
  };

  // Get crypto data
  const fromWallet = userWallets.find(wallet => wallet.currency === fromCrypto);
  const toWallet = userWallets.find(wallet => wallet.currency === toCrypto);
  const fromPrice = getCryptoPrice(fromCrypto) || 0;
  const toPrice = getCryptoPrice(toCrypto) || 0;
  const exchangeRate = fromPrice && toPrice ? fromPrice / toPrice : 0;
  const estimatedReceive = swapAmount && exchangeRate ? (parseFloat(swapAmount) * exchangeRate * 0.997).toFixed(8) : '0'; // 0.3% fee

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
            <h1 className="text-2xl font-semibold text-gray-900 mb-2">Swap</h1>
            <p className="text-gray-600">Exchange one cryptocurrency for another</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          {/* Asset Selection */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
            <div className="p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">
                {activeSelector ? `Select ${activeSelector === 'from' ? 'Source' : 'Destination'} Asset` : 'Select Assets'}
              </h2>
              
              {activeSelector && (
                <>
                  {/* Search */}
                  <div className="relative mb-4">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      placeholder="Search assets..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10 bg-gray-50 border-gray-200 focus:border-purple-500 focus:ring-1 focus:ring-purple-500 text-gray-900 placeholder:text-gray-500"
                    />
                  </div>

                  {/* Asset List */}
                  <div className="space-y-1 max-h-96 overflow-y-auto">
                    {filteredCryptocurrencies
                      .filter(crypto => crypto.symbol !== (activeSelector === 'from' ? toCrypto : fromCrypto))
                      .map((crypto) => {
                        const userWallet = userWallets.find(w => w.currency === crypto.symbol);
                        const balance = userWallet?.balance || 0;
                        const price = getCryptoPrice(crypto.symbol) || 0;
                        
                        return (
                          <div
                            key={crypto.symbol}
                            onClick={() => handleCryptoSelection(crypto.symbol)}
                            className="flex items-center justify-between p-4 rounded-lg cursor-pointer transition-all duration-200 hover:bg-purple-50 border border-gray-200 hover:border-purple-300"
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
                              {balance > 0 && (
                                <div className="text-xs text-gray-500">
                                  {formatBalance(balance, crypto.symbol)}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                  </div>
                </>
              )}

              {!activeSelector && (
                <div className="space-y-4">
                  {/* From Asset */}
                  <div>
                    <label className="text-sm font-medium text-gray-900 mb-2 block">From</label>
                    <div 
                      onClick={() => setActiveSelector('from')}
                      className="flex items-center justify-between p-4 rounded-lg cursor-pointer border border-gray-200 hover:border-purple-300 hover:bg-purple-50"
                    >
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center border border-gray-200">
                          <span className="text-sm font-bold text-gray-700">{fromCrypto.slice(0, 2)}</span>
                        </div>
                        <div>
                          <div className="font-semibold text-gray-900">{fromCrypto}</div>
                          <div className="text-sm text-gray-500">
                            {supportedCryptocurrencies.find(c => c.symbol === fromCrypto)?.name}
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        {fromWallet && (
                          <div className="text-sm text-gray-900 font-medium">
                            {formatBalance(fromWallet.balance, fromCrypto)}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Swap Button */}
                  <div className="flex justify-center">
                    <Button
                      onClick={swapCurrencies}
                      variant="outline"
                      size="sm"
                      className="rounded-full p-2 border-gray-300 hover:border-purple-400 hover:bg-purple-50"
                    >
                      <RotateCcw className="h-4 w-4 text-gray-600" />
                    </Button>
                  </div>

                  {/* To Asset */}
                  <div>
                    <label className="text-sm font-medium text-gray-900 mb-2 block">To</label>
                    <div 
                      onClick={() => setActiveSelector('to')}
                      className="flex items-center justify-between p-4 rounded-lg cursor-pointer border border-gray-200 hover:border-purple-300 hover:bg-purple-50"
                    >
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center border border-gray-200">
                          <span className="text-sm font-bold text-gray-700">{toCrypto.slice(0, 2)}</span>
                        </div>
                        <div>
                          <div className="font-semibold text-gray-900">{toCrypto}</div>
                          <div className="text-sm text-gray-500">
                            {supportedCryptocurrencies.find(c => c.symbol === toCrypto)?.name}
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        {toWallet && (
                          <div className="text-sm text-gray-900 font-medium">
                            {formatBalance(toWallet.balance, toCrypto)}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Swap Details */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
            <div className="p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Swap Details</h2>
              
              {fromWallet && fromWallet.balance > 0 ? (
                <div className="space-y-4">
                  {/* Available Balance */}
                  <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-purple-700">Available Balance</span>
                      <span className="text-sm font-semibold text-purple-900">
                        {formatBalance(fromWallet.balance, fromCrypto)}
                      </span>
                    </div>
                  </div>

                  {/* Amount to Swap */}
                  <div>
                    <label className="text-sm font-medium text-gray-900 mb-2 block">
                      Amount to Swap
                    </label>
                    <div className="relative">
                      <Input
                        type="number"
                        placeholder="0.00"
                        value={swapAmount}
                        onChange={(e) => setSwapAmount(e.target.value)}
                        className="bg-gray-50 border-gray-200 focus:border-purple-500 focus:ring-1 focus:ring-purple-500 text-gray-900 placeholder:text-gray-500 pr-16"
                        step="0.000001"
                      />
                      <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-sm text-gray-500">
                        {fromCrypto}
                      </div>
                    </div>
                  </div>

                  {/* Max Button */}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSwapAmount(fromWallet.balance.toString())}
                    className="text-xs border-purple-200 text-purple-700 hover:bg-purple-50"
                  >
                    Swap Max
                  </Button>

                  {/* Exchange Rate */}
                  {exchangeRate > 0 && (
                    <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                      <div className="text-sm text-gray-600 mb-2">Exchange Rate</div>
                      <div className="text-lg font-semibold text-gray-900">
                        1 {fromCrypto} = {exchangeRate.toFixed(6)} {toCrypto}
                      </div>
                    </div>
                  )}

                  {/* Estimated Receive */}
                  {swapAmount && estimatedReceive && (
                    <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                      <div className="text-sm text-green-700 mb-1">You will receive (estimated)</div>
                      <div className="text-lg font-semibold text-green-900">
                        {estimatedReceive} {toCrypto}
                      </div>
                      <div className="text-xs text-green-600 mt-1">
                        After 0.3% swap fee
                      </div>
                    </div>
                  )}

                  {/* Swap Button */}
                  <Button
                    onClick={swapCrypto}
                    disabled={swapLoading || !swapAmount || parseFloat(swapAmount) > fromWallet.balance || fromCrypto === toCrypto}
                    className="w-full bg-purple-600 hover:bg-purple-700 text-white font-medium shadow-sm"
                  >
                    {swapLoading ? (
                      <RefreshCw className="h-4 w-4 animate-spin mr-2" />
                    ) : (
                      <ArrowUpDown className="h-4 w-4 mr-2" />
                    )}
                    {swapLoading ? 'Swapping...' : `Swap ${fromCrypto} to ${toCrypto}`}
                  </Button>

                  {/* Notice */}
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <div className="flex items-start space-x-3">
                      <AlertTriangle className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
                      <div className="text-sm text-blue-800">
                        <p className="font-semibold mb-1">Instant Swap</p>
                        <p>Swaps are executed instantly at current market rates with a 0.3% fee.</p>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="border border-gray-200 rounded-lg p-8 text-center bg-gray-50">
                  <Wallet className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">No {fromCrypto} Available</h3>
                  <p className="text-sm text-gray-600 mb-6">
                    You don't have any {fromCrypto} to swap.
                  </p>
                  <Button
                    onClick={() => navigate('/buy-crypto')}
                    variant="outline"
                    className="border-gray-300 hover:border-gray-400"
                  >
                    <ArrowUpDown className="h-4 w-4 mr-2" />
                    Buy {fromCrypto} First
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

export default SwapCrypto;
