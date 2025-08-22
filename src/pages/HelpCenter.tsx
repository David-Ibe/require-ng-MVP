import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { 
  Search, 
  HelpCircle, 
  MessageCircle, 
  Phone, 
  Mail,
  ChevronRight,
  Clock,
  Users,
  BookOpen,
  HeadphonesIcon
} from "lucide-react";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { useScrollToTop } from "@/hooks";
import { useState } from "react";
import { Link } from "react-router-dom";

const HelpCenter = () => {
  useScrollToTop();
  const [searchTerm, setSearchTerm] = useState("");

  const faqs = [
    {
      id: 1,
      question: "How long does it take to send money internationally?",
      answer: "Most international transfers are completed within 1-2 business days. Some transfers may take up to 3-5 business days depending on the destination country.",
      category: "Money Transfer"
    },
    {
      id: 2,
      question: "What cryptocurrencies can I sell on Require.ng?",
      answer: "We support Bitcoin (BTC), Ethereum (ETH), Tether (USDT), Binance Coin (BNB), Cardano (ADA), and Dogecoin (DOGE).",
      category: "Cryptocurrency"
    },
    {
      id: 3,
      question: "Are there any fees for selling cryptocurrency?",
      answer: "We offer zero processing fees for crypto sales. The rate you see includes all costs with no hidden charges.",
      category: "Fees"
    },
    {
      id: 4,
      question: "How secure are my transactions?",
      answer: "We use bank-level encryption and security protocols. All transactions are protected with multi-signature wallets and two-factor authentication.",
      category: "Security"
    }
  ];

  const contactOptions = [
    {
      title: "Live Chat",
      description: "Chat with our support team in real-time",
      icon: <MessageCircle className="h-6 w-6" />,
      action: "Start Chat",
      available: "24/7"
    },
    {
      title: "Phone Support",
      description: "Call us for immediate assistance",
      icon: <Phone className="h-6 w-6" />,
      action: "+234 (0) 800-REQUIRE",
      available: "Mon-Fri, 8AM-8PM"
    },
    {
      title: "Email Support",
      description: "Send us an email and we'll respond within 24 hours",
      icon: <Mail className="h-6 w-6" />,
      action: "support@require.ng",
      available: "24/7"
    }
  ];

  const filteredFaqs = faqs.filter(faq =>
    faq.question.toLowerCase().includes(searchTerm.toLowerCase()) ||
    faq.answer.toLowerCase().includes(searchTerm.toLowerCase()) ||
    faq.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 py-8">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-foreground mb-4">
            Help Center
          </h1>
          <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
            Find answers to common questions or get in touch with our support team.
            We're here to help you with all your financial service needs.
          </p>
        </div>

        <div className="max-w-2xl mx-auto mb-12">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input
              placeholder="Search for help articles..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-12 py-6 text-lg"
            />
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <div className="mb-8">
              <h2 className="text-2xl font-bold mb-6">Get In Touch</h2>
              <div className="grid md:grid-cols-3 gap-4">
                {contactOptions.map((option, index) => (
                  <Card key={index} className="shadow-lg border-0 hover:shadow-xl transition-shadow cursor-pointer">
                    <CardContent className="pt-6 text-center">
                      <div className="p-3 bg-primary/10 rounded-lg inline-flex mb-4 text-primary">
                        {option.icon}
                      </div>
                      <h3 className="font-semibold mb-2">{option.title}</h3>
                      <p className="text-sm text-muted-foreground mb-4">{option.description}</p>
                      <Button variant="outline" className="w-full mb-2">
                        {option.action}
                      </Button>
                      <p className="text-xs text-muted-foreground">{option.available}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>

            <div>
              <h2 className="text-2xl font-bold mb-6">Frequently Asked Questions</h2>
              <div className="space-y-4">
                {filteredFaqs.map((faq) => (
                  <Card key={faq.id} className="shadow-lg border-0">
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <Badge variant="secondary" className="mb-2">{faq.category}</Badge>
                          <CardTitle className="text-lg">{faq.question}</CardTitle>
                        </div>
                        <ChevronRight className="h-5 w-5 text-muted-foreground mt-1" />
                      </div>
                    </CardHeader>
                    <CardContent>
                      <p className="text-muted-foreground">{faq.answer}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <Card className="shadow-lg border-0">
              <CardHeader>
                <CardTitle>Support Stats</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-3">
                  <Clock className="h-5 w-5 text-primary" />
                  <div>
                    <p className="font-medium">&lt; 2 minutes</p>
                    <p className="text-sm text-muted-foreground">Average response time</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Users className="h-5 w-5 text-primary" />
                  <div>
                    <p className="font-medium">98% satisfaction</p>
                    <p className="text-sm text-muted-foreground">Customer rating</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <HeadphonesIcon className="h-5 w-5 text-primary" />
                  <div>
                    <p className="font-medium">24/7 support</p>
                    <p className="text-sm text-muted-foreground">Always available</p>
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

export default HelpCenter;