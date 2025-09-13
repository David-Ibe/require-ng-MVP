import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/input';
import { ArrowLeft, ArrowRight, RefreshCw, AlertCircle, Wallet } from 'lucide-react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { useScrollToTop } from '@/hooks';
import { useRealTimeRates } from '@/contexts/RealTimeRatesContext';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';
import { walletAPI } from '@/services/api';

const SwapInterface = () => {
  useScrollToTop();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { getCryptoPrice, getRate } = useRealTimeRates();
  
  const [fromCurrency, setFromCurrency] = useState('');
  const [toCurrency, setToCurrency] = useState('');
  const [fromAmount, setFromAmount] = useState('');
  const [toAmount, setToAmount] = useState('');
  const [exchangeRate, setExchangeRate] = useState(0);
  const [loading, setLoading] = useState(false);
  const [swapping, setSwapping] = useState(false);
  const [userWallets, setUserWallets] = useState<any[]>([]);
  const [availableBalances, setAvailableBalances] = useState<Record<string, string>>({});

  // Major stablecoins and NGN that users can swap TO
  const targetCurrencies = [
    { symbol: 'USDT', name: 'Tether', icon: '₮', color: 'text-green-500' },
    { symbol: 'USDC', name: 'USD Coin', icon: '💵', color: 'text-blue-600' },
    { symbol: 'NGN', name: 'Nigerian Naira', icon: '₦', color: 'text-green-600' }
  ];

  // Load user's wallets and balances
  useEffect(() => {
    const loadUserWallets = async () => {
      if (!user?.id) return;
      
      setLoading(true);
      try {
        const response = await walletAPI.getMe();
        if (response.data?.success) {
          const wallets = response.data.data.wallets || [];
          setUserWallets(wallets);
          
          // Create balances map for owned cryptocurrencies
          const balances: Record<string, string> = {};
          wallets.forEach((wallet: any) => {
            if (wallet.balance && parseFloat(wallet.balance) > 0) {
              balances[wallet.cryptoType] = wallet.balance;
            }
          });
          setAvailableBalances(balances);
          
          // Set default from currency to first owned crypto
          const ownedCryptos = Object.keys(balances);
          if (ownedCryptos.length > 0) {
            setFromCurrency(ownedCryptos[0]);
          }
          
          // Set default to currency to USDT
          setToCurrency('USDT');
        }
      } catch (error) {
        console.error('Error loading user wallets:', error);
        toast.error('Failed to load wallet data');
      } finally {
        setLoading(false);
      }
    };

    loadUserWallets();
  }, [user?.id]);

  // Calculate exchange rate and to amount
  useEffect(() => {
    if (fromAmount && fromCurrency && toCurrency) {
      const fromPrice = getCryptoPrice(fromCurrency) || 1;
      const toPrice = getCryptoPrice(toCurrency) || 1;
      const rate = fromPrice / toPrice;
      setExchangeRate(rate);
      setToAmount((parseFloat(fromAmount) * rate).toFixed(6));
    }
  }, [fromAmount, fromCurrency, toCurrency, getCryptoPrice]);

  const handleSwapCurrencies = () => {
    const tempCurrency = fromCurrency;
    const tempAmount = fromAmount;
    setFromCurrency(toCurrency);
    setToCurrency(tempCurrency);
    setFromAmount(toAmount);
    setToAmount(tempAmount);
  };

  const handleSwap = async () => {
    if (!fromAmount || !toAmount) {
      toast.error('Please enter amounts to swap');
      return;
    }

    if (!fromCurrency || !toCurrency) {
      toast.error('Please select currencies to swap');
      return;
    }

    // Check if user has sufficient balance
    const availableBalance = parseFloat(availableBalances[fromCurrency] || '0');
    const requestedAmount = parseFloat(fromAmount);
    
    if (requestedAmount > availableBalance) {
      toast.error(`Insufficient balance. Available: ${availableBalance} ${fromCurrency}`);
      return;
    }

    setSwapping(true);
    try {
      // Call the actual swap API
      const swapData = {
        fromCurrency,
        toCurrency,
        amount: requestedAmount,
        rate: exchangeRate
      };
      
      const response = await walletAPI.swap(swapData);
      
      if (response.data?.success) {
        toast.success(`Successfully swapped ${fromAmount} ${fromCurrency} to ${toAmount} ${toCurrency}`);
        
        // Refresh wallet data
        const walletResponse = await walletAPI.getMe();
        if (walletResponse.data?.success) {
          const wallets = walletResponse.data.data.wallets || [];
          setUserWallets(wallets);
          
          const balances: Record<string, string> = {};
          wallets.forEach((wallet: any) => {
            if (wallet.balance && parseFloat(wallet.balance) > 0) {
              balances[wallet.cryptoType] = wallet.balance;
            }
          });
          setAvailableBalances(balances);
        }
        
        // Reset form
        setFromAmount('');
        setToAmount('');
      } else {
        throw new Error(response.data?.message || 'Swap failed');
      }
    } catch (error) {
      console.error('Swap error:', error);
      toast.error('Swap failed. Please try again.');
    } finally {
      setSwapping(false);
    }
  };

  const getCryptoIcon = (symbol: string) => {
    // Check target currencies first
    const targetCrypto = targetCurrencies.find(c => c.symbol === symbol);
    if (targetCrypto) return targetCrypto.icon;
    
    // Check user wallets for crypto info
    const userWallet = userWallets.find(w => w.cryptoType === symbol);
    if (userWallet) {
      return userWallet.icon || '₿';
    }
    
    return '₿';
  };

  const getCryptoColor = (symbol: string) => {
    // Check target currencies first
    const targetCrypto = targetCurrencies.find(c => c.symbol === symbol);
    if (targetCrypto) return targetCrypto.color;
    
    // Check user wallets for crypto info
    const userWallet = userWallets.find(w => w.cryptoType === symbol);
    if (userWallet) {
      return userWallet.color || 'text-gray-500';
    }
    
    return 'text-gray-500';
  };

  const getCryptoName = (symbol: string) => {
    // Check target currencies first
    const targetCrypto = targetCurrencies.find(c => c.symbol === symbol);
    if (targetCrypto) return targetCrypto.name;
    
    // Check user wallets for crypto info
    const userWallet = userWallets.find(w => w.cryptoType === symbol);
    if (userWallet) {
      return userWallet.displayName || symbol;
    }
    
    return symbol;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <main className="max-w-2xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <Button
            variant="outline"
            onClick={() => navigate(-1)}
            className="mb-4 flex items-center gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Swap Cryptocurrencies</h1>
          <p className="text-gray-600">Exchange your cryptocurrencies for stablecoins or NGN</p>
        </div>

        {/* User Balance Summary */}
        {Object.keys(availableBalances).length > 0 && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Wallet className="h-5 w-5 text-blue-600" />
                Your Available Balances
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {Object.entries(availableBalances).map(([symbol, balance]) => (
                  <div key={symbol} className="flex items-center gap-2 p-3 bg-gray-50 rounded-lg">
                    <span className={`text-lg ${getCryptoColor(symbol)}`}>
                      {getCryptoIcon(symbol)}
                    </span>
                    <div>
                      <p className="font-medium text-sm">{symbol}</p>
                      <p className="text-xs text-gray-600">{parseFloat(balance).toFixed(6)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Swap Interface */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <RefreshCw className="h-5 w-5 text-blue-600" />
              Currency Swap
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* From Currency */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">From (Your Cryptocurrencies)</label>
              <div className="flex gap-2">
                <select
                  value={fromCurrency}
                  onChange={(e) => setFromCurrency(e.target.value)}
                  className="flex-1 p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  disabled={loading}
                >
                  <option value="">Select a cryptocurrency</option>
                  {Object.keys(availableBalances).map((symbol) => (
                    <option key={symbol} value={symbol}>
                      {symbol} - {getCryptoName(symbol)} (Balance: {parseFloat(availableBalances[symbol]).toFixed(6)})
                    </option>
                  ))}
                </select>
                <div className="flex items-center justify-center w-12 h-12 bg-gray-100 rounded-lg">
                  <span className={`text-2xl ${getCryptoColor(fromCurrency)}`}>
                    {getCryptoIcon(fromCurrency)}
                  </span>
                </div>
              </div>
              <Input
                type="number"
                placeholder="0.00"
                value={fromAmount}
                onChange={(e) => setFromAmount(e.target.value)}
                className="text-lg"
                disabled={!fromCurrency}
                max={fromCurrency ? parseFloat(availableBalances[fromCurrency] || '0') : undefined}
              />
              {fromCurrency && availableBalances[fromCurrency] && (
                <p className="text-xs text-gray-500">
                  Available: {parseFloat(availableBalances[fromCurrency]).toFixed(6)} {fromCurrency}
                </p>
              )}
            </div>

            {/* Swap Button */}
            <div className="flex justify-center">
              <Button
                variant="outline"
                size="sm"
                onClick={handleSwapCurrencies}
                className="rounded-full p-2"
              >
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>

            {/* To Currency */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">To (Stablecoins & NGN)</label>
              <div className="flex gap-2">
                <select
                  value={toCurrency}
                  onChange={(e) => setToCurrency(e.target.value)}
                  className="flex-1 p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  disabled={loading}
                >
                  <option value="">Select target currency</option>
                  {targetCurrencies.map((crypto) => (
                    <option key={crypto.symbol} value={crypto.symbol}>
                      {crypto.symbol} - {crypto.name}
                    </option>
                  ))}
                </select>
                <div className="flex items-center justify-center w-12 h-12 bg-gray-100 rounded-lg">
                  <span className={`text-2xl ${getCryptoColor(toCurrency)}`}>
                    {getCryptoIcon(toCurrency)}
                  </span>
                </div>
              </div>
              <Input
                type="number"
                placeholder="0.00"
                value={toAmount}
                readOnly
                className="text-lg bg-gray-50"
              />
            </div>

            {/* Exchange Rate */}
            {exchangeRate > 0 && (
              <div className="p-4 bg-blue-50 rounded-lg">
                <div className="flex items-center gap-2 text-sm text-blue-700">
                  <RefreshCw className="h-4 w-4" />
                  <span>Exchange Rate: 1 {fromCurrency} = {exchangeRate.toFixed(6)} {toCurrency}</span>
                </div>
              </div>
            )}

            {/* Swap Button */}
            <Button
              onClick={handleSwap}
              disabled={!fromAmount || !toAmount || swapping || !fromCurrency || !toCurrency || loading}
              className="w-full h-12 text-lg"
            >
              {swapping ? (
                <>
                  <RefreshCw className="h-5 w-5 mr-2 animate-spin" />
                  Swapping...
                </>
              ) : loading ? (
                <>
                  <RefreshCw className="h-5 w-5 mr-2 animate-spin" />
                  Loading...
                </>
              ) : (
                `Swap ${fromCurrency} to ${toCurrency}`
              )}
            </Button>

            {/* No Balances Message */}
            {!loading && Object.keys(availableBalances).length === 0 && (
              <div className="flex items-start gap-2 p-3 bg-blue-50 rounded-lg">
                <AlertCircle className="h-5 w-5 text-blue-600 mt-0.5" />
                <div className="text-sm text-blue-700">
                  <p className="font-medium">No cryptocurrencies found</p>
                  <p>You need to own some cryptocurrencies to perform swaps. Visit the deposit page to add funds.</p>
                </div>
              </div>
            )}

            {/* Info */}
            <div className="flex items-start gap-2 p-3 bg-green-50 rounded-lg">
              <AlertCircle className="h-5 w-5 text-green-600 mt-0.5" />
              <div className="text-sm text-green-700">
                <p className="font-medium">Swap Information:</p>
                <p>You can only swap from cryptocurrencies you own to major stablecoins (USDT, USDC) or Nigerian Naira (NGN).</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  );
};

export default SwapInterface;


