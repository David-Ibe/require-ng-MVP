import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/Button";
import { 
  FileText, 
  Scale, 
  Shield, 
  AlertTriangle,
  Users,
  Globe,
  Mail,
  Calendar,
  CheckCircle
} from "lucide-react";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { useScrollToTop } from "@/hooks";
import { Link } from "react-router-dom";

const TermsOfService = () => {
  useScrollToTop();

  const lastUpdated = "January 15, 2024";

  const quickLinks = [
    { title: "Acceptance of Terms", href: "#acceptance" },
    { title: "Services Description", href: "#services" },
    { title: "Account Responsibilities", href: "#account" },
    { title: "Financial Services", href: "#financial" },
    { title: "Prohibited Activities", href: "#prohibited" },
    { title: "Fees and Payments", href: "#fees" },
    { title: "Limitation of Liability", href: "#liability" },
    { title: "Termination", href: "#termination" }
  ];

  const keyTerms = [
    {
      title: "Eligibility",
      description: "You must be 18+ and legally able to enter contracts",
      icon: <Users className="h-5 w-5" />
    },
    {
      title: "Compliance",
      description: "All transactions must comply with applicable laws",
      icon: <Scale className="h-5 w-5" />
    },
    {
      title: "Security",
      description: "You're responsible for account security and access",
      icon: <Shield className="h-5 w-5" />
    },
    {
      title: "Verification",
      description: "Identity verification required for most services",
      icon: <CheckCircle className="h-5 w-5" />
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
              <Scale className="h-12 w-12 text-primary" />
            </div>
          </div>
          <h1 className="text-4xl font-bold text-foreground mb-4">
            Terms of Service
          </h1>
          <p className="text-xl text-muted-foreground max-w-3xl mx-auto mb-4">
            Please read these terms carefully before using our services. 
            By using Require.ng, you agree to be bound by these terms.
          </p>
          <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <Calendar className="h-4 w-4" />
            <span>Last updated: {lastUpdated}</span>
          </div>
        </div>

        {/* Key Terms Overview */}
        <div className="mb-12">
          <h2 className="text-2xl font-bold text-center mb-8">Key Terms Summary</h2>
          <div className="grid md:grid-cols-4 gap-6">
            {keyTerms.map((term, index) => (
              <Card key={index} className="shadow-lg border-0 text-center">
                <CardContent className="pt-6">
                  <div className="p-3 bg-primary/10 rounded-lg inline-flex mb-3 text-primary">
                    {term.icon}
                  </div>
                  <h3 className="font-semibold mb-2">{term.title}</h3>
                  <p className="text-sm text-muted-foreground">{term.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        <div className="grid lg:grid-cols-4 gap-8">
          {/* Quick Navigation */}
          <div className="lg:col-span-1">
            <Card className="shadow-lg border-0 sticky top-8">
              <CardHeader>
                <CardTitle className="text-lg">Quick Navigation</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {quickLinks.map((link, index) => (
                  <a
                    key={index}
                    href={link.href}
                    className="block text-sm text-muted-foreground hover:text-primary transition-colors p-2 rounded hover:bg-muted/50"
                  >
                    {link.title}
                  </a>
                ))}
              </CardContent>
            </Card>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3 space-y-8">
            {/* Acceptance of Terms */}
            <Card className="shadow-lg border-0" id="acceptance">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Acceptance of Terms
                </CardTitle>
              </CardHeader>
              <CardContent className="prose prose-gray max-w-none">
                <p>
                  These Terms of Service ("Terms") govern your access to and use of the Require.ng 
                  platform and services ("Services") provided by Require.ng Limited ("Company," "we," "us," or "our").
                </p>
                <p>
                  By accessing or using our Services, you agree to be bound by these Terms and our 
                  Privacy Policy. If you disagree with any part of these Terms, you may not access 
                  or use our Services.
                </p>
              </CardContent>
            </Card>

            {/* Services Description */}
            <Card className="shadow-lg border-0" id="services">
              <CardHeader>
                <CardTitle>Services Description</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-muted-foreground">
                  Require.ng provides the following financial services:
                </p>
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="p-4 border rounded-lg">
                    <h3 className="font-semibold mb-2">Money Transfer Services</h3>
                    <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
                      <li>International money transfers</li>
                      <li>Currency exchange services</li>
                      <li>Payment processing</li>
                      <li>Transaction tracking</li>
                    </ul>
                  </div>
                  <div className="p-4 border rounded-lg">
                    <h3 className="font-semibold mb-2">Cryptocurrency Services</h3>
                    <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
                      <li>Cryptocurrency to fiat conversion</li>
                      <li>Real-time rate information</li>
                      <li>Secure wallet integration</li>
                      <li>Transaction settlement</li>
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Account Responsibilities */}
            <Card className="shadow-lg border-0" id="account">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  Account Responsibilities
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <h3 className="font-semibold mb-3">Eligibility Requirements</h3>
                  <ul className="list-disc list-inside space-y-2 text-muted-foreground">
                    <li>You must be at least 18 years old</li>
                    <li>You must have legal capacity to enter into contracts</li>
                    <li>You must provide accurate and complete information</li>
                    <li>You must comply with all applicable laws and regulations</li>
                  </ul>
                </div>
                <div>
                  <h3 className="font-semibold mb-3">Account Security</h3>
                  <ul className="list-disc list-inside space-y-2 text-muted-foreground">
                    <li>Keep your login credentials confidential</li>
                    <li>Enable two-factor authentication when available</li>
                    <li>Notify us immediately of any unauthorized access</li>
                    <li>Use strong, unique passwords</li>
                  </ul>
                </div>
              </CardContent>
            </Card>

            {/* Financial Services */}
            <Card className="shadow-lg border-0" id="financial">
              <CardHeader>
                <CardTitle>Financial Services Terms</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="h-5 w-5 text-yellow-600 mt-0.5" />
                    <div>
                      <h3 className="font-semibold text-yellow-800 mb-2">Important Notice</h3>
                      <p className="text-yellow-700 text-sm">
                        Cryptocurrency transactions are irreversible. Please verify all details 
                        before confirming transactions. Exchange rates are subject to market fluctuations.
                      </p>
                    </div>
                  </div>
                </div>
                <div>
                  <h3 className="font-semibold mb-3">Transaction Processing</h3>
                  <ul className="list-disc list-inside space-y-2 text-muted-foreground">
                    <li>All transactions are subject to verification and approval</li>
                    <li>Processing times may vary based on transaction type and amount</li>
                    <li>We reserve the right to refuse or cancel transactions</li>
                    <li>Exchange rates are locked at the time of transaction initiation</li>
                  </ul>
                </div>
                <div>
                  <h3 className="font-semibold mb-3">Compliance Requirements</h3>
                  <ul className="list-disc list-inside space-y-2 text-muted-foreground">
                    <li>Identity verification (KYC) may be required</li>
                    <li>Transaction monitoring for AML compliance</li>
                    <li>Reporting of suspicious activities to authorities</li>
                    <li>Compliance with international sanctions</li>
                  </ul>
                </div>
              </CardContent>
            </Card>

            {/* Prohibited Activities */}
            <Card className="shadow-lg border-0" id="prohibited">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5" />
                  Prohibited Activities
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-4">
                  You agree not to engage in any of the following prohibited activities:
                </p>
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <h3 className="font-semibold mb-3">Illegal Activities</h3>
                    <ul className="list-disc list-inside space-y-2 text-sm text-muted-foreground">
                      <li>Money laundering</li>
                      <li>Terrorist financing</li>
                      <li>Fraud or misrepresentation</li>
                      <li>Tax evasion</li>
                    </ul>
                  </div>
                  <div>
                    <h3 className="font-semibold mb-3">Platform Misuse</h3>
                    <ul className="list-disc list-inside space-y-2 text-sm text-muted-foreground">
                      <li>Account sharing or transfer</li>
                      <li>Unauthorized access attempts</li>
                      <li>System manipulation</li>
                      <li>Violation of rate limits</li>
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Fees and Payments */}
            <Card className="shadow-lg border-0" id="fees">
              <CardHeader>
                <CardTitle>Fees and Payments</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-muted-foreground">
                  Our fee structure is transparent and clearly displayed before each transaction:
                </p>
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <div className="w-2 h-2 bg-primary rounded-full mt-2"></div>
                    <div>
                      <h4 className="font-medium">Transaction Fees</h4>
                      <p className="text-sm text-muted-foreground">
                        Fees vary by service type and are disclosed before confirmation
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="w-2 h-2 bg-primary rounded-full mt-2"></div>
                    <div>
                      <h4 className="font-medium">Exchange Rates</h4>
                      <p className="text-sm text-muted-foreground">
                        Rates include our service margin and are locked at transaction time
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="w-2 h-2 bg-primary rounded-full mt-2"></div>
                    <div>
                      <h4 className="font-medium">No Hidden Fees</h4>
                      <p className="text-sm text-muted-foreground">
                        All costs are disclosed upfront with no surprise charges
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Limitation of Liability */}
            <Card className="shadow-lg border-0" id="liability">
              <CardHeader>
                <CardTitle>Limitation of Liability</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                  <h3 className="font-semibold text-red-800 mb-2">Important Legal Notice</h3>
                  <p className="text-red-700 text-sm">
                    To the maximum extent permitted by law, our liability is limited to the amount 
                    of fees paid by you in the 12 months preceding the claim. We are not liable 
                    for indirect, incidental, or consequential damages.
                  </p>
                </div>
                <div>
                  <h3 className="font-semibold mb-3">Service Availability</h3>
                  <p className="text-muted-foreground text-sm">
                    While we strive for 99.9% uptime, services may be temporarily unavailable 
                    due to maintenance, technical issues, or circumstances beyond our control. 
                    We are not liable for losses resulting from service interruptions.
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Termination */}
            <Card className="shadow-lg border-0" id="termination">
              <CardHeader>
                <CardTitle>Termination</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <h3 className="font-semibold mb-3">Account Termination</h3>
                  <p className="text-muted-foreground mb-3">
                    Either party may terminate this agreement at any time:
                  </p>
                  <ul className="list-disc list-inside space-y-2 text-muted-foreground">
                    <li>You may close your account at any time by contacting support</li>
                    <li>We may suspend or terminate accounts for violations of these Terms</li>
                    <li>We may terminate services with 30 days' notice for business reasons</li>
                    <li>Outstanding transactions will be completed or refunded as appropriate</li>
                  </ul>
                </div>
              </CardContent>
            </Card>

            {/* Contact Information */}
            <Card className="shadow-lg border-0">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Mail className="h-5 w-5" />
                  Questions About These Terms?
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-4">
                  If you have questions about these Terms of Service, please contact our legal team:
                </p>
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <Mail className="h-4 w-4 text-primary" />
                    <span>legal@require.ng</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Globe className="h-4 w-4 text-primary" />
                    <span>Legal Department, Require.ng Limited</span>
                  </div>
                </div>
                <div className="mt-6">
                  <Link to="/contact">
                    <Button>Contact Legal Team</Button>
                  </Link>
                </div>
              </CardContent>
            </Card>

            {/* Updates Notice */}
            <Card className="shadow-lg border-0 bg-blue-50 border-blue-200">
              <CardHeader>
                <CardTitle className="text-blue-800">Terms Updates</CardTitle>
              </CardHeader>
              <CardContent className="text-blue-700">
                <p>
                  We may update these Terms of Service from time to time to reflect changes in our 
                  services or legal requirements. Material changes will be communicated via email 
                  or platform notification. Continued use of our services after updates constitutes 
                  acceptance of the revised terms.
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

export default TermsOfService;
