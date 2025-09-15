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
import { paymentsAPI, swapAPI } from "@/services/api";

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
  
  // Auth Modal States
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authModalData, setAuthModalData] = useState(null);
  const [authModalService, setAuthModalService] = useState("");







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
      networks: ["TRC20", "ERC20", "BEP20", "Polygon", "Arbitrum"], 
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
      symbol: "LTC", 
      name: "Litecoin", 
      networks: ["LTC", "Lightning"], 
      color: "#BFBBBB"
    },
    { 
      symbol: "XLM", 
      name: "Stellar", 
      networks: ["XLM", "Stellar"], 
      color: "#7B68EE"
    },
    { 
      symbol: "BCH", 
      name: "Bitcoin Cash", 
      networks: ["BCH", "Bitcoin Cash"], 
      color: "#0AC18E"
    },
    { 
      symbol: "EOS", 
      name: "EOS", 
      networks: ["EOS", "EOS"], 
      color: "#000000"
    }
  ];

  return (
    <>
      {/* Section 1: Two Powerful Services Overview */}
      <section className="py-8 bg-white relative" id="services">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-6">
            <h2 className="text-2xl lg:text-3xl font-bold text-brand-charcoal-dark mb-3 font-inter">
              One Platform. Total Financial Control.
            </h2>
            <p className="text-lg text-brand-charcoal-light max-w-3xl mx-auto">
              Instantly send money globally, convert crypto, and make international payments—all from a single, secure gateway built for Nigeria.
            </p>
          </div>

          <div className="grid lg:grid-cols-2 gap-4 max-w-4xl mx-auto">
            {/* Overview Card 1 */}
            <Card className="rounded-xl shadow-md border border-gray-100 text-center p-5">
              <div className="w-12 h-12 bg-brand-blue rounded-xl flex items-center justify-center mx-auto mb-3">
                <Send className="h-6 w-6 text-white" />
              </div>
              <h3 className="text-xl font-bold text-brand-charcoal-dark mb-2 font-inter">Send Money Worldwide</h3>
              <p className="text-sm text-brand-charcoal-light mb-3">Cross-border remittance service with fast bank-to-bank transfers and competitive exchange rates.</p>
              <Button 
                onClick={() => {
                  console.log('Require Pay button clicked');
                  if (isAuthenticated) {
                    navigate('/send-money');
                  } else {
                    setAuthModalService('send-money');
                    setAuthModalData(null); // No dummy data - only show summary if there's real transaction data
                    setShowAuthModal(true);
                  }
                }}
                className="bg-brand-blue hover:bg-brand-blue/90 text-white font-medium px-4 py-2 rounded-lg text-sm"
              >
                Require Pay <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Card>

            {/* Overview Card 2 */}
            <Card className="rounded-xl shadow-md border border-gray-100 text-center p-5">
              <div className="w-12 h-12 bg-brand-green rounded-xl flex items-center justify-center mx-auto mb-3">
                <Coins className="h-6 w-6 text-white" />
              </div>
              <h3 className="text-xl font-bold text-brand-charcoal-dark mb-2 font-inter">Multi-Currency Wallet</h3>
              <p className="text-sm text-brand-charcoal-light mb-3">Store, manage, and trade multiple cryptocurrencies from a unified wallet interface.</p>
              <Button 
                onClick={() => {
                  console.log('Require Trade button clicked');
                  if (isAuthenticated) {
                    navigate('/dashboard');
                  } else {
                    setAuthModalService('sell-crypto');
                    setAuthModalData(null); // No dummy data - only show summary if there's real transaction data
                    setShowAuthModal(true);
                  }
                }}
                className="bg-brand-green hover:bg-brand-green/90 text-white font-medium px-4 py-2 rounded-lg text-sm"
              >
                Require Trade <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Card>
          </div>
        </div>
      </section>



      {/* Section 4: Live Rates */}
      <section className="py-12 bg-white relative">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-8">
            <h2 className="text-2xl lg:text-3xl font-bold text-gray-900 mb-3 font-inter">
              Live Rates
            </h2>
            <p className="text-gray-600 max-w-2xl mx-auto">
              Real-time exchange rates for currencies and cryptocurrencies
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