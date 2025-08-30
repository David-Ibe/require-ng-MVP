import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/input';
import FiatOnRamp from './FiatOnRamp';
import FiatOffRamp from './FiatOffRamp';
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
import WalletDebug from './WalletDebug';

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
  const { rates, refreshRates, usdToNgnRate, getRate, getCryptoPrice, formatCurrency } = useRealTimeRates();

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
   const [sendNetwork, setSendNetwork] = useState('');
   const [recipientAddress, setRecipientAddress] = useState('');
   
   // Receive states
   const [receiveCurrency, setReceiveCurrency] = useState('');
   const [receiveNetwork, setReceiveNetwork] = useState('');

     // Swap states
   const [swapFromCurrency, setSwapFromCurrency] = useState('ETH');
   const [swapToCurrency, setSwapToCurrency] = useState('USDC');
   const [swapAmount, setSwapAmount] = useState('');
   const [swapDetails, setSwapDetails] = useState<SwapDetails | null>(null);
   const [swapLoading, setSwapLoading] = useState(false);

     // Smart Wallet states
   const [smartConfig, setSmartConfig] = useState<SmartWalletConfig>({
     minWithdrawal: { 'BTC': 0.001, 'ETH': 0.01, 'TRX': 1, 'BNB': 0.001, 'USDC': 1 },
     withdrawalFees: { 'BTC': 0.0001, 'ETH': 0.005, 'TRX': 0.1, 'BNB': 0.005, 'USDC': 0.5 },
     dailyLimits: { 'BTC': 1, 'ETH': 10, 'TRX': 10000, 'BNB': 10, 'USDC': 10000 },
     networkFees: { 'BTC': 0.0001, 'ETH': 0.005, 'TRX': 0.1, 'BNB': 0.005, 'USDC': 0.5 },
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
  
  // Fiat transaction states
  const [showFiatOnRamp, setShowFiatOnRamp] = useState(false);
  const [showFiatOffRamp, setShowFiatOffRamp] = useState(false);



  // Initialize wallet
  useEffect(() => {
    if (user?.id) {
      // Refresh rates first to ensure we have the latest exchange rates
      const initializeWithRates = async () => {
        try {
          await refreshRates();
          await initializeWallet();
        } catch (error) {
          console.error('❌ Error during initialization:', error);
        }
      };
      initializeWithRates();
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

   // Auto-select wallet when receive currency changes
   useEffect(() => {
     if (receiveCurrency && walletData?.wallets) {
       const selectedAsset = getAggregatedAssets().find(asset => asset.cryptoType === receiveCurrency);
       const availableNetworks = selectedAsset?.networks || [];
       
       if (availableNetworks.length === 1) {
         const wallet = walletData.wallets.find(w => w.cryptoType.startsWith(receiveCurrency) && w.network === availableNetworks[0]);
         setSelectedWallet(wallet);
       }
     }
   }, [receiveCurrency, walletData]);



  const initializeWallet = async () => {
    try {
      setLoading(true);
      console.log('🔄 Initializing wallet...');
      const response = await walletAPI.getMe();
      console.log('📦 Wallet API response:', response.data);
      setWalletData(response.data?.data || null);
      
      if (response.data?.data?.wallets?.length > 0) {
        console.log('✅ Found wallets:', response.data.data.wallets);
        // Set default currencies for send/swap
        const firstWallet = response.data.data.wallets[0];
        setSendCurrency(firstWallet.cryptoType);
        setSwapFromCurrency(firstWallet.cryptoType);
        setSelectedWallet(firstWallet);
      } else {
        console.log('⚠️ No wallets found in response');
      }
    } catch (error) {
      console.error('❌ Error initializing wallet:', error);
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
      'BNB': '🟡',
      'USDC': '💙'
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
    
    // Standard wallet formatting
    if (numBalance === 0) return '0.00';
    
    // For very small amounts, show more precision
    if (numBalance < 0.0001) {
      return numBalance.toExponential(2);
    }
    
    // For small amounts, show up to 6 decimal places but trim trailing zeros
    if (numBalance < 1) {
      return parseFloat(numBalance.toFixed(6)).toString();
    }
    
    // For larger amounts, show up to 2 decimal places but trim trailing zeros
    if (numBalance < 1000) {
      return parseFloat(numBalance.toFixed(2)).toString();
    }
    
    // For very large amounts, use standard notation
    return numBalance.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  };

  const getUSDValue = (balance: string, cryptoType: string) => {
    const numBalance = parseFloat(balance);
    // Use the consistent getCryptoPrice function for real-time rates
    const rate = getCryptoPrice(cryptoType);
    return numBalance * rate;
  };

  const getTotalBalanceUSD = () => {
    // Calculate total USD from individual wallet balances using real-time rates
    if (!walletData?.wallets) {
      console.log('⚠️ No wallet data available for USD calculation');
      return 0;
    }
    
    // Check if rates are available
    if (Object.keys(rates).length === 0) {
      console.log('⚠️ No exchange rates available, using fallback calculation');
      // Fallback: use backend USD values if available
      let totalUSD = 0;
      walletData.wallets.forEach(wallet => {
        totalUSD += (wallet.usdValue || 0);
      });
      return totalUSD;
    }
    
    let totalUSD = 0;
    console.log('🔍 Calculating USD balance from wallets:', walletData.wallets.length);
    
    walletData.wallets.forEach(wallet => {
      const balance = parseFloat(wallet.balance || '0');
      const baseCrypto = wallet.cryptoType.split('-')[0]; // Get base crypto (USDC, USDT, etc.)
      const cryptoPrice = getCryptoPrice(baseCrypto);
      const usdValue = balance * cryptoPrice;
      totalUSD += usdValue;
      
      console.log(`💰 ${baseCrypto}: ${balance} × $${cryptoPrice} = $${usdValue}`);
    });
    
    console.log('💵 Total USD balance:', totalUSD);
    return totalUSD;
  };

  const getTotalBalanceNGN = () => {
    // Calculate total NGN from USD total using real-time rates
    const totalUSD = getTotalBalanceUSD();
    
    // Check if rates are available
    if (Object.keys(rates).length === 0) {
      console.log('⚠️ No exchange rates available, using fallback NGN calculation');
      // Fallback: use backend NGN values if available
      let totalNGN = 0;
      if (walletData?.wallets) {
        walletData.wallets.forEach(wallet => {
          totalNGN += (wallet.ngnValue || 0);
        });
      }
      return totalNGN;
    }
    
    const usdToNgnRate = getRate('USD', 'NGN');
    const totalNGN = totalUSD * usdToNgnRate;
    
    console.log(`💱 USD to NGN conversion: $${totalUSD} × ${usdToNgnRate} = ₦${totalNGN}`);
    return totalNGN;
  };

  // Aggregate balances by crypto type (ignoring networks)
  const getAggregatedAssets = () => {
    if (!walletData?.wallets) return [];
    
    const aggregated: { [key: string]: any } = {};
    
    walletData.wallets.forEach(wallet => {
      const baseCrypto = wallet.cryptoType.split('-')[0]; // Get base crypto (USDC, USDT, etc.)
      const balance = parseFloat(wallet.balance || '0');
      
      if (!aggregated[baseCrypto]) {
        aggregated[baseCrypto] = {
          cryptoType: baseCrypto,
          balance: 0,
          usdValue: 0,
          networks: [],
          displayName: baseCrypto
        };
      }
      
      aggregated[baseCrypto].balance += balance;
      // Calculate USD value using real-time rates for consistency
      const usdValue = balance * getCryptoPrice(baseCrypto);
      aggregated[baseCrypto].usdValue += usdValue;
      aggregated[baseCrypto].networks.push(wallet.network);
    });
    
    return Object.values(aggregated);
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
    const totalFees = getNetworkFee(cryptoType) + getWithdrawalFee(cryptoType);
    const totalRequired = amount + totalFees;
    
    if (amount < minAmount) {
      return { valid: false, error: `Minimum withdrawal amount is ${minAmount} ${cryptoType.split('-')[0]}` };
    }
    if (amount > maxAmount) {
      return { valid: false, error: `Daily limit exceeded. Maximum remaining: ${maxAmount} ${cryptoType.split('-')[0]}` };
    }
    if (totalRequired > walletBalance) {
      return { valid: false, error: `Insufficient balance. Required: ${totalRequired.toFixed(6)} ${cryptoType.split('-')[0]} (including ${totalFees.toFixed(6)} fees). Available: ${walletBalance.toFixed(6)} ${cryptoType.split('-')[0]}` };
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
         
         // Refresh wallet data and trigger dashboard update
         initializeWallet();
         
         // Emit custom event for dashboard refresh
         window.dispatchEvent(new CustomEvent('wallet-transaction-completed', {
           detail: { type: 'send', amount, currency: sendCurrency }
         }));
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
         
         // Refresh wallet data and trigger dashboard update
         initializeWallet();
         
         // Emit custom event for dashboard refresh
         window.dispatchEvent(new CustomEvent('wallet-transaction-completed', {
           detail: { type: 'swap', amount: parseFloat(swapAmount), fromCurrency: swapFromCurrency, toCurrency: swapToCurrency }
         }));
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
                     {getAggregatedAssets().map((asset) => (
                       <SelectItem key={asset.cryptoType} value={asset.cryptoType}>
                         <div className="flex items-center gap-2">
                           <span className="text-sm font-bold">{getCryptoIcon(asset.cryptoType)}</span>
                           <span>{asset.displayName}</span>
                           <span className="text-gray-500">({formatBalance(asset.balance.toString(), asset.cryptoType)})</span>
                         </div>
                       </SelectItem>
                     ))}
                   </SelectContent>
                 </Select>
               </div>
               
               {/* Network Selection for Multi-Network Cryptos */}
               {(() => {
                 const selectedAsset = getAggregatedAssets().find(asset => asset.cryptoType === sendCurrency);
                 const availableNetworks = selectedAsset?.networks || [];
                 
                 if (availableNetworks.length > 1) {
                   return (
                     <div>
                       <Label className="text-sm font-medium text-gray-700 mb-2 block">Network</Label>
                       <Select value={sendNetwork} onValueChange={setSendNetwork}>
                         <SelectTrigger className="h-12 border-gray-200 focus:border-blue-500">
                           <SelectValue placeholder="Select network" />
                         </SelectTrigger>
                         <SelectContent>
                           {availableNetworks.map((network) => (
                             <SelectItem key={network} value={network}>
                               <div className="flex items-center gap-2">
                                 <span className="text-sm font-bold">{network.toUpperCase()}</span>
                                 <span className="text-gray-500">({formatBalance(
                                   walletData?.wallets?.find(w => w.cryptoType.startsWith(sendCurrency) && w.network === network)?.balance || '0',
                                   sendCurrency
                                 )})</span>
                               </div>
                             </SelectItem>
                           ))}
                         </SelectContent>
                       </Select>
                     </div>
                   );
                 }
                 return null;
               })()}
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
               <Label className="text-sm font-medium text-gray-700 mb-2 block">Choose Crypto to Receive</Label>
               <Select value={receiveCurrency} onValueChange={setReceiveCurrency}>
                 <SelectTrigger className="h-12 border-gray-200 focus:border-green-500">
                   <SelectValue placeholder="Select crypto" />
                 </SelectTrigger>
                 <SelectContent>
                   {getAggregatedAssets().map((asset) => (
                     <SelectItem key={asset.cryptoType} value={asset.cryptoType}>
                       <div className="flex items-center gap-2">
                         <span className="text-sm font-bold">{getCryptoIcon(asset.cryptoType)}</span>
                         <span>{asset.displayName}</span>
                       </div>
                     </SelectItem>
                   ))}
                 </SelectContent>
               </Select>
             </div>
             
             {/* Network Selection for Multi-Network Cryptos */}
             {(() => {
               const selectedAsset = getAggregatedAssets().find(asset => asset.cryptoType === receiveCurrency);
               const availableNetworks = selectedAsset?.networks || [];
               
               if (availableNetworks.length > 1) {
                 return (
                   <div>
                     <Label className="text-sm font-medium text-gray-700 mb-2 block">Choose Network</Label>
                     <Select value={receiveNetwork} onValueChange={(value) => {
                       const wallet = walletData?.wallets?.find(w => w.cryptoType.startsWith(receiveCurrency) && w.network === value);
                       setSelectedWallet(wallet);
                       setReceiveNetwork(value);
                     }}>
                       <SelectTrigger className="h-12 border-gray-200 focus:border-green-500">
                         <SelectValue placeholder="Select network" />
                       </SelectTrigger>
                       <SelectContent>
                         {availableNetworks.map((network) => (
                           <SelectItem key={network} value={network}>
                             <div className="flex items-center gap-2">
                               <span className="text-sm font-bold">{network.toUpperCase()}</span>
                               <span className="text-gray-500">({formatBalance(
                                 walletData?.wallets?.find(w => w.cryptoType.startsWith(receiveCurrency) && w.network === network)?.balance || '0',
                                 receiveCurrency
                               )})</span>
                             </div>
                           </SelectItem>
                         ))}
                       </SelectContent>
                     </Select>
                   </div>
                 );
                               } else if (availableNetworks.length === 1) {
                  // Auto-select the single network - handled in useEffect
                  return null;
                }
               return null;
             })()}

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
                     {getAggregatedAssets().map((asset) => (
                       <SelectItem key={asset.cryptoType} value={asset.cryptoType}>
                         <div className="flex items-center gap-2">
                           <span className="text-sm font-bold">{getCryptoIcon(asset.cryptoType)}</span>
                           <span>{asset.displayName}</span>
                           <span className="text-gray-500">({formatBalance(asset.balance.toString(), asset.cryptoType)})</span>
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
                     {getAggregatedAssets().map((asset) => (
                       <SelectItem key={asset.cryptoType} value={asset.cryptoType}>
                         <div className="flex items-center gap-2">
                           <span className="text-sm font-bold">{getCryptoIcon(asset.cryptoType)}</span>
                           <span>{asset.displayName}</span>
                           <span className="text-gray-500">({formatBalance(asset.balance.toString(), asset.cryptoType)})</span>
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
    <div className="min-h-screen bg-gray-50">
      {/* Modern Hero Section */}
      <div className="bg-brand-blue py-6 relative overflow-hidden">
        <div className="absolute inset-0 bg-black/5"></div>
        <div className="absolute inset-0 brand-pattern-blue opacity-10"></div>
        
        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-4xl mx-auto text-center">
            <div className="flex items-center justify-center mb-8">
              <div className="w-20 h-20 bg-white/20 backdrop-blur-sm rounded-3xl flex items-center justify-center shadow-2xl">
                <Wallet className="w-10 h-10 text-white" />
              </div>
            </div>
            
            <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold text-white mb-8 font-heading leading-tight">
              Require <span className="text-brand-green-light">Wallet</span>
            </h1>
          </div>
        </div>
      </div>

      <main className="container mx-auto px-4 py-4 -mt-4 relative z-20">
        <div className="max-w-2xl mx-auto">
    

          

          {/* Modern Step Content */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
            {/* Step Header */}
            <div className="bg-gray-50 px-4 py-3 text-center border-b border-gray-200">
            </div>
            
            <div className="p-4 space-y-4">
              {/* Total Balance Card */}
              <div className="bg-gradient-to-r from-brand-blue/5 to-brand-green/5 rounded-lg p-4 border border-brand-blue/10">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 bg-brand-blue rounded-xl flex items-center justify-center">
                    <DollarSign className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-brand-charcoal-dark">Total Balance</h3>
                  </div>
                </div>
                
                <div className="text-center">
                  <h1 className="text-4xl md:text-5xl font-bold text-brand-charcoal-dark mb-2">
                    ${showBalances ? getTotalBalanceUSD().toFixed(3) : '***'}
                  </h1>
                  <p className="text-lg text-gray-600">
                    ₦{showBalances ? getTotalBalanceNGN().toFixed(0) : '***'}
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                <Button
                  onClick={() => setCurrentView('send')}
                  className="h-20 bg-brand-blue hover:bg-brand-blue/90 text-white font-bold text-base rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105 flex flex-col items-center justify-center gap-2"
                >
                  <Send className="h-6 w-6" />
                  <span>Send</span>
                </Button>
                <Button
                  onClick={() => setCurrentView('receive')}
                  className="h-20 bg-brand-green hover:bg-brand-green/90 text-white font-bold text-base rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105 flex flex-col items-center justify-center gap-2"
                >
                  <ArrowDownCircle className="h-6 w-6" />
                  <span>Receive</span>
                </Button>
                <Button
                  onClick={() => setCurrentView('swap')}
                  className="h-20 bg-brand-orange hover:bg-brand-orange/90 text-white font-bold text-base rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105 flex flex-col items-center justify-center gap-2"
                >
                  <Repeat className="h-6 w-6" />
                  <span>Convert</span>
                </Button>
                <Button
                  onClick={() => setShowFiatOnRamp(true)}
                  className="h-20 bg-green-600 hover:bg-green-700 text-white font-bold text-base rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105 flex flex-col items-center justify-center gap-2"
                >
                  <DollarSign className="h-6 w-6" />
                  <span>Buy</span>
                </Button>
                <Button
                  onClick={() => setShowFiatOffRamp(true)}
                  className="h-20 bg-blue-600 hover:bg-blue-700 text-white font-bold text-base rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105 flex flex-col items-center justify-center gap-2"
                >
                  <Banknote className="h-6 w-6" />
                  <span>Sell</span>
                </Button>
              </div>

                             {/* Debug Section */}
               <WalletDebug />
               
               {/* Assets Section */}
               <div className="bg-gradient-to-r from-brand-green/5 to-brand-blue/5 rounded-2xl p-8 border border-brand-green/10">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 bg-brand-green rounded-xl flex items-center justify-center">
                    <Wallet className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-brand-charcoal-dark">Your Assets</h3>
                    <p className="text-sm text-gray-600">Live portfolio overview</p>
                  </div>
                  <div className="ml-auto flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={refreshRates}
                      className="h-8 w-8 p-0 text-gray-600 hover:bg-white/50"
                    >
                      <RefreshCw className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowBalances(!showBalances)}
                      className="h-8 w-8 p-0 text-gray-600 hover:bg-white/50"
                    >
                      {showBalances ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                  </div>
                </div>
                
                                 <div className="space-y-3">
                   {loading ? (
                     <div className="flex items-center justify-center py-8">
                       <div className="flex items-center gap-3">
                         <RefreshCw className="h-5 w-5 animate-spin text-brand-blue" />
                         <span className="text-gray-600">Loading assets...</span>
                       </div>
                     </div>
                   ) : walletData?.wallets && walletData.wallets.length > 0 ? (
                     getAggregatedAssets().map((asset) => {
                       const balance = asset.balance;
                       const usdValue = asset.usdValue;
                       const networkCount = asset.networks.length;
                       
                       return (
                         <div key={asset.cryptoType} className="group relative">
                           <div className="flex items-center justify-between py-4 px-4 bg-white/80 rounded-xl hover:bg-white transition-all duration-200 border border-white/50">
                             <div className="flex items-center gap-4">
                               <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center border-2 border-gray-200 shadow-sm">
                                 <span className="text-xl font-bold">{getCryptoIcon(asset.cryptoType)}</span>
                               </div>
                               <div>
                                 <h4 className="font-bold text-brand-charcoal-dark text-lg">{asset.displayName}</h4>
                                                                   <div className="flex items-center gap-2">
                                    {rates[asset.cryptoType]?.price_change_percentage_24h && (
                                      <div className="flex items-center gap-1">
                                        <span className={`text-xs font-medium px-2 py-1 rounded-full ${
                                          rates[asset.cryptoType].price_change_percentage_24h >= 0 
                                            ? 'text-green-600 bg-green-50' 
                                            : 'text-red-600 bg-red-50'
                                        }`}>
                                          {rates[asset.cryptoType].price_change_percentage_24h >= 0 ? '+' : ''}{rates[asset.cryptoType].price_change_percentage_24h.toFixed(2)}%
                                        </span>
                                      </div>
                                    )}
                                  </div>
                               </div>
                             </div>
                             
                             <div className="text-right">
                               <div className="font-bold text-brand-charcoal-dark text-lg">
                                 {showBalances ? `${formatBalance(balance.toString(), asset.cryptoType)} ${asset.cryptoType}` : '***'}
                               </div>
                               {showBalances && (
                                 <div className="text-sm text-gray-600">
                                   ${usdValue.toFixed(2)}
                                 </div>
                               )}
                             </div>
                           </div>
                         </div>
                       );
                     })
                  ) : (
                                         <div className="text-center py-8">
                       <div className="w-16 h-16 bg-white/80 rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg">
                         <Wallet className="h-8 w-8 text-gray-400" />
                       </div>
                       <h3 className="text-lg font-bold text-brand-charcoal-dark mb-2">No assets found</h3>
                       <p className="text-gray-600 mb-6">Initialize your wallet to get started</p>
                       <Button 
                         onClick={initializeWallet}
                         className="bg-brand-blue hover:bg-brand-blue/90 text-white px-6 py-3 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300"
                       >
                         <RefreshCw className="h-4 w-4 mr-2" />
                         Initialize Wallet
                       </Button>
                     </div>
                  )}
                </div>
                
                
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Fiat On-Ramp Modal */}
      {showFiatOnRamp && (
        <FiatOnRamp
          onSuccess={() => {
            setShowFiatOnRamp(false);
            initializeWallet(); // Refresh wallet data
            toast.success('USDT purchase initiated successfully!');
          }}
          onCancel={() => setShowFiatOnRamp(false)}
        />
      )}

      {/* Fiat Off-Ramp Modal */}
      {showFiatOffRamp && (
        <FiatOffRamp
          onSuccess={() => {
            setShowFiatOffRamp(false);
            initializeWallet(); // Refresh wallet data
            toast.success('USDT sale initiated successfully!');
          }}
          onCancel={() => setShowFiatOffRamp(false)}
        />
      )}
    </div>
  );
};

export default DigitalWallet;
