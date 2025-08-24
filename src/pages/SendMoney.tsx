import { useState, useMemo } from "react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ArrowRight, Calculator, User, CheckCircle, CreditCard, Shield, Clock, ArrowUpDown, RefreshCw, Wallet, Building2, Smartphone, Copy, Check, DollarSign, Send, Zap, Globe, Lock, Search, ChevronDown } from "lucide-react";
import { useExchangeRate } from "@/contexts/ExchangeRateContext";
import { useScrollToTop } from "@/hooks";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { useNavigate } from "react-router-dom";
import Flag from 'react-world-flags';

// Flag component using react-world-flags with styled fallback
const FlagIcon = ({ currency }: { currency: { country: string; code: string; color: string } }) => {
  return (
    <div className="flex items-center justify-center w-8 h-6 rounded-md overflow-hidden border border-gray-300 shadow-sm bg-gray-50">
      <Flag 
        code={currency.country} 
        style={{ 
          width: '100%', 
          height: '100%', 
          objectFit: 'cover' 
        }}
        fallback={
          <div 
            className="w-full h-full flex items-center justify-center"
            style={{ 
              background: `linear-gradient(45deg, ${currency.color}22, ${currency.color}44)`,
            }}
          >
            <span 
              className="text-xs font-bold"
              style={{ color: currency.color }}
            >
              {currency.code}
            </span>
          </div>
        }
      />
    </div>
  );
};

const SendMoney = () => {
  const [step, setStep] = useState(1);
  const [amount, setAmount] = useState("");
  const [sendCurrency, setSendCurrency] = useState("NGN");
  const [receiveCurrency, setReceiveCurrency] = useState("USD");
  
  // Currency search states
  const [sendCurrencyOpen, setSendCurrencyOpen] = useState(false);
  const [receiveCurrencyOpen, setReceiveCurrencyOpen] = useState(false);
  
  // Recipient details
  const [recipientFirstName, setRecipientFirstName] = useState("");
  const [recipientLastName, setRecipientLastName] = useState("");
  const [recipientBank, setRecipientBank] = useState("");
  const [recipientAccount, setRecipientAccount] = useState("");
  const [recipientRouting, setRecipientRouting] = useState("");
  
  // Payment details
  const [paymentMethod, setPaymentMethod] = useState("");
  const [senderBank, setSenderBank] = useState("");
  const [senderAccount, setSenderAccount] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [processing, setProcessing] = useState(false);
  const [transactionId, setTransactionId] = useState("");
  
  const { getRate, convertAmount, loading, fetchRates } = useExchangeRate();
  const navigate = useNavigate();

  useScrollToTop();

  const currencies = useMemo(() => [
    // Popular/Major Currencies (shown first)
    { code: "NGN", name: "Nigerian Naira", symbol: "₦", country: "NG", color: "#008000", popular: true },
    { code: "USD", name: "US Dollar", symbol: "$", country: "US", color: "#0A3161", popular: true },
    { code: "EUR", name: "Euro", symbol: "€", country: "EU", color: "#003399", popular: true },
    { code: "GBP", name: "British Pound", symbol: "£", country: "GB", color: "#C8102E", popular: true },
    { code: "CAD", name: "Canadian Dollar", symbol: "C$", country: "CA", color: "#FF0000", popular: true },
    { code: "AUD", name: "Australian Dollar", symbol: "A$", country: "AU", color: "#00008B", popular: true },
    { code: "INR", name: "Indian Rupee", symbol: "₹", country: "IN", color: "#FF9933", popular: true },
    { code: "CNY", name: "Chinese Yuan", symbol: "¥", country: "CN", color: "#DE2910", popular: true },
    
    // African Currencies
    { code: "ZAR", name: "South African Rand", symbol: "R", country: "ZA", color: "#007749", region: "Africa" },
    { code: "KES", name: "Kenyan Shilling", symbol: "KSh", country: "KE", color: "#000000", region: "Africa" },
    { code: "GHS", name: "Ghanaian Cedi", symbol: "₵", country: "GH", color: "#006B3C", region: "Africa" },
    { code: "EGP", name: "Egyptian Pound", symbol: "£", country: "EG", color: "#CE1126", region: "Africa" },
    
    // Asian Currencies
    { code: "JPY", name: "Japanese Yen", symbol: "¥", country: "JP", color: "#BC002D", region: "Asia" },
    { code: "SGD", name: "Singapore Dollar", symbol: "S$", country: "SG", color: "#ED2939", region: "Asia" },
    { code: "HKD", name: "Hong Kong Dollar", symbol: "HK$", country: "HK", color: "#DE2910", region: "Asia" },
    { code: "KRW", name: "South Korean Won", symbol: "₩", country: "KR", color: "#003478", region: "Asia" },
    { code: "THB", name: "Thai Baht", symbol: "฿", country: "TH", color: "#A51931", region: "Asia" },
    { code: "MYR", name: "Malaysian Ringgit", symbol: "RM", country: "MY", color: "#010066", region: "Asia" },
    { code: "PHP", name: "Philippine Peso", symbol: "₱", country: "PH", color: "#0038A8", region: "Asia" },
    
    // European Currencies
    { code: "CHF", name: "Swiss Franc", symbol: "Fr", country: "CH", color: "#DA020E", region: "Europe" },
    { code: "SEK", name: "Swedish Krona", symbol: "kr", country: "SE", color: "#006AA7", region: "Europe" },
    { code: "NOK", name: "Norwegian Krone", symbol: "kr", country: "NO", color: "#EF2B2D", region: "Europe" },
    { code: "DKK", name: "Danish Krone", symbol: "kr", country: "DK", color: "#C60C30", region: "Europe" },
    { code: "PLN", name: "Polish Zloty", symbol: "zł", country: "PL", color: "#DC143C", region: "Europe" },
    
    // Americas
    { code: "MXN", name: "Mexican Peso", symbol: "$", country: "MX", color: "#006847", region: "Americas" },
    { code: "BRL", name: "Brazilian Real", symbol: "R$", country: "BR", color: "#009739", region: "Americas" },
    { code: "CLP", name: "Chilean Peso", symbol: "$", country: "CL", color: "#0039A6", region: "Americas" },
    { code: "NZD", name: "New Zealand Dollar", symbol: "NZ$", country: "NZ", color: "#002868", region: "Oceania" },
    
    // Middle East
    { code: "AED", name: "UAE Dirham", symbol: "د.إ", country: "AE", color: "#00732F", region: "Middle East" },
    { code: "SAR", name: "Saudi Riyal", symbol: "﷼", country: "SA", color: "#006C35", region: "Middle East" },
    { code: "QAR", name: "Qatari Riyal", symbol: "﷼", country: "QA", color: "#8D1B3D", region: "Middle East" }
  ], []);

  // Organized currency groups for better UX
  const currencyGroups = useMemo(() => {
    const popular = currencies.filter(c => c.popular);
    const africa = currencies.filter(c => c.region === "Africa");
    const asia = currencies.filter(c => c.region === "Asia");
    const europe = currencies.filter(c => c.region === "Europe");
    const americas = currencies.filter(c => c.region === "Americas");
    const middleEast = currencies.filter(c => c.region === "Middle East");
    const oceania = currencies.filter(c => c.region === "Oceania");
    
    return { popular, africa, asia, europe, americas, middleEast, oceania };
  }, [currencies]);

  const getCurrencySymbol = (code: string) => {
    return currencies.find(c => c.code === code)?.symbol || code;
  };

  const getCurrencyInfo = (code: string) => {
    return currencies.find(c => c.code === code) || currencies[0];
  };

  // Searchable Currency Selector Component
  const SearchableCurrencySelector = ({ 
    value, 
    onValueChange, 
    open, 
    onOpenChange, 
    placeholder = "Select currency",
    side = "send"
  }: {
    value: string;
    onValueChange: (value: string) => void;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    placeholder?: string;
    side?: "send" | "receive";
  }) => {
    const selectedCurrency = getCurrencyInfo(value);
    const borderColor = side === "send" ? "border-brand-blue/30" : "border-brand-green/30";
    const hoverColor = side === "send" ? "hover:bg-brand-blue/5" : "hover:bg-brand-green/5";
    const textColor = side === "send" ? "text-brand-blue" : "text-brand-green";

    return (
      <Popover open={open} onOpenChange={onOpenChange}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className={`w-32 h-12 border-2 ${borderColor} bg-white ${hoverColor} text-lg font-bold ${textColor} shadow-lg hover:shadow-xl transition-all duration-300 rounded-xl justify-between`}
          >
            <div className="flex items-center gap-2">
              <FlagIcon currency={selectedCurrency} />
              <span className="font-bold text-lg">{value}</span>
            </div>
            <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[400px] p-0 border-2 border-gray-200 shadow-2xl rounded-xl">
          <Command>
            <div className="flex items-center px-3 py-2 border-b border-gray-200 bg-gray-50">
              <Search className="mr-2 h-4 w-4 shrink-0 text-brand-blue" />
              <CommandInput 
                placeholder="Type to search currencies... (e.g., USD, Euro, Naira)" 
                className="flex-1 bg-transparent border-0 focus:ring-0 text-sm" 
              />
            </div>
            <CommandList className="max-h-[300px]">
              <CommandEmpty>No currency found.</CommandEmpty>
              
              {/* Popular Currencies */}
              <CommandGroup heading="🌟 Popular">
                {currencyGroups.popular.map((currency) => (
                  <CommandItem
                    key={currency.code}
                    value={`${currency.code} ${currency.name}`}
                    onSelect={() => {
                      onValueChange(currency.code);
                      onOpenChange(false);
                    }}
                    className="flex items-center gap-3 p-3 cursor-pointer hover:bg-brand-blue/10"
                  >
                    <FlagIcon currency={currency} />
                    <div className="flex flex-col">
                      <span className="font-bold text-brand-charcoal-dark text-base">{currency.code}</span>
                      <span className="text-xs text-brand-charcoal-light">{currency.name}</span>
                    </div>
                    <span className="ml-auto text-sm font-medium text-brand-charcoal-light">{currency.symbol}</span>
                  </CommandItem>
                ))}
              </CommandGroup>

              {/* African Currencies */}
              {currencyGroups.africa.length > 0 && (
                <CommandGroup heading="🌍 Africa">
                  {currencyGroups.africa.map((currency) => (
                    <CommandItem
                      key={currency.code}
                      value={`${currency.code} ${currency.name}`}
                      onSelect={() => {
                        onValueChange(currency.code);
                        onOpenChange(false);
                      }}
                      className="flex items-center gap-3 p-3 cursor-pointer hover:bg-brand-green/10"
                    >
                      <FlagIcon currency={currency} />
                      <div className="flex flex-col">
                        <span className="font-bold text-brand-charcoal-dark text-base">{currency.code}</span>
                        <span className="text-xs text-brand-charcoal-light">{currency.name}</span>
                      </div>
                      <span className="ml-auto text-sm font-medium text-brand-charcoal-light">{currency.symbol}</span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}

              {/* Asian Currencies */}
              {currencyGroups.asia.length > 0 && (
                <CommandGroup heading="🌏 Asia">
                  {currencyGroups.asia.map((currency) => (
                    <CommandItem
                      key={currency.code}
                      value={`${currency.code} ${currency.name}`}
                      onSelect={() => {
                        onValueChange(currency.code);
                        onOpenChange(false);
                      }}
                      className="flex items-center gap-3 p-3 cursor-pointer hover:bg-brand-orange/10"
                    >
                      <FlagIcon currency={currency} />
                      <div className="flex flex-col">
                        <span className="font-bold text-brand-charcoal-dark text-base">{currency.code}</span>
                        <span className="text-xs text-brand-charcoal-light">{currency.name}</span>
                      </div>
                      <span className="ml-auto text-sm font-medium text-brand-charcoal-light">{currency.symbol}</span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}

              {/* European Currencies */}
              {currencyGroups.europe.length > 0 && (
                <CommandGroup heading="🇪🇺 Europe">
                  {currencyGroups.europe.map((currency) => (
                    <CommandItem
                      key={currency.code}
                      value={`${currency.code} ${currency.name}`}
                      onSelect={() => {
                        onValueChange(currency.code);
                        onOpenChange(false);
                      }}
                      className="flex items-center gap-3 p-3 cursor-pointer hover:bg-brand-blue/10"
                    >
                      <FlagIcon currency={currency} />
                      <div className="flex flex-col">
                        <span className="font-bold text-brand-charcoal-dark text-base">{currency.code}</span>
                        <span className="text-xs text-brand-charcoal-light">{currency.name}</span>
                      </div>
                      <span className="ml-auto text-sm font-medium text-brand-charcoal-light">{currency.symbol}</span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}

              {/* Americas */}
              {currencyGroups.americas.length > 0 && (
                <CommandGroup heading="🌎 Americas">
                  {currencyGroups.americas.map((currency) => (
                    <CommandItem
                      key={currency.code}
                      value={`${currency.code} ${currency.name}`}
                      onSelect={() => {
                        onValueChange(currency.code);
                        onOpenChange(false);
                      }}
                      className="flex items-center gap-3 p-3 cursor-pointer hover:bg-brand-green/10"
                    >
                      <FlagIcon currency={currency} />
                      <div className="flex flex-col">
                        <span className="font-bold text-brand-charcoal-dark text-base">{currency.code}</span>
                        <span className="text-xs text-brand-charcoal-light">{currency.name}</span>
                      </div>
                      <span className="ml-auto text-sm font-medium text-brand-charcoal-light">{currency.symbol}</span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}

              {/* Middle East */}
              {currencyGroups.middleEast.length > 0 && (
                <CommandGroup heading="🕌 Middle East">
                  {currencyGroups.middleEast.map((currency) => (
                    <CommandItem
                      key={currency.code}
                      value={`${currency.code} ${currency.name}`}
                      onSelect={() => {
                        onValueChange(currency.code);
                        onOpenChange(false);
                      }}
                      className="flex items-center gap-3 p-3 cursor-pointer hover:bg-brand-orange/10"
                    >
                      <FlagIcon currency={currency} />
                      <div className="flex flex-col">
                        <span className="font-bold text-brand-charcoal-dark text-base">{currency.code}</span>
                        <span className="text-xs text-brand-charcoal-light">{currency.name}</span>
                      </div>
                      <span className="ml-auto text-sm font-medium text-brand-charcoal-light">{currency.symbol}</span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    );
  };

  const nextStep = () => {
    console.log('Moving to next step:', step + 1);
    setStep(step + 1);
  };
  const prevStep = () => {
    console.log('Moving to previous step:', step - 1);
    setStep(step - 1);
  };

  // Calculate transfer fee based on amount and currency
  const calculateFee = (amt: number, fromCurrency: string) => {
    const baseFee = fromCurrency === "NGN" ? 150 : 2.5; // NGN 150 or $2.5 base fee
    const percentageFee = amt * 0.015; // 1.5% of amount
    return baseFee + percentageFee;
  };

  const transferFee = amount ? calculateFee(parseFloat(amount), sendCurrency) : 0;
  const exchangeRate = getRate(sendCurrency, receiveCurrency);
  const recipientAmount = amount ? convertAmount(parseFloat(amount), sendCurrency, receiveCurrency) : 0;

  // Swap currencies function
  const swapCurrencies = () => {
    console.log('Swapping currencies:', { from: sendCurrency, to: receiveCurrency });
    const tempSend = sendCurrency;
    setSendCurrency(receiveCurrency);
    setReceiveCurrency(tempSend);
    
    // Close any open currency selectors
    setSendCurrencyOpen(false);
    setReceiveCurrencyOpen(false);
    
    // Recalculate amount based on new direction
    if (amount && recipientAmount) {
      setAmount(recipientAmount.toFixed(2));
    }
  };

  const handleRefreshRates = () => {
    fetchRates();
  };

  // Generate transaction ID
  const generateTransactionId = () => {
    return 'TXN' + Date.now() + Math.random().toString(36).substr(2, 9).toUpperCase();
  };

  // Process the actual transfer
  const processTransfer = async () => {
    console.log('Send Money Now clicked!');
    console.log('Transfer data:', { 
      amount, 
      sendCurrency, 
      receiveCurrency, 
      recipientAmount,
      recipientFirstName,
      recipientLastName,
      recipientBank,
      recipientAccount,
      paymentMethod,
      transferFee
    });
    
    setProcessing(true);
    
    try {
      console.log('Making simulated API call to payment processor...');
      // Simulate API call to payment processor
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      const txnId = generateTransactionId();
      console.log('Generated transaction ID:', txnId);
      setTransactionId(txnId);
      
      // In a real app, this would:
      // 1. Validate payment method (bank account, card, etc.)
      // 2. Initiate bank transfer via payment processor (Stripe, Plaid, etc.)
      // 3. Send funds to recipient's bank account
      // 4. Send confirmation emails/SMS
      // 5. Update transaction status in database
      
      // For demo, we'll simulate success and redirect to success page
      console.log('Redirecting to transaction success page...');
      setTimeout(() => {
        navigate('/transaction-success', { 
          state: { 
            transactionId: txnId,
            amount,
            sendCurrency,
            receiveCurrency,
            recipientAmount,
            recipientName: `${recipientFirstName} ${recipientLastName}`,
            transferFee
          }
        });
      }, 1000);
      
    } catch (error) {
      console.error('Transfer failed:', error);
      console.error('Error details:', { message: error.message, stack: error.stack });
      setProcessing(false);
      // Handle error - show error message
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      {/* Modern Hero Section */}
      <div className="bg-brand-blue py-6 relative overflow-hidden">
        <div className="absolute inset-0 bg-black/5"></div>
        <div className="absolute inset-0 brand-pattern-blue opacity-10"></div>
        
        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-4xl mx-auto text-center">
            <div className="flex items-center justify-center mb-8">
              <div className="w-20 h-20 bg-white/20 backdrop-blur-sm rounded-3xl flex items-center justify-center shadow-2xl">
                <Send className="w-10 h-10 text-white" />
              </div>
            </div>
            
            <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold text-white mb-8 font-heading leading-tight">
              Send Money <span className="text-brand-green-light">Globally</span>
            </h1>
            
            <p className="text-xl md:text-2xl text-white/90 mb-12 max-w-2xl mx-auto font-light leading-relaxed">
              Lightning-fast international transfers with live exchange rates and bank-level security
            </p>
            

          </div>
        </div>
      </div>

      <main className="container mx-auto px-4 py-4 -mt-4 relative z-20">
        <div className="max-w-2xl mx-auto">
          {/* Modern Progress Indicator */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-2 mb-3 backdrop-blur-sm">
            <div className="flex justify-center items-center">
              <div className="flex items-center justify-center w-full max-w-xl mx-auto">
                {[
                  { num: 1, label: "Amount", icon: Calculator },
                  { num: 2, label: "Recipient", icon: User },
                  { num: 3, label: "Payment", icon: CreditCard },
                  { num: 4, label: "Confirm", icon: CheckCircle }
                ].map((item, index) => (
                  <div key={item.num} className="flex items-center flex-1">
                    <div className="flex flex-col items-center">
                      <div className={`w-6 h-6 rounded-lg flex items-center justify-center border transition-all duration-300 ${
                        step >= item.num 
                          ? 'bg-brand-blue text-white border-transparent' 
                          : 'bg-gray-50 text-gray-400 border-gray-200'
                      }`}>
                        {step > item.num ? (
                          <CheckCircle className="h-3 w-3" />
                        ) : (
                          <item.icon className="h-3 w-3" />
                        )}
                      </div>
                      <p className={`text-xs mt-0.5 font-medium transition-colors duration-300 ${
                        step >= item.num ? 'text-brand-blue' : 'text-gray-500'
                      }`}>
                        {item.label}
                      </p>
                    </div>
                    {index < 3 && (
                      <div className="flex-1 mx-2">
                        <div className={`h-1 rounded-full transition-all duration-300 ${
                          step > item.num 
                            ? 'bg-brand-blue' 
                            : 'bg-gray-200'
                        }`}></div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Modern Step Content */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
            {/* Step Header */}
            <div className="bg-gray-50 px-4 py-3 text-center border-b border-gray-200">
              <div className="flex items-center justify-center mb-2">
                <div className="w-8 h-8 bg-brand-blue rounded-lg flex items-center justify-center">
                  {step === 1 && <Calculator className="h-4 w-4 text-white" />}
                  {step === 2 && <User className="h-4 w-4 text-white" />}
                  {step === 3 && <CreditCard className="h-4 w-4 text-white" />}
                  {step === 4 && <CheckCircle className="h-4 w-4 text-white" />}
                </div>
              </div>
              
              <h2 className="text-lg font-bold text-brand-charcoal-dark mb-1 font-heading">
                {step === 1 && "Enter Transfer Amount"}
                {step === 2 && "Recipient Information"} 
                {step === 3 && "Payment Method"}
                {step === 4 && "Confirm & Send"}
              </h2>
              
              <p className="text-lg text-brand-charcoal-light">
                {step === 1 && "Enter the amount you want to send with live exchange rates"}
                {step === 2 && "Provide your recipient's banking details"}
                {step === 3 && "Choose your preferred payment method"}
                {step === 4 && "Review and confirm your transfer details"}
              </p>
            </div>
            
            <div className="p-4 space-y-4">
              {/* Step 1: Modern Amount Input */}
              {step === 1 && (
                <div className="space-y-4">
                  {/* Send Amount Card */}
                  <div className="bg-gradient-to-r from-brand-blue/5 to-brand-green/5 rounded-lg p-4 border border-brand-blue/10">
                    <div className="flex items-center gap-3 mb-6">
                      <div className="w-10 h-10 bg-brand-blue rounded-xl flex items-center justify-center">
                        <DollarSign className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <h3 className="text-xl font-bold text-brand-charcoal-dark">You Send</h3>
                        <p className="text-sm text-brand-charcoal-light">Enter the amount to transfer</p>
                      </div>
                    </div>
                    
                    <div className="relative">
                      <Input
                        id="send-amount"
                        type="number"
                        placeholder="0.00"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        className="text-4xl md:text-5xl font-bold pr-36 h-20 text-center bg-white border-3 border-brand-blue/20 focus:border-brand-blue shadow-lg rounded-2xl text-brand-charcoal-dark placeholder:text-gray-300"
                      />
                      <div className="absolute right-6 top-1/2 -translate-y-1/2">
                        <SearchableCurrencySelector
                          value={sendCurrency}
                          onValueChange={setSendCurrency}
                          open={sendCurrencyOpen}
                          onOpenChange={setSendCurrencyOpen}
                          side="send"
                        />
                      </div>
                    </div>
                    
                    {/* Search Hint */}
                    <div className="text-center mt-2">
                      <p className="text-xs text-brand-charcoal-light flex items-center justify-center gap-1">
                        <Search className="w-3 h-3" />
                        Click currency to search from 30+ global currencies
                      </p>
                    </div>
                  </div>

                  {/* Enhanced Swap Button */}
                  <div className="flex justify-center relative">
                    <div className="bg-white rounded-full p-2 shadow-xl border border-gray-200">
                      <Button
                        onClick={swapCurrencies}
                        className="w-16 h-16 rounded-full bg-brand-orange hover:bg-brand-orange-dark text-white shadow-lg transform hover:scale-110 transition-all duration-300 border-0"
                      >
                        <ArrowUpDown className="h-6 w-6" />
                      </Button>
                    </div>
                  </div>

                  {/* Receive Amount Card */}
                  <div className="bg-gradient-to-r from-brand-green/5 to-brand-blue/5 rounded-2xl p-8 border border-brand-green/10">
                    <div className="flex items-center gap-3 mb-6">
                      <div className="w-10 h-10 bg-brand-green rounded-xl flex items-center justify-center">
                        <ArrowRight className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <h3 className="text-xl font-bold text-brand-charcoal-dark">Recipient Receives</h3>
                        <p className="text-sm text-brand-charcoal-light">Amount after conversion</p>
                      </div>
                    </div>
                    
                    <div className="relative">
                      <Input
                        id="receive-amount"
                        value={recipientAmount ? recipientAmount.toFixed(2) : "0.00"}
                        readOnly
                        className="text-4xl md:text-5xl font-bold pr-36 h-20 text-center bg-white/80 border-3 border-brand-green/20 shadow-lg rounded-2xl text-brand-charcoal-dark cursor-not-allowed"
                      />
                      <div className="absolute right-6 top-1/2 -translate-y-1/2">
                        <SearchableCurrencySelector
                          value={receiveCurrency}
                          onValueChange={setReceiveCurrency}
                          open={receiveCurrencyOpen}
                          onOpenChange={setReceiveCurrencyOpen}
                          side="receive"
                        />
                      </div>
                    </div>
                  </div>
                  
                  {/* Rate and Fee Information */}
                  <Card className="bg-gray-50 border-gray-200">
                      <CardContent className="p-6">
                        <div className="flex justify-between items-center mb-4">
                          <h3 className="font-semibold text-brand-blue">Transfer Details</h3>
                          <Button
                            onClick={handleRefreshRates}
                            variant="outline"
                            size="sm"
                            disabled={loading}
                            className="border-brand-blue text-brand-blue hover:bg-brand-blue hover:text-white font-semibold transition-all duration-300"
                          >
                            <RefreshCw className={`h-4 w-4 mr-1 ${loading ? 'animate-spin' : ''}`} />
                            Refresh
                          </Button>
                        </div>
                        <div className="grid md:grid-cols-2 gap-4">
                          <div className="flex justify-between items-center">
                            <span className="text-gray-600">Transfer fee:</span>
                            <span className="font-bold text-lg text-brand-blue">
                              {getCurrencySymbol(sendCurrency)}{transferFee.toFixed(2)}
                            </span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-gray-600">Exchange rate:</span>
                            <span className="font-bold text-lg text-brand-blue">
                              1 {sendCurrency} = {getCurrencySymbol(receiveCurrency)}{exchangeRate.toFixed(4)}
                            </span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                    
                    <Button 
                      onClick={nextStep} 
                      className="w-full h-14 text-lg bg-brand-orange hover:bg-brand-orange/90 text-white font-semibold rounded-xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300" 
                      disabled={!amount || parseFloat(amount) <= 0}
                    >
                      Continue to Recipient Details <ArrowRight className="ml-2 h-5 w-5" />
                    </Button>
                </div>
              )}

                {/* Step 2: Recipient Details */}
                {step === 2 && (
                  <div className="space-y-8">
                    <div className="grid md:grid-cols-2 gap-6">
                      <div className="space-y-3">
                        <Label htmlFor="first-name" className="text-base font-medium text-bridge-gray">First Name</Label>
                        <Input 
                          id="first-name" 
                          placeholder="John" 
                          value={recipientFirstName}
                          onChange={(e) => setRecipientFirstName(e.target.value)}
                          className="h-12 border-2 border-gray-200 focus:border-brand-blue" 
                        />
                      </div>
                      <div className="space-y-3">
                        <Label htmlFor="last-name" className="text-base font-medium text-bridge-gray">Last Name</Label>
                        <Input 
                          id="last-name" 
                          placeholder="Doe" 
                          value={recipientLastName}
                          onChange={(e) => setRecipientLastName(e.target.value)}
                          className="h-12 border-2 border-gray-200 focus:border-brand-blue" 
                        />
                      </div>
                    </div>
                    
                    <div className="space-y-3">
                      <Label htmlFor="bank-name" className="text-base font-medium text-bridge-gray">Bank Name</Label>
                      <Select value={recipientBank} onValueChange={setRecipientBank}>
                        <SelectTrigger className="h-12 border-2 border-gray-200 focus:border-brand-blue">
                          <SelectValue placeholder="Select recipient's bank" />
                        </SelectTrigger>
                        <SelectContent className="max-h-60 overflow-y-auto">
                          {/* African Banks */}
                          {receiveCurrency === "NGN" && (
                            <>
                              <SelectItem value="gtbank">Guaranty Trust Bank (GTBank)</SelectItem>
                              <SelectItem value="access">Access Bank</SelectItem>
                              <SelectItem value="firstbank">First Bank of Nigeria</SelectItem>
                              <SelectItem value="zenith">Zenith Bank</SelectItem>
                              <SelectItem value="uba">United Bank for Africa (UBA)</SelectItem>
                              <SelectItem value="fidelity">Fidelity Bank</SelectItem>
                              <SelectItem value="fcmb">First City Monument Bank</SelectItem>
                              <SelectItem value="sterling">Sterling Bank</SelectItem>
                              <SelectItem value="union">Union Bank</SelectItem>
                              <SelectItem value="wema">Wema Bank</SelectItem>
                            </>
                          )}
                          {receiveCurrency === "ZAR" && (
                            <>
                              <SelectItem value="standard_sa">Standard Bank</SelectItem>
                              <SelectItem value="absa">Absa Bank</SelectItem>
                              <SelectItem value="fnb_sa">First National Bank (FNB)</SelectItem>
                              <SelectItem value="nedbank">Nedbank</SelectItem>
                              <SelectItem value="capitec">Capitec Bank</SelectItem>
                            </>
                          )}
                          {receiveCurrency === "KES" && (
                            <>
                              <SelectItem value="kcb">Kenya Commercial Bank (KCB)</SelectItem>
                              <SelectItem value="equity_ke">Equity Bank</SelectItem>
                              <SelectItem value="coop_ke">Co-operative Bank</SelectItem>
                              <SelectItem value="standard_ke">Standard Chartered Kenya</SelectItem>
                              <SelectItem value="barclays_ke">Absa Bank Kenya</SelectItem>
                            </>
                          )}
                          
                          {/* US Banks */}
                          {receiveCurrency === "USD" && (
                            <>
                              <SelectItem value="chase">Chase Bank</SelectItem>
                              <SelectItem value="wells">Wells Fargo</SelectItem>
                              <SelectItem value="boa">Bank of America</SelectItem>
                              <SelectItem value="citibank">Citibank</SelectItem>
                              <SelectItem value="td_us">TD Bank</SelectItem>
                              <SelectItem value="pnc">PNC Bank</SelectItem>
                              <SelectItem value="usbank">U.S. Bank</SelectItem>
                              <SelectItem value="truist">Truist Bank</SelectItem>
                            </>
                          )}
                          
                          {/* European Banks */}
                          {receiveCurrency === "EUR" && (
                            <>
                              <SelectItem value="deutsche">Deutsche Bank</SelectItem>
                              <SelectItem value="commerzbank">Commerzbank</SelectItem>
                              <SelectItem value="bnp">BNP Paribas</SelectItem>
                              <SelectItem value="ing">ING Bank</SelectItem>
                              <SelectItem value="santander">Santander</SelectItem>
                              <SelectItem value="unicredit">UniCredit</SelectItem>
                              <SelectItem value="societe">Société Générale</SelectItem>
                            </>
                          )}
                          {receiveCurrency === "GBP" && (
                            <>
                              <SelectItem value="lloyds">Lloyds Bank</SelectItem>
                              <SelectItem value="barclays">Barclays</SelectItem>
                              <SelectItem value="hsbc">HSBC</SelectItem>
                              <SelectItem value="natwest">NatWest</SelectItem>
                              <SelectItem value="santander_uk">Santander UK</SelectItem>
                              <SelectItem value="nationwide">Nationwide</SelectItem>
                              <SelectItem value="halifax">Halifax</SelectItem>
                            </>
                          )}
                          
                          {/* Asian Banks */}
                          {receiveCurrency === "CNY" && (
                            <>
                              <SelectItem value="icbc">Industrial and Commercial Bank of China</SelectItem>
                              <SelectItem value="ccb">China Construction Bank</SelectItem>
                              <SelectItem value="boc">Bank of China</SelectItem>
                              <SelectItem value="abc">Agricultural Bank of China</SelectItem>
                              <SelectItem value="bocom">Bank of Communications</SelectItem>
                            </>
                          )}
                          {receiveCurrency === "INR" && (
                            <>
                              <SelectItem value="sbi">State Bank of India</SelectItem>
                              <SelectItem value="hdfc">HDFC Bank</SelectItem>
                              <SelectItem value="icici">ICICI Bank</SelectItem>
                              <SelectItem value="axis">Axis Bank</SelectItem>
                              <SelectItem value="kotak">Kotak Mahindra Bank</SelectItem>
                              <SelectItem value="pnb">Punjab National Bank</SelectItem>
                            </>
                          )}
                          {receiveCurrency === "JPY" && (
                            <>
                              <SelectItem value="mitsubishi">Mitsubishi UFJ Financial Group</SelectItem>
                              <SelectItem value="sumitomo">Sumitomo Mitsui Banking</SelectItem>
                              <SelectItem value="mizuho">Mizuho Financial Group</SelectItem>
                              <SelectItem value="resona">Resona Bank</SelectItem>
                            </>
                          )}
                          
                          {/* Middle Eastern Banks */}
                          {receiveCurrency === "AED" && (
                            <>
                              <SelectItem value="emirates_nbd">Emirates NBD</SelectItem>
                              <SelectItem value="adcb">Abu Dhabi Commercial Bank</SelectItem>
                              <SelectItem value="fab">First Abu Dhabi Bank</SelectItem>
                              <SelectItem value="mashreq">Mashreq Bank</SelectItem>
                              <SelectItem value="cbd">Commercial Bank of Dubai</SelectItem>
                            </>
                          )}
                          
                          {/* Canadian Banks */}
                          {receiveCurrency === "CAD" && (
                            <>
                              <SelectItem value="rbc">Royal Bank of Canada</SelectItem>
                              <SelectItem value="td_ca">TD Canada Trust</SelectItem>
                              <SelectItem value="scotiabank">Scotiabank</SelectItem>
                              <SelectItem value="bmo">Bank of Montreal</SelectItem>
                              <SelectItem value="cibc">Canadian Imperial Bank</SelectItem>
                            </>
                          )}
                          
                          {/* Australian Banks */}
                          {receiveCurrency === "AUD" && (
                            <>
                              <SelectItem value="commonwealth">Commonwealth Bank</SelectItem>
                              <SelectItem value="westpac">Westpac</SelectItem>
                              <SelectItem value="anz">ANZ Bank</SelectItem>
                              <SelectItem value="nab">National Australia Bank</SelectItem>
                              <SelectItem value="macquarie">Macquarie Bank</SelectItem>
                            </>
                          )}
                          
                          {/* Default for other currencies */}
                          {!["NGN", "USD", "EUR", "GBP", "CAD", "AUD", "CNY", "INR", "JPY", "AED", "ZAR", "KES"].includes(receiveCurrency) && (
                            <>
                              <SelectItem value="major_bank">Major Local Bank</SelectItem>
                              <SelectItem value="international_bank">International Bank</SelectItem>
                              <SelectItem value="hsbc_global">HSBC</SelectItem>
                              <SelectItem value="citibank_global">Citibank</SelectItem>
                              <SelectItem value="standard_chartered">Standard Chartered</SelectItem>
                            </>
                          )}
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div className="space-y-3">
                      <Label htmlFor="account-number" className="text-base font-medium text-bridge-gray">Account Number</Label>
                      <Input 
                        id="account-number" 
                        placeholder="Enter account number" 
                        value={recipientAccount}
                        onChange={(e) => setRecipientAccount(e.target.value)}
                        className="h-12 border-2 border-gray-200 focus:border-brand-blue" 
                      />
                    </div>

                    {/* Additional Banking Details by Region */}
                    {(receiveCurrency === "USD") && (
                      <div className="space-y-3">
                        <Label htmlFor="routing-number" className="text-base font-medium text-bridge-gray">Routing Number (ABA)</Label>
                        <Input 
                          id="routing-number" 
                          placeholder="021000021" 
                          value={recipientRouting}
                          onChange={(e) => setRecipientRouting(e.target.value)}
                          className="h-12 border-2 border-gray-200 focus:border-brand-blue" 
                        />
                      </div>
                    )}

                    {receiveCurrency === "CAD" && (
                      <div className="grid md:grid-cols-2 gap-4">
                        <div className="space-y-3">
                          <Label htmlFor="transit-number" className="text-base font-medium text-bridge-gray">Transit Number</Label>
                          <Input 
                            id="transit-number" 
                            placeholder="12345" 
                            className="h-12 border-2 border-gray-200 focus:border-brand-blue" 
                          />
                        </div>
                        <div className="space-y-3">
                          <Label htmlFor="institution-number" className="text-base font-medium text-bridge-gray">Institution Number</Label>
                          <Input 
                            id="institution-number" 
                            placeholder="001" 
                            className="h-12 border-2 border-gray-200 focus:border-brand-blue" 
                          />
                        </div>
                      </div>
                    )}

                    {receiveCurrency === "GBP" && (
                      <div className="space-y-3">
                        <Label htmlFor="sort-code" className="text-base font-medium text-bridge-gray">Sort Code</Label>
                        <Input 
                          id="sort-code" 
                          placeholder="12-34-56" 
                          className="h-12 border-2 border-gray-200 focus:border-brand-blue" 
                        />
                      </div>
                    )}

                    {receiveCurrency === "EUR" && (
                      <div className="space-y-3">
                        <Label htmlFor="iban" className="text-base font-medium text-bridge-gray">IBAN</Label>
                        <Input 
                          id="iban" 
                          placeholder="DE89 3704 0044 0532 0130 00" 
                          className="h-12 border-2 border-gray-200 focus:border-brand-blue" 
                        />
                      </div>
                    )}

                    {receiveCurrency === "AUD" && (
                      <div className="space-y-3">
                        <Label htmlFor="bsb" className="text-base font-medium text-bridge-gray">BSB Code</Label>
                        <Input 
                          id="bsb" 
                          placeholder="123-456" 
                          className="h-12 border-2 border-gray-200 focus:border-brand-blue" 
                        />
                      </div>
                    )}

                    {receiveCurrency === "NZD" && (
                      <div className="space-y-3">
                        <Label htmlFor="nz-bank-code" className="text-base font-medium text-bridge-gray">Bank Code</Label>
                        <Input 
                          id="nz-bank-code" 
                          placeholder="12-3456-1234567-12" 
                          className="h-12 border-2 border-gray-200 focus:border-brand-blue" 
                        />
                      </div>
                    )}

                    {receiveCurrency === "INR" && (
                      <div className="space-y-3">
                        <Label htmlFor="ifsc" className="text-base font-medium text-bridge-gray">IFSC Code</Label>
                        <Input 
                          id="ifsc" 
                          placeholder="SBIN0000123" 
                          className="h-12 border-2 border-gray-200 focus:border-brand-blue" 
                        />
                      </div>
                    )}

                    {receiveCurrency === "ZAR" && (
                      <div className="space-y-3">
                        <Label htmlFor="branch-code" className="text-base font-medium text-bridge-gray">Branch Code</Label>
                        <Input 
                          id="branch-code" 
                          placeholder="051001" 
                          className="h-12 border-2 border-gray-200 focus:border-brand-blue" 
                        />
                      </div>
                    )}

                    {["CNY", "JPY", "KRW", "THB", "MYR", "PHP", "SGD", "HKD"].includes(receiveCurrency) && (
                      <div className="space-y-3">
                        <Label htmlFor="swift-code" className="text-base font-medium text-bridge-gray">SWIFT/BIC Code</Label>
                        <Input 
                          id="swift-code" 
                          placeholder="BKCHCNBJ" 
                          className="h-12 border-2 border-gray-200 focus:border-brand-blue" 
                        />
                      </div>
                    )}
                    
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
                        disabled={!recipientFirstName || !recipientLastName || !recipientBank || !recipientAccount}
                        className="flex-1 h-12 text-lg bg-brand-orange hover:bg-brand-orange/90 text-white font-semibold rounded-xl disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Continue to Payment <ArrowRight className="ml-2 h-5 w-5" />
                      </Button>
                    </div>
                  </div>
                )}

                {/* Step 3: Payment Method */}
                {step === 3 && (
                  <div className="space-y-8">
                    <div className="text-center mb-6">
                      <h3 className="text-xl font-semibold text-brand-blue mb-2">Choose Payment Method</h3>
                      <p className="text-gray-600">How would you like to fund this transfer?</p>
                    </div>

                    <div className="grid md:grid-cols-3 gap-4">
                      {/* Bank Account */}
                      <Card 
                        className={`cursor-pointer transition-all duration-300 hover:shadow-lg ${
                          paymentMethod === 'bank' ? 'border-2 border-brand-blue bg-brand-blue/10/50' : 'border border-gray-200'
                        }`}
                        onClick={() => setPaymentMethod('bank')}
                      >
                        <CardContent className="p-6 text-center">
                          <Building2 className={`h-8 w-8 mx-auto mb-3 ${paymentMethod === 'bank' ? 'text-brand-blue' : 'text-gray-400'}`} />
                          <h4 className="font-semibold mb-2">Bank Account</h4>
                          <p className="text-sm text-gray-600">Direct bank transfer</p>
                          <p className="text-xs text-green-600 mt-1">Lowest fees</p>
                        </CardContent>
                      </Card>

                      {/* Debit Card */}
                      <Card 
                        className={`cursor-pointer transition-all duration-300 hover:shadow-lg ${
                          paymentMethod === 'card' ? 'border-2 border-brand-blue bg-brand-blue/10/50' : 'border border-gray-200'
                        }`}
                        onClick={() => setPaymentMethod('card')}
                      >
                        <CardContent className="p-6 text-center">
                          <CreditCard className={`h-8 w-8 mx-auto mb-3 ${paymentMethod === 'card' ? 'text-brand-blue' : 'text-gray-400'}`} />
                          <h4 className="font-semibold mb-2">Debit Card</h4>
                          <p className="text-sm text-gray-600">Instant transfer</p>
                          <p className="text-xs text-blue-600 mt-1">Fastest option</p>
                        </CardContent>
                      </Card>

                      {/* Mobile Wallet */}
                      <Card 
                        className={`cursor-pointer transition-all duration-300 hover:shadow-lg ${
                          paymentMethod === 'wallet' ? 'border-2 border-brand-blue bg-brand-blue/10/50' : 'border border-gray-200'
                        }`}
                        onClick={() => setPaymentMethod('wallet')}
                      >
                        <CardContent className="p-6 text-center">
                          <Smartphone className={`h-8 w-8 mx-auto mb-3 ${paymentMethod === 'wallet' ? 'text-brand-blue' : 'text-gray-400'}`} />
                          <h4 className="font-semibold mb-2">Mobile Wallet</h4>
                          <p className="text-sm text-gray-600">Opay, PalmPay, Kuda</p>
                          <p className="text-xs text-purple-600 mt-1">Convenient</p>
                        </CardContent>
                      </Card>
                    </div>

                    {/* Payment Details Form */}
                    {paymentMethod && (
                      <Card className="bg-gray-50 border border-gray-200">
                        <CardContent className="p-6">
                          {paymentMethod === 'bank' && (
                            <div className="space-y-4">
                              <h4 className="font-semibold text-brand-blue">Bank Account Details</h4>
                              <div className="grid md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                  <Label htmlFor="sender-bank">Your Bank</Label>
                                  <Select value={senderBank} onValueChange={setSenderBank}>
                                    <SelectTrigger>
                                      <SelectValue placeholder="Select your bank" />
                                    </SelectTrigger>
                                    <SelectContent className="max-h-60 overflow-y-auto">
                                      {sendCurrency === "NGN" && (
                                        <>
                                          <SelectItem value="gtbank">Guaranty Trust Bank (GTBank)</SelectItem>
                                          <SelectItem value="access">Access Bank</SelectItem>
                                          <SelectItem value="firstbank">First Bank of Nigeria</SelectItem>
                                          <SelectItem value="zenith">Zenith Bank</SelectItem>
                                          <SelectItem value="uba">United Bank for Africa (UBA)</SelectItem>
                                          <SelectItem value="fidelity">Fidelity Bank</SelectItem>
                                          <SelectItem value="fcmb">First City Monument Bank</SelectItem>
                                          <SelectItem value="sterling">Sterling Bank</SelectItem>
                                        </>
                                      )}
                                      {sendCurrency === "USD" && (
                                        <>
                                          <SelectItem value="chase">Chase Bank</SelectItem>
                                          <SelectItem value="wells">Wells Fargo</SelectItem>
                                          <SelectItem value="boa">Bank of America</SelectItem>
                                          <SelectItem value="citibank">Citibank</SelectItem>
                                          <SelectItem value="pnc">PNC Bank</SelectItem>
                                          <SelectItem value="usbank">U.S. Bank</SelectItem>
                                        </>
                                      )}
                                      {sendCurrency === "EUR" && (
                                        <>
                                          <SelectItem value="deutsche">Deutsche Bank</SelectItem>
                                          <SelectItem value="bnp">BNP Paribas</SelectItem>
                                          <SelectItem value="ing">ING Bank</SelectItem>
                                          <SelectItem value="santander">Santander</SelectItem>
                                        </>
                                      )}
                                      {sendCurrency === "GBP" && (
                                        <>
                                          <SelectItem value="lloyds">Lloyds Bank</SelectItem>
                                          <SelectItem value="barclays">Barclays</SelectItem>
                                          <SelectItem value="hsbc">HSBC</SelectItem>
                                          <SelectItem value="natwest">NatWest</SelectItem>
                                        </>
                                      )}
                                      {sendCurrency === "CAD" && (
                                        <>
                                          <SelectItem value="rbc">Royal Bank of Canada</SelectItem>
                                          <SelectItem value="td_ca">TD Canada Trust</SelectItem>
                                          <SelectItem value="scotiabank">Scotiabank</SelectItem>
                                          <SelectItem value="bmo">Bank of Montreal</SelectItem>
                                        </>
                                      )}
                                      {sendCurrency === "AUD" && (
                                        <>
                                          <SelectItem value="commonwealth">Commonwealth Bank</SelectItem>
                                          <SelectItem value="westpac">Westpac</SelectItem>
                                          <SelectItem value="anz">ANZ Bank</SelectItem>
                                          <SelectItem value="nab">National Australia Bank</SelectItem>
                                        </>
                                      )}
                                      {!["NGN", "USD", "EUR", "GBP", "CAD", "AUD"].includes(sendCurrency) && (
                                        <>
                                          <SelectItem value="major_bank">Major Local Bank</SelectItem>
                                          <SelectItem value="international_bank">International Bank</SelectItem>
                                          <SelectItem value="hsbc_global">HSBC</SelectItem>
                                          <SelectItem value="citibank_global">Citibank</SelectItem>
                                        </>
                                      )}
                                    </SelectContent>
                                  </Select>
                                </div>
                                <div className="space-y-2">
                                  <Label htmlFor="sender-account">Account Number</Label>
                                  <Input 
                                    id="sender-account" 
                                    placeholder="Your account number"
                                    value={senderAccount}
                                    onChange={(e) => setSenderAccount(e.target.value)}
                                  />
                                </div>
                              </div>
                            </div>
                          )}

                          {paymentMethod === 'card' && (
                            <div className="space-y-4">
                              <h4 className="font-semibold text-brand-blue">Debit Card Details</h4>
                              <div className="grid md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                  <Label htmlFor="card-number">Card Number</Label>
                                  <Input 
                                    id="card-number" 
                                    placeholder="1234 5678 9012 3456"
                                    value={cardNumber}
                                    onChange={(e) => setCardNumber(e.target.value)}
                                  />
                                </div>
                                <div className="space-y-2">
                                  <Label htmlFor="card-expiry">Expiry Date</Label>
                                  <Input id="card-expiry" placeholder="MM/YY" />
                                </div>
                              </div>
                              <div className="grid md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                  <Label htmlFor="card-cvv">CVV</Label>
                                  <Input id="card-cvv" placeholder="123" type="password" />
                                </div>
                                <div className="space-y-2">
                                  <Label htmlFor="card-name">Cardholder Name</Label>
                                  <Input id="card-name" placeholder="John Doe" />
                                </div>
                              </div>
                            </div>
                          )}

                          {paymentMethod === 'wallet' && (
                            <div className="space-y-4">
                              <h4 className="font-semibold text-brand-blue">Mobile Wallet</h4>
                              <div className="space-y-2">
                                <Label htmlFor="wallet-phone">Phone Number</Label>
                                <Input id="wallet-phone" placeholder="+234 xxx xxx xxxx" />
                              </div>
                              <div className="space-y-2">
                                <Label htmlFor="wallet-pin">Wallet PIN</Label>
                                <Input id="wallet-pin" placeholder="Enter your wallet PIN" type="password" />
                              </div>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    )}
                    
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
                        disabled={!paymentMethod}
                        className="flex-1 h-12 text-lg bg-brand-orange hover:bg-brand-orange/90 text-white font-semibold rounded-xl disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Continue to Review <ArrowRight className="ml-2 h-5 w-5" />
                      </Button>
                    </div>
                  </div>
                )}

                {/* Step 4: Confirmation */}
                {step === 4 && (
                  <div className="space-y-8">
                    <Card className="bg-gray-50 border-gray-200">
                      <CardContent className="p-8">
                        <div className="space-y-6">
                          <div className="text-center">
                            <h3 className="text-2xl font-bold text-brand-blue mb-2">Transfer Summary</h3>
                            <p className="text-gray-600">Please review your transfer details</p>
                          </div>
                          
                          <div className="space-y-4">
                            <div className="flex justify-between items-center py-2 border-b border-gray-200">
                              <span className="text-gray-600 text-lg">You send:</span>
                              <span className="font-bold text-2xl text-brand-blue">
                                {getCurrencySymbol(sendCurrency)}{parseFloat(amount || "0").toLocaleString()}
                              </span>
                            </div>
                            <div className="flex justify-between items-center py-2 border-b border-gray-200">
                              <span className="text-gray-600 text-lg">Transfer fee:</span>
                              <span className="font-bold text-xl text-bridge-gray">
                                {getCurrencySymbol(sendCurrency)}{transferFee.toFixed(2)}
                              </span>
                            </div>
                            <div className="flex justify-between items-center py-2 border-b-2 border-brand-blue/30">
                              <span className="text-gray-600 text-lg">Total cost:</span>
                              <span className="font-bold text-xl text-brand-blue">
                                {getCurrencySymbol(sendCurrency)}{(parseFloat(amount || "0") + transferFee).toFixed(2)}
                              </span>
                            </div>
                            <div className="flex justify-between items-center py-4 bg-brand-green/10 rounded-lg px-4">
                              <span className="text-gray-600 text-lg">Recipient receives:</span>
                              <span className="font-bold text-3xl text-bridge-orange">
                                {getCurrencySymbol(receiveCurrency)} {recipientAmount.toFixed(2)}
                              </span>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    {/* Security Features */}
                    <div className="grid md:grid-cols-3 gap-4">
                      <div className="flex items-center gap-3 p-4 bg-green-50 rounded-lg border border-green-200">
                        <Shield className="h-6 w-6 text-green-600" />
                        <div>
                          <p className="font-medium text-green-800">Secure Transfer</p>
                          <p className="text-sm text-green-600">256-bit encryption</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 p-4 bg-blue-50 rounded-lg border border-blue-200">
                        <Clock className="h-6 w-6 text-blue-600" />
                        <div>
                          <p className="font-medium text-blue-800">Fast Delivery</p>
                          <p className="text-sm text-blue-600">Same day or next day</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 p-4 bg-purple-50 rounded-lg border border-purple-200">
                        <CreditCard className="h-6 w-6 text-purple-600" />
                        <div>
                          <p className="font-medium text-purple-800">Low Fees</p>
                          <p className="text-sm text-purple-600">Starting at 1.5%</p>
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
                        onClick={processTransfer}
                        disabled={processing}
                        className="flex-1 h-12 text-lg bg-gradient-to-r from-brand-orange to-brand-orange/90 hover:from-brand-orange/90 hover:to-brand-orange text-white font-bold rounded-xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
                      >
                        {processing ? (
                          <>
                            <RefreshCw className="animate-spin h-5 w-5 mr-2" />
                            Processing Transfer...
                          </>
                        ) : (
                          <>
                            Send Money Now <ArrowRight className="ml-2 h-5 w-5" />
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                )}
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default SendMoney;
