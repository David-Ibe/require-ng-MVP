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
  const [walletCreationAttempts, setWalletCreationAttempts] = useState(0);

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
      console.log('🔄 Loading user wallets...');
      
      const response = await walletAPI.getMe();
      console.log('📦 Wallet response:', response.data);
      
      if (response.data?.success) {
        const wallets = response.data.data?.wallets || [];
        setUserWallets(wallets);
        console.log('✅ Loaded wallets:', wallets);
        
        // Check if we need to create default wallets (only once)
        const walletsWithoutAddresses = wallets.filter(wallet => !wallet.walletAddress);
        const needsDefaultWallets = wallets.length === 0 || walletsWithoutAddresses.length > 0;
        
        if (needsDefaultWallets && walletCreationAttempts === 0) {
          console.log('🔄 No wallets or wallets without addresses found, creating default wallets...');
          console.log('🔄 Attempt:', walletCreationAttempts + 1, 'of 1');
          await createDefaultWallets();
          // After creating wallets, reload the wallet data
          const updatedWalletResponse = await walletAPI.getMe();
          if (updatedWalletResponse.data?.success) {
            const updatedWallets = updatedWalletResponse.data.data?.wallets || [];
            setUserWallets(updatedWallets);
            console.log('✅ Wallet data updated after creation:', updatedWallets);
          }
        } else if (walletCreationAttempts > 0) {
          console.log('⚠️ Wallet creation already attempted. Skipping to prevent infinite loop.');
        } else if (wallets.length > 0 && walletsWithoutAddresses.length === 0) {
          console.log('✅ All wallets have addresses. No creation needed.');
        }
      }
    } catch (error) {
      console.error('❌ Error loading wallets:', error);
      toast.error('Failed to load wallet data');
    } finally {
      setLoading(false);
    }
  };

  const createDefaultWallets = async () => {
    try {
      setWalletCreationAttempts(prev => prev + 1);
      console.log('🔄 Creating default wallets...');
      const response = await walletAPI.createDefaults();
      
      if (response.data?.success) {
        console.log('✅ Default wallets created:', response.data.data?.wallets);
        const createdCount = response.data.data?.walletsCreated || 0;
        
        // Only show notification if wallets were actually created
        if (createdCount > 0) {
          toast.success(`Created ${createdCount} wallets successfully!`);
        } else {
          console.log('ℹ️ No new wallets created (they already exist)');
        }
        
        // Don't reload wallets here to prevent infinite loop
        // The wallets will be loaded on next component mount or manual refresh
      } else {
        console.log('❌ Wallet creation failed:', response.data);
        // Don't show error notification - this is expected when wallets already exist
      }
    } catch (error) {
      console.error('❌ Error creating default wallets:', error);
      // Don't show error notification - wallet creation is optional
    }
  };

  useEffect(() => {
    if (user) {
      loadUserWallets();
    }
  }, [user]);

  // Swap crypto function with enhanced error handling
  const swapCrypto = async () => {
    if (!swapAmount || !fromCrypto || !toCrypto) {
      toast.error('Please fill in all fields');
      return;
    }

    if (fromCrypto === toCrypto) {
      toast.error('Cannot swap to the same currency');
      return;
    }

    const amount = parseFloat(swapAmount);
    if (isNaN(amount) || amount <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }
    
    const fromWallet = userWallets.find(w => w.cryptoType === fromCrypto || w.currency === fromCrypto);
    if (!fromWallet) {
      toast.error(`${fromCrypto} wallet not found`);
      return;
    }

    if (fromWallet.balance < amount) {
      toast.error(`Insufficient ${fromCrypto} balance. Available: ${formatBalance(fromWallet.balance, fromCrypto)}`);
      return;
    }
    
    try {
      setSwapLoading(true);
      console.log(`🔄 Swapping ${swapAmount} ${fromCrypto} to ${toCrypto}...`);
      
      const response = await cryptoAPI.swap(fromCrypto, toCrypto, amount);
      
      if (response.data?.success) {
        console.log('✅ Swap successful:', response.data);
        const transaction = response.data.transaction;
        const receiveAmount = transaction?.toAmount || 0;
        
        toast.success(
          `Successfully swapped ${swapAmount} ${fromCrypto} to ${receiveAmount.toFixed(6)} ${toCrypto}!`
        );
        
        setSwapAmount('');
        await loadUserWallets(); // Reload wallets to show updated balances
      } else {
        throw new Error(response.data?.message || 'Swap failed');
      }
    } catch (error: any) {
      console.error('❌ Error swapping crypto:', error);
      const errorMessage = error.response?.data?.message || error.response?.data?.error || error.message || 'Failed to swap cryptocurrency';
      toast.error(errorMessage);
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

  // Calculate swap estimates
  const fromWallet = userWallets.find(wallet => wallet.cryptoType === fromCrypto || wallet.currency === fromCrypto);
  const toWallet = userWallets.find(wallet => wallet.cryptoType === toCrypto || wallet.currency === toCrypto);
  const fromPrice = getCryptoPrice(fromCrypto) || 0;
  const toPrice = getCryptoPrice(toCrypto) || 0;
  
  const swapRate = fromPrice && toPrice ? fromPrice / toPrice : 0;
  const estimatedReceive = swapAmount && swapRate ? (parseFloat(swapAmount) * swapRate * 0.995).toFixed(6) : '0'; // 0.5% fee
  const fee = swapAmount ? (parseFloat(swapAmount) * 0.005).toFixed(6) : '0'; // 0.5% fee
  const usdValue = swapAmount && fromPrice ? (parseFloat(swapAmount) * fromPrice).toFixed(2) : '0.00';

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <main className="max-w-6xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="flex items-center mb-8">
          <Button
            onClick={() => navigate('/dashboard')}
            variant="ghost"
            className="mr-4 p-2 hover:bg-gray-100 rounded-full"
          >
            <ArrowLeft className="h-5 w-5 text-gray-600" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Swap Crypto</h1>
            <p className="text-gray-600 mt-1">Exchange between different cryptocurrencies</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Asset Selection */}
          <div className="lg:col-span-1">
            <Card className="bg-white border-gray-200 shadow-sm">
              <CardContent className="p-6">
                <h2 className="text-xl font-semibold mb-4 text-gray-900">Select Assets</h2>
                
                {/* From Asset */}
                <div className="mb-6">
                  <label className="text-sm font-medium text-gray-700 mb-2 block">From</label>
                  <Button
                    onClick={() => setActiveSelector('from')}
                    variant="outline"
                    className="w-full justify-between p-4 h-auto border-gray-200 hover:border-blue-300"
                  >
                    <div className="flex items-center">
                      <div className={`w-8 h-8 rounded-full bg-${supportedCryptocurrencies.find(c => c.symbol === fromCrypto)?.color}-500 flex items-center justify-center text-white text-sm font-bold mr-3`}>
                        {fromCrypto.charAt(0)}
                      </div>
                      <div className="text-left">
                        <div className="font-semibold text-gray-900">{fromCrypto}</div>
                        <div className="text-xs text-gray-500">
                          {supportedCryptocurrencies.find(c => c.symbol === fromCrypto)?.name}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-medium text-gray-900">
                        {fromWallet ? formatBalance(fromWallet.balance, fromCrypto) : '0 ' + fromCrypto}
                      </div>
                      <div className="text-xs text-gray-500">Available</div>
                    </div>
                  </Button>
                </div>

                {/* Swap Button */}
                <div className="flex justify-center mb-6">
                  <Button
                    onClick={swapCurrencies}
                    variant="outline"
                    className="p-3 rounded-full border-gray-200 hover:border-blue-300 hover:bg-blue-50"
                  >
                    <ArrowUpDown className="h-5 w-5 text-gray-600" />
                  </Button>
                </div>

                {/* To Asset */}
                <div className="mb-6">
                  <label className="text-sm font-medium text-gray-700 mb-2 block">To</label>
                  <Button
                    onClick={() => setActiveSelector('to')}
                    variant="outline"
                    className="w-full justify-between p-4 h-auto border-gray-200 hover:border-blue-300"
                  >
                    <div className="flex items-center">
                      <div className={`w-8 h-8 rounded-full bg-${supportedCryptocurrencies.find(c => c.symbol === toCrypto)?.color}-500 flex items-center justify-center text-white text-sm font-bold mr-3`}>
                        {toCrypto.charAt(0)}
                      </div>
                      <div className="text-left">
                        <div className="font-semibold text-gray-900">{toCrypto}</div>
                        <div className="text-xs text-gray-500">
                          {supportedCryptocurrencies.find(c => c.symbol === toCrypto)?.name}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-medium text-gray-900">
                        {toWallet ? formatBalance(toWallet.balance, toCrypto) : '0 ' + toCrypto}
                      </div>
                      <div className="text-xs text-gray-500">Balance</div>
                    </div>
                  </Button>
                </div>

                {/* Asset Selector Modal */}
                {activeSelector && (
                  <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-lg p-6 w-96 max-h-96 overflow-y-auto">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-semibold">
                          Select {activeSelector === 'from' ? 'Source' : 'Destination'} Asset
                        </h3>
                        <Button
                          onClick={() => setActiveSelector(null)}
                          variant="ghost"
                          className="p-1"
                        >
                          ×
                        </Button>
                      </div>
                      
                      <div className="relative mb-4">
                        <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                        <Input
                          placeholder="Search cryptocurrencies..."
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          className="pl-10 border-gray-200"
                        />
                      </div>

                      <div className="space-y-2">
                        {filteredCryptocurrencies.map((crypto) => (
                          <Button
                            key={crypto.symbol}
                            onClick={() => handleCryptoSelection(crypto.symbol)}
                            variant="ghost"
                            className="w-full justify-start p-3 h-auto hover:bg-gray-50"
                          >
                            <div className={`w-8 h-8 rounded-full bg-${crypto.color}-500 flex items-center justify-center text-white text-sm font-bold mr-3`}>
                              {crypto.symbol.charAt(0)}
                            </div>
                            <div className="text-left">
                              <div className="font-semibold text-gray-900">{crypto.symbol}</div>
                              <div className="text-xs text-gray-500">{crypto.name}</div>
                            </div>
                          </Button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Swap Details */}
          <div className="lg:col-span-2">
            <Card className="bg-white border-gray-200 shadow-sm">
              <CardContent className="p-6">
                <h2 className="text-xl font-semibold mb-6 text-gray-900">Swap Details</h2>

                {/* Amount Input */}
                <div className="mb-6">
                  <label className="text-sm font-medium text-gray-700 mb-2 block">
                    Amount to Swap ({fromCrypto})
                  </label>
                  <div className="relative">
                    <Input
                      type="number"
                      placeholder={`Enter ${fromCrypto} amount`}
                      value={swapAmount}
                      onChange={(e) => setSwapAmount(e.target.value)}
                      className="text-lg p-4 border-gray-200"
                      step="any"
                      min="0"
                    />
                    {fromWallet && (
                      <Button
                        onClick={() => setSwapAmount(fromWallet.balance.toString())}
                        variant="ghost"
                        className="absolute right-2 top-2 text-blue-600 hover:text-blue-700 text-sm"
                      >
                        Max
                      </Button>
                    )}
                  </div>
                  <div className="flex justify-between mt-2 text-sm text-gray-500">
                    <span>≈ ${usdValue} USD</span>
                    <span>
                      Available: {fromWallet ? formatBalance(fromWallet.balance, fromCrypto) : '0 ' + fromCrypto}
                    </span>
                  </div>
                </div>

                {/* Swap Estimate */}
                {swapAmount && (
                  <div className="mb-6 p-4 bg-gray-50 rounded-lg">
                    <h3 className="text-sm font-medium text-gray-700 mb-3">Swap Estimate</h3>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">You'll receive:</span>
                        <span className="text-sm font-medium text-gray-900">
                          ≈ {estimatedReceive} {toCrypto}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">Exchange rate:</span>
                        <span className="text-sm text-gray-900">
                          1 {fromCrypto} = {swapRate.toFixed(6)} {toCrypto}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">Fee (0.5%):</span>
                        <span className="text-sm text-gray-900">{fee} {fromCrypto}</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Network Warning */}
                <div className="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <div className="flex items-start">
                    <AlertTriangle className="h-5 w-5 text-yellow-600 mr-2 mt-0.5" />
                    <div>
                      <h4 className="text-sm font-medium text-yellow-800">Network Information</h4>
                      <p className="text-sm text-yellow-700 mt-1">
                        {fromCrypto} ({supportedCryptocurrencies.find(c => c.symbol === fromCrypto)?.network}) → {toCrypto} ({supportedCryptocurrencies.find(c => c.symbol === toCrypto)?.network})
                      </p>
                    </div>
                  </div>
                </div>

                {/* Swap Button */}
                <Button
                  onClick={swapCrypto}
                  disabled={!swapAmount || swapLoading || loading}
                  className="w-full bg-purple-600 hover:bg-purple-700 text-white py-4 text-lg font-semibold"
                >
                  {swapLoading ? (
                    <div className="flex items-center">
                      <RefreshCw className="animate-spin h-5 w-5 mr-2" />
                      Swapping...
                    </div>
                  ) : (
                    <div className="flex items-center justify-center">
                      <RotateCcw className="h-5 w-5 mr-2" />
                      Swap {fromCrypto} to {toCrypto}
                    </div>
                  )}
                </Button>

                {/* Additional Info */}
                <div className="mt-4 text-center">
                  <p className="text-sm text-gray-500">
                    Swaps are processed instantly with real-time rates
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default SwapCrypto;