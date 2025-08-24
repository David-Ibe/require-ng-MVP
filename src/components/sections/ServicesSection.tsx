import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ArrowRight, Send, TrendingUp, Users, Wallet, Coins, ArrowLeft, CheckCircle, ArrowUpDown, Sparkles, Zap, TrendingDown, Info, AlertCircle, Clock, Shield, Globe, Star, Search, ChevronDown, X } from "lucide-react";
import ExchangeRateWidget from "@/components/ExchangeRateWidget";
import { useNavigate } from "react-router-dom";
import Flag from 'react-world-flags';
import { useState, useEffect, useMemo, useContext } from "react";
import { toast } from "sonner";
import AuthModal from "@/components/ui/auth-modal";
import axios from "axios";
import CryptoIcon from "@/components/ui/CryptoIcon";
import { useAuth } from "@/contexts/AuthContext";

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

const ServicesSection = () => {
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();
  
  // Send Money States
  const [sendMoneyStep, setSendMoneyStep] = useState(0);
  const [sendAmount, setSendAmount] = useState("");
  const [sendCurrency, setSendCurrency] = useState("NGN");
  const [receiveCurrency, setReceiveCurrency] = useState("USD");
  const [recipientName, setRecipientName] = useState("");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [recipientPhone, setRecipientPhone] = useState("");
  const [recipientCountry, setRecipientCountry] = useState("");
  const [recipientBank, setRecipientBank] = useState("");
  const [recipientAccount, setRecipientAccount] = useState("");
  const [transferFee, setTransferFee] = useState(0);
  const [exchangeRate, setExchangeRate] = useState(0);
  const [isCurrencySwitched, setIsCurrencySwitched] = useState(false);
  const [showRateAlert, setShowRateAlert] = useState(false);
  const [rateChange, setRateChange] = useState(0);
  const [bestRate, setBestRate] = useState(0);
  const [transferSpeed, setTransferSpeed] = useState('standard');
  const [suggestedAmounts, setSuggestedAmounts] = useState([]);
  const [popularPairs, setPopularPairs] = useState([]);
  
  // Currency search states
  const [sendCurrencyOpen, setSendCurrencyOpen] = useState(false);
  const [receiveCurrencyOpen, setReceiveCurrencyOpen] = useState(false);

  // Sell Crypto States
  const [sellCryptoStep, setSellCryptoStep] = useState(0);
  
  // Debug logging
  console.log('ServicesSection rendered, sendMoneyStep:', sendMoneyStep, 'sellCryptoStep:', sellCryptoStep);
  const [selectedCrypto, setSelectedCrypto] = useState("USDT");
  const [cryptoAmount, setCryptoAmount] = useState("");
  const [selectedNetwork, setSelectedNetwork] = useState("TRC20");
  const [bankAccount, setBankAccount] = useState("");
  const [bankName, setBankName] = useState("");
  const [accountName, setAccountName] = useState("");
  const [cryptoExchangeRate, setCryptoExchangeRate] = useState(1535.17);
  const [cryptoFee, setCryptoFee] = useState(0);

  // Auth Modal States
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authModalData, setAuthModalData] = useState(null);
  const [authModalService, setAuthModalService] = useState("");

  // Live Crypto Rates State
  const [cryptoRates, setCryptoRates] = useState({});
  const [isLoadingRates, setIsLoadingRates] = useState(false);

  // Fetch live crypto rates
  const fetchCryptoRates = async () => {
    setIsLoadingRates(true);
    try {
      // Using CoinGecko API for live rates
      const response = await axios.get('https://api.coingecko.com/api/v3/simple/price', {
        params: {
          ids: 'tether,bitcoin,ethereum,binancecoin,solana,ripple,cardano,polkadot,matic-network,litecoin',
          vs_currencies: 'usd',
          include_24hr_change: true
        }
      });

      if (response.data) {
        const rates = {};
        const cryptoMapping = {
          'tether': 'USDT',
          'bitcoin': 'BTC',
          'ethereum': 'ETH',
          'binancecoin': 'BNB',
          'solana': 'SOL',
          'ripple': 'XRP',
          'cardano': 'ADA',
          'polkadot': 'DOT',
          'matic-network': 'MATIC',
          'litecoin': 'LTC'
        };

        // Convert USD rates to NGN (using approximate USD/NGN rate)
        const usdToNgn = 1535; // Approximate USD to NGN rate
        Object.keys(response.data).forEach(coinId => {
          const symbol = cryptoMapping[coinId];
          if (symbol) {
            rates[symbol] = response.data[coinId].usd * usdToNgn;
          }
        });

        setCryptoRates(rates);
      }
    } catch (error) {
      console.error('Error fetching crypto rates:', error);
      // Fallback to approximate rates if API fails
      const fallbackRates = {
        USDT: 1535.17,
        BTC: 85000000,
        ETH: 4500000,
        BNB: 320000,
        SOL: 85000,
        XRP: 850,
        ADA: 650,
        DOT: 8500,
        MATIC: 850,
        LTC: 85000
      };
      setCryptoRates(fallbackRates);
    } finally {
      setIsLoadingRates(false);
    }
  };

  // Fetch rates on component mount
  useEffect(() => {
    fetchCryptoRates();
  }, []);

  // Update crypto exchange rate when selected crypto changes or rates update
  useEffect(() => {
    if (cryptoRates[selectedCrypto]) {
      setCryptoExchangeRate(parseFloat(cryptoRates[selectedCrypto].toFixed(2)));
    }
  }, [selectedCrypto, cryptoRates]);

  // Refresh rates every 5 minutes
  useEffect(() => {
    const interval = setInterval(() => {
      fetchCryptoRates();
    }, 300000); // 5 minutes

    return () => clearInterval(interval);
  }, []);

  // Live exchange rate calculations
  useEffect(() => {
    const fetchLiveRates = async () => {
      try {
        // Fetch live rates from a reliable API
        const response = await fetch('https://api.exchangerate-api.com/v4/latest/USD');
        const data = await response.json();
        
        if (data.rates) {
          // Calculate cross-rates for all currency pairs
          const rates = data.rates;
          const ngnRate = rates.NGN || 1500; // Fallback if NGN not available
          
          // Build comprehensive rate matrix
          const rateMatrix = {
            'NGN_USD': 1 / ngnRate,
            'NGN_EUR': (1 / ngnRate) * rates.EUR,
            'NGN_GBP': (1 / ngnRate) * rates.GBP,
            'NGN_CAD': (1 / ngnRate) * rates.CAD,
            'NGN_AUD': (1 / ngnRate) * rates.AUD,
            'USD_NGN': ngnRate,
            'USD_EUR': rates.EUR,
            'USD_GBP': rates.GBP,
            'USD_CAD': rates.CAD,
            'USD_AUD': rates.AUD,
            'EUR_NGN': ngnRate / rates.EUR,
            'EUR_USD': 1 / rates.EUR,
            'EUR_GBP': rates.GBP / rates.EUR,
            'GBP_NGN': ngnRate / rates.GBP,
            'GBP_USD': 1 / rates.GBP,
            'GBP_EUR': rates.EUR / rates.GBP
          };
          
          const rateKey = `${sendCurrency}_${receiveCurrency}`;
          const liveRate = rateMatrix[rateKey] || 1;
          
          setExchangeRate(liveRate);
          
          // Calculate fee (aligned with business model - minimal fees)
          const feeRate = 0.01; // 1% minimal fee (subsidized by crypto arbitrage)
          setTransferFee(parseFloat(sendAmount || "0") * feeRate);
        }
      } catch (error) {
        console.log('Using fallback rates');
        // Fallback to reasonable rates if API fails
        const fallbackRates = {
          'NGN_USD': 1/1500,
          'NGN_EUR': 1/1650,
          'NGN_GBP': 1/1900,
          'USD_NGN': 1500,
          'USD_EUR': 0.85,
          'USD_GBP': 0.73,
          'EUR_NGN': 1650,
          'EUR_USD': 1.18,
          'EUR_GBP': 0.86,
          'GBP_NGN': 1900,
          'GBP_USD': 1.37,
          'GBP_EUR': 1.16
        };
        
        const rateKey = `${sendCurrency}_${receiveCurrency}`;
        const fallbackRate = fallbackRates[rateKey] || 1;
        setExchangeRate(fallbackRate);
        setTransferFee(parseFloat(sendAmount || "0") * 0.01);
      }
    };
    
    if (sendAmount && parseFloat(sendAmount) > 0) {
      fetchLiveRates();
    }
  }, [sendAmount, sendCurrency, receiveCurrency]);

  // Check if amount meets minimum requirement (10 USD equivalent)
  const isAmountValid = () => {
    if (!sendAmount || parseFloat(sendAmount) <= 0) return false;
    
    // Convert amount to USD equivalent for validation
    const amountInUSD = sendCurrency === 'USD' 
      ? parseFloat(sendAmount)
      : parseFloat(sendAmount) * (exchangeRate || 1);
    
    return amountInUSD >= 10;
  };

  // Get minimum amount in selected currency
  const getMinimumAmount = () => {
    if (sendCurrency === 'USD') return 10;
    
    // Convert 10 USD to selected currency
    const usdToSelectedRate = sendCurrency === 'USD' ? 1 : (1 / (exchangeRate || 1));
    return (10 * usdToSelectedRate).toFixed(2);
  };

  // Generate smart suggested amounts
  const generateSuggestedAmounts = (fromCurrency, toCurrency) => {
    const baseAmounts = {
      'NGN': [5000, 10000, 25000, 50000, 100000],
      'USD': [10, 25, 50, 100, 250],
      'EUR': [10, 25, 50, 100, 200],
      'GBP': [10, 20, 50, 100, 200]
    };
    
    return baseAmounts[fromCurrency] || [100, 250, 500, 1000, 2500];
  };

  // Get transfer speed options
  const getTransferSpeedOptions = () => {
    const amount = parseFloat(sendAmount) || 0;
    const rateKey = `${sendCurrency}_${receiveCurrency}`;
    
    return [
      {
        id: 'instant',
        name: 'Instant',
        time: '0-2 hours',
        fee: transferFee * 1.5,
        available: amount <= 50000,
        icon: <Zap className="h-4 w-4" />
      },
      {
        id: 'express',
        name: 'Express',
        time: '2-4 hours',
        fee: transferFee * 1.2,
        available: amount <= 200000,
        icon: <Clock className="h-4 w-4" />
      },
      {
        id: 'standard',
        name: 'Standard',
        time: '1-2 days',
        fee: transferFee,
        available: true,
        icon: <Shield className="h-4 w-4" />
      }
    ];
  };

  useEffect(() => {
    if (cryptoAmount && parseFloat(cryptoAmount) > 0) {
      const amount = parseFloat(cryptoAmount);
      setCryptoFee(amount * cryptoExchangeRate * 0.01); // 1% fee
    }
  }, [cryptoAmount, cryptoExchangeRate]);

  const handleSendMoney = () => {
    if (sendMoneyStep === 1) {
      if (!sendAmount || parseFloat(sendAmount) < 10) {
        toast.error("Please enter a valid amount (minimum $10)");
        return;
      }
      setSendMoneyStep(2);
    } else if (sendMoneyStep === 2) {
      if (!recipientName || !recipientEmail || !recipientPhone || !recipientCountry) {
        toast.error("Please fill in all recipient details");
        return;
      }
      setSendMoneyStep(3);
    } else if (sendMoneyStep === 3) {
      if (!recipientBank || !recipientAccount) {
        toast.error("Please fill in bank details");
        return;
      }
      
      const transactionData = {
        amount: sendAmount,
        sendCurrency,
        receiveCurrency,
        recipientName,
        recipientEmail,
        recipientPhone,
        recipientCountry,
        recipientBank,
        recipientAccount,
        transferFee,
        exchangeRate
      };
      
      // If user is authenticated, continue directly to transaction completion
      if (isAuthenticated) {
        navigate("/continue-transaction", { 
          state: { 
            service: "send-money",
            data: transactionData
          }
        });
      } else {
        // If not authenticated, show auth modal
        setAuthModalData(transactionData);
        setAuthModalService("send-money");
        setShowAuthModal(true);
      }
    }
  };

  const handleSellCrypto = () => {
    if (sellCryptoStep === 1) {
      if (!cryptoAmount || parseFloat(cryptoAmount) < 1) {
        toast.error("Please enter a valid amount (minimum 1 USDT)");
        return;
      }
      setSellCryptoStep(2);
    } else if (sellCryptoStep === 2) {
      if (!bankAccount || !bankName || !accountName) {
        toast.error("Please fill in all bank details");
        return;
      }
      setSellCryptoStep(3);
    } else if (sellCryptoStep === 3) {
      const transactionData = {
        cryptoAmount,
        selectedCrypto,
        selectedNetwork,
        bankAccount,
        bankName,
        accountName,
        cryptoExchangeRate,
        cryptoFee
      };
      
      // If user is authenticated, continue directly to transaction completion
      if (isAuthenticated) {
        navigate("/continue-transaction", { 
          state: { 
            service: "sell-crypto",
            data: transactionData
          }
        });
      } else {
        // If not authenticated, navigate to signup
        navigate("/signup", { 
          state: { 
            service: "sell-crypto",
            data: transactionData
          }
        });
      }
    }
  };

  const resetSendMoney = () => {
    setSendMoneyStep(1);
    setSendAmount("");
    setSendCurrency("NGN");
    setReceiveCurrency("USD");
    setIsCurrencySwitched(false);
    setRecipientName("");
    setRecipientEmail("");
    setRecipientPhone("");
    setRecipientCountry("");
    setRecipientBank("");
    setRecipientAccount("");
  };

  const switchCurrencies = () => {
    const temp = sendCurrency;
    setSendCurrency(receiveCurrency);
    setReceiveCurrency(temp);
    setIsCurrencySwitched(!isCurrencySwitched);
  };

  const resetSellCrypto = () => {
    setSellCryptoStep(1);
    setCryptoAmount("");
    setBankAccount("");
    setBankName("");
    setAccountName("");
  };

  // Auth Modal Handlers
  const handleSignUp = () => {
    setShowAuthModal(false);
    navigate("/signup", { 
      state: { 
        service: authModalService,
        data: authModalData
      }
    });
  };

  const handleSignIn = () => {
    setShowAuthModal(false);
    navigate("/signin", { 
      state: { 
        service: authModalService,
        data: authModalData
      }
    });
  };

  const handleCloseAuthModal = () => {
    setShowAuthModal(false);
    setAuthModalData(null);
    setAuthModalService("");
  };

  const nigerianBanks = [
    { code: "044", name: "Access Bank" },
    { code: "057", name: "Zenith Bank" },
    { code: "011", name: "First Bank" },
    { code: "058", name: "GT Bank" },
    { code: "033", name: "UBA" },
    { code: "214", name: "FCMB" },
    { code: "070", name: "Fidelity Bank" },
    { code: "050", name: "Ecobank" }
  ];

  const countries = [
    { code: "US", name: "United States" },
    { code: "GB", name: "United Kingdom" },
    { code: "CA", name: "Canada" },
    { code: "AU", name: "Australia" },
    { code: "DE", name: "Germany" },
    { code: "FR", name: "France" },
    { code: "NL", name: "Netherlands" },
    { code: "SG", name: "Singapore" }
  ];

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

  // Simple Currency Selector Component
  const CurrencySelector = ({ 
    value, 
    onValueChange, 
    open, 
    onOpenChange, 
    side = "send"
  }: {
    value: string;
    onValueChange: (value: string) => void;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    side?: "send" | "receive";
  }) => {
    const selectedCurrency = currencies.find(c => c.code === value) || currencies[0];
    const borderColor = side === "send" ? "border-brand-blue/30" : "border-brand-green/30";
    const textColor = side === "send" ? "text-brand-blue" : "text-brand-green";

    return (
      <Popover open={open} onOpenChange={onOpenChange}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className={`w-32 h-12 border-2 ${borderColor} bg-white hover:bg-gray-50 text-lg font-bold ${textColor} shadow-sm hover:shadow-md transition-all duration-200 rounded-lg justify-between`}
          >
            <div className="flex items-center gap-2">
              <FlagIcon currency={selectedCurrency} />
              <span className="font-bold text-lg">{value}</span>
            </div>
            <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[350px] p-0 border border-gray-200 shadow-lg rounded-lg">
          <Command>
            <div className="flex items-center px-3 py-2 border-b border-gray-200 bg-gray-50">
              <Search className="mr-2 h-4 w-4 shrink-0 text-brand-blue" />
              <CommandInput 
                placeholder="Search currencies..." 
                className="flex-1 bg-transparent border-0 focus:ring-0 text-sm" 
              />
            </div>
            <CommandList className="max-h-[250px]">
              <CommandEmpty>No currency found.</CommandEmpty>
              
              {currencies.map((currency) => (
                <CommandItem
                  key={currency.code}
                  value={`${currency.code} ${currency.name}`}
                  onSelect={() => {
                    onValueChange(currency.code);
                    onOpenChange(false);
                  }}
                  className="flex items-center gap-3 p-3 cursor-pointer hover:bg-gray-50"
                >
                  <FlagIcon currency={currency} />
                  <div className="flex flex-col">
                    <span className="font-bold text-brand-charcoal-dark">{currency.code}</span>
                    <span className="text-xs text-brand-charcoal-light">{currency.name}</span>
                  </div>
                </CommandItem>
              ))}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    );
  };

  const cryptos = [
    { 
      symbol: "USDT", 
      name: "Tether", 
      networks: ["TRC20", "ERC20", "BEP20"], 
      color: "#26A17B"
    },
    { 
      symbol: "BTC", 
      name: "Bitcoin", 
      networks: ["BTC", "Lightning"], 
      color: "#F7931A"
    },
    { 
      symbol: "ETH", 
      name: "Ethereum", 
      networks: ["ERC20", "Polygon", "Arbitrum"], 
      color: "#627EEA"
    },
    { 
      symbol: "BNB", 
      name: "Binance Coin", 
      networks: ["BEP20", "BSC"], 
      color: "#F3BA2F"
    },
    { 
      symbol: "SOL", 
      name: "Solana", 
      networks: ["SOL", "SPL"], 
      color: "#14F195"
    },
    { 
      symbol: "XRP", 
      name: "Ripple", 
      networks: ["XRP", "XRP Ledger"], 
      color: "#23292F"
    },
    { 
      symbol: "ADA", 
      name: "Cardano", 
      networks: ["ADA", "Cardano"], 
      color: "#0033AD"
    },
    { 
      symbol: "DOT", 
      name: "Polkadot", 
      networks: ["DOT", "Polkadot"], 
      color: "#E6007A"
    },
    { 
      symbol: "MATIC", 
      name: "Polygon", 
      networks: ["Polygon", "ERC20"], 
      color: "#8247E5"
    },
    { 
      symbol: "LTC", 
      name: "Litecoin", 
      networks: ["LTC", "Lightning"], 
      color: "#BFBBBB"
    }
  ];

  return (
    <>
      {/* Section 1: Two Powerful Services Overview */}
      <section className="py-8 bg-white relative" id="services">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-6">
            <h2 className="text-2xl lg:text-3xl font-bold text-brand-charcoal-dark mb-3 font-heading">
              Two Powerful Services
            </h2>
            <p className="text-lg text-brand-charcoal-light max-w-2xl mx-auto">
              Send money. Sell crypto. Built for Nigeria.
            </p>
          </div>

          <div className="grid lg:grid-cols-2 gap-4 max-w-4xl mx-auto">
            {/* Overview Card 1 */}
            <Card className="rounded-xl shadow-md border border-gray-100 text-center p-5">
              <div className="w-12 h-12 bg-brand-blue rounded-xl flex items-center justify-center mx-auto mb-3">
                <Send className="h-6 w-6 text-white" />
              </div>
              <h3 className="text-xl font-bold text-brand-charcoal-dark mb-2 font-heading">Send Money Worldwide</h3>
              <p className="text-sm text-brand-charcoal-light mb-3">Fast, secure, and affordable money transfers to 50+ countries</p>
              <Button 
                onClick={() => {
                  console.log('Send Money button clicked');
                  setSendMoneyStep(1);
                }}
                className="bg-brand-blue hover:bg-brand-blue/90 text-white font-medium px-4 py-2 rounded-lg text-sm"
              >
                Try Send Money <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Card>

            {/* Overview Card 2 */}
            <Card className="rounded-xl shadow-md border border-gray-100 text-center p-5">
              <div className="w-12 h-12 bg-brand-green rounded-xl flex items-center justify-center mx-auto mb-3">
                <Coins className="h-6 w-6 text-white" />
              </div>
              <h3 className="text-xl font-bold text-brand-charcoal-dark mb-2 font-heading">Sell Your Crypto</h3>
              <p className="text-sm text-brand-charcoal-light mb-3">Convert crypto to Nigerian Naira instantly</p>
              <Button 
                onClick={() => {
                  console.log('Sell Crypto button clicked');
                  setSellCryptoStep(1);
                }}
                className="bg-brand-green hover:bg-brand-green/90 text-white font-medium px-4 py-2 rounded-lg text-sm"
              >
                Try Sell Crypto <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Card>
          </div>
        </div>
      </section>

      {/* Section 2: Send Money Application */}
      {sendMoneyStep > 0 && (
        console.log('Rendering Send Money section, step:', sendMoneyStep),
        <section className="py-8 bg-gray-50 relative">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mx-auto">
              <Card className="rounded-xl shadow-md border border-gray-100 overflow-hidden">
                {/* Header */}
                <CardHeader className="bg-brand-blue text-white text-center p-5 relative">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSendMoneyStep(0)}
                    className="absolute top-4 right-4 h-8 w-8 p-0 text-white hover:bg-white/20 rounded-full"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                  <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center mx-auto mb-3">
                    <Send className="h-5 w-5 text-white" />
                  </div>
                  <CardTitle className="text-xl font-bold mb-1">Send Money Worldwide</CardTitle>
                  <CardDescription className="text-white/90 text-sm">Fast, secure, and affordable money transfers to 50+ countries</CardDescription>
                </CardHeader>

                {/* Content */}
                <CardContent className="p-5 space-y-4">
                  {/* Progress Steps */}
                  <div className="flex justify-center mb-4">
                    <div className="flex items-center space-x-3">
                      <div className="flex flex-col items-center">
                        <div className={`w-6 h-6 ${sendMoneyStep >= 1 ? 'bg-brand-blue text-white' : 'bg-brand-charcoal-light/20 text-brand-charcoal-light'} rounded-md flex items-center justify-center text-xs font-semibold`}>
                          {sendMoneyStep > 1 ? <CheckCircle className="h-3 w-3" /> : '1'}
                        </div>
                        <span className="text-xs mt-1 text-brand-charcoal-dark font-medium">Amount</span>
                      </div>
                      <div className="w-6 h-0.5 bg-brand-charcoal-light/30"></div>
                      <div className="flex flex-col items-center">
                        <div className={`w-6 h-6 ${sendMoneyStep >= 2 ? 'bg-brand-blue text-white' : 'bg-brand-charcoal-light/20 text-brand-charcoal-light'} rounded-md flex items-center justify-center text-xs font-semibold`}>
                          {sendMoneyStep > 2 ? <CheckCircle className="h-3 w-3" /> : '2'}
                        </div>
                        <span className="text-xs mt-1 text-brand-charcoal-light font-medium">Recipient</span>
                      </div>
                      <div className="w-6 h-0.5 bg-brand-charcoal-light/30"></div>
                      <div className="flex flex-col items-center">
                        <div className={`w-6 h-6 ${sendMoneyStep >= 3 ? 'bg-brand-blue text-white' : 'bg-brand-charcoal-light/20 text-brand-charcoal-light'} rounded-md flex items-center justify-center text-xs font-semibold`}>
                          {sendMoneyStep > 3 ? <CheckCircle className="h-3 w-3" /> : '3'}
                        </div>
                        <span className="text-xs mt-1 text-brand-charcoal-light font-medium">Confirm</span>
                      </div>
                    </div>
                  </div>

                  {/* Step 1: Amount */}
                  {sendMoneyStep === 1 && (
                    <div className="space-y-6">
                      {/* Currency Selection */}
                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-brand-charcoal-dark mb-2">You send</label>
                          <CurrencySelector
                            value={sendCurrency}
                            onValueChange={setSendCurrency}
                            open={sendCurrencyOpen}
                            onOpenChange={setSendCurrencyOpen}
                            side="send"
                          />
                        </div>

                        {/* Currency Switch */}
                        <div className="flex justify-center">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              switchCurrencies();
                              setSendCurrencyOpen(false);
                              setReceiveCurrencyOpen(false);
                            }}
                            className="w-10 h-10 rounded-full bg-brand-orange hover:bg-brand-orange-dark text-white border-0"
                          >
                            <ArrowUpDown className="h-4 w-4" />
                          </Button>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-brand-charcoal-dark mb-2">Recipient receives</label>
                          <CurrencySelector
                            value={receiveCurrency}
                            onValueChange={setReceiveCurrency}
                            open={receiveCurrencyOpen}
                            onOpenChange={setReceiveCurrencyOpen}
                            side="receive"
                          />
                        </div>
                      </div>

                      {/* Amount Input */}
                      <div>
                        <label className="block text-sm font-medium text-brand-charcoal-dark mb-2">
                          Amount (Min: {getMinimumAmount()} {sendCurrency})
                        </label>
                        <Input
                          type="number"
                          placeholder={`Min: ${getMinimumAmount()} ${sendCurrency}`}
                          value={sendAmount}
                          onChange={(e) => setSendAmount(e.target.value)}
                          className={`text-3xl font-bold text-center py-6 border-2 focus:border-brand-blue ${
                            sendAmount && !isAmountValid() 
                              ? 'border-red-300 bg-red-50' 
                              : 'border-brand-blue/20'
                          }`}
                        />
                        {sendAmount && !isAmountValid() && (
                          <p className="text-red-500 text-sm mt-1 text-center">
                            Minimum amount is {getMinimumAmount()} {sendCurrency} (10 USD equivalent)
                          </p>
                        )}
                      </div>

                      {/* Exchange Summary */}
                      {sendAmount && parseFloat(sendAmount) > 0 && (
                        <div className="bg-gray-50 p-4 rounded-lg border">
                          <div className="flex justify-between items-center mb-2">
                            <span className="text-sm text-brand-charcoal-light">You send:</span>
                            <span className="font-bold text-lg text-brand-charcoal-dark">
                              {currencies.find(c => c.code === sendCurrency)?.symbol}{parseFloat(sendAmount).toLocaleString()}
                            </span>
                          </div>
                          <div className="flex justify-between items-center mb-2">
                            <span className="text-sm text-brand-charcoal-light">Fee:</span>
                            <span className="font-semibold text-brand-blue">
                              {currencies.find(c => c.code === sendCurrency)?.symbol}{transferFee.toFixed(2)}
                            </span>
                          </div>
                          <div className="flex justify-between items-center pt-2 border-t">
                            <span className="text-sm text-brand-charcoal-light">Recipient gets:</span>
                            <span className="font-bold text-xl text-brand-green">
                              {currencies.find(c => c.code === receiveCurrency)?.symbol}{(parseFloat(sendAmount) * exchangeRate).toFixed(2)}
                            </span>
                          </div>
                          <div className="text-xs text-brand-charcoal-light mt-2 text-center">
                            Rate: 1 {receiveCurrency} = {currencies.find(c => c.code === sendCurrency)?.symbol}{(1/exchangeRate).toFixed(4)}
                          </div>
                        </div>
                      )}

                      <Button 
                        onClick={handleSendMoney}
                        className="w-full bg-brand-orange hover:bg-brand-orange/90 text-white font-semibold py-3 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
                        disabled={!isAmountValid()}
                      >
                        Continue
                      </Button>
                    </div>
                  )}

                  {/* Step 2: Recipient Details */}
                  {sendMoneyStep === 2 && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-brand-charcoal-dark mb-2">Recipient Name</label>
                          <Input
                            placeholder="Full name"
                            value={recipientName}
                            onChange={(e) => setRecipientName(e.target.value)}
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-brand-charcoal-dark mb-2">Email</label>
                          <Input
                            type="email"
                            placeholder="email@example.com"
                            value={recipientEmail}
                            onChange={(e) => setRecipientEmail(e.target.value)}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-brand-charcoal-dark mb-2">Phone Number</label>
                          <Input
                            placeholder="+1234567890"
                            value={recipientPhone}
                            onChange={(e) => setRecipientPhone(e.target.value)}
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-brand-charcoal-dark mb-2">Country</label>
                          <Select value={recipientCountry} onValueChange={setRecipientCountry}>
                            <SelectTrigger>
                              <SelectValue placeholder="Select country" />
                            </SelectTrigger>
                            <SelectContent>
                              {countries.map((country) => (
                                <SelectItem key={country.code} value={country.code}>
                                  {country.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      <div className="flex gap-2">
                        <Button 
                          onClick={() => setSendMoneyStep(1)}
                          variant="outline"
                          className="flex-1"
                        >
                          <ArrowLeft className="mr-2 h-4 w-4" />
                          Back
                        </Button>
                        <Button 
                          onClick={handleSendMoney}
                          className="flex-1 bg-brand-orange hover:bg-brand-orange/90 text-white font-semibold"
                        >
                          Continue
                        </Button>
                      </div>
                    </div>
                  )}

                  {/* Step 3: Bank Details */}
                  {sendMoneyStep === 3 && (
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-brand-charcoal-dark mb-2">Bank Name</label>
                        <Select value={recipientBank} onValueChange={setRecipientBank}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select bank" />
                          </SelectTrigger>
                          <SelectContent>
                            {nigerianBanks.map((bank) => (
                              <SelectItem key={bank.code} value={bank.code}>
                                {bank.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-brand-charcoal-dark mb-2">Account Number</label>
                        <Input
                          placeholder="10-digit account number"
                          value={recipientAccount}
                          onChange={(e) => setRecipientAccount(e.target.value)}
                        />
                      </div>

                      <div className="bg-brand-blue/5 p-4 rounded-lg border border-brand-blue/10">
                        <h4 className="font-semibold text-brand-charcoal-dark mb-2">Transfer Summary</h4>
                        <div className="space-y-1 text-sm">
                          <div className="flex justify-between">
                            <span className="text-brand-charcoal-light">Amount:</span>
                            <span className="font-medium">
                              {currencies.find(c => c.code === sendCurrency)?.symbol}{parseFloat(sendAmount).toLocaleString()}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-brand-charcoal-light">Fee:</span>
                            <span className="font-medium">
                              {currencies.find(c => c.code === sendCurrency)?.symbol}{transferFee.toLocaleString()}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-brand-charcoal-light">Recipient gets:</span>
                            <span className="font-medium">
                              {currencies.find(c => c.code === receiveCurrency)?.symbol}{(parseFloat(sendAmount) * exchangeRate).toFixed(2)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex gap-2">
                        <Button 
                          onClick={() => setSendMoneyStep(2)}
                          variant="outline"
                          className="flex-1"
                        >
                          <ArrowLeft className="mr-2 h-4 w-4" />
                          Back
                        </Button>
                        <Button 
                          onClick={handleSendMoney}
                          className="flex-1 bg-brand-orange hover:bg-brand-orange/90 text-white font-semibold"
                        >
                          {isAuthenticated ? "Complete Transaction" : "Continue to Sign Up"}
                        </Button>
                      </div>
                    </div>
                  )}

                  <Button 
                    onClick={resetSendMoney}
                    variant="ghost"
                    className="w-full text-brand-charcoal-light hover:text-brand-charcoal-dark"
                  >
                    Start Over
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>
      )}

      {/* Section 3: Sell Crypto Application */}
      {sellCryptoStep > 0 && (
        console.log('Rendering Sell Crypto section, step:', sellCryptoStep),
        <section className="py-8 bg-white relative">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mx-auto">
              <Card className="rounded-xl shadow-md border border-gray-100 overflow-hidden">
                {/* Header */}
                <CardHeader className="bg-brand-green text-white text-center p-5 relative">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSellCryptoStep(0)}
                    className="absolute top-4 right-4 h-8 w-8 p-0 text-white hover:bg-white/20 rounded-full"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                  <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center mx-auto mb-3">
                    <Coins className="h-5 w-5 text-white" />
                  </div>
                  <CardTitle className="text-xl font-bold mb-1">Sell Your Crypto</CardTitle>
                  <CardDescription className="text-white/90 text-sm">Convert crypto to Nigerian Naira instantly</CardDescription>
                </CardHeader>

                {/* Content */}
                <CardContent className="p-5 space-y-4">
                  {/* Progress Steps */}
                  <div className="flex justify-center mb-4">
                    <div className="flex items-center space-x-3">
                      <div className="flex flex-col items-center">
                        <div className={`w-6 h-6 ${sellCryptoStep >= 1 ? 'bg-brand-green text-white' : 'bg-brand-charcoal-light/20 text-brand-charcoal-light'} rounded-md flex items-center justify-center text-xs font-semibold`}>
                          {sellCryptoStep > 1 ? <CheckCircle className="h-3 w-3" /> : '1'}
                        </div>
                        <span className="text-xs mt-1 text-brand-charcoal-dark font-medium">Amount</span>
                      </div>
                      <div className="w-6 h-0.5 bg-brand-charcoal-light/30"></div>
                      <div className="flex flex-col items-center">
                        <div className={`w-6 h-6 ${sellCryptoStep >= 2 ? 'bg-brand-green text-white' : 'bg-brand-charcoal-light/20 text-brand-charcoal-light'} rounded-md flex items-center justify-center text-xs font-semibold`}>
                          {sellCryptoStep > 2 ? <CheckCircle className="h-3 w-3" /> : '2'}
                        </div>
                        <span className="text-xs mt-1 text-brand-charcoal-light font-medium">Bank</span>
                      </div>
                      <div className="w-6 h-0.5 bg-brand-charcoal-light/30"></div>
                      <div className="flex flex-col items-center">
                        <div className={`w-6 h-6 ${sellCryptoStep >= 3 ? 'bg-brand-green text-white' : 'bg-brand-charcoal-light/20 text-brand-charcoal-light'} rounded-md flex items-center justify-center text-xs font-semibold`}>
                          {sellCryptoStep > 3 ? <CheckCircle className="h-3 w-3" /> : '3'}
                        </div>
                        <span className="text-xs mt-1 text-brand-charcoal-light font-medium">Confirm</span>
                      </div>
                    </div>
                  </div>

                  {/* Step 1: Amount */}
                  {sellCryptoStep === 1 && (
                    <div className="space-y-6">
                      {/* Crypto Selection */}
                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-brand-charcoal-dark mb-2">Select Cryptocurrency</label>
                          <Select value={selectedCrypto} onValueChange={setSelectedCrypto}>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {cryptos.map((crypto) => (
                                <SelectItem key={crypto.symbol} value={crypto.symbol}>
                                  <div className="flex items-center gap-3">
                                    <div className="w-6 h-6 flex items-center justify-center">
                                      <CryptoIcon 
                                        symbol={crypto.symbol}
                                        size={24}
                                        className="w-6 h-6"
                                      />
                                    </div>
                                    <div className="flex flex-col">
                                      <span className="font-medium">{crypto.name}</span>
                                      <span className="text-xs text-gray-500">
                                        {isLoadingRates ? (
                                          <span className="text-blue-500">Loading...</span>
                                        ) : (
                                          `₦${cryptoRates[crypto.symbol] ? cryptoRates[crypto.symbol].toLocaleString() : '---'}`
                                        )}
                                      </span>
                                    </div>
                                  </div>
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-brand-charcoal-dark mb-2">Network</label>
                          <Select value={selectedNetwork} onValueChange={setSelectedNetwork}>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {cryptos.find(c => c.symbol === selectedCrypto)?.networks.map((network) => (
                                <SelectItem key={network} value={network}>
                                  {network}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-brand-charcoal-dark mb-2">Amount to sell</label>
                          <Input
                            type="number"
                            placeholder="0.00"
                            value={cryptoAmount}
                            onChange={(e) => setCryptoAmount(e.target.value)}
                            className="text-2xl font-bold text-center py-4"
                          />
                        </div>
                      </div>

                      {/* Exchange Rate Display */}
                      <div className="bg-brand-green/5 p-4 rounded-lg border border-brand-green/10">
                        <div className="flex items-center justify-between mb-3">
                          <h4 className="font-semibold text-brand-charcoal-dark">Exchange Rate</h4>
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 flex items-center justify-center">
                              <CryptoIcon 
                                symbol={selectedCrypto}
                                size={24}
                                className="w-6 h-6"
                              />
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-sm text-brand-charcoal-light">
                                {isLoadingRates ? 'Updating...' : 'Live Rate'}
                              </span>
                              <button
                                onClick={fetchCryptoRates}
                                disabled={isLoadingRates}
                                className="p-1 hover:bg-gray-100 rounded-full transition-colors disabled:opacity-50"
                                title="Refresh rates"
                              >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                                </svg>
                              </button>
                            </div>
                          </div>
                        </div>
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between items-center">
                            <span className="text-brand-charcoal-light">Current Rate:</span>
                            <span className="font-bold text-lg text-brand-green">
                              ₦{cryptoExchangeRate.toLocaleString()}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-brand-charcoal-light">You'll receive:</span>
                            <span className="font-medium">
                              ₦{cryptoAmount && cryptoExchangeRate ? (parseFloat(cryptoAmount) * cryptoExchangeRate).toLocaleString() : '0'}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-brand-charcoal-light">Processing fee (1%):</span>
                            <span className="font-medium">₦{cryptoFee.toLocaleString()}</span>
                          </div>
                          <div className="pt-2 border-t border-brand-green/20">
                            <div className="flex justify-between">
                              <span className="text-brand-charcoal-light font-medium">Net Amount:</span>
                              <span className="font-bold text-brand-green">
                                ₦{cryptoAmount && cryptoExchangeRate ? ((parseFloat(cryptoAmount) * cryptoExchangeRate) - cryptoFee).toLocaleString() : '0'}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>

                      <Button 
                        onClick={() => setSellCryptoStep(2)}
                        className="w-full bg-brand-green hover:bg-brand-green/90 text-white font-medium py-2 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
                        disabled={!cryptoAmount || parseFloat(cryptoAmount) <= 0}
                      >
                        Continue
                      </Button>
                    </div>
                  )}

                  {/* Step 2: Bank Details */}
                  {sellCryptoStep === 2 && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-brand-charcoal-dark mb-2">Bank Name</label>
                          <Select value={bankName} onValueChange={setBankName}>
                            <SelectTrigger>
                              <SelectValue placeholder="Select bank" />
                            </SelectTrigger>
                            <SelectContent>
                              {nigerianBanks.map((bank) => (
                                <SelectItem key={bank.code} value={bank.code}>
                                  {bank.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-brand-charcoal-dark mb-2">Account Number</label>
                          <Input
                            placeholder="10-digit account number"
                            value={bankAccount}
                            onChange={(e) => setBankAccount(e.target.value)}
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-brand-charcoal-dark mb-2">Account Name</label>
                        <Input
                          placeholder="Account holder name"
                          value={accountName}
                          onChange={(e) => setAccountName(e.target.value)}
                        />
                      </div>

                      <div className="flex gap-2">
                        <Button 
                          onClick={() => setSellCryptoStep(1)}
                          variant="outline"
                          className="flex-1"
                        >
                          <ArrowLeft className="mr-2 h-4 w-4" />
                          Back
                        </Button>
                        <Button 
                          onClick={() => setSellCryptoStep(3)}
                          className="flex-1 bg-brand-green hover:bg-brand-green/90 text-white font-medium"
                        >
                          Continue
                        </Button>
                      </div>
                    </div>
                  )}

                  {/* Step 3: Confirmation */}
                  {sellCryptoStep === 3 && (
                    <div className="space-y-4">
                      <div className="bg-brand-green/5 p-4 rounded-lg border border-brand-green/10">
                        <div className="flex items-center justify-between mb-3">
                          <h4 className="font-semibold text-brand-charcoal-dark">Sale Summary</h4>
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 flex items-center justify-center">
                              <CryptoIcon 
                                symbol={selectedCrypto}
                                size={24}
                                className="w-6 h-6"
                              />
                            </div>
                            <span className="text-sm text-brand-charcoal-light">Final Summary</span>
                          </div>
                        </div>
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span className="text-brand-charcoal-light">Crypto amount:</span>
                            <span className="font-medium">{cryptoAmount} {selectedCrypto}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-brand-charcoal-light">Network:</span>
                            <span className="font-medium">{selectedNetwork}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-brand-charcoal-light">Exchange rate:</span>
                            <span className="font-medium">₦{cryptoExchangeRate.toLocaleString()}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-brand-charcoal-light">Bank:</span>
                            <span className="font-medium">{bankName}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-brand-charcoal-light">Processing fee:</span>
                            <span className="font-medium">₦{cryptoFee.toLocaleString()}</span>
                          </div>
                          <div className="pt-2 border-t border-brand-green/20">
                            <div className="flex justify-between">
                              <span className="text-brand-charcoal-light font-medium">You'll receive:</span>
                              <span className="font-bold text-brand-green text-lg">
                                ₦{(parseFloat(cryptoAmount) * cryptoExchangeRate - cryptoFee).toLocaleString()}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="flex gap-3">
                        <Button 
                          onClick={() => setSellCryptoStep(2)}
                          variant="outline"
                          className="flex-1 h-10 border-gray-300 text-gray-700 hover:bg-gray-50"
                        >
                          <ArrowLeft className="mr-2 h-4 w-4" />
                          Back
                        </Button>
                        <Button 
                          onClick={handleSellCrypto}
                          className="flex-1 h-10 bg-brand-green hover:bg-brand-green/90 text-white font-medium rounded-lg"
                        >
                          {isAuthenticated ? "Complete Transaction" : "Continue to Sign Up"}
                        </Button>
                      </div>
                    </div>
                  )}

                  <Button 
                    onClick={resetSellCrypto}
                    variant="ghost"
                    className="w-full text-brand-charcoal-light hover:text-brand-charcoal-dark"
                  >
                    Start Over
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>
      )}

      {/* Section 4: Live Exchange Rates */}
      <section className="py-8 bg-gray-50 relative">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-6">
            <h2 className="text-2xl lg:text-3xl font-bold text-brand-charcoal-dark mb-3 font-heading">
              Live Exchange Rates
            </h2>
            <p className="text-lg text-brand-charcoal-light max-w-2xl mx-auto">
              Real-time rates for all supported currencies
            </p>
          </div>

          <div className="max-w-4xl mx-auto">
            <ExchangeRateWidget />
          </div>
        </div>
      </section>

      {/* Auth Modal */}
      <AuthModal
        isOpen={showAuthModal}
        onClose={handleCloseAuthModal}
        onSignUp={handleSignUp}
        onSignIn={handleSignIn}
        service={authModalService}
        data={authModalData}
      />
    </>
  );
};

export default ServicesSection;