import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { TrendingUp, RefreshCw, ArrowRightLeft, Calculator, Info, Copy, Check, ArrowLeft, X } from "lucide-react";
import { useRealTimeRates } from "@/contexts/RealTimeRatesContext";
import { useScrollToTop } from "@/hooks";

const CurrencyConverter = () => {
  const { rates, loading, refreshRates } = useRealTimeRates();
  const [amount, setAmount] = useState("100");
  const [fromCurrency, setFromCurrency] = useState("USD");
  const [toCurrency, setToCurrency] = useState("NGN");
  const [convertedAmount, setConvertedAmount] = useState("");
  const [lastUpdated, setLastUpdated] = useState(new Date());
  const [copied, setCopied] = useState(false);
  const [showModal, setShowModal] = useState(true);

  useScrollToTop();

  const currencies = [
    { code: "USD", name: "US Dollar", symbol: "$" },
    { code: "NGN", name: "Nigerian Naira", symbol: "₦" },
    { code: "EUR", name: "Euro", symbol: "€" },
    { code: "GBP", name: "British Pound", symbol: "£" },
    { code: "CAD", name: "Canadian Dollar", symbol: "C$" },
    { code: "AUD", name: "Australian Dollar", symbol: "A$" },
    { code: "JPY", name: "Japanese Yen", symbol: "¥" },
    { code: "CHF", name: "Swiss Franc", symbol: "CHF" },
    { code: "CNY", name: "Chinese Yuan", symbol: "¥" },
    { code: "INR", name: "Indian Rupee", symbol: "₹" },
  ];

  useEffect(() => {
    calculateConversion();
  }, [amount, fromCurrency, toCurrency]);

  const calculateConversion = () => {
    if (!amount || parseFloat(amount) <= 0) {
      setConvertedAmount("");
      return;
    }

    const rate = rates[fromCurrency]?.[toCurrency.toLowerCase()] || 1;
    const converted = parseFloat(amount) * rate;
    setConvertedAmount(converted.toFixed(2));
  };

  const handleRefresh = async () => {
    try {
      await refreshRates();
      setLastUpdated(new Date());
    } catch (error) {
      console.error("Failed to refresh rates:", error);
    }
  };

  const handleSwapCurrencies = () => {
    setFromCurrency(toCurrency);
    setToCurrency(fromCurrency);
  };

  const handleCopyResult = () => {
    const result = `${amount} ${fromCurrency} = ${convertedAmount} ${toCurrency}`;
    navigator.clipboard.writeText(result);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getCurrencySymbol = (code: string) => {
    return currencies.find(c => c.code === code)?.symbol || code;
  };

  const handleBack = () => {
    setShowModal(false);
  };

  const handleCancel = () => {
    setShowModal(false);
  };

  if (!showModal) {
    return null;
  }

  const currentRate = rates[fromCurrency]?.[toCurrency.toLowerCase()] || 1;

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
                <Calculator className="h-5 w-5 text-white" />
              </div>
              <div>
                <h2 className="text-xl font-bold">Currency Converter</h2>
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

          <div className="space-y-6">
            <Card className="bg-white shadow-sm border border-gray-200">
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Calculator className="h-5 w-5 text-brand-blue" />
                    Convert Currency
                  </CardTitle>
                  <Button 
                    onClick={handleRefresh}
                    disabled={loading}
                    className="bg-brand-blue hover:bg-brand-blue/90 text-white px-4 py-2 rounded-lg shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300"
                  >
                    <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                    Refresh
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="amount">Amount</Label>
                  <Input
                    id="amount"
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="Enter amount"
                    className="text-lg"
                  />
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>From</Label>
                                         <Select value={fromCurrency} onValueChange={setFromCurrency}>
                       <SelectTrigger>
                         <SelectValue />
                       </SelectTrigger>
                       <SelectContent>
                         {currencies.map((currency) => (
                           <SelectItem key={currency.code} value={currency.code}>
                             <div className="flex items-center gap-2">
                               <span className="font-medium">{currency.symbol}</span>
                               <span>{currency.code}</span>
                               <span className="text-gray-500">({currency.name})</span>
                             </div>
                           </SelectItem>
                         ))}
                       </SelectContent>
                     </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>To</Label>
                                         <Select value={toCurrency} onValueChange={setToCurrency}>
                       <SelectTrigger>
                         <SelectValue />
                       </SelectTrigger>
                       <SelectContent>
                         {currencies.map((currency) => (
                           <SelectItem key={currency.code} value={currency.code}>
                             <div className="flex items-center gap-2">
                               <span className="font-medium">{currency.symbol}</span>
                               <span>{currency.code}</span>
                               <span className="text-gray-500">({currency.name})</span>
                             </div>
                           </SelectItem>
                         ))}
                       </SelectContent>
                     </Select>
                  </div>
                </div>

                <div className="flex justify-center">
                  <Button
                    onClick={handleSwapCurrencies}
                    variant="accent"
                    size="sm"
                    className="flex items-center gap-2"
                  >
                    <ArrowRightLeft className="h-4 w-4" />
                    Swap
                  </Button>
                </div>

                                 {convertedAmount && (
                   <div className="bg-gray-50 rounded-lg p-6 border border-gray-200">
                     <div className="text-center space-y-2">
                       <p className="text-sm text-gray-600">Conversion Result</p>
                       <div className="text-3xl font-bold text-gray-900">
                         {getCurrencySymbol(fromCurrency)}{amount} = {getCurrencySymbol(toCurrency)}{convertedAmount}
                       </div>
                       <p className="text-sm text-gray-600">
                         1 {fromCurrency} = {getCurrencySymbol(toCurrency)}{currentRate.toFixed(4)} {toCurrency}
                       </p>
                       <Button
                         onClick={handleCopyResult}
                         variant="ghost"
                         size="sm"
                         className="flex items-center gap-2 mx-auto text-brand-blue hover:text-brand-blue/80"
                       >
                         {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                         {copied ? "Copied!" : "Copy"}
                       </Button>
                     </div>
                   </div>
                 )}
              </CardContent>
            </Card>

            {/* Current Rate Card */}
            <Card className="bg-white shadow-sm border border-gray-200">
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <TrendingUp className="h-5 w-5 text-brand-blue" />
                  Current Rate
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center space-y-2">
                  <div className="text-2xl font-bold text-brand-green">
                    {getCurrencySymbol(fromCurrency)}1 = {getCurrencySymbol(toCurrency)}{currentRate.toFixed(4)}
                  </div>
                  <p className="text-sm text-gray-600">
                    {fromCurrency} to {toCurrency}
                  </p>
                  <p className="text-xs text-gray-500">
                    Last updated: {lastUpdated.toLocaleTimeString()}
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Popular Conversions */}
            <Card className="bg-white shadow-sm border border-gray-200">
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <TrendingUp className="h-5 w-5 text-brand-blue" />
                  Popular Conversions
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {[
                  { from: "USD", to: "NGN", amount: "100" },
                  { from: "EUR", to: "NGN", amount: "100" },
                  { from: "GBP", to: "NGN", amount: "100" },
                  { from: "USD", to: "EUR", amount: "100" },
                ].map((conversion, index) => {
                  const rate = rates[conversion.from]?.[conversion.to.toLowerCase()] || 1;
                  const result = (parseFloat(conversion.amount) * rate).toFixed(2);
                  return (
                    <div
                      key={index}
                      className="flex items-center justify-between p-3 bg-gray-50 rounded-lg cursor-pointer hover:bg-gray-100 transition-colors"
                      onClick={() => {
                        setFromCurrency(conversion.from);
                        setToCurrency(conversion.to);
                        setAmount(conversion.amount);
                      }}
                    >
                      <div>
                        <p className="font-medium">
                          {getCurrencySymbol(conversion.from)}{conversion.amount} {conversion.from}
                        </p>
                        <p className="text-sm text-gray-600">
                          {getCurrencySymbol(conversion.to)}{result} {conversion.to}
                        </p>
                      </div>
                      <ArrowRightLeft className="h-4 w-4 text-gray-500" />
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CurrencyConverter;
