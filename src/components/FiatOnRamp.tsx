import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import {
  CreditCard, Banknote, Smartphone, ArrowRight, RefreshCw,
  CheckCircle, AlertCircle, Info, Shield, Clock, Calculator,
  DollarSign, TrendingUp, X, ArrowLeft
} from 'lucide-react';
import { toast } from 'sonner';
import { paymentService, PaymentMethod, BankAccount } from '@/services/paymentService';
import { cryptoDeliveryService } from '@/services/cryptoDeliveryService';
import { cryptoPriceService } from '@/services/cryptoPriceService';
import { useAuth } from '@/contexts/AuthContext';
import CryptoSelectionModal from './CryptoSelectionModal';

interface FiatOnRampProps {
  onSuccess?: () => void;
  onCancel?: () => void;
}

const FiatOnRamp: React.FC<FiatOnRampProps> = ({ onSuccess, onCancel }) => {
  const { user } = useAuth();
  
  const [loading, setLoading] = useState(false);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [exchangeRates, setExchangeRates] = useState({ usdt_ngn: 1600, ngn_usdt: 1/1600 });
  const [minAmountNGN, setMinAmountNGN] = useState(1600); // $1 equivalent
  
  // Form states
  const [ngnAmount, setNgnAmount] = useState('');
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState('');
  const [recipientAddress, setRecipientAddress] = useState('');
  const [selectedNetwork, setSelectedNetwork] = useState('ethereum');
  const [userEmail, setUserEmail] = useState(user?.email || '');
  const [userPhone, setUserPhone] = useState('');
  const [step, setStep] = useState(1);
  const [showCryptoSelection, setShowCryptoSelection] = useState(true);
  const [selectedCrypto, setSelectedCrypto] = useState<any>(null);

  // Bank account states
  const [showAddBank, setShowAddBank] = useState(false);
  const [newAccountNumber, setNewAccountNumber] = useState('');
  const [newBankCode, setNewBankCode] = useState('');
  const [newAccountName, setNewAccountName] = useState('');

  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    try {
      setLoading(true);
      const [methods, accounts, rates, usdRate] = await Promise.all([
        paymentService.getPaymentMethods(),
        paymentService.getBankAccounts(),
        paymentService.getExchangeRates(),
        cryptoPriceService.getUSDToNGNRate()
      ]);
      
      setPaymentMethods(methods);
      setBankAccounts(accounts);
      setExchangeRates(rates);
      
      // Set minimum amount as $1 equivalent
      if (usdRate.success && usdRate.rate) {
        setMinAmountNGN(usdRate.rate);
      }
    } catch (error) {
      console.error('Error loading initial data:', error);
      toast.error('Failed to load payment data');
    } finally {
      setLoading(false);
    }
  };

  const calculateUSDTAmount = () => {
    const amount = parseFloat(ngnAmount) || 0;
    return amount * exchangeRates.ngn_usdt;
  };

  const getPaymentMethodIcon = (type: string) => {
    switch (type) {
      case 'card': return <CreditCard className="h-5 w-5" />;
      case 'bank_transfer': return <Banknote className="h-5 w-5" />;
      case 'mobile_money': return <Smartphone className="h-5 w-5" />;
      default: return <CreditCard className="h-5 w-5" />;
    }
  };

  const handleAddBankAccount = async () => {
    if (!newAccountNumber || !newBankCode || !newAccountName) {
      toast.error('Please fill in all bank account details');
      return;
    }

    try {
      setLoading(true);
      const newAccount = await paymentService.addBankAccount({
        accountNumber: newAccountNumber,
        accountName: newAccountName,
        bankCode: newBankCode,
        bankName: 'Nigerian Bank' // This would come from a bank list
      });

      if (newAccount) {
        setBankAccounts([...bankAccounts, newAccount]);
        setShowAddBank(false);
        setNewAccountNumber('');
        setNewBankCode('');
        setNewAccountName('');
        toast.success('Bank account added successfully');
      }
    } catch (error) {
      console.error('Error adding bank account:', error);
      toast.error('Failed to add bank account');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyAccount = async () => {
    if (!newAccountNumber || !newBankCode) {
      toast.error('Please enter account number and bank code');
      return;
    }

    try {
      setLoading(true);
      const verification = await paymentService.verifyBankAccount(newAccountNumber, newBankCode);
      
      if (verification) {
        setNewAccountName(verification.accountName);
        toast.success('Account verified successfully');
      } else {
        toast.error('Invalid account details');
      }
    } catch (error) {
      console.error('Error verifying account:', error);
      toast.error('Failed to verify account');
    } finally {
      setLoading(false);
    }
  };

           const handleSubmit = async () => {
      if (!ngnAmount || !selectedPaymentMethod || !userEmail || !recipientAddress) {
        toast.error('Please fill in all required fields');
        return;
      }

         try {
       setLoading(true);
       
       // Step 1: Process payment
       const paymentResponse = await paymentService.initiateFiatOnRamp({
         amount: parseFloat(ngnAmount),
         paymentMethod: selectedPaymentMethod,
         recipientAddress,
         recipientNetwork: selectedNetwork,
         userEmail,
         userPhone
       });

       if (!paymentResponse.success) {
         toast.error(paymentResponse.message || 'Failed to initiate payment');
         return;
       }

       // Step 2: Deliver crypto to buyer's wallet
       const cryptoAmount = parseFloat(ngnAmount) / selectedCrypto.price;
       const deliveryResponse = await cryptoDeliveryService.deliverCrypto({
         cryptoId: selectedCrypto.id,
         cryptoSymbol: selectedCrypto.symbol,
         amount: cryptoAmount,
         recipientAddress,
         userEmail,
         userPhone,
         paymentReference: paymentResponse.reference || 'PAY-' + Date.now()
       });

       if (deliveryResponse.success) {
         toast.success(`Payment successful! ${deliveryResponse.message}`);
         toast.info(`Transaction Hash: ${deliveryResponse.transactionHash}`);
         onSuccess?.();
       } else {
         toast.error(deliveryResponse.message);
       }
     } catch (error) {
       console.error('Error processing purchase:', error);
       toast.error('Failed to process purchase');
     } finally {
       setLoading(false);
     }
  };

  const usdtAmount = calculateUSDTAmount();

  // Function to format crypto amounts with appropriate decimal places
  const formatCryptoAmount = (amount: number, symbol: string) => {
    if (amount === 0) return `0 ${symbol}`;
    
    // For very small amounts, show more decimal places
    if (amount < 0.000001) {
      return `${amount.toFixed(12)} ${symbol}`;
    } else if (amount < 0.00001) {
      return `${amount.toFixed(10)} ${symbol}`;
    } else if (amount < 0.0001) {
      return `${amount.toFixed(8)} ${symbol}`;
    } else if (amount < 0.001) {
      return `${amount.toFixed(6)} ${symbol}`;
    } else if (amount < 0.01) {
      return `${amount.toFixed(5)} ${symbol}`;
    } else if (amount < 0.1) {
      return `${amount.toFixed(4)} ${symbol}`;
    } else if (amount < 1) {
      return `${amount.toFixed(3)} ${symbol}`;
    } else {
      return `${amount.toFixed(2)} ${symbol}`;
    }
  };

  const handleCryptoSelect = (crypto: any) => {
    setSelectedCrypto(crypto);
    setShowCryptoSelection(false);
  };

  const handleCryptoCancel = () => {
    onCancel();
  };

  const handleBack = () => {
    if (step > 1) {
      setStep(step - 1);
    } else {
      // If we're on step 1, go back to crypto selection
      setShowCryptoSelection(true);
    }
  };

  // Show crypto selection modal first
  if (showCryptoSelection) {
    return (
      <CryptoSelectionModal
        onSelect={handleCryptoSelect}
        onCancel={handleCryptoCancel}
      />
    );
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={onCancel}>
      <div className="bg-white rounded-lg shadow-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
                 <div className="bg-gradient-to-r from-brand-blue to-brand-blue-dark text-white p-6 rounded-t-lg">
           <div className="flex items-center justify-between mb-4">
             <div className="flex items-center gap-3">
               <button
                 onClick={handleBack}
                 className="p-2 text-white/80 hover:text-white transition-colors mr-2"
               >
                 <ArrowLeft className="h-5 w-5" />
               </button>
               <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                 <TrendingUp className="h-5 w-5 text-white" />
               </div>
               <div>
                 <h2 className="text-xl font-bold">Buy {selectedCrypto?.symbol || 'USDT'} with NGN</h2>
               </div>
             </div>
             <button
               onClick={onCancel}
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
                     {selectedCrypto && (
                       <div className="mb-3 p-3 bg-gray-50 rounded-lg border border-gray-200">
                         <div className="flex items-center gap-3">
                           <div className={`w-8 h-8 ${selectedCrypto.color} rounded-lg flex items-center justify-center text-white font-bold text-sm`}>
                             {selectedCrypto.logo}
                           </div>
                           <div>
                             <div className="font-semibold text-gray-900">{selectedCrypto.name}</div>
                             <div className="text-sm text-gray-500">Current Price: {new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' }).format(selectedCrypto.price)}</div>
                           </div>
                         </div>
                       </div>
                     )}
                                         <div className="relative">
                       <Input
                         type="text"
                         value={ngnAmount ? new Intl.NumberFormat('en-NG').format(parseFloat(ngnAmount)) : ''}
                         onChange={(e) => {
                           // Remove commas and non-numeric characters
                           const numericValue = e.target.value.replace(/[^\d.]/g, '');
                           setNgnAmount(numericValue);
                         }}
                         placeholder="0"
                         className="h-12 border-gray-200 focus:border-brand-blue pr-12"
                       />
                       <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 font-medium">
                         ₦
                       </div>
                     </div>
                  </div>
                  
                                     {/* Crypto Conversion Display */}
                   {ngnAmount && parseFloat(ngnAmount) > 0 && selectedCrypto && (
                     <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                       <div className="flex items-center justify-between">
                         <span className="text-sm text-gray-600">You'll receive:</span>
                         <div className="text-right">
                           <div className="text-xl font-bold text-brand-blue">
                             {formatCryptoAmount(parseFloat(ngnAmount) / selectedCrypto.price, selectedCrypto.symbol)}
                           </div>
                           <div className="text-xs text-gray-500">
                             Rate: {new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' }).format(selectedCrypto.price)} per {selectedCrypto.symbol}
                           </div>
                         </div>
                       </div>
                     </div>
                   )}

                                     <Button
                     onClick={() => setStep(2)}
                     disabled={!ngnAmount || parseFloat(ngnAmount) <= 0 || parseFloat(ngnAmount) < minAmountNGN}
                     className="w-full h-12 text-lg bg-brand-blue hover:bg-brand-blue/90 text-white font-semibold rounded-xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300"
                   >
                     Continue to Payment <ArrowRight className="ml-2 h-5 w-5" />
                   </Button>
                   {ngnAmount && parseFloat(ngnAmount) > 0 && parseFloat(ngnAmount) < minAmountNGN && (
                     <p className="text-sm text-red-600 text-center">
                       Minimum purchase amount is ₦{minAmountNGN.toLocaleString()} (approximately $1)
                     </p>
                   )}
                </CardContent>
              </Card>
            </div>
          )}

          {/* Step 2: Payment Method */}
          {step === 2 && (
            <div className="space-y-6">
              <Card className="bg-white shadow-sm border border-gray-200">
                <CardHeader className="pb-4">
                                     <CardTitle className="flex items-center gap-2 text-lg">
                     <CreditCard className="h-5 w-5 text-brand-blue" />
                     Payment
                   </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                                     <div>
                     <Label className="text-sm font-medium text-gray-700 mb-2 block">Payment Method</Label>
                     <Select value={selectedPaymentMethod} onValueChange={setSelectedPaymentMethod}>
                       <SelectTrigger className="h-12 border-gray-200 focus:border-brand-blue">
                         <SelectValue placeholder="Select payment method" />
                       </SelectTrigger>
                       <SelectContent>
                         {paymentMethods.map((method) => (
                           <SelectItem key={method.id} value={method.id}>
                             <div className="flex items-center gap-3">
                               {getPaymentMethodIcon(method.type)}
                               <div>
                                 <div className="font-medium">{method.name}</div>
                                 <div className="text-xs text-gray-500">
                                   Fee: ₦{method.fee} • {method.processingTime}
                                 </div>
                               </div>
                             </div>
                           </SelectItem>
                         ))}
                       </SelectContent>
                     </Select>
                   </div>

                   <div>
                     <Label className="text-sm font-medium text-gray-700 mb-2 block">
                       {selectedCrypto?.symbol || 'Crypto'} Wallet Address
                     </Label>
                     <Input
                       value={recipientAddress}
                       onChange={(e) => setRecipientAddress(e.target.value)}
                       placeholder={`Enter your ${selectedCrypto?.symbol || 'crypto'} wallet address`}
                       className="h-12 border-gray-200 focus:border-brand-blue"
                     />
                     <p className="text-xs text-gray-500 mt-1">
                       We'll send your {selectedCrypto?.symbol || 'crypto'} to this address after payment confirmation
                     </p>
                   </div>

                  

                  {/* User Details */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label className="text-sm font-medium text-gray-700 mb-2 block">Email Address</Label>
                      <Input
                        type="email"
                        value={userEmail}
                        onChange={(e) => setUserEmail(e.target.value)}
                        placeholder="your@email.com"
                        className="h-12 border-gray-200 focus:border-brand-blue"
                      />
                    </div>
                    <div>
                      <Label className="text-sm font-medium text-gray-700 mb-2 block">Phone Number (Optional)</Label>
                      <Input
                        type="tel"
                        value={userPhone}
                        onChange={(e) => setUserPhone(e.target.value)}
                        placeholder="+234..."
                        className="h-12 border-gray-200 focus:border-brand-blue"
                      />
                    </div>
                  </div>

                  <div className="flex space-x-4">
                    <Button
                      variant="outline"
                      onClick={() => setStep(1)}
                      className="flex-1 h-12 text-lg border-2 border-brand-blue text-brand-blue hover:bg-brand-blue hover:text-white transition-all duration-300"
                    >
                      Back
                    </Button>
                                         <Button
                       onClick={() => setStep(3)}
                       disabled={!selectedPaymentMethod || !userEmail || !recipientAddress}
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
                        <span className="font-medium">₦{parseFloat(ngnAmount).toLocaleString()}</span>
                      </div>
                                             <div className="flex justify-between">
                         <span className="text-gray-600">You'll receive:</span>
                         <span className="font-medium text-brand-blue">
                           {selectedCrypto ? formatCryptoAmount(parseFloat(ngnAmount) / selectedCrypto.price, selectedCrypto.symbol) : `${usdtAmount.toFixed(2)} USDT`}
                         </span>
                       </div>
                      
                                             <div className="flex justify-between">
                         <span className="text-gray-600">Payment method:</span>
                         <span className="font-medium">
                           {paymentMethods.find(m => m.id === selectedPaymentMethod)?.name}
                         </span>
                       </div>
                       <div className="flex justify-between">
                         <span className="text-gray-600">Delivery address:</span>
                         <span className="font-medium text-xs font-mono">
                           {recipientAddress.slice(0, 8)}...{recipientAddress.slice(-8)}
                         </span>
                       </div>
                    </div>
                  </div>

                  <div className="flex space-x-4">
                    <Button
                      variant="outline"
                      onClick={() => setStep(2)}
                      className="flex-1 h-12 text-lg border-2 border-brand-blue text-brand-blue hover:bg-brand-blue hover:text-white transition-all duration-300"
                    >
                      Back
                    </Button>
                    <Button
                      onClick={handleSubmit}
                      disabled={loading}
                      className="flex-1 h-12 text-lg bg-gradient-to-r from-brand-blue to-brand-blue/90 hover:from-brand-blue/90 hover:to-brand-blue text-white font-bold rounded-xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
                    >
                      {loading ? (
                        <>
                          <RefreshCw className="animate-spin h-5 w-5 mr-2" />
                          Processing...
                        </>
                      ) : (
                        <>
                          Confirm Purchase <ArrowRight className="ml-2 h-5 w-5" />
                        </>
                      )}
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

export default FiatOnRamp;
