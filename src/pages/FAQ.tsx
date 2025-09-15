import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/Button";
import { 
  ChevronDown, 
  ChevronUp, 
  Search, 
  HelpCircle, 
  Send, 
  Coins, 
  Shield, 
  User,
  Phone,
  Mail
} from "lucide-react";
import Header from "@/components/layout/Header";

import Footer from "@/components/layout/Footer";
import { useScrollToTop } from "@/hooks";

const FAQ = () => {
  const [expandedItems, setExpandedItems] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  
  // Scroll to top when component mounts
  useScrollToTop();

  const faqData = [
    {
      id: "transfer-1",
      question: "How do I send money internationally?",
      answer: "Log into your Require.ng account, select 'Send Money', choose your destination country, enter recipient details, and complete the transfer. You can pay with bank account, debit card, or credit card.",
      category: "money-transfer"
    },
    {
      id: "transfer-2",
      question: "What countries can I send money to?",
      answer: "We support transfers to over 50 countries including USA, UK, Canada, Australia, and most European countries. Check our rates page for the complete list.",
      category: "money-transfer"
    },
    {
      id: "transfer-3",
      question: "How long does a transfer take?",
      answer: "Most transfers complete within 1-2 business days. Express transfers can be done within minutes to a few hours, depending on destination and payment method.",
      category: "money-transfer"
    },
    {
      id: "crypto-1",
      question: "How do I sell my cryptocurrency?",
      answer: "Go to 'Multi-Currency Wallet', select your cryptocurrency, enter the amount, and choose your Nigerian bank account. Conversion happens instantly at current market rates.",
      category: "crypto"
    },
    {
      id: "crypto-2",
      question: "Which cryptocurrencies do you support?",
      answer: "We support Bitcoin (BTC), Ethereum (ETH), Tether (USDT), and other major cryptocurrencies. Check our crypto rates page for the complete list.",
      category: "crypto"
    },
    {
      id: "crypto-3",
      question: "Are there fees for crypto conversion?",
      answer: "No! We offer zero processing fees for crypto-to-naira conversions. You get the full market value converted to naira.",
      category: "crypto"
    },
    {
      id: "account-1",
      question: "How do I create an account?",
      answer: "Click 'Get Started' and provide your basic information including name, email, phone number, and create a secure password. Verify your email and phone to complete registration.",
      category: "account"
    },
    {
      id: "account-2",
      question: "Is my money and information secure?",
      answer: "Yes! We use bank-level encryption and security measures. We're regulated by financial authorities and follow strict security protocols.",
      category: "account"
    },
    {
      id: "account-3",
      question: "What if I forget my password?",
      answer: "Click 'Forgot Password' on the login page. We'll send a reset link to your registered email. You can also contact our support team.",
      category: "account"
    },
    {
      id: "general-1",
      question: "What payment methods do you accept?",
      answer: "We accept bank transfers, debit cards, and credit cards. For crypto sales, we support direct wallet transfers from major cryptocurrency wallets.",
      category: "general"
    },
    {
      id: "general-2",
      question: "How can I contact customer support?",
      answer: "Email us at support@require.ng, call +234 800 123 4567, or use our live chat feature. We're available 24/7 to help you.",
      category: "general"
    },
    {
      id: "general-3",
      question: "Are your exchange rates competitive?",
      answer: "Yes! We offer competitive rates updated in real-time. Our rates are transparent with no hidden fees or markups.",
      category: "general"
    }
  ];

  const filteredFAQs = faqData.filter(faq => 
    faq.question.toLowerCase().includes(searchTerm.toLowerCase()) ||
    faq.answer.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const toggleItem = (id: string) => {
    setExpandedItems(prev => 
      prev.includes(id) 
        ? prev.filter(item => item !== id)
        : [...prev, id]
    );
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      {/* Modern Hero Section */}
      <div className="bg-brand-blue py-16 relative overflow-hidden">
        <div className="absolute inset-0 bg-black/5"></div>
        <div className="absolute inset-0 brand-pattern-blue opacity-10"></div>
        
        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-4xl mx-auto text-center">
            <div className="flex items-center justify-center mb-6">
              <div className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center shadow-xl">
                <HelpCircle className="w-8 h-8 text-white" />
              </div>
            </div>
            
            <h1 className="text-4xl md:text-5xl font-bold text-white mb-6 font-inter leading-tight">
              Help & <span className="text-brand-green-light">Support</span>
            </h1>
            
            <p className="text-xl text-white/90 mb-8 max-w-2xl mx-auto font-light leading-relaxed">
              Find answers to common questions about Require.ng services
            </p>
          </div>
        </div>
      </div>

      <main className="container mx-auto px-4 py-12 -mt-8 relative z-20">
        <div className="max-w-4xl mx-auto">

        {/* Modern Search Bar */}
        <div className="mb-8">
          <Card className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6">
            <div className="relative max-w-2xl mx-auto">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-brand-blue" />
              <input
                type="text"
                placeholder="Search questions..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-12 pr-4 py-4 border-2 border-brand-blue/20 rounded-xl bg-white focus:outline-none focus:border-brand-blue text-brand-charcoal-dark placeholder:text-gray-400 text-lg"
              />
            </div>
          </Card>
        </div>

        {/* FAQ Items */}
        <div className="space-y-4">
          {filteredFAQs.length > 0 ? (
            filteredFAQs.map((faq) => (
              <Card key={faq.id} className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
                <CardHeader 
                  className="cursor-pointer hover:bg-brand-blue/5 transition-all duration-300 p-6"
                  onClick={() => toggleItem(faq.id)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-brand-blue/10">
                        {faq.category === "money-transfer" && <Send className="h-5 w-5 text-brand-blue" />}
                        {faq.category === "crypto" && <Coins className="h-5 w-5 text-brand-green" />}
                        {faq.category === "account" && <User className="h-5 w-5 text-brand-orange" />}
                        {faq.category === "general" && <HelpCircle className="h-5 w-5 text-brand-blue" />}
                      </div>
                      <CardTitle className="text-lg font-bold text-brand-charcoal-dark font-inter">
                        {faq.question}
                      </CardTitle>
                    </div>
                    <div className="w-8 h-8 rounded-full bg-brand-blue/10 flex items-center justify-center">
                      {expandedItems.includes(faq.id) ? (
                        <ChevronUp className="h-4 w-4 text-brand-blue" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-brand-blue" />
                      )}
                    </div>
                  </div>
                </CardHeader>
                {expandedItems.includes(faq.id) && (
                  <CardContent className="px-6 pb-6 pt-0">
                    <div className="ml-14">
                      <p className="text-brand-charcoal-light leading-relaxed text-base">
                        {faq.answer}
                      </p>
                    </div>
                  </CardContent>
                )}
              </Card>
            ))
          ) : (
            <Card className="bg-white rounded-2xl shadow-lg border border-gray-100">
              <CardContent className="py-12 text-center">
                <div className="w-16 h-16 bg-brand-blue/10 rounded-2xl flex items-center justify-center mx-auto mb-6">
                  <HelpCircle className="h-8 w-8 text-brand-blue" />
                </div>
                <h3 className="text-xl font-bold text-brand-charcoal-dark mb-3 font-inter">No questions found</h3>
                <p className="text-brand-charcoal-light text-base">
                  Try adjusting your search terms
                </p>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Contact Support */}
        <div className="mt-12">
          <Card className="bg-gradient-to-r from-brand-blue/5 to-brand-green/5 rounded-2xl shadow-lg border border-brand-blue/10">
            <CardHeader className="p-8">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 bg-brand-blue rounded-xl flex items-center justify-center">
                  <HelpCircle className="h-6 w-6 text-white" />
                </div>
                <CardTitle className="text-2xl font-bold text-brand-charcoal-dark font-inter">
                  Still Need Help?
                </CardTitle>
              </div>
              <CardDescription className="text-lg text-brand-charcoal-light">
                Can't find what you're looking for? Our support team is here to help
              </CardDescription>
            </CardHeader>
            <CardContent className="p-8 pt-0">
              <div className="grid md:grid-cols-3 gap-6">
                <div className="flex items-center gap-4 p-4 bg-white rounded-xl shadow-sm">
                  <div className="w-10 h-10 bg-brand-blue/10 rounded-lg flex items-center justify-center">
                    <Mail className="h-5 w-5 text-brand-blue" />
                  </div>
                  <div>
                    <p className="font-bold text-brand-charcoal-dark">Email Support</p>
                    <p className="text-sm text-brand-charcoal-light">support@require.ng</p>
                  </div>
                </div>
                <div className="flex items-center gap-4 p-4 bg-white rounded-xl shadow-sm">
                  <div className="w-10 h-10 bg-brand-green/10 rounded-lg flex items-center justify-center">
                    <Phone className="h-5 w-5 text-brand-green" />
                  </div>
                  <div>
                    <p className="font-bold text-brand-charcoal-dark">Phone Support</p>
                    <p className="text-sm text-brand-charcoal-light">+234 800 123 4567</p>
                  </div>
                </div>
                <div className="flex items-center gap-4 p-4 bg-white rounded-xl shadow-sm">
                  <div className="w-10 h-10 bg-brand-orange/10 rounded-lg flex items-center justify-center">
                    <HelpCircle className="h-5 w-5 text-brand-orange" />
                  </div>
                  <div>
                    <p className="font-bold text-brand-charcoal-dark">Live Chat</p>
                    <p className="text-sm text-brand-charcoal-light">Available 24/7</p>
                  </div>
                </div>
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

export default FAQ;
