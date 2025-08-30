import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import {
  Banknote, ArrowLeft, RefreshCw, CheckCircle, AlertCircle, 
  Info, Shield, Clock, Plus, CreditCard, Calculator, ArrowRight,
  DollarSign, TrendingDown, X
} from 'lucide-react';
import CryptoSellSelectionModal from './CryptoSellSelectionModal';
import { toast } from 'sonner';
import { paymentService, BankAccount } from '@/services/paymentService';
import { cryptoPriceService } from '@/services/cryptoPriceService';
import { useAuth } from '@/contexts/AuthContext';

interface FiatOffRampProps {
  onSuccess?: () => void;
  onCancel?: () => void;
}

const FiatOffRamp: React.FC<FiatOffRampProps> = ({ onSuccess, onCancel }) => {
  const { user } = useAuth();
  
  const [loading, setLoading] = useState(false);
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [exchangeRates, setExchangeRates] = useState({ usdt_ngn: 1600, ngn_usdt: 1/1600 });
  const [minAmountNGN, setMinAmountNGN] = useState(1600); // $1 equivalent
  
  // Form states
  const [usdtAmount, setUsdtAmount] = useState('');
  const [selectedNetwork, setSelectedNetwork] = useState('ethereum');
  const [selectedBankAccount, setSelectedBankAccount] = useState('');
  const [userEmail, setUserEmail] = useState(user?.email || '');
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
      const [accounts, rates, usdRate] = await Promise.all([
        paymentService.getBankAccounts(),
        paymentService.getExchangeRates(),
        cryptoPriceService.getUSDToNGNRate()
      ]);
      
      setBankAccounts(accounts);
      setExchangeRates(rates);
      
      // Set minimum amount as $1 equivalent
      if (usdRate.success && usdRate.rate) {
        setMinAmountNGN(usdRate.rate);
      }
    } catch (error) {
      console.error('Error loading initial data:', error);
      toast.error('Failed to load bank account data');
    } finally {
      setLoading(false);
    }
  };

  const calculateNgnAmount = () => {
    const amount = parseFloat(usdtAmount) || 0;
    return amount * exchangeRates.usdt_ngn;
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
    if (!usdtAmount || !selectedBankAccount || !userEmail) {
      toast.error('Please fill in all required fields');
      return;
    }

    try {
      setLoading(true);
      const response = await paymentService.initiateFiatOffRamp({
        usdtAmount: parseFloat(usdtAmount),
        usdtNetwork: selectedNetwork,
        bankAccountId: selectedBankAccount,
        userEmail
      });

      if (response.success) {
        toast.success('Withdrawal initiated successfully!');
        onSuccess?.();
      } else {
        toast.error(response.message || 'Failed to initiate withdrawal');
      }
    } catch (error) {
      console.error('Error initiating withdrawal:', error);
      toast.error('Failed to initiate withdrawal');
    } finally {
      setLoading(false);
    }
  };

  const ngnAmount = calculateNgnAmount();
  const selectedAccount = bankAccounts.find(acc => acc.id === selectedBankAccount);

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
      <CryptoSellSelectionModal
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
                className="p-2 text-white/80 hover:text-white transition-colors mr-2 hover:bg-white/10 rounded-lg"
                title="Go back"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
              <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                <TrendingDown className="h-5 w-5 text-white" />
              </div>
              <div>
                <h2 className="text-xl font-bold">Sell {selectedCrypto?.symbol || 'USDT'} for NGN</h2>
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
                    <Label className="text-sm font-medium text-gray-700 mb-2 block">{selectedCrypto?.symbol || 'USDT'} Amount</Label>
                    {selectedCrypto && (
                      <div className="mb-3 p-3 bg-gray-50 rounded-lg border border-gray-200">
                        <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 ${selectedCrypto.color} rounded-lg flex items-center justify-center text-white font-bold text-sm`}>
                            {selectedCrypto.logo}
                          </div>
                          <div>
                            <div className="font-semibold text-gray-900">{selectedCrypto.name}</div>
                            <div className="text-sm text-gray-500">Current Price: {new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' }).format(selectedCrypto.current_price)}</div>
                          </div>
                        </div>
                      </div>
                    )}
                    <Input
                      type="text"
                      value={usdtAmount ? new Intl.NumberFormat('en-NG').format(parseFloat(usdtAmount)) : ''}
                      onChange={(e) => {
                        // Remove commas and non-numeric characters
                        const numericValue = e.target.value.replace(/[^\d.]/g, '');
                        setUsdtAmount(numericValue);
                      }}
                      placeholder="0"
                      className="h-12 border-gray-200 focus:border-brand-blue"
                    />
                  </div>
                  
                                     {/* NGN Conversion Display */}
                   {usdtAmount && parseFloat(usdtAmount) > 0 && selectedCrypto && (
                     <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                       <div className="flex items-center justify-between">
                         <span className="text-sm text-gray-600">You'll receive:</span>
                         <div className="text-right">
                           <div className="text-xl font-bold text-brand-blue">
                             ₦{(parseFloat(usdtAmount) * selectedCrypto.current_price).toLocaleString()}
                           </div>
                           <div className="text-xs text-gray-500">
                             Rate: {new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' }).format(selectedCrypto.current_price)} per {selectedCrypto.symbol}
                           </div>
                         </div>
                       </div>
                     </div>
                   )}

                                     <Button
                     onClick={() => setStep(2)}
                     disabled={!usdtAmount || parseFloat(usdtAmount) <= 0 || (selectedCrypto && (parseFloat(usdtAmount) * selectedCrypto.current_price) < minAmountNGN)}
                     className="w-full h-12 text-lg bg-brand-blue hover:bg-brand-blue/90 text-white font-semibold rounded-xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300"
                   >
                     Continue to Bank <ArrowRight className="ml-2 h-5 w-5" />
                   </Button>
                   {usdtAmount && parseFloat(usdtAmount) > 0 && selectedCrypto && (parseFloat(usdtAmount) * selectedCrypto.current_price) < minAmountNGN && (
                     <p className="text-sm text-red-600 text-center">
                       Minimum withdrawal amount is ₦{minAmountNGN.toLocaleString()} (approximately $1)
                     </p>
                   )}
                </CardContent>
              </Card>
            </div>
          )}

          {/* Step 2: Bank Account */}
          {step === 2 && (
            <div className="space-y-6">
              <Card className="bg-white shadow-sm border border-gray-200">
                <CardHeader className="pb-4">
                                     <CardTitle className="flex items-center gap-2 text-lg">
                     <CreditCard className="h-5 w-5 text-brand-blue" />
                     Bank
                   </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label className="text-sm font-medium text-gray-700 mb-2 block">{selectedCrypto?.symbol || 'Crypto'} Network</Label>
                    <Select value={selectedNetwork} onValueChange={setSelectedNetwork}>
                      <SelectTrigger className="h-12 border-gray-200 focus:border-brand-blue">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {selectedCrypto?.symbol === 'BTC' && (
                          <SelectItem value="bitcoin">Bitcoin</SelectItem>
                        )}
                        {selectedCrypto?.symbol === 'ETH' && (
                          <SelectItem value="ethereum">Ethereum</SelectItem>
                        )}
                        {(selectedCrypto?.symbol === 'USDT' || selectedCrypto?.symbol === 'USDC') && (
                          <>
                            <SelectItem value="ethereum">Ethereum (ERC-20)</SelectItem>
                            <SelectItem value="tron">TRON (TRC-20)</SelectItem>
                            <SelectItem value="bsc">Binance Smart Chain (BEP-20)</SelectItem>
                          </>
                        )}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <Label className="text-sm font-medium text-gray-700">Bank Account</Label>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowAddBank(true)}
                        className="text-xs text-brand-blue hover:text-brand-blue/80"
                      >
                        <Plus className="h-3 w-3 mr-1" />
                        Add Bank
                      </Button>
                    </div>
                    
                    {bankAccounts.length > 0 ? (
                      <Select value={selectedBankAccount} onValueChange={setSelectedBankAccount}>
                        <SelectTrigger className="h-12 border-gray-200 focus:border-brand-blue">
                          <SelectValue placeholder="Select bank account" />
                        </SelectTrigger>
                        <SelectContent>
                          {bankAccounts.map((account) => (
                            <SelectItem key={account.id} value={account.id}>
                              <div className="flex items-center gap-3">
                                <CreditCard className="h-5 w-5" />
                                <div>
                                  <div className="font-medium">{account.accountName}</div>
                                  <div className="text-xs text-gray-500">
                                    {account.accountNumber} • {account.bankName}
                                  </div>
                                </div>
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <div className="text-center py-8 border-2 border-dashed border-gray-300 rounded-lg">
                        <CreditCard className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                        <p className="text-gray-600 mb-4">No bank accounts found</p>
                        <Button
                          onClick={() => setShowAddBank(true)}
                          className="bg-brand-blue hover:bg-brand-blue/90 text-white"
                        >
                          <Plus className="h-4 w-4 mr-2" />
                          Add Bank Account
                        </Button>
                      </div>
                    )}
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
                      disabled={!selectedBankAccount}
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
                        <span className="text-gray-600">{selectedCrypto?.symbol || 'USDT'} Amount:</span>
                        <span className="font-medium">{formatCryptoAmount(parseFloat(usdtAmount), selectedCrypto?.symbol || 'USDT')}</span>
                      </div>
                                             <div className="flex justify-between">
                         <span className="text-gray-600">You'll receive:</span>
                         <span className="font-medium text-brand-blue">₦{(parseFloat(usdtAmount) * (selectedCrypto?.current_price || 1600)).toLocaleString()}</span>
                       </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Network:</span>
                        <span className="font-medium capitalize">{selectedNetwork}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Bank account:</span>
                        <span className="font-medium">
                          {selectedAccount?.accountName} ({selectedAccount?.accountNumber})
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
                          Confirm Sale <ArrowRight className="ml-2 h-5 w-5" />
                        </>
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Add Bank Account Modal */}
          {showAddBank && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
              <div className="bg-white rounded-2xl p-8 max-w-md w-full mx-4">
                                 <h4 className="text-xl font-bold text-gray-900 mb-6">Add Bank Account</h4>
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label className="text-sm font-medium text-gray-700 mb-2 block">Account Number</Label>
                      <Input
                        value={newAccountNumber}
                        onChange={(e) => setNewAccountNumber(e.target.value)}
                        placeholder="1234567890"
                        className="h-12 border-gray-200 focus:border-brand-blue"
                      />
                    </div>
                    <div>
                      <Label className="text-sm font-medium text-gray-700 mb-2 block">Bank Code</Label>
                      <Input
                        value={newBankCode}
                        onChange={(e) => setNewBankCode(e.target.value)}
                        placeholder="044"
                        className="h-12 border-gray-200 focus:border-brand-blue"
                      />
                    </div>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-gray-700 mb-2 block">Account Name</Label>
                    <Input
                      value={newAccountName}
                      onChange={(e) => setNewAccountName(e.target.value)}
                      placeholder="John Doe"
                      className="h-12 border-gray-200 focus:border-brand-blue"
                    />
                  </div>
                  <div className="flex gap-3 pt-4">
                    <Button
                      onClick={handleVerifyAccount}
                      disabled={!newAccountNumber || !newBankCode}
                      className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-xl"
                    >
                      Verify Account
                    </Button>
                    <Button
                      onClick={handleAddBankAccount}
                      disabled={!newAccountNumber || !newBankCode || !newAccountName}
                      className="bg-brand-blue hover:bg-brand-blue/90 text-white px-4 py-2 rounded-xl"
                    >
                      Add Account
                    </Button>
                    <Button
                      onClick={() => setShowAddBank(false)}
                      variant="outline"
                      className="px-4 py-2 rounded-xl"
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default FiatOffRamp;
