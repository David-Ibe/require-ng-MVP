import React, { useState, useEffect } from 'react';
import { Calculator, ArrowRight } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/Button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useRealTimeRates } from '@/contexts/RealTimeRatesContext';

const MoneyTransfer: React.FC = () => {
  const [sendAmount, setSendAmount] = useState<string>('15000');
  const [receiveAmount, setReceiveAmount] = useState<string>('19.50');
  const [sendCurrency, setSendCurrency] = useState<string>('NGN');
  const [receiveCurrency, setReceiveCurrency] = useState<string>('USD');

  // Use real-time rates context
  const { rates, loading, error, refreshRates } = useRealTimeRates();
  const exchangeRate = rates[sendCurrency]?.[receiveCurrency.toLowerCase()] || 1;

  // Calculate transfer fee (1.5% of send amount)
  const transferFee = parseFloat(sendAmount) * 0.015;

  // Update receive amount when send amount changes
  useEffect(() => {
    if (exchangeRate > 0) {
      const newReceiveAmount = (parseFloat(sendAmount) / exchangeRate).toFixed(2);
      setReceiveAmount(newReceiveAmount);
    }
  }, [sendAmount, exchangeRate]);

  // Update send amount when receive amount changes
  const handleReceiveAmountChange = (value: string) => {
    setReceiveAmount(value);
    if (exchangeRate > 0) {
      const newSendAmount = (parseFloat(value) * exchangeRate).toFixed(2);
      setSendAmount(newSendAmount);
    }
  };

  const handleContinue = () => {
    // Handle continue action
    console.log('Continuing with transfer:', {
      sendAmount,
      sendCurrency,
      receiveAmount,
      receiveCurrency,
      exchangeRate,
      transferFee
    });
  };

  return (
    <div className="max-w-md mx-auto p-6">
      <Card>
        <CardHeader className="pb-4">
          <div className="flex items-center gap-2">
            <Calculator className="h-5 w-5 text-green-600" />
            <CardTitle className="text-xl">Enter Amount</CardTitle>
          </div>
          <p className="text-sm text-gray-600">How much do you want to send?</p>
        </CardHeader>
        
        <CardContent className="space-y-6">
          {/* Send Amount */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">You send</label>
            <div className="flex items-center gap-2">
              <Input
                type="number"
                value={sendAmount}
                onChange={(e) => setSendAmount(e.target.value)}
                className="flex-1"
                placeholder="0.00"
              />
              <span className="text-sm font-medium text-gray-700 min-w-[3rem]">
                {sendCurrency}
              </span>
            </div>
          </div>

          {/* Receive Amount */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Recipient receives</label>
            <div className="flex items-center gap-2">
              <Input
                type="number"
                value={receiveAmount}
                onChange={(e) => handleReceiveAmountChange(e.target.value)}
                className="flex-1"
                placeholder="0.00"
              />
              <Select value={receiveCurrency} onValueChange={setReceiveCurrency}>
                <SelectTrigger className="w-20">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="USD">USD</SelectItem>
                  <SelectItem value="EUR">EUR</SelectItem>
                  <SelectItem value="GBP">GBP</SelectItem>
                  <SelectItem value="CAD">CAD</SelectItem>
                  <SelectItem value="AUD">AUD</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Transaction Details */}
          <div className="bg-green-50 p-4 rounded-lg space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Transfer fee:</span>
              <span className="font-medium">₦{transferFee.toFixed(2)}</span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="text-gray-600">Exchange rate:</span>
              <div className="flex items-center gap-2">
                <span className="font-medium">
                  1 {receiveCurrency} = ₦{exchangeRate.toFixed(2)}
                </span>
                                 <Button
                   variant="ghost"
                   size="sm"
                   onClick={refreshRates}
                   disabled={loading}
                   className="h-6 w-6 p-0 text-sm sm:text-base"
                 >
                  <svg
                    className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                    />
                  </svg>
                </Button>
              </div>
            </div>
            {error && (
              <div className="text-xs text-red-600 mt-2">
                {error}
              </div>
            )}
            {loading && (
              <div className="text-xs text-blue-600 mt-2">
                Updating exchange rate...
              </div>
            )}
          </div>

          {/* Continue Button */}
          <Button 
            onClick={handleContinue}
            className="w-full bg-green-600 hover:bg-green-700 text-white text-sm sm:text-base px-4 py-2 sm:px-6 sm:py-3"
          >
            Continue
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};

export default MoneyTransfer;
