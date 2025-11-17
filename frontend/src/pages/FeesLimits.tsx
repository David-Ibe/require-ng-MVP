import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/badge";
import { 
  DollarSign, 
  CreditCard, 
  Banknote, 
  Coins,
  TrendingUp,
  Shield,
  Info,
  CheckCircle
} from "lucide-react";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { useScrollToTop } from "@/hooks";
import { Link } from "react-router-dom";

const FeesLimits = () => {
  useScrollToTop();

  const moneyTransferFees = [
    {
      method: "Bank Transfer",
      icon: <Banknote className="h-6 w-6" />,
      fee: "0.5%",
      minimum: "₦100",
      maximum: "₦50,000",
      description: "Direct bank-to-bank transfers"
    },
    {
      method: "Debit/Credit Card",
      icon: <CreditCard className="h-6 w-6" />,
      fee: "1.5%",
      minimum: "₦200",
      maximum: "₦25,000",
      description: "Instant card payments"
    },
    {
      method: "Mobile Wallet",
      icon: <DollarSign className="h-6 w-6" />,
      fee: "1.0%",
      minimum: "₦150",
      maximum: "₦100,000",
      description: "Popular mobile payment apps"
    }
  ];

  const cryptoRates = [
    {
      crypto: "Bitcoin (BTC)",
      icon: "₿",
      fee: "0%",
      minAmount: "0.001 BTC",
      maxAmount: "10 BTC",
      processingTime: "5-10 minutes"
    },
    {
      crypto: "Ethereum (ETH)",
      icon: "Ξ",
      fee: "0%",
      minAmount: "0.01 ETH",
      maxAmount: "100 ETH",
      processingTime: "5-10 minutes"
    },
    {
      crypto: "Tether (USDT)",
      icon: "₮",
      fee: "0%",
      minAmount: "10 USDT",
      maxAmount: "50,000 USDT",
      processingTime: "5-10 minutes"
    },
    {
      crypto: "Binance Coin (BNB)",
      icon: "BNB",
      fee: "0%",
      minAmount: "0.1 BNB",
      maxAmount: "500 BNB",
      processingTime: "5-10 minutes"
    }
  ];

  const accountLimits = [
    {
      tier: "Basic Account",
      verification: "Email + Phone",
      dailyLimit: "₦500,000",
      monthlyLimit: "₦5,000,000",
      features: ["Basic transfers", "Crypto sales", "Standard support"]
    },
    {
      tier: "Verified Account",
      verification: "ID + Address Proof",
      dailyLimit: "₦2,000,000",
      monthlyLimit: "₦20,000,000",
      features: ["Higher limits", "Priority support", "Advanced features"]
    },
    {
      tier: "Premium Account",
      verification: "Enhanced KYC",
      dailyLimit: "₦10,000,000",
      monthlyLimit: "₦100,000,000",
      features: ["Maximum limits", "VIP support", "All features"]
    }
  ];

  const additionalFees = [
    {
      service: "Account Maintenance",
      fee: "₦0",
      description: "No monthly or annual fees"
    },
    {
      service: "Failed Transaction",
      fee: "₦0",
      description: "No charge for failed transactions"
    },
    {
      service: "Account Closure",
      fee: "₦0",
      description: "Free account closure anytime"
    },
    {
      service: "Statement Request",
      fee: "₦0",
      description: "Free digital statements"
    }
  ];

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 py-8">
        {/* Hero Section */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-foreground mb-4">
            Fees & Limits
          </h1>
          <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
            Transparent pricing with no hidden fees. See exactly what you'll pay 
            and understand your transaction limits before you start.
          </p>
        </div>

        {/* Money Transfer Fees */}
        <div className="mb-16">
          <h2 className="text-2xl font-bold mb-6">Money Transfer Fees</h2>
          <div className="grid md:grid-cols-3 gap-6">
            {moneyTransferFees.map((method, index) => (
              <Card key={index} className="shadow-lg border-0">
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-primary/10 rounded-lg text-primary">
                      {method.icon}
                    </div>
                    <div>
                      <CardTitle className="text-lg">{method.method}</CardTitle>
                      <CardDescription>{method.description}</CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Fee:</span>
                    <span className="font-semibold text-primary">{method.fee}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Minimum:</span>
                    <span className="font-medium">{method.minimum}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Maximum:</span>
                    <span className="font-medium">{method.maximum}</span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Crypto Selling Rates */}
        <div className="mb-16">
          <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
            <Coins className="h-6 w-6" />
            Cryptocurrency Selling
          </h2>
          <div className="grid md:grid-cols-2 gap-6">
            {cryptoRates.map((crypto, index) => (
              <Card key={index} className="shadow-lg border-0">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">{crypto.icon}</span>
                      <CardTitle className="text-lg">{crypto.crypto}</CardTitle>
                    </div>
                    <Badge variant="secondary" className="bg-green-100 text-green-700">
                      {crypto.fee} Fee
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Minimum:</span>
                    <span className="font-medium">{crypto.minAmount}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Maximum:</span>
                    <span className="font-medium">{crypto.maxAmount}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Processing:</span>
                    <span className="font-medium">{crypto.processingTime}</span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Account Limits */}
        <div className="mb-16">
          <h2 className="text-2xl font-bold mb-6">Account Limits</h2>
          <div className="grid md:grid-cols-3 gap-6">
            {accountLimits.map((account, index) => (
              <Card key={index} className="shadow-lg border-0 relative">
                {index === 1 && (
                  <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                    <Badge className="bg-primary">Most Popular</Badge>
                  </div>
                )}
                <CardHeader>
                  <CardTitle className="text-xl">{account.tier}</CardTitle>
                  <CardDescription>{account.verification}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Daily Limit:</span>
                      <span className="font-semibold text-primary">{account.dailyLimit}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Monthly Limit:</span>
                      <span className="font-semibold text-primary">{account.monthlyLimit}</span>
                    </div>
                  </div>
                  <div className="pt-3 border-t">
                    <h4 className="font-medium mb-2">Features:</h4>
                    <ul className="space-y-1">
                      {account.features.map((feature, featureIndex) => (
                        <li key={featureIndex} className="flex items-center gap-2 text-sm">
                          <CheckCircle className="h-4 w-4 text-green-500" />
                          {feature}
                        </li>
                      ))}
                    </ul>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Additional Fees */}
        <div className="mb-16">
          <h2 className="text-2xl font-bold mb-6">Additional Services</h2>
          <Card className="shadow-lg border-0">
            <CardContent className="pt-6">
              <div className="grid md:grid-cols-2 gap-6">
                {additionalFees.map((service, index) => (
                  <div key={index} className="flex items-center justify-between p-4 bg-muted/30 rounded-lg">
                    <div>
                      <h3 className="font-medium">{service.service}</h3>
                      <p className="text-sm text-muted-foreground">{service.description}</p>
                    </div>
                    <Badge variant="secondary" className="bg-green-100 text-green-700">
                      {service.fee}
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Important Notes */}
        <div className="mb-16">
          <Card className="shadow-lg border-0 bg-blue-50 border-blue-200">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-blue-800">
                <Info className="h-5 w-5" />
                Important Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-blue-700">
              <p>• All fees are clearly displayed before you confirm any transaction</p>
              <p>• Exchange rates are updated in real-time and locked in when you initiate a transfer</p>
              <p>• Limits reset daily at 12:00 AM WAT (West Africa Time)</p>
              <p>• Higher limits are available for verified business accounts</p>
              <p>• No additional charges for receiving money or cryptocurrency</p>
            </CardContent>
          </Card>
        </div>

        {/* CTA Section */}
        <div className="text-center">
          <Card className="shadow-lg border-0 bg-gradient-to-r from-primary to-secondary">
            <CardContent className="pt-6">
              <h2 className="text-2xl font-bold text-white mb-4">
                Ready to Get Started?
              </h2>
              <p className="text-white/90 mb-6">
                Create your account today and enjoy transparent, low-cost financial services.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link to="/signup">
                  <Button size="lg" className="bg-white text-primary hover:bg-white/90">
                    Create Account
                  </Button>
                </Link>
                <Link to="/currency-converter">
                  <Button size="lg" variant="outline" className="border-white text-white hover:bg-white/10">
                    Calculate Fees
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

export default FeesLimits;
