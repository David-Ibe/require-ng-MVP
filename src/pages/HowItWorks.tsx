import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/badge";
import { 
  Send, 
  Coins, 
  Shield, 
  Clock, 
  CheckCircle, 
  ArrowRight, 
  TrendingUp,
  Smartphone,
  CreditCard,
  Banknote,
  Users,
  Globe,
  DollarSign
} from "lucide-react";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { useScrollToTop } from "@/hooks";
import { Link } from "react-router-dom";

const HowItWorks = () => {
  useScrollToTop();

  const steps = [
    {
      icon: <Send className="h-8 w-8" />,
      title: "Send Money (Require Pay)",
      description: "Transfer money globally with speed and transparency",
      steps: [
        "Create your account: Sign up and complete our secure identity verification",
        "Enter details: Select the destination country and enter recipient details",
        "Pay: Fund your transaction with a bank transfer or debit/credit card",
        "Confirm & Track: Review all details and confirm your transfer",
        "Money is delivered to the recipient's account in minutes"
      ],
      features: ["Real-time rates: Transparent, live exchange rates with no hidden fees", "Rapid delivery: Money delivered in minutes, not days, powered by crypto-native infrastructure", "Bank-level security and fraud protection", "Instant settlement using stablecoins"]
    },
    {
      icon: <Coins className="h-8 w-8" />,
      title: "Sell Crypto (Require Trade)",
      description: "Instantly convert your digital assets to Nigerian Naira",
      steps: [
        "Connect your wallet: Securely link your cryptocurrency wallet",
        "Select & Sell: Choose the crypto you want to sell (BTC, USDT, USDC)",
        "Confirm Rate: Enter the amount and review the real-time conversion rate",
        "Receive Funds: Provide your Nigerian bank account details",
        "Receive Naira in your account within minutes"
      ],
      features: ["No fees: We offer zero processing fees", "Instant conversion: Convert your assets to cash within minutes", "Competitive rates: Best market rates, powered by our arbitrage model", "Secure wallet integration with enterprise-grade protection"]
    }
  ];

  const businessModelSteps = [
    {
      icon: <Coins className="h-8 w-8" />,
      title: "Crypto Arbitrage Engine",
      description: "Our crypto conversion service generates profit through market arbitrage",
      details: "When users sell crypto, we buy at competitive rates and sell on global exchanges at market rates, generating profit from the spread."
    },
    {
      icon: <DollarSign className="h-8 w-8" />,
      title: "Profit Subsidization",
      description: "Crypto profits subsidize international transfer fees",
      details: "Instead of keeping all crypto profits, we use them to reduce transfer fees, making international money transfers 50-80% cheaper."
    },
    {
      icon: <TrendingUp className="h-8 w-8" />,
      title: "Competitive Advantage",
      description: "Lower fees attract more users, creating a growth flywheel",
      details: "As more users join, our crypto volume increases, generating more profit to further reduce fees and attract even more users."
    }
  ];

  const features = [
    {
      icon: <Shield className="h-6 w-6" />,
      title: "Bank-Level Security",
      description: "Your funds and data are protected with enterprise-grade encryption and fraud protection protocols."
    },
    {
      icon: <Clock className="h-6 w-6" />,
      title: "24/7 Support",
      description: "Our customer support team is available round the clock to help you with any questions."
    },
    {
      icon: <TrendingUp className="h-6 w-6" />,
      title: "Best Exchange Rates",
      description: "Get competitive exchange rates with transparent pricing and no hidden fees."
    },
    {
      icon: <Globe className="h-6 w-6" />,
      title: "A Nigerian-First Platform",
      description: "Built to serve the Nigerian market with financial services that are secure, reliable, and relevant to your needs."
    }
  ];

  const paymentMethods = [
    { icon: <Banknote className="h-6 w-6" />, name: "Bank Transfer", description: "Direct bank-to-bank transfers" },
    { icon: <CreditCard className="h-6 w-6" />, name: "Debit/Credit Card", description: "Instant card payments" },
    { icon: <Smartphone className="h-6 w-6" />, name: "Mobile Wallet", description: "Popular mobile payment apps" }
  ];

  return (
    <div className="min-h-screen bg-white">
      <Header />
      
      {/* Modern Hero Section */}
      <div className="bg-brand-blue py-20 relative overflow-hidden">
        <div className="absolute inset-0 bg-black/5"></div>
        
        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-4xl mx-auto text-center">
            <div className="flex items-center justify-center mb-8">
              <div className="w-20 h-20 bg-white/20 backdrop-blur-sm rounded-3xl flex items-center justify-center shadow-2xl">
                <CheckCircle className="w-10 h-10 text-white" />
              </div>
            </div>
            
            <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold text-white mb-8 font-heading leading-tight">
              How Our Unique <span className="text-brand-green">Model</span> Works
            </h1>
            
            <p className="text-xl md:text-2xl text-white/90 mb-12 max-w-3xl mx-auto font-light leading-relaxed">
              Discover how our profit-for-subsidy model delivers the fastest and cheapest money transfers in Nigeria
            </p>
          </div>
        </div>
      </div>

      <main className="container mx-auto px-4 py-16 -mt-12 relative z-20">
        <div className="max-w-5xl mx-auto">

        {/* Services Overview */}
        <div className="grid md:grid-cols-2 gap-8 mb-16">
          {steps.map((service, index) => (
            <Card key={index} className="shadow-lg border-0">
              <CardHeader>
                <div className="flex items-center gap-3 mb-4">
                  <div className="p-3 bg-primary/10 rounded-lg text-primary">
                    {service.icon}
                  </div>
                  <div>
                    <CardTitle className="text-2xl">{service.title}</CardTitle>
                    <CardDescription className="text-lg">{service.description}</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                <div>
                  <h4 className="font-semibold mb-3">How it works:</h4>
                  <div className="space-y-2">
                    {service.steps.map((step, stepIndex) => (
                      <div key={stepIndex} className="flex items-start gap-3">
                        <div className="flex-shrink-0 w-6 h-6 bg-primary/10 rounded-full flex items-center justify-center mt-0.5">
                          <span className="text-primary text-sm font-medium">{stepIndex + 1}</span>
                        </div>
                        <p className="text-muted-foreground">{step}</p>
                      </div>
                    ))}
                  </div>
                </div>
                
                <div>
                  <h4 className="font-semibold mb-3">Key Features:</h4>
                  <div className="flex flex-wrap gap-2">
                    {service.features.map((feature, featureIndex) => (
                      <Badge key={featureIndex} variant="secondary" className="flex items-center gap-1">
                        <CheckCircle className="h-3 w-3" />
                        {feature}
                      </Badge>
                    ))}
                  </div>
                </div>

                {/* Add Try Now Button */}
                <div className="pt-4">
                  <Link to={service.title.includes("Send Money") ? "/send-money" : "/sell-crypto"}>
                    <Button 
                      className={`w-full ${
                        service.title.includes("Send Money") 
                          ? "bg-brand-blue hover:bg-brand-blue/90" 
                          : "bg-brand-green hover:bg-brand-green/90"
                      } text-white font-medium px-4 py-2 rounded-lg`}
                    >
                      {service.title.includes("Send Money") ? "Require Pay" : "Require Trade"} 
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Features Section */}
        <div className="mb-16">
          <h2 className="text-3xl font-bold text-center mb-12">Why Choose Require.ng?</h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature, index) => (
              <Card key={index} className="shadow-lg border-0 text-center">
                <CardContent className="pt-6">
                  <div className="p-3 bg-primary/10 rounded-lg inline-flex mb-4 text-primary">
                    {feature.icon}
                  </div>
                  <h3 className="font-semibold mb-2">{feature.title}</h3>
                  <p className="text-muted-foreground text-sm">{feature.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Payment Methods */}
        <div className="mb-16">
          <h2 className="text-3xl font-bold text-center mb-12">Payment Methods</h2>
          <div className="grid md:grid-cols-3 gap-6">
            {paymentMethods.map((method, index) => (
              <Card key={index} className="shadow-lg border-0 text-center">
                <CardContent className="pt-6">
                  <div className="p-3 bg-muted/50 rounded-lg inline-flex mb-4">
                    {method.icon}
                  </div>
                  <h3 className="font-semibold mb-2">{method.name}</h3>
                  <p className="text-muted-foreground text-sm">{method.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Pilot Phase Messaging */}
        <div className="mb-16">
          <Card className="shadow-lg border-0 bg-gradient-to-r from-brand-blue/10/50 to-brand-green/20 border-brand-green/30">
            <CardContent className="p-8 text-center">
              <h2 className="text-2xl font-bold text-brand-blue mb-4">
                Join Our Growing Community
              </h2>
              <p className="text-muted-foreground text-lg mb-6">
                We're piloting in Nigeria with 24/7 support and are building the future of cross-border payments. 
                Be part of our early adopter community and experience crypto-powered transfers that deliver in minutes, not days.
              </p>
              <div className="flex flex-wrap justify-center gap-4">
                <Badge variant="secondary" className="bg-brand-orange/10 text-brand-orange border-brand-orange/20">
                  Early Access Available
                </Badge>
                <Badge variant="secondary" className="bg-brand-blue/10 text-brand-blue border-brand-blue/20">
                  24/7 Support
                </Badge>
                <Badge variant="secondary" className="bg-brand-green/10 text-brand-green border-brand-green/20">
                  Nigerian-First Platform
                </Badge>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* CTA Section */}
        <div className="text-center">
          <Card className="shadow-lg border-0 bg-gradient-to-r from-brand-blue to-brand-blue-dark">
            <CardContent className="p-8 text-center">
              <h2 className="text-2xl font-bold text-white mb-4">
                Ready to Get Started?
              </h2>
              <p className="text-white/90 mb-6 max-w-2xl mx-auto text-lg">
                Click the buttons below to try our services, or create an account to get started with Require.ng
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center mb-6">
                <Link to="/send-money">
                  <Button size="lg" className="bg-brand-blue hover:bg-brand-blue/90 text-white font-semibold px-8 py-3 rounded-lg">
                    Require Pay
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
                <Link to="/sell-crypto">
                  <Button size="lg" className="bg-brand-green hover:bg-brand-green/90 text-white font-semibold px-8 py-3 rounded-lg">
                    Require Trade
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
              </div>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link to="/signup">
                  <Button size="lg" variant="outline" className="border-white text-white hover:bg-white/10 px-8 py-3 rounded-lg">
                    Create Account
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
                <Link to="/live-crypto-rates">
                  <Button size="lg" variant="outline" className="border-white text-white hover:bg-white/10 px-8 py-3 rounded-lg">
                    View Live Rates
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default HowItWorks;
