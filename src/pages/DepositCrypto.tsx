import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ArrowLeft, Copy, Check, QrCode, AlertCircle, Clock, ExternalLink, Eye, EyeOff } from 'lucide-react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { useScrollToTop } from '@/hooks';
import { useRealTimeRates } from '@/contexts/RealTimeRatesContext';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';

const DepositCrypto = () => {
  useScrollToTop();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { getCryptoPrice } = useRealTimeRates();
  
  const [selectedCrypto, setSelectedCrypto] = useState('BTC');
  const [copied, setCopied] = useState<string | null>(null);
  const [showQR, setShowQR] = useState(false);
  const [activeTab, setActiveTab] = useState('address');

  const cryptocurrencies = [
    {
      id: 'bitcoin',
      name: 'Bitcoin',
      symbol: 'BTC',
      price: 43250.12,
      change24h: 2.5,
      icon: '₿',
      color: 'text-orange-500',
      address: 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh',
      network: 'Bitcoin',
      minDeposit: 0.0001
    },
    {
      id: 'ethereum',
      name: 'Ethereum',
      symbol: 'ETH',
      price: 2650.45,
      change24h: -1.2,
      icon: 'Ξ',
      color: 'text-blue-500',
      address: '0x742d35Cc6634C0532925a3b8D4C9db96C4b4d8b6',
      network: 'Ethereum',
      minDeposit: 0.001
    },
    {
      id: 'tether',
      name: 'Tether',
      symbol: 'USDT',
      price: 1.00,
      change24h: 0.1,
      icon: '₮',
      color: 'text-green-500',
      address: '0x742d35Cc6634C0532925a3b8D4C9db96C4b4d8b6',
      network: 'Ethereum (ERC-20)',
      minDeposit: 10
    },
    {
      id: 'usd-coin',
      name: 'USD Coin',
      symbol: 'USDC',
      price: 1.00,
      change24h: 0.0,
      icon: '💵',
      color: 'text-blue-600',
      address: '0x742d35Cc6634C0532925a3b8D4C9db96C4b4d8b6',
      network: 'Ethereum (ERC-20)',
      minDeposit: 10
    },
    {
      id: 'binance-coin',
      name: 'Binance Coin',
      symbol: 'BNB',
      price: 315.75,
      change24h: 1.8,
      icon: '🟡',
      color: 'text-yellow-500',
      address: '0x742d35Cc6634C0532925a3b8D4C9db96C4b4d8b6',
      network: 'BSC (BEP-20)',
      minDeposit: 0.01
    },
    {
      id: 'tron',
      name: 'TRON',
      symbol: 'TRX',
      price: 0.12,
      change24h: 3.2,
      icon: '🔴',
      color: 'text-red-500',
      address: 'TQn9Y2khEsLJW1ChVWFMSMeRDow5KcbLSE',
      network: 'TRON (TRC-20)',
      minDeposit: 100
    }
  ];

  const selectedCryptoData = cryptocurrencies.find(crypto => crypto.symbol === selectedCrypto);
  const currentPrice = getCryptoPrice(selectedCrypto) || selectedCryptoData?.price || 0;

  const copyToClipboard = (text: string, type: string) => {
    navigator.clipboard.writeText(text);
    setCopied(type);
    toast.success(`${type} copied to clipboard`);
    setTimeout(() => setCopied(null), 2000);
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(price * 1525.99); // Convert USD to NGN
  };

  const recentDeposits = [
    {
      id: '1',
      crypto: 'BTC',
      amount: 0.001234,
      status: 'completed',
      confirmations: 6,
      timestamp: new Date(Date.now() - 3600000),
      txHash: 'abc123...def456'
    },
    {
      id: '2',
      crypto: 'ETH',
      amount: 0.056789,
      status: 'pending',
      confirmations: 2,
      timestamp: new Date(Date.now() - 7200000),
      txHash: 'def456...ghi789'
    },
    {
      id: '3',
      crypto: 'USDT',
      amount: 100.00,
      status: 'completed',
      confirmations: 12,
      timestamp: new Date(Date.now() - 10800000),
      txHash: 'ghi789...jkl012'
    }
  ];

  const getCryptoIcon = (symbol: string) => {
    const crypto = cryptocurrencies.find(c => c.symbol === symbol);
    return crypto?.icon || '₿';
  };

  const getCryptoColor = (symbol: string) => {
    const crypto = cryptocurrencies.find(c => c.symbol === symbol);
    return crypto?.color || 'text-gray-500';
  };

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
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Deposit Cryptocurrency</h1>
          <p className="text-gray-600">Receive crypto to your wallet address</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Deposit Form */}
          <div className="lg:col-span-2 space-y-6">
            {/* Select Cryptocurrency */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <span className={`text-2xl ${getCryptoColor(selectedCrypto)}`}>
                    {getCryptoIcon(selectedCrypto)}
                  </span>
                  Select Cryptocurrency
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
                          <p className="font-semibold text-gray-900">{formatPrice(crypto.price)}</p>
                          <p className={`text-sm ${
                            crypto.change24h >= 0 ? 'text-green-600' : 'text-red-600'
                          }`}>
                            {crypto.change24h >= 0 ? '+' : ''}{crypto.change24h.toFixed(2)}%
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Deposit Address */}
            <Card>
              <CardHeader>
                <CardTitle>Your {selectedCrypto} Deposit Address</CardTitle>
              </CardHeader>
              <CardContent>
                <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="address">Address</TabsTrigger>
                    <TabsTrigger value="qr">QR Code</TabsTrigger>
                  </TabsList>

                  <TabsContent value="address" className="space-y-4">
                    <div className="p-4 bg-gray-50 rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <Label className="text-sm font-medium text-gray-700">Deposit Address</Label>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => copyToClipboard(selectedCryptoData?.address || '', 'Address')}
                          className="flex items-center gap-2"
                        >
                          {copied === 'Address' ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                          {copied === 'Address' ? 'Copied!' : 'Copy'}
                        </Button>
                      </div>
                      <p className="font-mono text-sm break-all text-gray-900">
                        {selectedCryptoData?.address}
                      </p>
                    </div>

                    <div className="p-4 bg-blue-50 rounded-lg">
                      <div className="flex items-start gap-2">
                        <AlertCircle className="h-5 w-5 text-blue-600 mt-0.5" />
                        <div className="text-sm text-blue-700">
                          <p className="font-medium">Important:</p>
                          <ul className="mt-1 space-y-1">
                            <li>• Only send {selectedCrypto} to this address</li>
                            <li>• Network: {selectedCryptoData?.network}</li>
                            <li>• Minimum deposit: {selectedCryptoData?.minDeposit} {selectedCrypto}</li>
                            <li>• Deposits may take 10-30 minutes to confirm</li>
                          </ul>
                        </div>
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="qr" className="space-y-4">
                    <div className="text-center">
                      <div className="w-64 h-64 mx-auto bg-white border-2 border-gray-200 rounded-lg flex items-center justify-center mb-4">
                        <div className="text-center">
                          <QrCode className="h-32 w-32 text-gray-400 mx-auto mb-2" />
                          <p className="text-sm text-gray-500">QR Code for {selectedCrypto}</p>
                        </div>
                      </div>
                      <Button
                        variant="outline"
                        onClick={() => copyToClipboard(selectedCryptoData?.address || '', 'Address')}
                        className="flex items-center gap-2"
                      >
                        {copied === 'Address' ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                        {copied === 'Address' ? 'Copied!' : 'Copy Address'}
                      </Button>
                    </div>
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>

            {/* Network Information */}
            <Card>
              <CardHeader>
                <CardTitle>Network Information</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Network:</span>
                    <span className="text-sm font-medium">{selectedCryptoData?.network}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Minimum Deposit:</span>
                    <span className="text-sm font-medium">{selectedCryptoData?.minDeposit} {selectedCrypto}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Confirmation Time:</span>
                    <span className="text-sm font-medium">10-30 minutes</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Current Price:</span>
                    <span className="text-sm font-medium">{formatPrice(currentPrice)}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Recent Deposits */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="h-5 w-5 text-gray-600" />
                  Recent Deposits
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {recentDeposits.map((deposit) => (
                    <div
                      key={deposit.id}
                      className="p-3 border rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <span className={`text-lg ${getCryptoColor(deposit.crypto)}`}>
                            {getCryptoIcon(deposit.crypto)}
                          </span>
                          <span className="font-medium text-gray-900">{deposit.crypto}</span>
                        </div>
                        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(deposit.status)}`}>
                          {deposit.status}
                        </span>
                      </div>
                      <div className="space-y-1 text-sm text-gray-600">
                        <div className="flex justify-between">
                          <span>Amount:</span>
                          <span className="font-medium">{deposit.amount} {deposit.crypto}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Confirmations:</span>
                          <span>{deposit.confirmations}/6</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Time:</span>
                          <span>{deposit.timestamp.toLocaleTimeString()}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span>TX Hash:</span>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => copyToClipboard(deposit.txHash, 'TX Hash')}
                            className="h-6 px-2 text-xs"
                          >
                            {copied === 'TX Hash' ? <Check className="h-3 w-3" /> : <ExternalLink className="h-3 w-3" />}
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <Button variant="outline" className="w-full mt-4">
                  View All Deposits
                </Button>
              </CardContent>
            </Card>

            {/* Deposit Tips */}
            <Card>
              <CardHeader>
                <CardTitle>Deposit Tips</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 text-sm text-gray-600">
                  <div className="flex items-start gap-2">
                    <div className="w-2 h-2 bg-blue-500 rounded-full mt-2"></div>
                    <p>Always double-check the address before sending</p>
                  </div>
                  <div className="flex items-start gap-2">
                    <div className="w-2 h-2 bg-blue-500 rounded-full mt-2"></div>
                    <p>Use the correct network for your cryptocurrency</p>
                  </div>
                  <div className="flex items-start gap-2">
                    <div className="w-2 h-2 bg-blue-500 rounded-full mt-2"></div>
                    <p>Start with a small test deposit first</p>
                  </div>
                  <div className="flex items-start gap-2">
                    <div className="w-2 h-2 bg-blue-500 rounded-full mt-2"></div>
                    <p>Keep your transaction hash for reference</p>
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

export default DepositCrypto;





