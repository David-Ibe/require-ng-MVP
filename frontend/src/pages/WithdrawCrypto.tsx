import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowLeft, Wallet, AlertCircle, Copy, Check } from 'lucide-react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { useScrollToTop } from '@/hooks';
import { useRealTimeRates } from '@/contexts/RealTimeRatesContext';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';

const WithdrawCrypto = () => {
  useScrollToTop();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { getCryptoPrice } = useRealTimeRates();
  
  const [selectedCrypto, setSelectedCrypto] = useState('BTC');
  const [amount, setAmount] = useState('');
  const [address, setAddress] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const cryptocurrencies = [
    { symbol: 'BTC', name: 'Bitcoin', icon: '₿', color: 'text-orange-500', balance: 0.001234 },
    { symbol: 'ETH', name: 'Ethereum', icon: 'Ξ', color: 'text-blue-500', balance: 0.056789 },
    { symbol: 'USDT', name: 'Tether', icon: '₮', color: 'text-green-500', balance: 1250.75 },
    { symbol: 'USDC', name: 'USD Coin', icon: '💵', color: 'text-blue-600', balance: 850.25 },
    { symbol: 'BNB', name: 'Binance Coin', icon: '🟡', color: 'text-yellow-500', balance: 2.345 },
    { symbol: 'TRX', name: 'TRON', icon: '🔴', color: 'text-red-500', balance: 1500.00 }
  ];

  const selectedCryptoData = cryptocurrencies.find(crypto => crypto.symbol === selectedCrypto);
  const currentPrice = getCryptoPrice(selectedCrypto) || 0;
  const usdValue = parseFloat(amount) * currentPrice;

  const handleWithdraw = async () => {
    if (!amount || !address) {
      toast.error('Please fill in all fields');
      return;
    }

    if (parseFloat(amount) > (selectedCryptoData?.balance || 0)) {
      toast.error('Insufficient balance');
      return;
    }

    setLoading(true);
    try {
      // Mock withdrawal transaction
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      toast.success(`Successfully withdrew ${amount} ${selectedCrypto} to ${address.slice(0, 8)}...`);
      
      // Reset form
      setAmount('');
      setAddress('');
    } catch (error) {
      toast.error('Withdrawal failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    toast.success('Address copied to clipboard');
    setTimeout(() => setCopied(false), 2000);
  };

  const getCryptoIcon = (symbol: string) => {
    const crypto = cryptocurrencies.find(c => c.symbol === symbol);
    return crypto?.icon || '₿';
  };

  const getCryptoColor = (symbol: string) => {
    const crypto = cryptocurrencies.find(c => c.symbol === symbol);
    return crypto?.color || 'text-gray-500';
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
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Withdraw Cryptocurrency</h1>
          <p className="text-gray-600">Send your crypto to an external wallet</p>
        </div>

        {/* Withdrawal Form */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Wallet className="h-5 w-5 text-blue-600" />
              Withdrawal Details
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Select Cryptocurrency */}
            <div className="space-y-2">
              <Label htmlFor="crypto">Select Cryptocurrency</Label>
              <Select value={selectedCrypto} onValueChange={setSelectedCrypto}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose cryptocurrency" />
                </SelectTrigger>
                <SelectContent>
                  {cryptocurrencies.map((crypto) => (
                    <SelectItem key={crypto.symbol} value={crypto.symbol}>
                      <div className="flex items-center gap-2">
                        <span className={`text-lg ${crypto.color}`}>
                          {crypto.icon}
                        </span>
                        <span>{crypto.symbol} - {crypto.name}</span>
                        <span className="text-sm text-gray-500 ml-auto">
                          Balance: {crypto.balance.toFixed(6)}
                        </span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Amount */}
            <div className="space-y-2">
              <Label htmlFor="amount">Amount</Label>
              <div className="relative">
                <Input
                  id="amount"
                  type="number"
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="pr-20"
                />
                <div className="absolute right-3 top-1/2 transform -translate-y-1/2 flex items-center gap-1">
                  <span className={`text-sm font-medium ${getCryptoColor(selectedCrypto)}`}>
                    {selectedCrypto}
                  </span>
                </div>
              </div>
              {amount && (
                <p className="text-sm text-gray-500">
                  ≈ ${usdValue.toFixed(2)} USD
                </p>
              )}
            </div>

            {/* Recipient Address */}
            <div className="space-y-2">
              <Label htmlFor="address">Recipient Address</Label>
              <Input
                id="address"
                placeholder="Enter wallet address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
              <p className="text-xs text-gray-500">
                Make sure the address is correct. Transactions cannot be reversed.
              </p>
            </div>

            {/* Balance Info */}
            {selectedCryptoData && (
              <div className="p-4 bg-blue-50 rounded-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-blue-700">Available Balance</p>
                    <p className="text-lg font-semibold text-blue-900">
                      {selectedCryptoData.balance.toFixed(6)} {selectedCrypto}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setAmount(selectedCryptoData.balance.toString())}
                  >
                    Use Max
                  </Button>
                </div>
              </div>
            )}

            {/* Network Fee */}
            <div className="p-4 bg-gray-50 rounded-lg">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-700">Network Fee</span>
                <span className="text-sm text-gray-600">~0.0001 {selectedCrypto}</span>
              </div>
            </div>

            {/* Withdraw Button */}
            <Button
              onClick={handleWithdraw}
              disabled={!amount || !address || loading}
              className="w-full h-12 text-lg"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                  Processing...
                </>
              ) : (
                `Withdraw ${selectedCrypto}`
              )}
            </Button>

            {/* Warning */}
            <div className="flex items-start gap-2 p-3 bg-yellow-50 rounded-lg">
              <AlertCircle className="h-5 w-5 text-yellow-600 mt-0.5" />
              <div className="text-sm text-yellow-700">
                <p className="font-medium">Important:</p>
                <p>This is a demo interface. No actual withdrawals will be processed.</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* QR Code Section */}
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Your {selectedCrypto} Address</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-center space-y-4">
              <div className="w-48 h-48 mx-auto bg-gray-100 rounded-lg flex items-center justify-center">
                <span className="text-gray-400">QR Code</span>
              </div>
              <div className="p-3 bg-gray-50 rounded-lg">
                <p className="text-sm text-gray-600 break-all">
                  mock_{selectedCrypto.toLowerCase()}_address_1234567890abcdef
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => copyToClipboard(`mock_${selectedCrypto.toLowerCase()}_address_1234567890abcdef`)}
                  className="mt-2"
                >
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  {copied ? 'Copied!' : 'Copy Address'}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  );
};

export default WithdrawCrypto;





