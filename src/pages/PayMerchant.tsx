import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ArrowLeft, CreditCard, QrCode, AlertCircle } from 'lucide-react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { useScrollToTop } from '@/hooks';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';

const PayMerchant = () => {
  useScrollToTop();
  const navigate = useNavigate();
  
  const [merchantCode, setMerchantCode] = useState('');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);

  const handlePayment = async () => {
    if (!merchantCode || !amount) {
      toast.error('Please fill in all required fields');
      return;
    }

    setLoading(true);
    try {
      // Mock payment processing
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      toast.success(`Payment of $${amount} to merchant ${merchantCode} successful!`);
      
      // Reset form
      setMerchantCode('');
      setAmount('');
      setDescription('');
    } catch (error) {
      toast.error('Payment failed. Please try again.');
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
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Pay Merchant</h1>
          <p className="text-gray-600">Make payments to registered merchants</p>
        </div>

        {/* Payment Form */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="h-5 w-5 text-blue-600" />
              Merchant Payment
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Merchant Code */}
            <div className="space-y-2">
              <Label htmlFor="merchantCode">Merchant Code *</Label>
              <Input
                id="merchantCode"
                placeholder="Enter merchant code or scan QR code"
                value={merchantCode}
                onChange={(e) => setMerchantCode(e.target.value)}
              />
              <Button variant="outline" size="sm" className="flex items-center gap-2">
                <QrCode className="h-4 w-4" />
                Scan QR Code
              </Button>
            </div>

            {/* Amount */}
            <div className="space-y-2">
              <Label htmlFor="amount">Amount (USD) *</Label>
              <Input
                id="amount"
                type="number"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>

            {/* Description */}
            <div className="space-y-2">
              <Label htmlFor="description">Description (Optional)</Label>
              <Input
                id="description"
                placeholder="Payment description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            {/* Payment Button */}
            <Button
              onClick={handlePayment}
              disabled={!merchantCode || !amount || loading}
              className="w-full h-12 text-lg"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                  Processing...
                </>
              ) : (
                `Pay $${amount || '0.00'}`
              )}
            </Button>

            {/* Warning */}
            <div className="flex items-start gap-2 p-3 bg-yellow-50 rounded-lg">
              <AlertCircle className="h-5 w-5 text-yellow-600 mt-0.5" />
              <div className="text-sm text-yellow-700">
                <p className="font-medium">Important:</p>
                <p>This is a demo interface. No actual payments will be processed.</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Popular Merchants */}
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Popular Merchants</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                { name: 'Coffee Shop', code: 'COFFEE001', category: 'Food & Beverage' },
                { name: 'Tech Store', code: 'TECH002', category: 'Electronics' },
                { name: 'Bookstore', code: 'BOOK003', category: 'Education' },
                { name: 'Restaurant', code: 'REST004', category: 'Food & Beverage' }
              ].map((merchant) => (
                <div
                  key={merchant.code}
                  className="p-4 border rounded-lg hover:bg-gray-50 cursor-pointer"
                  onClick={() => setMerchantCode(merchant.code)}
                >
                  <h3 className="font-semibold text-gray-900">{merchant.name}</h3>
                  <p className="text-sm text-gray-500">{merchant.category}</p>
                  <p className="text-xs text-blue-600 mt-1">{merchant.code}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  );
};

export default PayMerchant;





