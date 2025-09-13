import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ArrowLeft, TrendingDown, TrendingUp, Calculator, AlertCircle, Clock, CreditCard, Banknote, ArrowRight } from 'lucide-react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { useScrollToTop } from '@/hooks';
import { useRealTimeRates } from '@/contexts/RealTimeRatesContext';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';

const SellCrypto = () => {
  useScrollToTop();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { getCryptoPrice, getRate } = useRealTimeRates();
  
  const [selectedCrypto, setSelectedCrypto] = useState('BTC');
  const [sellAmount, setSellAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('bank');
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('instant');

  const cryptocurrencies = [
    {
      id: 'bitcoin',
      name: 'Bitcoin',
      symbol: 'BTC',
      price: 43250.12,
      change24h: 2.5,
      icon: '₿',
      color: 'text-orange-500',
      balance: 0.001234,
      minSell: 0.0001
    },
    {
      id: 'ethereum',
      name: 'Ethereum',
      symbol: 'ETH',
      price: 2650.45,
      change24h: -1.2,
      icon: 'Ξ',
      color: 'text-blue-500',
      balance: 0.056789,
      minSell: 0.001
    },
    {
      id: 'tether',
      name: 'Tether',
      symbol: 'USDT',
      price: 1.00,
      change24h: 0.1,
      icon: '₮',
      color: 'text-green-500',
      balance: 1250.75,
      minSell: 10
    },
    {
      id: 'usd-coin',
      name: 'USD Coin',
      symbol: 'USDC',
      price: 1.00,
      change24h: 0.0,
      icon: '💵',
      color: 'text-blue-600',
      balance: 850.25,
      minSell: 10
    },
    {
      id: 'binance-coin',
      name: 'Binance Coin',
      symbol: 'BNB',
      price: 315.75,
      change24h: 1.8,
      icon: '🟡',
      color: 'text-yellow-500',
      balance: 2.345,
      minSell: 0.01
    },
    {
      id: 'tron',
      name: 'TRON',
      symbol: 'TRX',
      price: 0.12,
      change24h: 3.2,
      icon: '🔴',
      color: 'text-red-500',
      balance: 1500.00,
      minSell: 100
    }
  ];

  const paymentMethods = [
    { id: 'bank', name: 'Bank Transfer', icon: Banknote, description: 'Direct to your bank account', fee: '1.5%', time: '1-3 business days' },
    { id: 'card', name: 'Credit/Debit Card', icon: CreditCard, description: 'Instant to your card', fee: '2.5%', time: 'Instant' },
    { id: 'wallet', name: 'Digital Wallet', icon: ArrowRight, description: 'To your digital wallet', fee: '1.0%', time: '5-15 minutes' }
  ];

  const selectedCryptoData = cryptocurrencies.find(crypto => crypto.symbol === selectedCrypto);
  const selectedPaymentMethod = paymentMethods.find(method => method.id === paymentMethod);
  const currentPrice = getCryptoPrice(selectedCrypto) || selectedCryptoData?.price || 0;
  const usdToNgnRate = getRate('USD', 'NGN') || 1525.99;
  
  const sellValueUSD = parseFloat(sellAmount) * currentPrice;
  const sellValueNGN = sellValueUSD * usdToNgnRate;
  const feeAmount = sellValueUSD * (parseFloat(selectedPaymentMethod?.fee || '0') / 100);
  const netAmount = sellValueUSD - feeAmount;
  const netAmountNGN = netAmount * usdToNgnRate;

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(price);
  };

  const handleSell = async () => {
    if (!sellAmount || parseFloat(sellAmount) <= 0) {
      toast.error('Please enter a valid amount to sell');
      return;
    }

    if (parseFloat(sellAmount) > (selectedCryptoData?.balance || 0)) {
      toast.error('Insufficient balance');
      return;
    }

    if (parseFloat(sellAmount) < (selectedCryptoData?.minSell || 0)) {
      toast.error(`Minimum sell amount is ${selectedCryptoData?.minSell} ${selectedCrypto}`);
      return;
    }

    setLoading(true);
    try {
      // Mock sell transaction
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      toast.success(`Successfully sold ${sellAmount} ${selectedCrypto} for ${formatPrice(netAmountNGN)}!`);
      
      // Reset form
      setSellAmount('');
    } catch (error) {
      toast.error('Sell transaction failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const getCryptoIcon = (symbol: string) => {
    const crypto = cryptocurrencies.find(c => c.symbol === symbol);
    return crypto?.icon || '₿';
  };

  const getCryptoColor = (symbol: string) => {
    const crypto = cryptocurrencies.find(c => c.symbol === symbol);
    return crypto?.color || 'text-gray-500';
  };

  const recentSells = [
    {
      id: '1',
      crypto: 'BTC',
      amount: 0.0005,
      value: 21.63,
      method: 'Bank Transfer',
      status: 'completed',
      timestamp: new Date(Date.now() - 3600000)
    },
    {
      id: '2',
      crypto: 'ETH',
      amount: 0.01,
      value: 26.50,
      method: 'Card',
      status: 'pending',
      timestamp: new Date(Date.now() - 7200000)
    },
    {
      id: '3',
      crypto: 'USDT',
      amount: 50.00,
      value: 50.00,
      method: 'Wallet',
      status: 'completed',
      timestamp: new Date(Date.now() - 10800000)
    }
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'failed':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <main className="max-w-4xl mx-auto px-4 py-8">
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
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Sell Cryptocurrency</h1>
          <p className="text-gray-600">Convert your crypto to fiat currency</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Sell Form */}
          <div className="lg:col-span-2 space-y-6">
            {/* Select Cryptocurrency */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <span className={`text-2xl ${getCryptoColor(selectedCrypto)}`}>
                    {getCryptoIcon(selectedCrypto)}
                  </span>
                  Select Cryptocurrency to Sell
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {cryptocurrencies.map((crypto) => (
                    <div
                      key={crypto.id}
                      className={`p-4 border rounded-lg cursor-pointer transition-all hover:shadow-md ${
                        selectedCrypto === crypto.symbol ? 'border-blue-500 bg-blue-50' : 'hover:bg-gray-50'
                      }`}
                      onClick={() => setSelectedCrypto(crypto.symbol)}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <span className={`text-2xl ${crypto.color}`}>
                            {crypto.icon}
                          </span>
                          <div>
                            <h3 className="font-semibold text-gray-900">{crypto.name}</h3>
                            <p className="text-sm text-gray-500">{crypto.symbol}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-gray-900">{formatPrice(crypto.price * usdToNgnRate)}</p>
                          <p className={`text-sm ${
                            crypto.change24h >= 0 ? 'text-green-600' : 'text-red-600'
                          }`}>
                            {crypto.change24h >= 0 ? '+' : ''}{crypto.change24h.toFixed(2)}%
                          </p>
                          <p className="text-xs text-gray-500">Balance: {crypto.balance.toFixed(6)}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Sell Amount */}
            <Card>
              <CardHeader>
                <CardTitle>Sell Amount</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="sellAmount">Amount ({selectedCrypto})</Label>
                  <div className="relative">
                    <Input
                      id="sellAmount"
                      type="number"
                      placeholder="0.00"
                      value={sellAmount}
                      onChange={(e) => setSellAmount(e.target.value)}
                      className="pr-20"
                    />
                    <div className="absolute right-3 top-1/2 transform -translate-y-1/2 flex items-center gap-1">
                      <span className={`text-sm font-medium ${getCryptoColor(selectedCrypto)}`}>
                        {selectedCrypto}
                      </span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSellAmount((selectedCryptoData?.balance || 0).toString())}
                    >
                      Max
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSellAmount(((selectedCryptoData?.balance || 0) * 0.5).toString())}
                    >
                      50%
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSellAmount(((selectedCryptoData?.balance || 0) * 0.25).toString())}
                    >
                      25%
                    </Button>
                  </div>
                </div>

                {sellAmount && (
                  <div className="p-4 bg-blue-50 rounded-lg">
                    <div className="flex items-center gap-2 text-sm text-blue-700 mb-2">
                      <Calculator className="h-4 w-4" />
                      <span>Sell Preview</span>
                    </div>
                    <div className="space-y-1 text-sm">
                      <div className="flex justify-between">
                        <span>Sell Value:</span>
                        <span>{formatPrice(sellValueNGN)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Processing Fee ({selectedPaymentMethod?.fee}):</span>
                        <span>{formatPrice(feeAmount * usdToNgnRate)}</span>
                      </div>
                      <div className="flex justify-between font-semibold border-t pt-1">
                        <span>You'll Receive:</span>
                        <span className="text-green-600">{formatPrice(netAmountNGN)}</span>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Payment Method */}
            <Card>
              <CardHeader>
                <CardTitle>Payment Method</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {paymentMethods.map((method) => {
                    const IconComponent = method.icon;
                    return (
                      <div
                        key={method.id}
                        className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                          paymentMethod === method.id ? 'border-blue-500 bg-blue-50' : 'hover:bg-gray-50'
                        }`}
                        onClick={() => setPaymentMethod(method.id)}
                      >
                        <div className="flex items-center gap-3">
                          <div className={`p-2 rounded-full ${
                            paymentMethod === method.id ? 'bg-blue-100' : 'bg-gray-100'
                          }`}>
                            <IconComponent className={`h-5 w-5 ${
                              paymentMethod === method.id ? 'text-blue-600' : 'text-gray-600'
                            }`} />
                          </div>
                          <div className="flex-1">
                            <h3 className="font-semibold text-gray-900">{method.name}</h3>
                            <p className="text-sm text-gray-500">{method.description}</p>
                          </div>
                          <div className="text-right text-sm">
                            <p className="font-medium text-gray-900">Fee: {method.fee}</p>
                            <p className="text-gray-500">{method.time}</p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            {/* Sell Button */}
            <Button
              onClick={handleSell}
              disabled={!sellAmount || loading}
              className="w-full h-12 text-lg"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                  Processing...
                </>
              ) : (
                `Sell ${sellAmount || '0.00'} ${selectedCrypto}`
              )}
            </Button>

            {/* Warning */}
            <div className="flex items-start gap-2 p-3 bg-yellow-50 rounded-lg">
              <AlertCircle className="h-5 w-5 text-yellow-600 mt-0.5" />
              <div className="text-sm text-yellow-700">
                <p className="font-medium">Important:</p>
                <p>This is a demo interface. No actual sell transactions will be processed.</p>
              </div>
            </div>
          </div>

          {/* Right Column - Recent Sells & Info */}
          <div className="space-y-6">
            {/* Recent Sells */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingDown className="h-5 w-5 text-gray-600" />
                  Recent Sells
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {recentSells.map((sell) => (
                    <div
                      key={sell.id}
                      className="p-3 border rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <span className={`text-lg ${getCryptoColor(sell.crypto)}`}>
                            {getCryptoIcon(sell.crypto)}
                          </span>
                          <span className="font-medium text-gray-900">{sell.crypto}</span>
                        </div>
                        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(sell.status)}`}>
                          {sell.status}
                        </span>
                      </div>
                      <div className="space-y-1 text-sm text-gray-600">
                        <div className="flex justify-between">
                          <span>Amount:</span>
                          <span className="font-medium">{sell.amount} {sell.crypto}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Value:</span>
                          <span>${sell.value.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Method:</span>
                          <span>{sell.method}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Time:</span>
                          <span>{sell.timestamp.toLocaleTimeString()}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <Button variant="outline" className="w-full mt-4">
                  View All Sells
                </Button>
              </CardContent>
            </Card>

            {/* Sell Tips */}
            <Card>
              <CardHeader>
                <CardTitle>Sell Tips</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 text-sm text-gray-600">
                  <div className="flex items-start gap-2">
                    <div className="w-2 h-2 bg-blue-500 rounded-full mt-2"></div>
                    <p>Check current market prices before selling</p>
                  </div>
                  <div className="flex items-start gap-2">
                    <div className="w-2 h-2 bg-blue-500 rounded-full mt-2"></div>
                    <p>Consider transaction fees when calculating profits</p>
                  </div>
                  <div className="flex items-start gap-2">
                    <div className="w-2 h-2 bg-blue-500 rounded-full mt-2"></div>
                    <p>Bank transfers have lower fees but take longer</p>
                  </div>
                  <div className="flex items-start gap-2">
                    <div className="w-2 h-2 bg-blue-500 rounded-full mt-2"></div>
                    <p>Keep records of your transactions for tax purposes</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Market Info */}
            <Card>
              <CardHeader>
                <CardTitle>Market Information</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Current Price:</span>
                    <span className="font-medium">{formatPrice(currentPrice * usdToNgnRate)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">24h Change:</span>
                    <span className={`font-medium ${
                      (selectedCryptoData?.change24h || 0) >= 0 ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {(selectedCryptoData?.change24h || 0) >= 0 ? '+' : ''}{selectedCryptoData?.change24h.toFixed(2)}%
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Your Balance:</span>
                    <span className="font-medium">{selectedCryptoData?.balance.toFixed(6)} {selectedCrypto}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Min Sell:</span>
                    <span className="font-medium">{selectedCryptoData?.minSell} {selectedCrypto}</span>
                  </div>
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

export default SellCrypto;





