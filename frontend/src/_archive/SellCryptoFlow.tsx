import React, { useState } from 'react';
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowRight, Calculator, Wallet, CheckCircle } from "lucide-react";
import { useRealTimeRates } from "@/contexts/RealTimeRatesContext";

const SellCryptoFlow = () => {
  const [step, setStep] = useState(1);
  const [cryptoAmount, setCryptoAmount] = useState("");
  const [selectedCrypto, setSelectedCrypto] = useState("USDT");
  const { rates, loading } = useRealTimeRates();
  const usdToNgn = rates['USD']?.ngn || 1600;
  const cryptoUsdPrice = rates[selectedCrypto]?.usd || 0;

  const exchangeRate = cryptoUsdPrice * usdToNgn; // NGN per 1 unit of selected crypto

  const nextStep = () => setStep(step + 1);
  const prevStep = () => setStep(step - 1);

  const nairaAmount = cryptoAmount ? parseFloat(cryptoAmount) * exchangeRate : 0;
  const processingFee = nairaAmount * 0.01;
  const finalAmount = nairaAmount - processingFee;

  return (
    <section className="py-16 lg:py-24 bg-gray-50" id="sell-crypto">
      <div className="container mx-auto px-4 max-w-4xl">
        <div className="text-center mb-12">
          <h2 className="text-3xl lg:text-4xl font-bold text-brand-charcoal-dark mb-4 font-inter">
            Multi-Currency Wallet
          </h2>
          <p className="text-xl text-brand-charcoal-light">
            Manage multiple cryptocurrencies with integrated trading features
          </p>
        </div>

        <div className="bg-white rounded-3xl shadow-2xl border border-gray-100 overflow-hidden backdrop-blur-sm">
          <div className="bg-gray-50 px-8 py-10 text-center border-b border-gray-100">
            <div className="flex items-center justify-center mb-4">
              <div className="w-16 h-16 bg-brand-green rounded-2xl flex items-center justify-center shadow-lg">
                <Calculator className="h-8 w-8 text-white" />
              </div>
            </div>
            <h3 className="text-3xl font-bold text-brand-charcoal-dark mb-3 font-inter">Sell Crypto</h3>
            <p className="text-lg text-brand-charcoal-light">Convert your crypto to naira instantly</p>
          </div>
          <div className="p-10 space-y-8">
            
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Select Cryptocurrency</Label>
                <Select value={selectedCrypto} onValueChange={setSelectedCrypto}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="USDT">Tether (USDT)</SelectItem>
                    <SelectItem value="BTC">Bitcoin (BTC)</SelectItem>
                    <SelectItem value="ETH">Ethereum (ETH)</SelectItem>
                    <SelectItem value="USDC">USD Coin (USDC)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Amount to sell</Label>
                <Input
                  type="number"
                  placeholder="0.00"
                  value={cryptoAmount}
                  onChange={(e) => setCryptoAmount(e.target.value)}
                  className="text-2xl font-bold"
                />
              </div>
            </div>
            
            <Card className="bg-gradient-to-r from-brand-green/5 to-brand-orange/5 border-brand-green/30 rounded-2xl shadow-lg">
              <CardContent className="p-6">
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span>Exchange rate:</span>
                    <span className="font-bold">{loading ? '...' : `₦${exchangeRate.toLocaleString()}`}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>You'll receive:</span>
                    <span className="font-bold text-primary">₦{finalAmount.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Processing fee (1%):</span>
                    <span>₦{processingFee.toFixed(2)}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Button 
              onClick={nextStep} 
              className="w-full h-14 text-lg bg-gradient-to-r from-brand-green to-brand-orange hover:from-brand-green-dark hover:to-brand-orange-dark text-white font-bold rounded-xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300" 
              disabled={!cryptoAmount || parseFloat(cryptoAmount) <= 0}
            >
              Continue <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default SellCryptoFlow;
