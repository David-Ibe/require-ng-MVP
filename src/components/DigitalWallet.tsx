import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Wallet, Send, ArrowUpCircle, ArrowDownCircle, Repeat,
  Copy, Eye, EyeOff, QrCode, ArrowLeft, DollarSign,
  TrendingUp, Activity, RefreshCw, Target, Zap, ArrowRight,
  ChevronRight, Sparkles, Shield, Clock, CheckCircle, AlertCircle,
  ExternalLink, Download, Upload, Settings, Globe, Building2, Smartphone,
  Coins, BookOpen, CreditCard, Banknote, Smartphone as PhoneIcon,
  Star, Trash2, Plus, Minus, AlertTriangle
} from 'lucide-react';
import QRCode from 'react-qr-code';
import { useRealTimeRates } from '@/contexts/RealTimeRatesContext';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { walletAPI, swapAPI } from '@/services/api';
import ReceiveCrypto from './ReceiveCrypto';

interface WalletData {
  userId: string;
  wallets: Array<{
    id: string;
    cryptoType: string;
    address: string;
    network: string;
    balance: string;
    lastUpdated: string;
    displayName?: string;
    icon?: string;
    color?: string;
    usdValue?: number;
    ngnValue?: number;
  }>;
  totalUSD?: number;
  totalNGN?: number;
}

interface SwapDetails {
  fromCurrency: string;
  toCurrency: string;
  sendAmount: number;
  receiveAmount: number;
  rate: number;
  fee: number;
  feePercentage: number;
  estimatedTime: string;
  minAmount: number;
  maxAmount: number;
}

interface SmartWalletConfig {
  minWithdrawal: { [key: string]: number };
  withdrawalFees: { [key: string]: number };
  dailyLimits: { [key: string]: number };
  networkFees: { [key: string]: number };
  supportedFiat: string[];
  supportedCards: string[];
}

interface AddressBookEntry {
  id: string;
  name: string;
  address: string;
  cryptoType: string;
  network: string;
  isFavorite: boolean;
  createdAt: string;
}

interface FiatDepositMethod {
  id: string;
  name: string;
  type: 'card' | 'bank' | 'mobile_money';
  icon: string;
  minAmount: number;
  maxAmount: number;
  fee: number;
  processingTime: string;
  supportedCurrencies: string[];
}

const DigitalWallet: React.FC = () => {
  const { user } = useAuth();
  const { rates, refreshRates } = useRealTimeRates();

  const [currentView, setCurrentView] = useState<'wallet' | 'send' | 'receive' | 'swap'>('wallet');
  const [showBalances, setShowBalances] = useState(true);
  const [loading, setLoading] = useState(false);
  const [selectedWallet, setSelectedWallet] = useState<any>(null);

  // Wallet state
  const [walletData, setWalletData] = useState<WalletData | null>(null);
  const [transactions, setTransactions] = useState<any[]>([]);

  // Form states
  const [sendAmount, setSendAmount] = useState('');
  const [sendCurrency, setSendCurrency] = useState('ETH');
  const [recipientAddress, setRecipientAddress] = useState('');

  // Swap states
  const [swapFromCurrency, setSwapFromCurrency] = useState('ETH');
  const [swapToCurrency, setSwapToCurrency] = useState('USDC-ETH');
  const [swapAmount, setSwapAmount] = useState('');
  const [swapDetails, setSwapDetails] = useState<SwapDetails | null>(null);
  const [swapLoading, setSwapLoading] = useState(false);

  // Smart Wallet states
  const [smartConfig, setSmartConfig] = useState<SmartWalletConfig>({
    minWithdrawal: { 'BTC': 0.001, 'ETH': 0.01, 'TRX': 1, 'BNB': 0.01, 'USDC-ETH': 1, 'USDC-BSC': 1, 'USDC-TRON': 1, 'USDC-BTC': 1 },
    withdrawalFees: { 'BTC': 0.0001, 'ETH': 0.005, 'TRX': 0.1, 'BNB': 0.005, 'USDC-ETH': 0.5, 'USDC-BSC': 0.5, 'USDC-TRON': 0.5, 'USDC-BTC': 0.5 },
    dailyLimits: { 'BTC': 1, 'ETH': 10, 'TRX': 10000, 'BNB': 10, 'USDC-ETH': 10000, 'USDC-BSC': 10000, 'USDC-TRON': 10000, 'USDC-BTC': 10000 },
    networkFees: { 'BTC': 0.0001, 'ETH': 0.005, 'TRX': 0.1, 'BNB': 0.005, 'USDC-ETH': 0.5, 'USDC-BSC': 0.5, 'USDC-TRON': 0.5, 'USDC-BTC': 0.5 },
    supportedFiat: ['NGN', 'USD', 'EUR', 'GBP'],
    supportedCards: ['Visa', 'Mastercard', 'Verve']
  });
  const [addressBook, setAddressBook] = useState<AddressBookEntry[]>([]);
  const [dailyUsage, setDailyUsage] = useState<{ [key: string]: number }>({});
  const [showAddressBook, setShowAddressBook] = useState(false);
  const [showDeposit, setShowDeposit] = useState(false);
  const [selectedDepositMethod, setSelectedDepositMethod] = useState<FiatDepositMethod | null>(null);
  const [depositAmount, setDepositAmount] = useState('');
  const [depositCurrency, setDepositCurrency] = useState('NGN');



  // Initialize wallet
  useEffect(() => {
    if (user?.id) {
      initializeWallet();
    }
  }, [user]);

  // Ensure we have live rates on load
  useEffect(() => {
    refreshRates().catch(() => {});
  }, [refreshRates]);

  // Calculate swap details when currencies or amount change
  useEffect(() => {
    if (swapFromCurrency && swapToCurrency && swapAmount && parseFloat(swapAmount) > 0) {
      calculateSwapDetails();
    } else {
      setSwapDetails(null);
    }
  }, [swapFromCurrency, swapToCurrency, swapAmount]);



  const initializeWallet = async () => {
    try {
      setLoading(true);
      const response = await walletAPI.getMe();
      setWalletData(response.data?.data || null);
      
      if (response.data?.data?.wallets?.length > 0) {
        // Set default currencies for send/swap
        const firstWallet = response.data.data.wallets[0];
        setSendCurrency(firstWallet.cryptoType);
        setSwapFromCurrency(firstWallet.cryptoType);
        setSelectedWallet(firstWallet);
      }
    } catch (error) {
      console.error('Error initializing wallet:', error);
      toast.error('Failed to initialize wallet');
    } finally {
      setLoading(false);
    }
  };

  const calculateSwapDetails = async () => {
    try {
      setSwapLoading(true);
      const response = await swapAPI.calculate({
        fromCurrency: swapFromCurrency,
        toCurrency: swapToCurrency,
        amount: parseFloat(swapAmount)
      });

      if (response.data.success) {
        setSwapDetails(response.data.data);
      }
    } catch (error) {
      console.error('Error calculating swap:', error);
      setSwapDetails(null);
    } finally {
      setSwapLoading(false);
    }
  };



  const getCryptoIcon = (cryptoType: string) => {
    const icons: { [key: string]: string } = {
      'BTC': '₿',
      'ETH': 'Ξ',
      'TRX': '⚡',
      'BNB': 'B',
      'USDC-ETH': '₵',
      'USDC-BSC': '₵',
      'USDC-TRON': '₵',
      'USDC-BTC': '₵'
    };
    return icons[cryptoType] || '₿';
  };

  const getNetworkColor = (network: string) => {
    const colors: { [key: string]: string } = {
      'bitcoin': 'bg-orange-100 text-orange-800',
      'ethereum': 'bg-blue-100 text-blue-800',
      'tron': 'bg-red-100 text-red-800',
      'bsc': 'bg-yellow-100 text-yellow-800'
    };
    return colors[network] || 'bg-gray-100 text-gray-800';
  };

  const getNetworkIcon = (network: string) => {
    const icons: { [key: string]: any } = {
      'bitcoin': Coins,
      'ethereum': Coins,
      'tron': Coins,
      'bsc': Coins
    };
    return icons[network] || Building2;
  };

  const formatBalance = (balance: string, cryptoType: string) => {
    const numBalance = parseFloat(balance);
    if (isNaN(numBalance)) return '0.00';
    
    if (numBalance < 0.01) {
      return numBalance.toFixed(8);
    } else if (numBalance < 1) {
      return numBalance.toFixed(6);
    } else if (numBalance < 100) {
      return numBalance.toFixed(2);
    } else {
      return numBalance.toFixed(2);
    }
  };

  const getUSDValue = (balance: string, cryptoType: string) => {
    const numBalance = parseFloat(balance);
    const rate = rates[cryptoType]?.usd || 0;
    return numBalance * rate;
  };

  const getTotalBalanceUSD = () => {
    if (!walletData?.wallets) return 0;
    return walletData.wallets.reduce((total, wallet) => {
      return total + (wallet.usdValue || getUSDValue(wallet.balance, wallet.cryptoType));
    }, 0);
  };

  const getTotalBalanceNGN = () => {
    const usdTotal = getTotalBalanceUSD();
    const usdToNgn = rates['USD']?.ngn || 1600;
    return usdTotal * usdToNgn;
  };

  const truncateAddress = (address: string) => {
    if (address.length <= 12) return address;
    return `${address.slice(0, 8)}...${address.slice(-6)}`;
  };

  const copyAddress = (address: string) => {
    navigator.clipboard.writeText(address);
    toast.success('Address copied to clipboard');
  };

  const copyBalance = (balance: string) => {
    navigator.clipboard.writeText(balance);
    toast.success('Balance copied to clipboard');
  };

  // Smart Wallet Functions
  const getMinWithdrawal = (cryptoType: string) => {
    return smartConfig.minWithdrawal[cryptoType] || 0;
  };

  const getWithdrawalFee = (cryptoType: string) => {
    return smartConfig.withdrawalFees[cryptoType] || 0;
  };

  const getDailyLimit = (cryptoType: string) => {
    return smartConfig.dailyLimits[cryptoType] || 0;
  };

  const getNetworkFee = (cryptoType: string) => {
    return smartConfig.networkFees[cryptoType] || 0;
  };

  const getDailyUsage = (cryptoType: string) => {
    return dailyUsage[cryptoType] || 0;
  };

  const getRemainingDailyLimit = (cryptoType: string) => {
    return getDailyLimit(cryptoType) - getDailyUsage(cryptoType);
  };

  const validateSendAmount = (amount: number, cryptoType: string) => {
    const minAmount = getMinWithdrawal(cryptoType);
    const maxAmount = getRemainingDailyLimit(cryptoType);
    const walletBalance = parseFloat(walletData?.wallets?.find(w => w.cryptoType === cryptoType)?.balance || '0');
    
    if (amount < minAmount) {
      return { valid: false, error: `Minimum withdrawal amount is ${minAmount} ${cryptoType.split('-')[0]}` };
    }
    if (amount > maxAmount) {
      return { valid: false, error: `Daily limit exceeded. Maximum remaining: ${maxAmount} ${cryptoType.split('-')[0]}` };
    }
    if (amount > walletBalance) {
      return { valid: false, error: `Insufficient balance. Available: ${walletBalance} ${cryptoType.split('-')[0]}` };
    }
    return { valid: true, error: null };
  };

  const addToAddressBook = (name: string, address: string, cryptoType: string, network: string) => {
    const newEntry: AddressBookEntry = {
      id: Date.now().toString(),
      name,
      address,
      cryptoType,
      network,
      isFavorite: false,
      createdAt: new Date().toISOString()
    };
    setAddressBook([...addressBook, newEntry]);
    toast.success('Address added to address book');
  };

  const removeFromAddressBook = (id: string) => {
    setAddressBook(addressBook.filter(entry => entry.id !== id));
    toast.success('Address removed from address book');
  };

  const toggleFavorite = (id: string) => {
    setAddressBook(addressBook.map(entry => 
      entry.id === id ? { ...entry, isFavorite: !entry.isFavorite } : entry
    ));
  };

  const handleSend = async () => {
    if (!sendAmount || !recipientAddress) {
      toast.error('Please fill in all fields');
      return;
    }

    const amount = parseFloat(sendAmount);
    const validation = validateSendAmount(amount, sendCurrency);
    
    if (!validation.valid) {
      toast.error(validation.error);
      return;
    }

    try {
      setLoading(true);
      const response = await walletAPI.send({
        amount,
        currency: sendCurrency,
        recipientAddress
      });

      if (response.data.success) {
        toast.success('Transaction sent successfully');
        setSendAmount('');
        setRecipientAddress('');
        
        // Update daily usage
        const currentUsage = getDailyUsage(sendCurrency);
        setDailyUsage({
          ...dailyUsage,
          [sendCurrency]: currentUsage + amount
        });
        
        initializeWallet(); // Refresh wallet data
      } else {
        toast.error(response.data.message || 'Failed to send transaction');
      }
    } catch (error) {
      console.error('Send error:', error);
      toast.error('Failed to send transaction');
    } finally {
      setLoading(false);
    }
  };

  const handleSwap = async () => {
    if (!swapAmount || parseFloat(swapAmount) <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    if (!swapDetails) {
      toast.error('Please wait for swap calculation to complete');
      return;
    }

    try {
      setLoading(true);
      const response = await swapAPI.execute({
        fromCurrency: swapFromCurrency,
        toCurrency: swapToCurrency,
        amount: parseFloat(swapAmount)
      });

      if (response.data.success) {
        toast.success('Swap completed successfully');
        setSwapAmount('');
        setSwapDetails(null);
        initializeWallet(); // Refresh wallet data
      } else {
        toast.error(response.data.message || 'Failed to complete swap');
      }
    } catch (error) {
      console.error('Swap error:', error);
      toast.error('Failed to complete swap');
    } finally {
      setLoading(false);
    }
  };



     // Send Transaction Page
   if (currentView === 'send') {
     return (
       <div className="max-w-2xl mx-auto space-y-6 p-6 bg-gray-50 min-h-screen">
         {/* Header */}
         <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
           <div className="flex items-center gap-4">
             <Button
               variant="ghost"
               size="sm"
               onClick={() => setCurrentView('wallet')}
               className="h-10 w-10 p-0 text-gray-600 hover:bg-gray-100 rounded-lg border border-gray-200"
             >
               <ArrowLeft className="h-5 w-5" />
             </Button>
             <div className="flex items-center gap-4">
               <div className="w-12 h-12 border-2 border-blue-600 rounded-xl flex items-center justify-center bg-blue-50">
                 <Send className="h-6 w-6 text-blue-600" />
               </div>
               <div>
                 <h2 className="text-2xl font-bold text-gray-900">Send Transaction</h2>
                 <p className="text-sm text-gray-500">Transfer cryptocurrency to another wallet</p>
               </div>
             </div>
           </div>
         </div>

         {/* Send Form */}
         <Card className="border-0 shadow-lg rounded-xl">
           <CardHeader className="pb-6 border-b border-gray-100">
             <CardTitle className="text-xl font-bold text-gray-900">Transfer Details</CardTitle>
           </CardHeader>
           <CardContent className="space-y-6 p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label className="text-sm font-medium text-gray-700 mb-2 block">Currency</Label>
                <Select value={sendCurrency} onValueChange={setSendCurrency}>
                  <SelectTrigger className="h-12 border-gray-200 focus:border-blue-500">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {walletData?.wallets?.map((wallet) => (
                      <SelectItem key={wallet.cryptoType} value={wallet.cryptoType}>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold">{wallet.icon || getCryptoIcon(wallet.cryptoType)}</span>
                          <span>{wallet.displayName || wallet.cryptoType}</span>
                          <span className="text-gray-500">({formatBalance(wallet.balance, wallet.cryptoType)})</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-sm font-medium text-gray-700 mb-2 block">Amount</Label>
                <Input
                  type="number"
                  value={sendAmount}
                  onChange={(e) => setSendAmount(e.target.value)}
                  placeholder="0.00"
                  className="h-12 border-gray-200 focus:border-blue-500"
                />
              </div>
            </div>
            
                         <div>
               <div className="flex items-center justify-between mb-2">
                 <Label className="text-sm font-medium text-gray-700">Recipient Address</Label>
                 <Button
                   type="button"
                   variant="ghost"
                   size="sm"
                   onClick={() => setShowAddressBook(true)}
                   className="text-xs text-blue-600 hover:text-blue-700"
                 >
                   <BookOpen className="h-3 w-3 mr-1" />
                   Address Book
                 </Button>
               </div>
               <Input
                 value={recipientAddress}
                 onChange={(e) => setRecipientAddress(e.target.value)}
                 placeholder="Enter wallet address"
                 className="h-12 border-gray-200 focus:border-blue-500"
               />
             </div>

                         {/* Smart Transaction Summary */}
             {sendAmount && parseFloat(sendAmount) > 0 && (
               <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-6 border-2 border-blue-200">
                 <div className="flex items-center gap-3 mb-4">
                   <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                     <Shield className="h-4 w-4 text-white" />
                   </div>
                   <h4 className="text-lg font-bold text-blue-900">Smart Transaction Summary</h4>
                 </div>
                 <div className="space-y-4 text-sm">
                   <div className="bg-white rounded-lg p-4 border border-blue-100">
                     <div className="space-y-3">
                       <div className="flex justify-between items-center">
                         <span className="text-gray-600 font-medium">Amount:</span>
                         <span className="font-bold text-gray-900">{sendAmount} {sendCurrency}</span>
                       </div>
                       <div className="flex justify-between items-center">
                         <span className="text-gray-600 font-medium">Network Fee:</span>
                         <span className="font-medium text-gray-700">{getNetworkFee(sendCurrency)} {sendCurrency.split('-')[0]}</span>
                       </div>
                       <div className="flex justify-between items-center">
                         <span className="text-gray-600 font-medium">Withdrawal Fee:</span>
                         <span className="font-medium text-gray-700">{getWithdrawalFee(sendCurrency)} {sendCurrency.split('-')[0]}</span>
                       </div>
                       <div className="flex justify-between items-center pt-3 border-t border-blue-100">
                         <span className="text-gray-800 font-bold">Total:</span>
                         <span className="font-bold text-blue-900 text-lg">
                           {(parseFloat(sendAmount) + getNetworkFee(sendCurrency) + getWithdrawalFee(sendCurrency)).toFixed(6)} {sendCurrency}
                         </span>
                       </div>
                     </div>
                   </div>
                   
                   {/* Smart Validation Info */}
                   <div className="bg-white rounded-lg p-4 border border-blue-100">
                     <h5 className="text-sm font-semibold text-blue-900 mb-3">Validation Details</h5>
                     <div className="grid grid-cols-2 gap-3 text-xs">
                       <div className="flex justify-between">
                         <span className="text-gray-500">Min. Withdrawal:</span>
                         <span className="font-medium text-gray-700">{getMinWithdrawal(sendCurrency)} {sendCurrency.split('-')[0]}</span>
                       </div>
                       <div className="flex justify-between">
                         <span className="text-gray-500">Daily Limit:</span>
                         <span className="font-medium text-gray-700">{getDailyLimit(sendCurrency)} {sendCurrency.split('-')[0]}</span>
                       </div>
                       <div className="flex justify-between">
                         <span className="text-gray-500">Used Today:</span>
                         <span className="font-medium text-gray-700">{getDailyUsage(sendCurrency)} {sendCurrency.split('-')[0]}</span>
                       </div>
                       <div className="flex justify-between">
                         <span className="text-gray-500">Remaining:</span>
                         <span className={`font-bold ${getRemainingDailyLimit(sendCurrency) < parseFloat(sendAmount) ? 'text-red-600' : 'text-green-600'}`}>
                           {getRemainingDailyLimit(sendCurrency)} {sendCurrency.split('-')[0]}
                         </span>
                       </div>
                     </div>
                   </div>
                 </div>
               </div>
             )}

                         <Button 
               onClick={handleSend} 
               disabled={loading || !sendAmount || !recipientAddress} 
               className="w-full h-14 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-bold text-lg rounded-xl shadow-lg hover:shadow-xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
             >
               {loading ? (
                 <>
                   <RefreshCw className="h-5 w-5 animate-spin mr-3" />
                   Processing Transaction...
                 </>
               ) : (
                 <>
                   <Send className="h-5 w-5 mr-3" />
                   Send Transaction
                 </>
               )}
             </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Receive Transaction Page
  if (currentView === 'receive') {
    return (
      <div className="max-w-2xl mx-auto space-y-4 p-4">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setCurrentView('wallet')}
            className="h-8 w-8 p-0 text-gray-600"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 border-2 border-green-600 rounded-lg flex items-center justify-center">
              <ArrowDownCircle className="h-4 w-4 text-green-600" />
            </div>
            <h2 className="text-xl font-bold text-blue-900">Receive Cryptocurrency</h2>
          </div>
        </div>

        {/* Receive Form */}
        <Card className="border-0 shadow-lg">
          <CardHeader className="pb-4">
            <CardTitle className="text-lg font-semibold text-gray-900">Select Wallet</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label className="text-sm font-medium text-gray-700 mb-2 block">Choose Wallet to Receive</Label>
              <Select value={selectedWallet?.cryptoType || ''} onValueChange={(value) => {
                const wallet = walletData?.wallets?.find(w => w.cryptoType === value);
                setSelectedWallet(wallet);
              }}>
                <SelectTrigger className="h-12 border-gray-200 focus:border-green-500">
                  <SelectValue placeholder="Select a wallet" />
                </SelectTrigger>
                <SelectContent>
                  {walletData?.wallets?.map((wallet) => (
                    <SelectItem key={wallet.cryptoType} value={wallet.cryptoType}>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold">{wallet.icon || getCryptoIcon(wallet.cryptoType)}</span>
                        <span>{wallet.displayName || wallet.cryptoType}</span>
                        <span className="text-gray-500">({wallet.network})</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {selectedWallet && (
              <div className="bg-green-50 rounded-lg p-4 border border-green-200">
                <h4 className="text-sm font-semibold text-green-900 mb-3">Receive Address</h4>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Wallet:</span>
                    <span className="font-medium text-sm">{selectedWallet.displayName || selectedWallet.cryptoType}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Network:</span>
                    <span className="font-medium text-sm">{selectedWallet.network}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Current Balance:</span>
                    <span className="font-medium text-sm">{formatBalance(selectedWallet.balance, selectedWallet.cryptoType)} {selectedWallet.cryptoType.split('-')[0]}</span>
                  </div>
                </div>
              </div>
            )}

            {selectedWallet && (
              <div className="bg-white rounded-lg p-4 border border-gray-200">
                <h4 className="text-sm font-semibold text-gray-900 mb-3">QR Code</h4>
                <div className="flex flex-col items-center space-y-3">
                                     <div className="bg-white p-3 rounded-lg border border-gray-200">
                     <QRCode 
                       value={selectedWallet.address}
                       size={150}
                       level="M"
                     />
                   </div>
                  <div className="text-center">
                    <p className="text-xs text-gray-500 mb-2">Scan this QR code to receive {selectedWallet.cryptoType.split('-')[0]}</p>
                    <div className="flex items-center gap-2 justify-center">
                      <code className="text-xs bg-gray-100 px-2 py-1 rounded font-mono text-gray-700">
                        {truncateAddress(selectedWallet.address)}
                      </code>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => copyAddress(selectedWallet.address)}
                        className="h-6 w-6 p-0 text-gray-500 hover:text-gray-700"
                      >
                        <Copy className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {selectedWallet && (
              <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                <h4 className="text-sm font-semibold text-blue-900 mb-2">Important Notes</h4>
                <div className="space-y-2 text-xs text-blue-800">
                  <div className="flex items-start gap-2">
                    <div className="w-1 h-1 bg-blue-600 rounded-full mt-2 flex-shrink-0"></div>
                    <span>Only send {selectedWallet.cryptoType.split('-')[0]} to this address</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <div className="w-1 h-1 bg-blue-600 rounded-full mt-2 flex-shrink-0"></div>
                    <span>Ensure you're using the correct network ({selectedWallet.network})</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <div className="w-1 h-1 bg-blue-600 rounded-full mt-2 flex-shrink-0"></div>
                    <span>Transactions may take a few minutes to confirm</span>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  // Swap Transaction Page
  if (currentView === 'swap') {
    return (
      <div className="max-w-2xl mx-auto space-y-4 p-4">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setCurrentView('wallet')}
            className="h-8 w-8 p-0 text-gray-600"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 border-2 border-purple-600 rounded-lg flex items-center justify-center">
              <Repeat className="h-4 w-4 text-purple-600" />
            </div>
            <h2 className="text-xl font-bold text-blue-900">Swap Cryptocurrency</h2>
          </div>
        </div>

        {/* Swap Form */}
        <Card className="border-0 shadow-lg">
          <CardHeader className="pb-4">
            <CardTitle className="text-lg font-semibold text-gray-900">Swap Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label className="text-sm font-medium text-gray-700 mb-2 block">From</Label>
                <Select value={swapFromCurrency} onValueChange={setSwapFromCurrency}>
                  <SelectTrigger className="h-12 border-gray-200 focus:border-purple-500">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {walletData?.wallets?.map((wallet) => (
                      <SelectItem key={wallet.cryptoType} value={wallet.cryptoType}>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold">{wallet.icon || getCryptoIcon(wallet.cryptoType)}</span>
                          <span>{wallet.displayName || wallet.cryptoType}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div className="flex items-center justify-center">
                <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center">
                  <ArrowRight className="h-4 w-4 text-purple-600" />
                </div>
              </div>
              
              <div>
                <Label className="text-sm font-medium text-gray-700 mb-2 block">To</Label>
                <Select value={swapToCurrency} onValueChange={setSwapToCurrency}>
                  <SelectTrigger className="h-12 border-gray-200 focus:border-purple-500">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {walletData?.wallets?.map((wallet) => (
                      <SelectItem key={wallet.cryptoType} value={wallet.cryptoType}>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold">{wallet.icon || getCryptoIcon(wallet.cryptoType)}</span>
                          <span>{wallet.displayName || wallet.cryptoType}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            <div>
              <Label className="text-sm font-medium text-gray-700 mb-2 block">Amount to Swap</Label>
              <Input
                type="number"
                value={swapAmount}
                onChange={(e) => setSwapAmount(e.target.value)}
                placeholder="0.00"
                className="h-12 border-gray-200 focus:border-purple-500"
              />
            </div>
            
            {swapLoading && (
              <div className="flex items-center justify-center py-6">
                <RefreshCw className="h-5 w-5 animate-spin mr-2" />
                <span className="text-sm text-gray-600">Calculating swap details...</span>
              </div>
            )}
            
            {swapDetails && (
              <div className="bg-purple-50 rounded-lg p-4 border border-purple-200">
                <h4 className="text-sm font-semibold text-purple-900 mb-3">Swap Summary</h4>
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Exchange Rate:</span>
                    <span className="font-medium">1 {swapFromCurrency} = {swapDetails.rate.toFixed(6)} {swapToCurrency}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Fee ({swapDetails.feePercentage}%):</span>
                    <span className="font-medium">{swapDetails.fee.toFixed(6)} {swapFromCurrency}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">You'll Receive:</span>
                    <span className="font-semibold text-purple-900">{swapDetails.receiveAmount.toFixed(6)} {swapToCurrency}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Estimated Time:</span>
                    <span className="font-medium">{swapDetails.estimatedTime}</span>
                  </div>
                </div>
              </div>
            )}
            
            <Button 
              onClick={handleSwap} 
              disabled={loading || !swapDetails || !swapAmount} 
              className="w-full h-12 bg-purple-600 hover:bg-purple-700 text-white font-semibold"
            >
              {loading ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin mr-2" />
                  Processing Swap...
                </>
              ) : (
                <>
                  <Repeat className="h-4 w-4 mr-2" />
                  Execute Swap
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6 p-6 bg-gray-50 min-h-screen">
      {/* Header */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 border-2 border-blue-600 rounded-xl flex items-center justify-center bg-blue-50">
              <Wallet className="h-6 w-6 text-blue-600" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-900">Require Wallet</h2>
              <p className="text-sm text-gray-500">Secure Multi-Currency Digital Wallet</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={refreshRates}
              className="h-10 w-10 p-0 text-gray-600 hover:bg-gray-100 rounded-lg border border-gray-200"
            >
              <RefreshCw className="h-5 w-5" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowBalances(!showBalances)}
              className="h-10 w-10 p-0 text-gray-600 hover:bg-gray-100 rounded-lg border border-gray-200"
            >
              {showBalances ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
            </Button>
          </div>
        </div>
      </div>

      {/* Total Balance Card */}
      <div className="bg-gradient-to-br from-blue-600 via-blue-700 to-teal-600 rounded-xl border border-blue-500 shadow-lg p-6 text-white relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-white opacity-10 rounded-full -translate-y-16 translate-x-16"></div>
        <div className="absolute bottom-0 left-0 w-24 h-24 bg-white opacity-5 rounded-full translate-y-12 -translate-x-12"></div>
        <div className="relative text-center">
          <p className="text-sm opacity-90 mb-2 font-medium">Total Balance</p>
          <h1 className="text-4xl font-bold mb-3 tracking-tight">
            ${showBalances ? getTotalBalanceUSD().toFixed(3) : '***'}
          </h1>
          <p className="text-xl font-semibold opacity-90">
            ₦{showBalances ? getTotalBalanceNGN().toFixed(0) : '***'}
          </p>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
        <div className="grid grid-cols-4 gap-4">
          <Button
            variant="outline"
            onClick={() => setCurrentView('send')}
            className="h-20 flex flex-col items-center justify-center gap-2 bg-white hover:bg-blue-50 border-2 border-gray-200 hover:border-blue-300 rounded-xl transition-all duration-200"
          >
            <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
              <Send className="h-4 w-4 text-blue-600" />
            </div>
            <span className="text-xs font-semibold text-gray-800">Send</span>
          </Button>
          <Button
            variant="outline"
            onClick={() => setCurrentView('receive')}
            className="h-20 flex flex-col items-center justify-center gap-2 bg-white hover:bg-green-50 border-2 border-gray-200 hover:border-green-300 rounded-xl transition-all duration-200"
          >
            <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
              <ArrowDownCircle className="h-4 w-4 text-green-600" />
            </div>
            <span className="text-xs font-semibold text-gray-800">Receive</span>
          </Button>
          <Button
            variant="outline"
            onClick={() => setCurrentView('swap')}
            className="h-20 flex flex-col items-center justify-center gap-2 bg-white hover:bg-purple-50 border-2 border-gray-200 hover:border-purple-300 rounded-xl transition-all duration-200"
          >
            <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center">
              <Repeat className="h-4 w-4 text-purple-600" />
            </div>
            <span className="text-xs font-semibold text-gray-800">Swap</span>
          </Button>
          <Button
            variant="outline"
            onClick={() => setShowDeposit(true)}
            className="h-20 flex flex-col items-center justify-center gap-2 bg-white hover:bg-orange-50 border-2 border-gray-200 hover:border-orange-300 rounded-xl transition-all duration-200"
          >
            <div className="w-8 h-8 bg-orange-100 rounded-lg flex items-center justify-center">
              <CreditCard className="h-4 w-4 text-orange-600" />
            </div>
            <span className="text-xs font-semibold text-gray-800">Deposit</span>
          </Button>
        </div>
      </div>



             {/* Balances Section */}
       <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
         <div className="flex items-center justify-between mb-6">
           <h3 className="text-xl font-bold text-gray-900">Wallet Balances</h3>
           <div className="flex items-center gap-2">
             <div className="w-2 h-2 bg-green-500 rounded-full"></div>
             <span className="text-sm text-gray-500">Live</span>
           </div>
         </div>
         
         <div className="space-y-4">
           {loading ? (
             <div className="flex items-center justify-center py-12">
               <div className="flex items-center gap-3">
                 <RefreshCw className="h-6 w-6 animate-spin text-blue-600" />
                 <span className="text-gray-600 font-medium">Loading wallet balances...</span>
               </div>
             </div>
           ) : walletData?.wallets && walletData.wallets.length > 0 ? (
             walletData.wallets.map((wallet) => {
               const NetworkIcon = getNetworkIcon(wallet.network);
               return (
                 <div key={wallet.id} className="bg-gray-50 border-2 border-gray-100 rounded-xl p-4 hover:border-gray-200 hover:bg-white transition-all duration-200 group">
                   <div className="flex items-center justify-between">
                     <div className="flex items-center gap-4">
                       <div className="w-12 h-12 bg-white border-2 border-gray-200 rounded-xl flex items-center justify-center group-hover:border-blue-200 transition-colors">
                         <span className="text-lg font-bold text-gray-700">{wallet.icon || getCryptoIcon(wallet.cryptoType)}</span>
                       </div>
                       <div>
                         <h4 className="font-bold text-gray-900 text-base">{wallet.displayName || wallet.cryptoType}</h4>
                         <div className="flex items-center gap-2 mt-1">
                           <NetworkIcon className="h-4 w-4 text-gray-400" />
                           <p className="text-sm text-gray-500 font-medium">{wallet.network}</p>
                         </div>
                       </div>
                     </div>
                     
                     <div className="text-right">
                       <div className="font-bold text-gray-900 text-lg mb-1">
                         {showBalances ? `${formatBalance(wallet.balance, wallet.cryptoType)} ${wallet.cryptoType.split('-')[0]}` : '***'}
                       </div>
                       <div className="flex flex-col items-end gap-2">
                         <p className="text-xs text-gray-400 font-mono bg-gray-100 px-2 py-1 rounded-md">
                           {truncateAddress(wallet.address)}
                         </p>
                         {showBalances && (
                           <div className="flex items-center gap-3">
                             <div className="w-20 bg-gray-200 rounded-full h-2">
                               <div 
                                 className="bg-gradient-to-r from-blue-500 to-blue-600 h-2 rounded-full transition-all duration-300" 
                                 style={{ 
                                   width: `${Math.min(100, (getDailyUsage(wallet.cryptoType) / getDailyLimit(wallet.cryptoType)) * 100)}%` 
                                 }}
                               ></div>
                             </div>
                             <span className="text-xs text-gray-500 font-medium">
                               {getDailyUsage(wallet.cryptoType)}/{getDailyLimit(wallet.cryptoType)}
                             </span>
                           </div>
                         )}
                       </div>
                     </div>
                   </div>
                 </div>
               );
             })
           ) : (
             <div className="text-center py-12">
               <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                 <Wallet className="h-8 w-8 text-gray-400" />
               </div>
               <h3 className="text-lg font-semibold text-gray-900 mb-2">No wallets found</h3>
               <p className="text-gray-500 mb-6">Create your first wallet to get started with cryptocurrency transactions</p>
               <Button 
                 size="lg" 
                 onClick={initializeWallet}
                 className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl"
               >
                 <RefreshCw className="h-4 w-4 mr-2" />
                 Initialize Wallet
               </Button>
             </div>
           )}
         </div>
       </div>

      


    </div>
  );
};

export default DigitalWallet;
