import { useState, useMemo, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RefreshCw, ArrowUpDown, Search } from "lucide-react";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { useRealTimeRates } from "@/contexts/RealTimeRatesContext";
import { useScrollToTop } from "@/hooks";
import { MAJOR_FIAT_PAIRS, POPULAR_CRYPTO_PAIRS } from "@/services/ratesService";

const Rates = () => {
  const { rates, loading, refreshRates, getRate, lastUpdated, error } = useRealTimeRates();
  const [amount, setAmount] = useState("1");
  const [fromCurrency, setFromCurrency] = useState("USD");
  const [toCurrency, setToCurrency] = useState("NGN");
  const [fromSearchTerm, setFromSearchTerm] = useState("");
  const [toSearchTerm, setToSearchTerm] = useState("");
  const [isFromDropdownOpen, setIsFromDropdownOpen] = useState(false);
  const [isToDropdownOpen, setIsToDropdownOpen] = useState(false);
  
  const fromDropdownRef = useRef<HTMLDivElement>(null);
  const toDropdownRef = useRef<HTMLDivElement>(null);
  
  useScrollToTop();

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (fromDropdownRef.current && !fromDropdownRef.current.contains(event.target as Node)) {
        setIsFromDropdownOpen(false);
        setFromSearchTerm('');
      }
      if (toDropdownRef.current && !toDropdownRef.current.contains(event.target as Node)) {
        setIsToDropdownOpen(false);
        setToSearchTerm('');
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Get all supported currencies with NGN prioritized
  const supportedCurrencies = useMemo(() => {
    const currencies = new Set<string>();
    MAJOR_FIAT_PAIRS.forEach(pair => {
      currencies.add(pair.from);
      currencies.add(pair.to);
    });
    POPULAR_CRYPTO_PAIRS.forEach(pair => {
      currencies.add(pair.from);
      currencies.add(pair.to);
    });
    
    const currencyArray = Array.from(currencies);
    
    // Separate NGN and other currencies
    const ngnCurrencies = currencyArray.filter(currency => currency === 'NGN');
    const otherCurrencies = currencyArray.filter(currency => currency !== 'NGN').sort();
    
    // Return NGN first, then other currencies alphabetically
    return [...ngnCurrencies, ...otherCurrencies];
  }, []);

  // Filter currencies based on search terms
  const filteredFromCurrencies = useMemo(() => {
    if (!fromSearchTerm.trim()) return supportedCurrencies;
    
    const term = fromSearchTerm.toLowerCase();
    return supportedCurrencies.filter(currency => 
      currency.toLowerCase().includes(term)
    );
  }, [supportedCurrencies, fromSearchTerm]);

  const filteredToCurrencies = useMemo(() => {
    if (!toSearchTerm.trim()) return supportedCurrencies;
    
    const term = toSearchTerm.toLowerCase();
    return supportedCurrencies.filter(currency => 
      currency.toLowerCase().includes(term)
    );
  }, [supportedCurrencies, toSearchTerm]);

  // Calculate conversion
  const convertedAmount = useMemo(() => {
    if (!amount || isNaN(parseFloat(amount))) return 0;
    const rate = getRate(fromCurrency, toCurrency);
    return parseFloat(amount) * rate;
  }, [amount, fromCurrency, toCurrency, getRate]);

  const currentRate = useMemo(() => {
    return getRate(fromCurrency, toCurrency);
  }, [fromCurrency, toCurrency, getRate]);

  // Swap currencies
  const swapCurrencies = () => {
    setFromCurrency(toCurrency);
    setToCurrency(fromCurrency);
  };

  // Format currency with proper symbols
  const formatRate = (rate: number, to: string) => {
    if (rate === 0) return '...';
    
    const symbols: Record<string, string> = {
      'USD': '$',
      'EUR': '€',
      'GBP': '£',
      'JPY': '¥',
      'CNY': '¥',
      'NGN': '₦'
    };
    
    const symbol = symbols[to] || '';
    
    if (to === 'NGN' || to === 'JPY' || to === 'CNY') {
      return `${symbol}${rate.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    } else if (rate >= 1000) {
      return `${symbol}${rate.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    } else if (rate >= 1) {
      return `${symbol}${rate.toFixed(4)}`;
    } else {
      return `${symbol}${rate.toFixed(6)}`;
    }
  };

  // Custom searchable dropdown component
  const SearchableDropdown = ({ 
    label, 
    value, 
    onValueChange, 
    searchTerm, 
    onSearchChange, 
    isOpen, 
    onOpenChange, 
    filteredCurrencies,
    placeholder,
    dropdownRef
  }: {
    label: string;
    value: string;
    onValueChange: (value: string) => void;
    searchTerm: string;
    onSearchChange: (term: string) => void;
    isOpen: boolean;
    onOpenChange: (open: boolean) => void;
    filteredCurrencies: string[];
    placeholder: string;
    dropdownRef: React.RefObject<HTMLDivElement>;
  }) => (
    <div className="space-y-2">
      <Label className="text-sm font-semibold text-brand-charcoal-dark">{label}</Label>
      <div className="relative" ref={dropdownRef}>
        <button
          type="button"
          onClick={() => onOpenChange(!isOpen)}
          className="w-full h-10 px-3 py-2 text-left bg-white border border-brand-blue/20 rounded-md focus:outline-none focus:ring-2 focus:ring-brand-blue/20 focus:border-brand-blue"
        >
          {value || placeholder}
        </button>
        {isOpen && (
          <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg">
            <div className="p-2 border-b">
              <div className="relative">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-gray-400" />
                <Input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Search currencies..."
                  className="pl-8 h-8 text-sm border-gray-200 focus:border-brand-blue focus:ring-brand-blue/20"
                  autoFocus
                />
              </div>
            </div>
            <div className="max-h-48 overflow-y-auto">
              {filteredCurrencies.length > 0 ? (
                filteredCurrencies.map((currency) => (
                  <button
                    key={currency}
                    type="button"
                    onClick={() => {
                      onValueChange(currency);
                      onOpenChange(false);
                      onSearchChange('');
                    }}
                    className="w-full px-3 py-2 text-left hover:bg-gray-50 focus:bg-gray-50 focus:outline-none"
                  >
                    <span className={currency === 'NGN' ? 'font-bold text-brand-blue' : ''}>
                      {currency}
                    </span>
                  </button>
                ))
              ) : (
                <div className="px-3 py-2 text-gray-500 text-sm">No currencies found</div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      {/* Modern Hero Section */}
      <div className="bg-brand-blue py-4 relative overflow-hidden">
        <div className="absolute inset-0 bg-black/5"></div>
        
        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-4xl mx-auto text-center">
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-white mb-4 font-inter leading-tight">
              Live Exchange <span className="text-brand-green-light">Rates</span>
          </h1>
          </div>
        </div>
              </div>

      <main className="container mx-auto px-4 py-6 max-w-7xl -mt-4 relative z-20">

        {/* Error Display */}
        {error && (
          <div className="mb-8 p-6 bg-red-50 border border-red-200 rounded-xl">
            <div className="flex items-center gap-3 text-red-800">
              <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
              <span className="font-semibold">Unable to load latest rates</span>
              </div>
            <p className="text-red-600 text-sm mt-2">{error}</p>
              </div>
        )}

        {/* Currency Converter */}
        <Card className="bg-white border-0 shadow-xl rounded-2xl mb-8">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-xl font-bold text-brand-charcoal-dark font-inter">
                  Currency Converter
                </CardTitle>
              </div>
              <Button 
                onClick={refreshRates}
                variant="outline" 
                size="sm"
                disabled={loading}
                className="flex items-center gap-2 border-brand-blue/20 text-brand-blue hover:bg-brand-blue/5"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                {loading ? 'Updating...' : 'Refresh'}
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-4">
              <div className="space-y-2">
                  <Label htmlFor="from-amount" className="text-sm font-semibold text-brand-charcoal-dark">Amount</Label>
                <Input
                    id="from-amount"
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                    placeholder="Enter amount"
                    step="any"
                    className="h-10 text-base border-brand-blue/20 focus:border-brand-blue focus:ring-brand-blue/20"
                  />
                </div>
                <SearchableDropdown
                  label="From"
                  value={fromCurrency}
                  onValueChange={setFromCurrency}
                  searchTerm={fromSearchTerm}
                  onSearchChange={setFromSearchTerm}
                  isOpen={isFromDropdownOpen}
                  onOpenChange={setIsFromDropdownOpen}
                  filteredCurrencies={filteredFromCurrencies}
                  placeholder="Select currency"
                  dropdownRef={fromDropdownRef}
                />
              </div>
              
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="to-amount" className="text-sm font-semibold text-brand-charcoal-dark">Converted</Label>
                  <Input
                    id="to-amount"
                    type="text"
                    value={loading ? '...' : formatRate(convertedAmount, toCurrency)}
                    readOnly
                    className="h-10 text-base bg-gray-50 border-brand-blue/20 text-brand-charcoal-dark"
                  />
                </div>
                <SearchableDropdown
                  label="To"
                  value={toCurrency}
                  onValueChange={setToCurrency}
                  searchTerm={toSearchTerm}
                  onSearchChange={setToSearchTerm}
                  isOpen={isToDropdownOpen}
                  onOpenChange={setIsToDropdownOpen}
                  filteredCurrencies={filteredToCurrencies}
                  placeholder="Select currency"
                  dropdownRef={toDropdownRef}
                />
              </div>
            </div>
            
            {/* Swap Button */}
            <div className="flex justify-center mt-4">
              <Button
                variant="outline"
                size="sm"
                onClick={swapCurrencies}
                className="flex items-center gap-2 border-brand-blue/20 text-brand-blue hover:bg-brand-blue/5"
              >
                <ArrowUpDown className="h-4 w-4" />
                Swap Currencies
              </Button>
            </div>
            
            <div className="mt-4 p-4 bg-gradient-to-r from-brand-blue/5 to-brand-blue-dark/5 rounded-xl border border-brand-blue/10">
              <div className="text-center">
                <p className="text-sm text-brand-charcoal-light mb-1">Current Exchange Rate</p>
                <p className="text-xl font-bold text-brand-charcoal-dark font-inter">
                  1 {fromCurrency} = {loading ? '...' : formatRate(currentRate, toCurrency)}
                </p>
                {lastUpdated && (
                  <p className="text-xs text-brand-charcoal-light mt-1">
                    Last updated: {lastUpdated.toLocaleTimeString()}
                  </p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Fiat Currency Rates */}
        <div className="mb-8">
          <div className="mb-4">
            <h2 className="text-2xl font-bold text-brand-charcoal-dark font-inter">
              Fiat Currency Rates (vs NGN)
            </h2>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
            {MAJOR_FIAT_PAIRS.map((pair, index) => {
              const rate = getRate(pair.from, pair.to);
              return (
                <Card key={index} className="bg-white border-0 shadow-lg rounded-xl hover:shadow-xl transition-all duration-300">
                  <CardContent className="p-6">
                    <div className="text-center">
                      <div className="text-lg font-bold text-brand-charcoal-dark mb-2 font-inter">
                        {pair.label}
                      </div>
                      <div className="text-2xl font-bold text-brand-blue mb-2">
                        {loading ? '...' : formatRate(rate, pair.to)}
                      </div>
                      <div className="text-sm text-brand-charcoal-light">
                        1 {pair.from} = {loading ? '...' : formatRate(rate, pair.to)}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>

        {/* Cryptocurrency Rates - USD Pairs */}
        <div className="mb-8">
          <div className="mb-4">
            <h2 className="text-2xl font-bold text-brand-charcoal-dark font-inter">
              Cryptocurrency Rates (USD)
            </h2>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
            {POPULAR_CRYPTO_PAIRS.filter(pair => pair.to === 'USD').map((pair, index) => {
              const rate = getRate(pair.from, pair.to);
              return (
                <Card key={index} className="bg-white border-0 shadow-lg rounded-xl hover:shadow-xl transition-all duration-300">
                  <CardContent className="p-6">
                    <div className="text-center">
                      <div className="text-lg font-bold text-brand-charcoal-dark mb-2 font-inter">
                        {pair.label}
                      </div>
                      <div className="text-xl font-bold text-brand-blue mb-2">
                        {loading ? '...' : formatRate(rate, pair.to)}
                      </div>
                      <div className="text-sm text-brand-charcoal-light">
                        1 {pair.from} = {loading ? '...' : formatRate(rate, pair.to)}
                      </div>
                    </div>
          </CardContent>
        </Card>
              );
            })}
          </div>
        </div>

        {/* Cryptocurrency Rates - NGN Pairs */}
        <div className="mb-8">
          <div className="mb-4">
            <h2 className="text-2xl font-bold text-brand-charcoal-dark font-inter">
              Cryptocurrency Rates (NGN)
            </h2>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
            {POPULAR_CRYPTO_PAIRS.filter(pair => pair.to === 'NGN').map((pair, index) => {
              const rate = getRate(pair.from, pair.to);
              return (
                <Card key={index} className="bg-white border-0 shadow-lg rounded-xl hover:shadow-xl transition-all duration-300">
                  <CardContent className="p-6">
                    <div className="text-center">
                      <div className="text-lg font-bold text-brand-charcoal-dark mb-2 font-inter">
                        {pair.label}
                      </div>
                      <div className="text-xl font-bold text-green-600 mb-2">
                        {loading ? '...' : formatRate(rate, pair.to)}
                      </div>
                      <div className="text-sm text-brand-charcoal-light">
                        1 {pair.from} = {loading ? '...' : formatRate(rate, pair.to)}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
              </div>
              </div>

        {/* Data Source Info */}
        <Card className="bg-gradient-to-r from-brand-blue/5 to-brand-blue-dark/5 border-0 rounded-2xl">
          <CardContent className="p-4">
            <div className="text-center">
              <h3 className="text-xl font-bold text-brand-charcoal-dark mb-2 font-inter">
                Live Market Data
              </h3>
            </div>
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  );
};

export default Rates;
