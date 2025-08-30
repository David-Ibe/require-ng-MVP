import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { 
  Coins, 
  TrendingUp, 
  TrendingDown,
  Shield, 
  Clock, 
  CheckCircle, 
  ArrowRight,
  Wallet,
  DollarSign,
  AlertCircle,
  RefreshCw
} from "lucide-react";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { useScrollToTop } from "@/hooks";
import { useRealTimeRates } from "@/contexts/RealTimeRatesContext";
import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";

const SellCrypto = () => {
  useScrollToTop();
  
  const {
    rates,
    loading,
    refreshRates,
    getRate,
    getCryptoPrice,
    formatCurrency,
    lastUpdated
  } = useRealTimeRates();
  
  // Ensure rates are loaded on component mount
  useEffect(() => {
    refreshRates().catch(() => {});
  }, [refreshRates]);
  
  const navigate = useNavigate();
  
  const [selectedCrypto, setSelectedCrypto] = useState("BTC");
  const [amount, setAmount] = useState("");
  const [nairaValue, setNairaValue] = useState<number>(0);
  const [refreshing, setRefreshing] = useState(false);
  
  // Form state
  const [accountNumber, setAccountNumber] = useState("");
  const [bankName, setBankName] = useState("");
  const [accountName, setAccountName] = useState("");
  const [selectedNetwork, setSelectedNetwork] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isValidatingAccount, setIsValidatingAccount] = useState(false);

  // Live crypto data with network support
  const cryptos = [
    { symbol: "BTC", name: "Bitcoin", networks: ["BTC"] },
    { symbol: "ETH", name: "Ethereum", networks: ["ERC20"] },
    { symbol: "USDT", name: "Tether", networks: ["TRC20", "ERC20"] },
    { symbol: "USDC", name: "USD Coin", networks: ["ERC20"] },
    { symbol: "BNB", name: "Binance Coin", networks: ["BEP20"] },
    { symbol: "ADA", name: "Cardano", networks: ["ADA"] },
    { symbol: "SOL", name: "Solana", networks: ["SOL"] },

  ];

  // Nigerian banks list (updated and cleaned)
  const nigerianBanks = [
    { code: "044", name: "Access Bank" },
    { code: "050", name: "Ecobank" },
    { code: "070", name: "Fidelity Bank" },
    { code: "011", name: "First Bank" },
    { code: "214", name: "FCMB" },
    { code: "058", name: "GT Bank" },
    { code: "030", name: "Heritage Bank" },
    { code: "082", name: "Keystone Bank" },
    { code: "221", name: "Stanbic IBTC Bank" },
    { code: "068", name: "Standard Chartered Bank" },
    { code: "232", name: "Sterling Bank" },
    { code: "032", name: "Union Bank" },
    { code: "033", name: "UBA" },
    { code: "215", name: "Unity Bank" },
    { code: "035", name: "Wema Bank" },
    { code: "057", name: "Zenith Bank" }
  ];

  // Get live rates using the consistent wallet technology
  const usdToNgn = getRate('USD', 'NGN');
  
  const formatCryptoPrice = (symbol: string) => {
    const price = getCryptoPrice(symbol);
    return formatCurrency(price, 'USD');
  };

  const getCryptoNairaRate = (symbol: string) => {
    // Use the consistent getRate function for crypto to NGN conversion
    const rate = getRate(symbol, 'NGN');
    
    // Fallback if rate is not available
    if (rate === 0 || isNaN(rate)) {
      console.log(`⚠️ Rate not available for ${symbol}, using fallback calculation`);
      const cryptoPrice = getCryptoPrice(symbol);
      const usdToNgnFallback = getRate('USD', 'NGN') || 1600; // Fallback USD/NGN rate
      return cryptoPrice * usdToNgnFallback;
    }
    
    return rate;
  };

  // Calculate Naira value when amount or crypto changes
  useEffect(() => {
    if (amount && selectedCrypto) {
      const cryptoAmount = parseFloat(amount);
      if (!isNaN(cryptoAmount) && cryptoAmount > 0) {
        const ngnRate = getCryptoNairaRate(selectedCrypto);
        const totalNaira = cryptoAmount * ngnRate;
        setNairaValue(totalNaira);
        
        // Debug logging
        console.log(`💰 ${selectedCrypto} calculation:`, {
          amount: cryptoAmount,
          ngnRate: ngnRate,
          totalNaira: totalNaira,
          usdToNgn: usdToNgn
        });
      } else {
        setNairaValue(0);
      }
    } else {
      setNairaValue(0);
    }
  }, [amount, selectedCrypto, usdToNgn, rates]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshRates();
    } finally {
      setRefreshing(false);
    }
  };

  // Auto-select first network when crypto changes
  useEffect(() => {
    const selectedCryptoData = cryptos.find(c => c.symbol === selectedCrypto);
    if (selectedCryptoData && selectedCryptoData.networks.length > 0) {
      setSelectedNetwork(selectedCryptoData.networks[0]);
    }
  }, [selectedCrypto]);

  // Validate bank account
  const validateBankAccount = async (accountNumber: string, bankCode: string) => {
    if (!accountNumber || !bankCode || accountNumber.length !== 10) return;
    
    setIsValidatingAccount(true);
    try {
      const response = await fetch('/api/transactions/resolve-account', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
        },
        body: JSON.stringify({
          account_number: accountNumber,
          bank_code: bankCode
        })
      });

      const data = await response.json();
      
      if (data.success) {
        setAccountName(data.data.accountName);
        toast.success(`Account verified: ${data.data.accountName}`);
      } else {
        setAccountName("");
        toast.error(data.error || 'Failed to verify account');
      }
    } catch (error) {
      console.error('Account validation error:', error);
      setAccountName("");
      toast.error('Failed to verify account');
    } finally {
      setIsValidatingAccount(false);
    }
  };

  // Auto-validate account when account number and bank are provided
  useEffect(() => {
    if (accountNumber.length === 10 && bankName) {
      const selectedBank = nigerianBanks.find(bank => bank.name === bankName);
      if (selectedBank) {
        validateBankAccount(accountNumber, selectedBank.code);
      }
    }
  }, [accountNumber, bankName]);

  // Handle crypto sale submission
  const handleProceedToSell = async () => {
    console.log('Proceed to Sell clicked!');
    console.log('Form data:', { amount, selectedCrypto, selectedNetwork, accountNumber, bankName, accountName });
    
    // Validation
    if (!amount || parseFloat(amount) <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    if (!selectedCrypto || !selectedNetwork) {
      toast.error('Please select a cryptocurrency and network');
      return;
    }

    if (!accountNumber || accountNumber.length !== 10) {
      toast.error('Please enter a valid 10-digit account number');
      return;
    }

    if (!bankName) {
      toast.error('Please select a bank');
      return;
    }

    if (!accountName) {
      toast.error('Please wait for account verification or check account details');
      return;
    }

    // Check minimum amount
    const minAmounts = {
      'BTC': 0.001,
      'ETH': 0.01,
      'USDT': 1,
      'USDC': 1,
      'BNB': 0.01,
      'ADA': 1,
      'SOL': 0.1,

    };
    const minAmount = minAmounts[selectedCrypto] || 1;
    if (parseFloat(amount) < minAmount) {
      toast.error(`Minimum amount is ${minAmount} ${selectedCrypto}`);
      return;
    }

    setIsSubmitting(true);

    try {
      console.log('Making API call to /api/require.ng/sell-crypto');
      const selectedBank = nigerianBanks.find(bank => bank.name === bankName);
      
      const response = await fetch('/api/transactions/sell-crypto', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
        },
        body: JSON.stringify({
          amount: parseFloat(amount),
          currency: selectedCrypto,
          network: selectedNetwork,
          bankAccount: {
            accountName: accountName,
            accountNumber: accountNumber,
            bankCode: selectedBank?.code,
            bankName: bankName
          }
        })
      });

      const data = await response.json();
      console.log('API Response:', data);

      if (data.success) {
        toast.success('Crypto sale initiated successfully!');
        
        // Navigate to transaction details page with the transaction data
        navigate('/transaction-success', {
          state: {
            type: 'crypto_sale',
            transactionId: data.data.transactionId,
            depositAddress: data.data.depositAddress,
            amount: amount,
            currency: selectedCrypto,
            network: selectedNetwork,
            expectedPayout: data.data.expectedPayout,
            exchangeRate: data.data.exchangeRate,
            fees: data.data.fees,
            instructions: data.data.instructions,
            expiresAt: data.data.expiresAt
          }
        });
      } else {
        toast.error(data.error || 'Failed to initiate crypto sale');
      }
    } catch (error) {
      console.error('Crypto sale error:', error);
      console.error('Error details:', { message: error.message, stack: error.stack });
      toast.error('Network error. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const features = [
    {
      icon: <Clock className="h-6 w-6" />,
      title: "Instant Settlement",
      description: "Receive Naira in your bank account within 5 minutes"
    },
    {
      icon: <Shield className="h-6 w-6" />,
      title: "Secure Transactions",
      description: "Bank-level security with multi-signature wallet protection"
    },
    {
      icon: <TrendingUp className="h-6 w-6" />,
      title: "Best Market Rates",
      description: "Get competitive rates updated in real-time"
    },
    {
      icon: <CheckCircle className="h-6 w-6" />,
      title: "Zero Hidden Fees",
      description: "What you see is what you get - no surprise charges"
    }
  ];

  const steps = [
    {
      number: "1",
      title: "Select Cryptocurrency",
      description: "Choose from our supported cryptocurrencies"
    },
    {
      number: "2",
      title: "Enter Amount",
      description: "Specify how much crypto you want to sell"
    },
    {
      number: "3",
      title: "Provide Bank Details",
      description: "Enter your Nigerian bank account information"
    },
    {
      number: "4",
      title: "Send Crypto",
      description: "Transfer your crypto to our secure wallet"
    },
    {
      number: "5",
      title: "Receive Naira",
      description: "Get Naira deposited directly to your account"
    }
  ];

  const handleAmountChange = (value: string) => {
    setAmount(value);
    // The naira value will be calculated automatically by useEffect
  };

  return (
    <div className="min-h-screen bg-white">
      <Header />
      
      {/* Modern Hero Section */}
      <div className="bg-brand-blue py-20 relative overflow-hidden">
        <div className="absolute inset-0 bg-black/5"></div>
        
        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-4xl mx-auto text-center">
            <div className="flex items-center justify-center mb-8">
              <div className="w-20 h-20 bg-white/20 backdrop-blur-sm rounded-3xl flex items-center justify-center shadow-2xl">
                <Coins className="w-10 h-10 text-white" />
              </div>
            </div>
            
            <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold text-white mb-8 font-heading leading-tight">
              Sell Your <span className="text-brand-green">Crypto</span>
            </h1>
            
            <p className="text-xl md:text-2xl text-white/90 mb-12 max-w-2xl mx-auto font-light leading-relaxed">
              Convert your digital assets to Nigerian Naira with live rates and instant processing
            </p>
            

          </div>
        </div>
      </div>

      <main className="container mx-auto px-4 py-16 -mt-12 relative z-20">
        <div className="max-w-5xl mx-auto">
          <div className="grid lg:grid-cols-3 gap-8">
            {/* Main Form */}
            <div className="lg:col-span-2">
              <Card className="rounded-3xl shadow-2xl border border-gray-100 backdrop-blur-sm">
                <CardHeader className="bg-brand-blue/5 rounded-t-3xl border-b border-gray-100 p-8">
                  <CardTitle className="flex items-center gap-3 text-2xl font-bold text-brand-charcoal-dark">
                    <div className="w-10 h-10 bg-brand-blue rounded-xl flex items-center justify-center">
                      <Coins className="h-5 w-5 text-white" />
                    </div>
                    Sell Your Crypto
                  </CardTitle>

                </CardHeader>
              <CardContent className="space-y-8 p-8">
                {/* Crypto Selection */}
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Select Cryptocurrency</Label>
                    <Select value={selectedCrypto} onValueChange={setSelectedCrypto}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {cryptos.map((crypto) => (
                          <SelectItem key={crypto.symbol} value={crypto.symbol}>
                            <div className="flex items-center gap-2">
                              <div className="w-6 h-6 bg-gray-100 rounded-md flex items-center justify-center text-xs font-bold text-gray-700">
                                {crypto.symbol}
                              </div>
                              <span>{crypto.name}</span>
                              <span className="text-muted-foreground">
                                {loading ? 'Loading...' : formatCryptoPrice(crypto.symbol)}
                              </span>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Network</Label>
                    <Select value={selectedNetwork} onValueChange={setSelectedNetwork}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select Network" />
                      </SelectTrigger>
                      <SelectContent>
                        {cryptos.find(c => c.symbol === selectedCrypto)?.networks.map((network) => (
                          <SelectItem key={network} value={network}>
                            <div className="flex items-center gap-2">
                              <span>{network}</span>
                              <span className="text-xs text-muted-foreground">
                                {network === 'TRC20' && '(Low fees ~$1)'}
                                {network === 'ERC20' && '(Variable fees)'}
                                {network === 'BTC' && '(Bitcoin Network)'}
                              </span>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Amount Input */}
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Amount ({selectedCrypto})</Label>
                    <Input
                      type="number"
                      value={amount}
                      onChange={(e) => handleAmountChange(e.target.value)}
                      placeholder="0.00"
                      className="text-lg"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>You'll Receive (NGN)</Label>
                    <Input
                      value={loading ? 'Loading...' : (nairaValue > 0 ? `₦${nairaValue.toLocaleString('en-NG', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}` : "")}
                      readOnly
                      placeholder={loading ? "Loading rates..." : "₦0.00"}
                      className="text-lg font-medium"
                    />
                  </div>
                </div>

                {/* Bank Details */}
                <div className="space-y-4">
                  <h3 className="font-semibold">Bank Account Details</h3>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Account Number</Label>
                      <Input 
                        placeholder="1234567890" 
                        value={accountNumber}
                        onChange={(e) => setAccountNumber(e.target.value)}
                        maxLength={10}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Bank Name</Label>
                      <Select value={bankName} onValueChange={setBankName}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select Bank" />
                        </SelectTrigger>
                        <SelectContent>
                          {nigerianBanks.map((bank) => (
                            <SelectItem key={bank.code} value={bank.name}>
                              {bank.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Account Name</Label>
                    <div className="relative">
                      <Input 
                        placeholder="Account name will appear here"
                        value={accountName}
                        readOnly
                        className={accountName ? "bg-green-50 border-green-200" : ""}
                      />
                      {isValidatingAccount && (
                        <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                          <RefreshCw className="h-4 w-4 animate-spin text-blue-500" />
                        </div>
                      )}
                      {accountName && (
                        <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                          <CheckCircle className="h-4 w-4 text-green-500" />
                        </div>
                      )}
                    </div>
                    {accountName && (
                      <p className="text-sm text-green-600 flex items-center gap-1">
                        <CheckCircle className="h-3 w-3" />
                        Account verified successfully
                      </p>
                    )}
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="space-y-4">
                  <Button 
                    className="w-full" 
                    size="lg"
                    onClick={handleProceedToSell}
                    disabled={isSubmitting || !amount || !selectedCrypto || !selectedNetwork || !accountNumber || !bankName || !accountName}
                  >
                    {isSubmitting ? (
                      <>
                        <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                        Processing...
                      </>
                    ) : (
                      <>
                        <Wallet className="mr-2 h-4 w-4" />
                        {!amount || !selectedCrypto || !selectedNetwork || !accountNumber || !bankName || !accountName 
                          ? 'Complete All Fields' 
                          : 'Proceed to Sell'
                        }
                      </>
                    )}
                  </Button>
                  
                  {/* Transaction Summary */}
                  {amount && nairaValue > 0 && (
                    <div className="bg-gray-50 rounded-lg p-4 space-y-2">
                      <h4 className="font-medium text-sm">Transaction Summary</h4>
                      <div className="space-y-1 text-sm">
                        <div className="flex justify-between">
                          <span>Amount:</span>
                          <span className="font-medium">{amount} {selectedCrypto}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Network:</span>
                          <span className="font-medium">{selectedNetwork}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>You'll receive:</span>
                          <span className="font-medium text-green-600">
                            ₦{nairaValue.toLocaleString('en-NG', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>Recipient:</span>
                          <span className="font-medium">{accountName || 'Not verified'}</span>
                        </div>
                      </div>
                    </div>
                  )}
                  
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <AlertCircle className="h-4 w-4" />
                    <span>By proceeding, you agree to our terms and conditions</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Current Rates */}
            <Card className="shadow-lg border-0">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="h-5 w-5" />
                    Live Crypto Rates
                  </CardTitle>
                  <Button 
                    onClick={handleRefresh}
                    disabled={refreshing || loading}
                    variant="ghost"
                    size="sm"
                    className="flex items-center gap-1"
                  >
                    <RefreshCw className={`h-3 w-3 ${refreshing || loading ? 'animate-spin' : ''}`} />
                    Refresh
                  </Button>
                </div>
                <CardDescription className="text-xs">
                  Last updated: {lastUpdated ? lastUpdated.toLocaleTimeString() : 'Never'}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {cryptos.map((crypto) => {
                  // Get price change from rates if available, otherwise show static data
                  const priceChange = rates[crypto.symbol]?.price_change_percentage_24h || 0;
                  const isPositive = priceChange >= 0;
                  return (
                    <div key={crypto.symbol} className="flex items-center justify-between p-3 rounded-lg hover:bg-muted/50 border border-gray-100">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-gradient-to-br from-brand-blue to-brand-green rounded-full flex items-center justify-center text-white text-xs font-bold">
                          {crypto.symbol}
                        </div>
                        <div>
                          <span className="font-medium">{crypto.name}</span>
                          <div className="text-xs text-gray-500">{crypto.symbol}</div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-medium text-primary">
                          {loading ? 'Loading...' : formatCryptoPrice(crypto.symbol)}
                        </div>
                        <div className={`text-xs flex items-center gap-1 ${isPositive ? 'text-green-600' : 'text-red-600'}`}>
                          {isPositive ? (
                            <TrendingUp className="h-3 w-3" />
                          ) : (
                            <TrendingDown className="h-3 w-3" />
                          )}
                          {Math.abs(priceChange).toFixed(2)}%
                        </div>
                      </div>
                    </div>
                  );
                })}
                
                {/* View All Rates Link */}
                <div className="pt-3 border-t border-gray-100">
                  <Link 
                    to="/live-crypto-rates"
                    className="flex items-center justify-center gap-2 text-sm text-brand-blue hover:text-brand-blue/80 font-medium transition-colors"
                  >
                    View All Crypto Rates
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              </CardContent>
            </Card>

            {/* Features */}
            <Card className="shadow-lg border-0">
              <CardHeader>
                <CardTitle>Why Sell With Us?</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {features.map((feature, index) => (
                  <div key={index} className="flex items-start gap-3">
                    <div className="p-2 bg-primary/10 rounded-lg text-primary">
                      {feature.icon}
                    </div>
                    <div>
                      <h4 className="font-medium">{feature.title}</h4>
                      <p className="text-sm text-muted-foreground">{feature.description}</p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
        </div>

        {/* How It Works */}
        <div className="mt-16">
          <h2 className="text-3xl font-bold text-center mb-12">How It Works</h2>
          <div className="grid md:grid-cols-5 gap-6">
            {steps.map((step, index) => (
              <div key={index} className="text-center">
                <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center text-white font-bold text-lg mx-auto mb-4">
                  {step.number}
                </div>
                <h3 className="font-semibold mb-2">{step.title}</h3>
                <p className="text-sm text-muted-foreground">{step.description}</p>
              </div>
            ))}
          </div>
        </div>

        {/* CTA Section */}
        <div className="mt-16 text-center">
          <Card className="shadow-lg border-0 bg-gradient-to-r from-primary to-secondary">
            <CardContent className="pt-6">
              <h2 className="text-2xl font-bold text-white mb-4">
                Need Help Getting Started?
              </h2>
              <p className="text-white/90 mb-6">
                Our support team is available 24/7 to help you with your crypto conversion needs.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link to="/help">
                  <Button size="lg" className="bg-white text-primary hover:bg-white/90">
                    Contact Support
                  </Button>
                </Link>
                <Link to="/how-it-works">
                  <Button size="lg" variant="outline" className="border-white text-white hover:bg-white/10">
                    Learn More
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default SellCrypto;
