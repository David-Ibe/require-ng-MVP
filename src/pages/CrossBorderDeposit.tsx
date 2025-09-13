import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowLeft, ArrowDownLeft, AlertCircle, CreditCard, Building2 } from 'lucide-react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { useScrollToTop } from '@/hooks';
import { useRealTimeRates } from '@/contexts/RealTimeRatesContext';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';

const CrossBorderDeposit = () => {
  useScrollToTop();
  const navigate = useNavigate();
  const { getRate } = useRealTimeRates();
  
  const [fromCountry, setFromCountry] = useState('US');
  const [toCountry, setToCountry] = useState('NG');
  const [amount, setAmount] = useState('');
  const [depositMethod, setDepositMethod] = useState('bank');
  const [loading, setLoading] = useState(false);

  const countries = [
    { code: 'US', name: 'United States', currency: 'USD', flag: '🇺🇸' },
    { code: 'NG', name: 'Nigeria', currency: 'NGN', flag: '🇳🇬' },
    { code: 'GB', name: 'United Kingdom', currency: 'GBP', flag: '🇬🇧' },
    { code: 'CA', name: 'Canada', currency: 'CAD', flag: '🇨🇦' },
    { code: 'AU', name: 'Australia', currency: 'AUD', flag: '🇦🇺' },
    { code: 'DE', name: 'Germany', currency: 'EUR', flag: '🇩🇪' },
    { code: 'FR', name: 'France', currency: 'EUR', flag: '🇫🇷' },
    { code: 'IN', name: 'India', currency: 'INR', flag: '🇮🇳' }
  ];

  const depositMethods = [
    { id: 'bank', name: 'Bank Transfer', icon: Building2, description: 'Direct bank transfer' },
    { id: 'card', name: 'Credit/Debit Card', icon: CreditCard, description: 'Instant deposit with card' },
    { id: 'wallet', name: 'Digital Wallet', icon: ArrowDownLeft, description: 'From your digital wallet' }
  ];

  const fromCountryData = countries.find(c => c.code === fromCountry);
  const toCountryData = countries.find(c => c.code === toCountry);
  
  const exchangeRate = getRate(fromCountryData?.currency || 'USD', toCountryData?.currency || 'NGN') || 1525.99;
  const convertedAmount = parseFloat(amount) * exchangeRate;
  const fee = parseFloat(amount) * 0.015; // 1.5% fee for deposits
  const totalAmount = parseFloat(amount) + fee;

  const handleDeposit = async () => {
    if (!amount) {
      toast.error('Please enter the deposit amount');
      return;
    }

    setLoading(true);
    try {
      // Mock deposit processing
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      toast.success(`Successfully deposited $${amount} from ${fromCountryData?.name} to ${toCountryData?.name}!`);
      
      // Reset form
      setAmount('');
    } catch (error) {
      toast.error('Deposit failed. Please try again.');
    } finally {
      setLoading(false);
    }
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
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Cross-Border Deposit</h1>
          <p className="text-gray-600">Deposit money from international sources</p>
        </div>

        {/* Deposit Form */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ArrowDownLeft className="h-5 w-5 text-green-600" />
              Deposit Details
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* From Country */}
            <div className="space-y-2">
              <Label htmlFor="fromCountry">From Country</Label>
              <Select value={fromCountry} onValueChange={setFromCountry}>
                <SelectTrigger>
                  <SelectValue placeholder="Select country" />
                </SelectTrigger>
                <SelectContent>
                  {countries.map((country) => (
                    <SelectItem key={country.code} value={country.code}>
                      <div className="flex items-center gap-2">
                        <span>{country.flag}</span>
                        <span>{country.name}</span>
                        <span className="text-sm text-gray-500">({country.currency})</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* To Country */}
            <div className="space-y-2">
              <Label htmlFor="toCountry">To Country</Label>
              <Select value={toCountry} onValueChange={setToCountry}>
                <SelectTrigger>
                  <SelectValue placeholder="Select country" />
                </SelectTrigger>
                <SelectContent>
                  {countries.map((country) => (
                    <SelectItem key={country.code} value={country.code}>
                      <div className="flex items-center gap-2">
                        <span>{country.flag}</span>
                        <span>{country.name}</span>
                        <span className="text-sm text-gray-500">({country.currency})</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Amount */}
            <div className="space-y-2">
              <Label htmlFor="amount">Amount ({fromCountryData?.currency})</Label>
              <Input
                id="amount"
                type="number"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>

            {/* Deposit Method */}
            <div className="space-y-2">
              <Label>Deposit Method</Label>
              <div className="grid grid-cols-1 gap-3">
                {depositMethods.map((method) => {
                  const IconComponent = method.icon;
                  return (
                    <div
                      key={method.id}
                      className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                        depositMethod === method.id ? 'border-blue-500 bg-blue-50' : 'hover:bg-gray-50'
                      }`}
                      onClick={() => setDepositMethod(method.id)}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-full ${
                          depositMethod === method.id ? 'bg-blue-100' : 'bg-gray-100'
                        }`}>
                          <IconComponent className={`h-5 w-5 ${
                            depositMethod === method.id ? 'text-blue-600' : 'text-gray-600'
                          }`} />
                        </div>
                        <div>
                          <h3 className="font-semibold text-gray-900">{method.name}</h3>
                          <p className="text-sm text-gray-500">{method.description}</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Exchange Rate & Fees */}
            {amount && (
              <div className="p-4 bg-green-50 rounded-lg space-y-2">
                <div className="flex items-center gap-2 text-sm text-green-700">
                  <ArrowDownLeft className="h-4 w-4" />
                  <span>Deposit Summary</span>
                </div>
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span>Exchange Rate:</span>
                    <span>1 {fromCountryData?.currency} = {exchangeRate.toFixed(2)} {toCountryData?.currency}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Deposit Amount:</span>
                    <span>{amount} {fromCountryData?.currency}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Processing Fee (1.5%):</span>
                    <span>{fee.toFixed(2)} {fromCountryData?.currency}</span>
                  </div>
                  <div className="flex justify-between font-semibold border-t pt-1">
                    <span>Total Cost:</span>
                    <span>{totalAmount.toFixed(2)} {fromCountryData?.currency}</span>
                  </div>
                  <div className="flex justify-between font-semibold text-green-600">
                    <span>You'll Receive:</span>
                    <span>{convertedAmount.toFixed(2)} {toCountryData?.currency}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Deposit Button */}
            <Button
              onClick={handleDeposit}
              disabled={!amount || loading}
              className="w-full h-12 text-lg"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                  Processing...
                </>
              ) : (
                `Deposit ${amount || '0.00'} ${fromCountryData?.currency}`
              )}
            </Button>

            {/* Warning */}
            <div className="flex items-start gap-2 p-3 bg-yellow-50 rounded-lg">
              <AlertCircle className="h-5 w-5 text-yellow-600 mt-0.5" />
              <div className="text-sm text-yellow-700">
                <p className="font-medium">Important:</p>
                <p>This is a demo interface. No actual deposits will be processed.</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Benefits */}
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Deposit Benefits</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-green-100 rounded-full">
                  <ArrowDownLeft className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">Fast Processing</h3>
                  <p className="text-sm text-gray-600">Deposits processed within 24 hours</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="p-2 bg-blue-100 rounded-full">
                  <Building2 className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">Secure Banking</h3>
                  <p className="text-sm text-gray-600">Bank-grade security for all transactions</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  );
};

export default CrossBorderDeposit;





