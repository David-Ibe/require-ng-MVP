import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowRight, Calculator, User, CheckCircle, CreditCard, Shield, Clock, ArrowLeft, X, TrendingUp } from "lucide-react";
import { useRealTimeRates } from "@/contexts/RealTimeRatesContext";
import { cryptoPriceService } from "@/services/cryptoPriceService";

const SendMoneyFlow = () => {
  const [step, setStep] = useState(1);
  const [amount, setAmount] = useState("");
  const [recipientCurrency, setRecipientCurrency] = useState("USD");
  const [recipientName, setRecipientName] = useState("");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [recipientPhone, setRecipientPhone] = useState("");
  const [recipientAddress, setRecipientAddress] = useState("");
  const [showModal, setShowModal] = useState(true);
  const [minAmountNGN, setMinAmountNGN] = useState(1600); // $1 equivalent
  const { rates } = useRealTimeRates();

  const nextStep = () => setStep(step + 1);
  const prevStep = () => setStep(step - 1);

  const transferFee = amount ? parseFloat(amount) * 0.015 : 0;
  const exchangeRate = rates['NGN']?.[recipientCurrency.toLowerCase()] || 1;
  const recipientAmount = amount ? parseFloat(amount) * exchangeRate : 0;

  // Load minimum amount on component mount
  React.useEffect(() => {
    const loadMinAmount = async () => {
      try {
        const usdRate = await cryptoPriceService.getUSDToNGNRate();
        if (usdRate.success && usdRate.rate) {
          setMinAmountNGN(usdRate.rate);
        }
      } catch (error) {
        console.error('Error loading minimum amount:', error);
      }
    };
    loadMinAmount();
  }, []);

  const handleBack = () => {
    if (step > 1) {
      setStep(step - 1);
    } else {
      setShowModal(false);
    }
  };

  const handleCancel = () => {
    setShowModal(false);
  };

  if (!showModal) {
    return null;
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={handleCancel}>
      <div className="bg-white rounded-lg shadow-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="bg-gradient-to-r from-brand-blue to-brand-blue-dark text-white p-6 rounded-t-lg">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <button
                onClick={handleBack}
                className="p-2 text-white/80 hover:text-white transition-colors mr-2 hover:bg-white/10 rounded-lg"
                title="Go back"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
              <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                <TrendingUp className="h-5 w-5 text-white" />
              </div>
              <div>
                <h2 className="text-xl font-bold">Send Money Worldwide</h2>
              </div>
            </div>
            <button
              onClick={handleCancel}
              className="p-2 text-white/80 hover:text-white transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6">
          {/* Step 1: Amount */}
          {step === 1 && (
            <div className="space-y-6">
              <Card className="bg-white shadow-sm border border-gray-200">
                <CardHeader className="pb-4">
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Calculator className="h-5 w-5 text-brand-blue" />
                    Amount
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label className="text-sm font-medium text-gray-700 mb-2 block">Amount in NGN</Label>
                    <div className="relative">
                      <Input
                        type="text"
                        value={amount ? new Intl.NumberFormat('en-NG').format(parseFloat(amount)) : ''}
                        onChange={(e) => {
                          const numericValue = e.target.value.replace(/[^\d.]/g, '');
                          setAmount(numericValue);
                        }}
                        placeholder="0"
                        className="h-12 border-gray-200 focus:border-brand-blue pr-12"
                      />
                      <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 font-medium">
                        ₦
                      </div>
                    </div>
                  </div>

                  <div>
                    <Label className="text-sm font-medium text-gray-700 mb-2 block">Recipient Currency</Label>
                    <Select value={recipientCurrency} onValueChange={setRecipientCurrency}>
                      <SelectTrigger className="h-12 border-gray-200 focus:border-brand-blue">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="USD">US Dollar (USD)</SelectItem>
                        <SelectItem value="EUR">Euro (EUR)</SelectItem>
                        <SelectItem value="GBP">British Pound (GBP)</SelectItem>
                        <SelectItem value="CAD">Canadian Dollar (CAD)</SelectItem>
                        <SelectItem value="AUD">Australian Dollar (AUD)</SelectItem>
                        <SelectItem value="JPY">Japanese Yen (JPY)</SelectItem>
                        <SelectItem value="CHF">Swiss Franc (CHF)</SelectItem>
                        <SelectItem value="CNY">Chinese Yuan (CNY)</SelectItem>
                        <SelectItem value="INR">Indian Rupee (INR)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Conversion Display */}
                  {amount && parseFloat(amount) > 0 && (
                    <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">Recipient will receive:</span>
                        <div className="text-right">
                          <div className="text-xl font-bold text-brand-blue">
                            {getCurrencySymbol(recipientCurrency)}{recipientAmount.toLocaleString()}
                          </div>
                          <div className="text-xs text-gray-500">
                            Rate: {getCurrencySymbol(recipientCurrency)}{exchangeRate.toFixed(4)} per ₦1
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                                     <Button
                     onClick={nextStep}
                     disabled={!amount || parseFloat(amount) <= 0 || parseFloat(amount) < minAmountNGN}
                     className="w-full h-12 text-lg bg-brand-blue hover:bg-brand-blue/90 text-white font-semibold rounded-xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300"
                   >
                     Continue to Recipient <ArrowRight className="ml-2 h-5 w-5" />
                   </Button>
                   {amount && parseFloat(amount) > 0 && parseFloat(amount) < minAmountNGN && (
                     <p className="text-sm text-red-600 text-center">
                       Minimum transfer amount is ₦{minAmountNGN.toLocaleString()} (approximately $1)
                     </p>
                   )}
                </CardContent>
              </Card>
            </div>
          )}

          {/* Step 2: Recipient */}
          {step === 2 && (
            <div className="space-y-6">
              <Card className="bg-white shadow-sm border border-gray-200">
                <CardHeader className="pb-4">
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <User className="h-5 w-5 text-brand-blue" />
                    Recipient
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label className="text-sm font-medium text-gray-700 mb-2 block">Full Name</Label>
                    <Input
                      value={recipientName}
                      onChange={(e) => setRecipientName(e.target.value)}
                      placeholder="John Doe"
                      className="h-12 border-gray-200 focus:border-brand-blue"
                    />
                  </div>

                  <div>
                    <Label className="text-sm font-medium text-gray-700 mb-2 block">Email Address</Label>
                    <Input
                      type="email"
                      value={recipientEmail}
                      onChange={(e) => setRecipientEmail(e.target.value)}
                      placeholder="john@example.com"
                      className="h-12 border-gray-200 focus:border-brand-blue"
                    />
                  </div>

                  <div>
                    <Label className="text-sm font-medium text-gray-700 mb-2 block">Phone Number</Label>
                    <Input
                      value={recipientPhone}
                      onChange={(e) => setRecipientPhone(e.target.value)}
                      placeholder="+1234567890"
                      className="h-12 border-gray-200 focus:border-brand-blue"
                    />
                  </div>

                  <div>
                    <Label className="text-sm font-medium text-gray-700 mb-2 block">Address</Label>
                    <Input
                      value={recipientAddress}
                      onChange={(e) => setRecipientAddress(e.target.value)}
                      placeholder="123 Main St, City, Country"
                      className="h-12 border-gray-200 focus:border-brand-blue"
                    />
                  </div>

                  <div className="flex space-x-4">
                    <Button
                      variant="outline"
                      onClick={prevStep}
                      className="flex-1 h-12 text-lg border-2 border-brand-blue text-brand-blue hover:bg-brand-blue hover:text-white transition-all duration-300"
                    >
                      Back
                    </Button>
                    <Button
                      onClick={nextStep}
                      disabled={!recipientName || !recipientEmail}
                      className="flex-1 h-12 text-lg bg-brand-blue hover:bg-brand-blue/90 text-white font-semibold rounded-xl disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Continue to Review <ArrowRight className="ml-2 h-5 w-5" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Step 3: Confirmation */}
          {step === 3 && (
            <div className="space-y-6">
              <Card className="bg-white shadow-sm border border-gray-200">
                <CardHeader className="pb-4">
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <CheckCircle className="h-5 w-5 text-brand-blue" />
                    Confirm
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="bg-gray-50 rounded-lg p-4 space-y-3">
                    <h3 className="text-lg font-semibold text-gray-900">Summary</h3>
                    
                    <div className="space-y-2">
                                             <div className="flex justify-between">
                         <span className="text-gray-600">Amount:</span>
                         <span className="font-medium">₦{parseFloat(amount).toLocaleString()}</span>
                       </div>
                       <div className="flex justify-between">
                         <span className="text-gray-600">Recipient will receive:</span>
                         <span className="font-medium text-brand-blue">
                           {getCurrencySymbol(recipientCurrency)}{recipientAmount.toLocaleString()}
                         </span>
                       </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Transfer fee:</span>
                        <span className="font-medium">₦{transferFee.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Recipient:</span>
                        <span className="font-medium">{recipientName}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Email:</span>
                        <span className="font-medium">{recipientEmail}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex space-x-4">
                    <Button
                      variant="outline"
                      onClick={prevStep}
                      className="flex-1 h-12 text-lg border-2 border-brand-blue text-brand-blue hover:bg-brand-blue hover:text-white transition-all duration-300"
                    >
                      Back
                    </Button>
                    <Button
                      onClick={() => {
                        // Handle send money logic here
                        console.log('Sending money...');
                      }}
                      className="flex-1 h-12 text-lg bg-gradient-to-r from-brand-blue to-brand-blue/90 hover:from-brand-blue/90 hover:to-brand-blue text-white font-bold rounded-xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300"
                    >
                      Send Money <ArrowRight className="ml-2 h-5 w-5" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Helper function to get currency symbols
const getCurrencySymbol = (code: string) => {
  const symbols: { [key: string]: string } = {
    'USD': '$',
    'EUR': '€',
    'GBP': '£',
    'CAD': 'C$',
    'AUD': 'A$',
    'JPY': '¥',
    'CHF': 'CHF',
    'CNY': '¥',
    'INR': '₹',
    'NGN': '₦'
  };
  return symbols[code] || code;
};

export default SendMoneyFlow;