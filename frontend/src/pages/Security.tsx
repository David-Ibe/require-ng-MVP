import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/badge";
import { 
  Shield, 
  Lock, 
  Key, 
  Eye,
  Server,
  CheckCircle,
  AlertTriangle,
  Users,
  Globe,
  Smartphone,
  FileCheck,
  Zap
} from "lucide-react";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { useScrollToTop } from "@/hooks";
import { Link } from "react-router-dom";

const Security = () => {
  useScrollToTop();

  const securityFeatures = [
    {
      icon: <Lock className="h-8 w-8" />,
      title: "End-to-End Encryption",
      description: "All data transmitted between your device and our servers is protected with industry-standard AES-256 encryption.",
      details: ["256-bit SSL encryption", "Secure data transmission", "Zero-knowledge architecture"]
    },
    {
      icon: <Key className="h-8 w-8" />,
      title: "Two-Factor Authentication",
      description: "Add an extra layer of security to your account with SMS, email, or authenticator app-based 2FA.",
      details: ["SMS verification", "Email verification", "Google Authenticator support"]
    },
    {
      icon: <Server className="h-8 w-8" />,
      title: "Multi-Signature Wallets",
      description: "Cryptocurrency transactions require multiple signatures, making unauthorized access virtually impossible.",
      details: ["3-of-5 multi-sig setup", "Hardware security modules", "Cold storage protection"]
    },
    {
      icon: <Eye className="h-8 w-8" />,
      title: "Real-Time Monitoring",
      description: "Our advanced systems monitor transactions 24/7 for suspicious activity and fraud prevention.",
      details: ["AI-powered fraud detection", "Real-time alerts", "Behavioral analysis"]
    }
  ];

  const complianceStandards = [
    {
      title: "ISO 27001",
      description: "Information Security Management System certification",
      icon: <FileCheck className="h-6 w-6" />
    },
    {
      title: "PCI DSS",
      description: "Payment Card Industry Data Security Standard compliance",
      icon: <Shield className="h-6 w-6" />
    },
    {
      title: "SOC 2 Type II",
      description: "Service Organization Control 2 audit compliance",
      icon: <CheckCircle className="h-6 w-6" />
    },
    {
      title: "CBN Licensed",
      description: "Licensed by Central Bank of Nigeria for financial operations",
      icon: <Globe className="h-6 w-6" />
    }
  ];

  const securityTips = [
    {
      icon: <Smartphone className="h-6 w-6" />,
      title: "Enable Two-Factor Authentication",
      description: "Always enable 2FA on your account for maximum security"
    },
    {
      icon: <Lock className="h-6 w-6" />,
      title: "Use Strong Passwords",
      description: "Create unique, complex passwords with a mix of characters"
    },
    {
      icon: <Eye className="h-6 w-6" />,
      title: "Monitor Your Account",
      description: "Regularly check your transaction history and account activity"
    },
    {
      icon: <AlertTriangle className="h-6 w-6" />,
      title: "Be Aware of Phishing",
      description: "Never share your login details or click suspicious links"
    }
  ];

  const protectionMeasures = [
    {
      title: "Regulatory Compliance",
      description: "Full compliance with Nigerian financial regulations and international standards",
      percentage: 100
    },
    {
      title: "Data Protection",
      description: "Advanced encryption and secure data storage practices",
      percentage: 100
    },
    {
      title: "Transaction Security",
      description: "Multi-layered security for all financial transactions",
      percentage: 100
    },
    {
      title: "User Privacy",
      description: "Strict privacy controls and data access limitations",
      percentage: 100
    }
  ];

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 py-8">
        {/* Hero Section */}
        <div className="text-center mb-12">
          <div className="flex justify-center mb-6">
            <div className="p-4 bg-primary/10 rounded-full">
              <Shield className="h-12 w-12 text-primary" />
            </div>
          </div>
          <h1 className="text-4xl font-bold text-foreground mb-4">
            Security & Trust
          </h1>
          <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
            Your security is our top priority. We employ bank-level security measures 
            to protect your funds, data, and transactions at every step.
          </p>
        </div>

        {/* Security Features */}
        <div className="mb-16">
          <h2 className="text-3xl font-bold text-center mb-12">How We Protect You</h2>
          <div className="grid md:grid-cols-2 gap-8">
            {securityFeatures.map((feature, index) => (
              <Card key={index} className="shadow-lg border-0">
                <CardHeader>
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-primary/10 rounded-lg text-primary">
                      {feature.icon}
                    </div>
                    <div>
                      <CardTitle className="text-xl">{feature.title}</CardTitle>
                      <CardDescription className="text-base">{feature.description}</CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {feature.details.map((detail, detailIndex) => (
                      <div key={detailIndex} className="flex items-center gap-2">
                        <CheckCircle className="h-4 w-4 text-green-500" />
                        <span className="text-sm text-muted-foreground">{detail}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Protection Measures */}
        <div className="mb-16">
          <h2 className="text-3xl font-bold text-center mb-12">Security Metrics</h2>
          <div className="grid md:grid-cols-2 gap-6">
            {protectionMeasures.map((measure, index) => (
              <Card key={index} className="shadow-lg border-0">
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-semibold">{measure.title}</h3>
                    <Badge variant="secondary" className="bg-green-100 text-green-700">
                      {measure.percentage}%
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground mb-3">{measure.description}</p>
                  <div className="w-full bg-muted rounded-full h-2">
                    <div 
                      className="bg-green-500 h-2 rounded-full transition-all duration-500"
                      style={{ width: `${measure.percentage}%` }}
                    ></div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Compliance Standards */}
        <div className="mb-16">
          <h2 className="text-3xl font-bold text-center mb-12">Compliance & Certifications</h2>
          <div className="grid md:grid-cols-4 gap-6">
            {complianceStandards.map((standard, index) => (
              <Card key={index} className="shadow-lg border-0 text-center">
                <CardContent className="pt-6">
                  <div className="p-3 bg-primary/10 rounded-lg inline-flex mb-4 text-primary">
                    {standard.icon}
                  </div>
                  <h3 className="font-semibold mb-2">{standard.title}</h3>
                  <p className="text-sm text-muted-foreground">{standard.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Security Tips */}
        <div className="mb-16">
          <h2 className="text-3xl font-bold text-center mb-12">Security Best Practices</h2>
          <div className="grid md:grid-cols-2 gap-6">
            {securityTips.map((tip, index) => (
              <Card key={index} className="shadow-lg border-0">
                <CardContent className="pt-6">
                  <div className="flex items-start gap-4">
                    <div className="p-2 bg-blue-100 rounded-lg text-blue-600">
                      {tip.icon}
                    </div>
                    <div>
                      <h3 className="font-semibold mb-2">{tip.title}</h3>
                      <p className="text-sm text-muted-foreground">{tip.description}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Security Stats */}
        <div className="mb-16">
          <Card className="shadow-lg border-0 bg-gradient-to-r from-primary/5 to-secondary/5">
            <CardContent className="pt-6">
              <h2 className="text-2xl font-bold text-center mb-8">Security in Numbers</h2>
              <div className="grid md:grid-cols-4 gap-8 text-center">
                <div>
                  <div className="text-3xl font-bold text-primary mb-2">99.9%</div>
                  <p className="text-muted-foreground">Uptime</p>
                </div>
                <div>
                  <div className="text-3xl font-bold text-primary mb-2">0</div>
                  <p className="text-muted-foreground">Security Breaches</p>
                </div>
                <div>
                  <div className="text-3xl font-bold text-primary mb-2">256-bit</div>
                  <p className="text-muted-foreground">Encryption</p>
                </div>
                <div>
                  <div className="text-3xl font-bold text-primary mb-2">24/7</div>
                  <p className="text-muted-foreground">Monitoring</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Report Security Issues */}
        <div className="mb-16">
          <Card className="shadow-lg border-0 bg-orange-50 border-orange-200">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-orange-800">
                <AlertTriangle className="h-5 w-5" />
                Report Security Issues
              </CardTitle>
            </CardHeader>
            <CardContent className="text-orange-700">
              <p className="mb-4">
                If you discover a security vulnerability or have concerns about our security practices, 
                please report them immediately to our security team.
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <Button variant="outline" className="border-orange-300 text-orange-700 hover:bg-orange-100">
                  security@require.ng
                </Button>
                <Link to="/contact">
                  <Button variant="outline" className="border-orange-300 text-orange-700 hover:bg-orange-100">
                    Contact Security Team
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* CTA Section */}
        <div className="text-center">
          <Card className="shadow-lg border-0 bg-gradient-to-r from-primary to-secondary">
            <CardContent className="pt-6">
              <Shield className="h-12 w-12 text-white mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-white mb-4">
                Your Security is Our Priority
              </h2>
              <p className="text-white/90 mb-6 max-w-2xl mx-auto">
                Join thousands of users who trust Require.ng with their financial transactions. 
                Experience the peace of mind that comes with bank-level security.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link to="/signup">
                  <Button size="lg" className="bg-white text-primary hover:bg-white/90">
                    Get Started Securely
                  </Button>
                </Link>
                <Link to="/help-center">
                  <Button size="lg" variant="outline" className="border-white text-white hover:bg-white/10">
                    Security FAQ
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

export default Security;
