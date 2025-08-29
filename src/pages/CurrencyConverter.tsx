import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { TrendingUp, RefreshCw, ArrowRightLeft, Calculator, Info, Copy, Check } from "lucide-react";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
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

      const currentRate = rates[fromCurrency]?.[toCurrency.toLowerCase()] || 1;

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <main className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">
            Currency Converter
          </h1>
          <p className="text-muted-foreground">
            Your reliable currency converter. Fast, free, and always up-to-date.
          </p>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <Card className="rounded-3xl shadow-2xl border border-gray-100 backdrop-blur-sm">
              <CardHeader className="bg-gradient-to-r from-brand-blue/5 via-brand-green/5 to-brand-blue/5 rounded-t-3xl border-b border-gray-100 p-8">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-3 text-2xl font-bold text-brand-charcoal-dark mb-3">
                      <div className="w-10 h-10 bg-gradient-to-r from-brand-blue to-brand-green rounded-xl flex items-center justify-center">
                        <Calculator className="h-5 w-5 text-white" />
                      </div>
                      Currency Converter
                    </CardTitle>
                    <CardDescription className="text-lg text-brand-charcoal-light">
                      Your reliable currency converter. Fast, free, and always up-to-date.
                    </CardDescription>
                  </div>
                  <Button 
                    onClick={handleRefresh}
                    disabled={loading}
                    variant="ghost"
                    size="sm"
                    className="flex items-center gap-2"
                  >
                    <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                    Refresh
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-8 p-8">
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
                              <span className="text-muted-foreground">({currency.name})</span>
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
                              <span className="text-muted-foreground">({currency.name})</span>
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
                  <div className="bg-muted/50 rounded-lg p-6">
                    <div className="text-center space-y-2">
                      <p className="text-sm text-muted-foreground">Conversion Result</p>
                      <div className="text-3xl font-bold text-foreground">
                        {getCurrencySymbol(fromCurrency)}{amount} = {getCurrencySymbol(toCurrency)}{convertedAmount}
                      </div>
                      <p className="text-sm text-muted-foreground">
                        1 {fromCurrency} = {getCurrencySymbol(toCurrency)}{currentRate.toFixed(4)} {toCurrency}
                      </p>
                      <Button
                        onClick={handleCopyResult}
                        variant="ghost"
                        size="sm"
                        className="flex items-center gap-2 mx-auto"
                      >
                        {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                        {copied ? "Copied!" : "Copy"}
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card className="shadow-lg border-0">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  Current Rate
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center space-y-2">
                  <div className="text-2xl font-bold text-primary">
                    {getCurrencySymbol(fromCurrency)}1 = {getCurrencySymbol(toCurrency)}{currentRate.toFixed(4)}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {fromCurrency} to {toCurrency}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Last updated: {lastUpdated.toLocaleTimeString()}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-3xl shadow-2xl border border-gray-100 backdrop-blur-sm">
              <CardHeader className="bg-gradient-to-r from-brand-green/5 to-brand-blue/5 rounded-t-3xl border-b border-gray-100 p-6">
                <CardTitle className="flex items-center gap-3 text-xl font-bold text-brand-charcoal-dark">
                  <div className="w-8 h-8 bg-gradient-to-r from-brand-green to-brand-blue rounded-lg flex items-center justify-center">
                    <TrendingUp className="h-4 w-4 text-white" />
                  </div>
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
                      className="flex items-center justify-between p-3 bg-muted/30 rounded-lg cursor-pointer hover:bg-muted/50 transition-colors"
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
                        <p className="text-sm text-muted-foreground">
                          {getCurrencySymbol(conversion.to)}{result} {conversion.to}
                        </p>
                      </div>
                      <ArrowRightLeft className="h-4 w-4 text-muted-foreground" />
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            <Card className="shadow-lg border-0">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Info className="h-5 w-5" />
                  About Our Rates
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-muted-foreground">
                <p>
                  Our exchange rates are updated every minute to ensure you get the most accurate and current rates.
                </p>
                <p>
                  We offer competitive exchange rates with transparent pricing. No hidden fees or markups.
                </p>
                <p>
                  Rates are sourced from reliable financial data providers and updated in real-time.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default CurrencyConverter;
