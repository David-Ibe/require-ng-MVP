import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowRight, Send, TrendingUp, Users, Wallet, Coins } from "lucide-react";
import ExchangeRateWidget from "@/components/ExchangeRateWidget";
import { useNavigate } from "react-router-dom";

const ServicesSection = () => {
  const navigate = useNavigate();

  const handleSendMoney = () => {
    navigate("/signup");
  };

  const handleSellCrypto = () => {
    navigate("/signup");
  };

  return (
    <>
      {/* Section 1: Two Powerful Services Overview */}
      <section className="py-12 bg-white relative" id="services">
        <div className="container mx-auto px-4">
          <div className="text-center mb-8">
            <h2 className="text-3xl lg:text-4xl font-bold text-brand-charcoal-dark mb-4 font-heading">
              Two Powerful Services
            </h2>
            <p className="text-xl text-brand-charcoal-light max-w-2xl mx-auto">
              Send money. Sell crypto. Built for Nigeria.
            </p>
          </div>

          <div className="grid lg:grid-cols-2 gap-6 max-w-4xl mx-auto">
            {/* Overview Card 1 */}
            <Card className="rounded-2xl shadow-lg border border-gray-100 text-center p-6">
              <div className="w-16 h-16 bg-brand-blue rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Send className="h-8 w-8 text-white" />
              </div>
              <h3 className="text-2xl font-bold text-brand-charcoal-dark mb-3 font-heading">Send Money Worldwide</h3>
              <p className="text-brand-charcoal-light mb-4">Fast, secure, and affordable money transfers to 50+ countries</p>
              <Button 
                onClick={handleSendMoney}
                className="bg-brand-blue hover:bg-brand-blue/90 text-white font-semibold px-6 py-2 rounded-lg"
              >
                Try Send Money <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Card>

            {/* Overview Card 2 */}
            <Card className="rounded-2xl shadow-lg border border-gray-100 text-center p-6">
              <div className="w-16 h-16 bg-brand-green rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Coins className="h-8 w-8 text-white" />
              </div>
              <h3 className="text-2xl font-bold text-brand-charcoal-dark mb-3 font-heading">Sell Your Crypto</h3>
              <p className="text-brand-charcoal-light mb-4">Convert crypto to Nigerian Naira instantly</p>
              <Button 
                onClick={handleSellCrypto}
                className="bg-brand-green hover:bg-brand-green/90 text-white font-semibold px-6 py-2 rounded-lg"
              >
                Try Sell Crypto <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Card>
          </div>
        </div>
      </section>

      {/* Section 2: Send Money Application */}
      <section className="py-12 bg-gray-50 relative">
        <div className="container mx-auto px-4">
          <div className="max-w-2xl mx-auto">
            <Card className="rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
              {/* Header */}
              <CardHeader className="bg-brand-blue text-white text-center p-6">
                <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center mx-auto mb-4">
                  <Send className="h-6 w-6 text-white" />
                </div>
                <CardTitle className="text-2xl font-bold mb-2">Send Money Worldwide</CardTitle>
                <CardDescription className="text-white/90">Fast, secure, and affordable money transfers to 50+ countries</CardDescription>
              </CardHeader>

              {/* Content */}
              <CardContent className="p-6 space-y-4">
                {/* Progress Steps */}
                <div className="flex justify-center mb-6">
                  <div className="flex items-center space-x-4">
                    <div className="flex flex-col items-center">
                      <div className="w-8 h-8 bg-brand-blue text-white rounded-lg flex items-center justify-center text-sm font-semibold">1</div>
                      <span className="text-xs mt-1 text-brand-charcoal-dark font-medium">Amount</span>
                    </div>
                    <div className="w-8 h-0.5 bg-brand-charcoal-light/30"></div>
                    <div className="flex flex-col items-center">
                      <div className="w-8 h-8 bg-brand-charcoal-light/20 text-brand-charcoal-light rounded-lg flex items-center justify-center text-sm font-semibold">2</div>
                      <span className="text-xs mt-1 text-brand-charcoal-light font-medium">Recipient</span>
                    </div>
                    <div className="w-8 h-0.5 bg-brand-charcoal-light/30"></div>
                    <div className="flex flex-col items-center">
                      <div className="w-8 h-8 bg-brand-charcoal-light/20 text-brand-charcoal-light rounded-lg flex items-center justify-center text-sm font-semibold">3</div>
                      <span className="text-xs mt-1 text-brand-charcoal-light font-medium">Confirm</span>
                    </div>
                  </div>
                </div>

                {/* Form */}
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-brand-charcoal-dark mb-2">Enter Amount</label>
                    <p className="text-xs text-brand-charcoal-light mb-2">How much do you want to send?</p>
                    <div className="space-y-3">
                      <div className="bg-brand-blue/5 p-3 rounded-lg border border-brand-blue/10">
                        <div className="flex justify-between items-center mb-1">
                          <span className="text-sm font-medium text-brand-charcoal-dark">You send</span>
                          <span className="text-xs text-brand-charcoal-light">NGN</span>
                        </div>
                        <div className="text-2xl font-bold text-brand-charcoal-dark">0.00</div>
                      </div>
                      <div className="bg-brand-green/5 p-3 rounded-lg border border-brand-green/10">
                        <div className="flex justify-between items-center mb-1">
                          <span className="text-sm font-medium text-brand-charcoal-dark">Recipient receives</span>
                          <span className="text-xs text-brand-charcoal-light">USD</span>
                        </div>
                        <div className="text-2xl font-bold text-brand-charcoal-dark">0.00</div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-brand-orange/5 p-3 rounded-lg border border-brand-orange/10">
                    <div className="flex justify-between text-sm">
                      <span className="text-brand-charcoal-light">Transfer fee:</span>
                      <span className="font-semibold text-brand-blue">₦0.00</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-brand-charcoal-light">Exchange rate:</span>
                      <span className="font-semibold text-brand-blue">1 USD = ₦0.00</span>
                    </div>
                  </div>

                  <Button 
                    onClick={handleSendMoney}
                    className="w-full bg-brand-orange hover:bg-brand-orange/90 text-white font-semibold py-3 rounded-lg"
                  >
                    Continue
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Section 3: Sell Crypto Application */}
      <section className="py-12 bg-white relative">
        <div className="container mx-auto px-4">
          <div className="max-w-2xl mx-auto">
            <Card className="rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
              {/* Header */}
              <CardHeader className="bg-brand-green text-white text-center p-6">
                <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center mx-auto mb-4">
                  <Coins className="h-6 w-6 text-white" />
                </div>
                <CardTitle className="text-2xl font-bold mb-2">Sell Your Crypto</CardTitle>
                <CardDescription className="text-white/90">Convert crypto to Nigerian Naira instantly</CardDescription>
              </CardHeader>

              {/* Content */}
              <CardContent className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-brand-charcoal-dark mb-2">Sell Crypto</label>
                  <p className="text-xs text-brand-charcoal-light mb-3">Convert your crypto to naira instantly</p>
                  
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs text-brand-charcoal-light mb-1">Select Cryptocurrency</label>
                      <div className="bg-brand-green/5 p-3 rounded-lg border border-brand-green/10">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-2">
                            <div className="w-6 h-6 bg-brand-green rounded-full"></div>
                            <span className="font-medium text-brand-charcoal-dark">Tether (USDT)</span>
                          </div>
                          <span className="text-xs text-brand-charcoal-light">▼</span>
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs text-brand-charcoal-light mb-1">Amount to sell</label>
                      <div className="bg-brand-blue/5 p-3 rounded-lg border border-brand-blue/10">
                        <div className="text-2xl font-bold text-brand-charcoal-dark">0.00</div>
                      </div>
                    </div>

                    <div className="bg-brand-green/5 p-3 rounded-lg border border-brand-green/10 space-y-1">
                      <div className="flex justify-between text-sm">
                        <span className="text-brand-charcoal-light">Exchange rate:</span>
                        <span className="font-semibold text-brand-green">₦1,535.171</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-brand-charcoal-light">You'll receive:</span>
                        <span className="font-bold text-brand-green text-lg">₦0</span>
                      </div>
                      <div className="flex justify-between text-xs">
                        <span className="text-brand-charcoal-light">Processing fee (1%):</span>
                        <span className="text-brand-charcoal-light">₦0.00</span>
                      </div>
                    </div>

                    <Button 
                      onClick={handleSellCrypto}
                      className="w-full bg-brand-orange hover:bg-brand-orange/90 text-white font-semibold py-3 rounded-lg"
                    >
                      Continue
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Section 4: Live Exchange Rates */}
      <section className="py-12 bg-gray-50 relative">
        <div className="container mx-auto px-4">
          <div className="text-center mb-8">
            <h2 className="text-3xl lg:text-4xl font-bold text-brand-charcoal-dark mb-4 font-heading">
              Live Exchange Rates
            </h2>
            <p className="text-xl text-brand-charcoal-light max-w-2xl mx-auto">
              Real-time rates for all supported currencies
            </p>
          </div>

          <div className="max-w-4xl mx-auto">
            <ExchangeRateWidget />
          </div>
        </div>
      </section>
    </>
  );
};

export default ServicesSection;