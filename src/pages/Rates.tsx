import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { TrendingUp, RefreshCw, Calculator, Info } from "lucide-react";
import Header from "@/components/layout/Header";

import Footer from "@/components/layout/Footer";
import ExchangeRateWidget from "@/components/ExchangeRateWidget";
import { useRealTimeRates } from "@/contexts/RealTimeRatesContext";
import { useScrollToTop } from "@/hooks";

const Rates = () => {
  const { rates, loading, refreshRates } = useRealTimeRates();
  const [amount, setAmount] = useState("100");
  
  // Scroll to top when component mounts
  useScrollToTop();

  const handleRefresh = () => {
    fetchRates();
  };

  const usdToNgn = getRate('USD', 'NGN');
  const eurToNgn = getRate('EUR', 'NGN');
  const gbpToNgn = getRate('GBP', 'NGN');

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 py-8">
        {/* Page Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">
            Live Exchange Rates
          </h1>
          <p className="text-muted-foreground">
            Get real-time exchange rates for international transfers and crypto conversions
          </p>
        </div>

        {/* Quick Rates Display */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <Card className="shadow-lg border-0">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-green-600" />
                USD to NGN
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">
                ₦{loading ? '...' : usdToNgn.toFixed(2)}
              </div>
              <p className="text-sm text-muted-foreground">US Dollar to Nigerian Naira</p>
            </CardContent>
          </Card>

          <Card className="shadow-lg border-0">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-blue-600" />
                EUR to NGN
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-600">
                ₦{loading ? '...' : eurToNgn.toFixed(2)}
              </div>
              <p className="text-sm text-muted-foreground">Euro to Nigerian Naira</p>
            </CardContent>
          </Card>

          <Card className="shadow-lg border-0">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-purple-600" />
                GBP to NGN
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-purple-600">
                ₦{loading ? '...' : gbpToNgn.toFixed(2)}
              </div>
              <p className="text-sm text-muted-foreground">British Pound to Nigerian Naira</p>
            </CardContent>
          </Card>
        </div>

        {/* Currency Converter */}
        <Card className="shadow-lg border-0 mb-8">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Calculator className="h-5 w-5" />
                  Currency Converter
                </CardTitle>
                <CardDescription>
                  Convert between different currencies with live rates
                </CardDescription>
              </div>
              <Button 
                onClick={handleRefresh}
                variant="outline" 
                size="sm"
                disabled={loading}
                className="flex items-center gap-2"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="usd-amount">USD Amount</Label>
                <Input
                  id="usd-amount"
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="Enter USD amount"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="ngn-amount">NGN Amount</Label>
                <Input
                  id="ngn-amount"
                  type="number"
                  value={(parseFloat(amount) * usdToNgn).toFixed(2)}
                  readOnly
                  className="bg-muted"
                />
              </div>
            </div>
            <div className="mt-4 p-4 bg-muted/50 rounded-lg">
              <div className="text-center">
                <p className="text-sm text-muted-foreground">Current Rate</p>
                <p className="text-xl font-bold text-foreground">
                  1 USD = ₦{loading ? '...' : usdToNgn.toFixed(2)} NGN
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Last updated: {new Date().toLocaleTimeString()}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* All Exchange Rates */}
        <Card className="shadow-lg border-0 mb-8">
          <CardHeader>
            <CardTitle>All Exchange Rates</CardTitle>
            <CardDescription>
              Comprehensive list of all supported currency pairs
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ExchangeRateWidget 
              currencies={[
                { from: 'USD', to: 'NGN', label: 'USD/NGN' },
                { from: 'EUR', to: 'NGN', label: 'EUR/NGN' },
                { from: 'GBP', to: 'NGN', label: 'GBP/NGN' },
                { from: 'USD', to: 'EUR', label: 'USD/EUR' },
                { from: 'USD', to: 'GBP', label: 'USD/GBP' },
              ]}
            />
          </CardContent>
        </Card>

        {/* Information */}
        <Card className="shadow-lg border-0">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Info className="h-5 w-5" />
              About Our Rates
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <h4 className="font-semibold mb-2">Real-time Updates</h4>
                <p className="text-sm text-muted-foreground">
                  Our exchange rates are updated every minute to ensure you get the most accurate and current rates.
                </p>
              </div>
              <div>
                <h4 className="font-semibold mb-2">Competitive Rates</h4>
                <p className="text-sm text-muted-foreground">
                  We offer competitive exchange rates with transparent pricing. No hidden fees.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  );
};

export default Rates;
