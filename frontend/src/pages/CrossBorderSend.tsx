import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowLeft, Globe, AlertCircle, Calculator } from 'lucide-react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { useScrollToTop } from '@/hooks';
import { useRealTimeRates } from '@/contexts/RealTimeRatesContext';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';

const CrossBorderSend = () => {
  useScrollToTop();
  const navigate = useNavigate();
  const { getRate } = useRealTimeRates();
  
  const [fromCountry, setFromCountry] = useState('US');
  const [toCountry, setToCountry] = useState('NG');
  const [amount, setAmount] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [recipientEmail, setRecipientEmail] = useState('');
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

  const fromCountryData = countries.find(c => c.code === fromCountry);
  const toCountryData = countries.find(c => c.code === toCountry);
  
  const exchangeRate = getRate(fromCountryData?.currency || 'USD', toCountryData?.currency || 'NGN') || 1525.99;
  const convertedAmount = parseFloat(amount) * exchangeRate;
  const fee = parseFloat(amount) * 0.025; // 2.5% fee
  const totalAmount = parseFloat(amount) + fee;

  const handleSend = async () => {
    if (!amount || !recipientName || !recipientEmail) {
      toast.error('Please fill in all required fields');
      return;
    }

    setLoading(true);
    try {
      // Mock cross-border transfer
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      toast.success(`Successfully sent $${amount} from ${fromCountryData?.name} to ${toCountryData?.name}!`);
      
      // Reset form
      setAmount('');
      setRecipientName('');
      setRecipientEmail('');
    } catch (error) {
      toast.error('Transfer failed. Please try again.');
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
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Cross-Border Transfer</h1>
          <p className="text-gray-600">Send money internationally with competitive rates</p>
        </div>

        {/* Transfer Form */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Globe className="h-5 w-5 text-blue-600" />
              Transfer Details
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

            {/* Recipient Details */}
            <div className="space-y-4">
              <h3 className="font-semibold text-gray-900">Recipient Details</h3>
              
              <div className="space-y-2">
                <Label htmlFor="recipientName">Full Name *</Label>
                <Input
                  id="recipientName"
                  placeholder="Enter recipient's full name"
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="recipientEmail">Email Address *</Label>
                <Input
                  id="recipientEmail"
                  type="email"
                  placeholder="Enter recipient's email"
                  value={recipientEmail}
                  onChange={(e) => setRecipientEmail(e.target.value)}
                />
              </div>
            </div>

            {/* Exchange Rate & Fees */}
            {amount && (
              <div className="p-4 bg-blue-50 rounded-lg space-y-2">
                <div className="flex items-center gap-2 text-sm text-blue-700">
                  <Calculator className="h-4 w-4" />
                  <span>Transfer Summary</span>
                </div>
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span>Exchange Rate:</span>
                    <span>1 {fromCountryData?.currency} = {exchangeRate.toFixed(2)} {toCountryData?.currency}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Amount to Send:</span>
                    <span>{amount} {fromCountryData?.currency}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Transfer Fee (2.5%):</span>
                    <span>{fee.toFixed(2)} {fromCountryData?.currency}</span>
                  </div>
                  <div className="flex justify-between font-semibold border-t pt-1">
                    <span>Total Amount:</span>
                    <span>{totalAmount.toFixed(2)} {fromCountryData?.currency}</span>
                  </div>
                  <div className="flex justify-between font-semibold text-green-600">
                    <span>Recipient Receives:</span>
                    <span>{convertedAmount.toFixed(2)} {toCountryData?.currency}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Send Button */}
            <Button
              onClick={handleSend}
              disabled={!amount || !recipientName || !recipientEmail || loading}
              className="w-full h-12 text-lg"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                  Processing...
                </>
              ) : (
                `Send ${amount || '0.00'} ${fromCountryData?.currency}`
              )}
            </Button>

            {/* Warning */}
            <div className="flex items-start gap-2 p-3 bg-yellow-50 rounded-lg">
              <AlertCircle className="h-5 w-5 text-yellow-600 mt-0.5" />
              <div className="text-sm text-yellow-700">
                <p className="font-medium">Important:</p>
                <p>This is a demo interface. No actual transfers will be processed.</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Features */}
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Why Choose Our Cross-Border Service?</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-green-100 rounded-full">
                  <Globe className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">Global Coverage</h3>
                  <p className="text-sm text-gray-600">Send to 50+ countries worldwide</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="p-2 bg-blue-100 rounded-full">
                  <Calculator className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">Competitive Rates</h3>
                  <p className="text-sm text-gray-600">Low fees starting from 2.5%</p>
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

export default CrossBorderSend;





