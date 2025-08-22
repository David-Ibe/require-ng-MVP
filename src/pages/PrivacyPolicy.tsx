import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/Button";
import { 
  Shield, 
  FileText, 
  Users, 
  Eye,
  Lock,
  Globe,
  Mail,
  Calendar
} from "lucide-react";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { useScrollToTop } from "@/hooks";
import { Link } from "react-router-dom";

const PrivacyPolicy = () => {
  useScrollToTop();

  const lastUpdated = "January 15, 2024";

  const quickLinks = [
    { title: "Information We Collect", href: "#info-collect" },
    { title: "How We Use Your Information", href: "#info-use" },
    { title: "Information Sharing", href: "#info-sharing" },
    { title: "Data Security", href: "#data-security" },
    { title: "Your Rights", href: "#your-rights" },
    { title: "Contact Us", href: "#contact" }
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
            Privacy Policy
          </h1>
          <p className="text-xl text-muted-foreground max-w-3xl mx-auto mb-4">
            Your privacy is important to us. This policy explains how we collect, use, 
            and protect your personal information.
          </p>
          <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <Calendar className="h-4 w-4" />
            <span>Last updated: {lastUpdated}</span>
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
            {/* Introduction */}
            <Card className="shadow-lg border-0">
              <CardHeader>
                <CardTitle>Introduction</CardTitle>
              </CardHeader>
              <CardContent className="prose prose-gray max-w-none">
                <p>
                  Require.ng ("we," "our," or "us") is committed to protecting your privacy. 
                  This Privacy Policy explains how we collect, use, disclose, and safeguard 
                  your information when you use our financial services platform.
                </p>
                <p>
                  By using our services, you consent to the data practices described in this policy. 
                  If you do not agree with this policy, please do not use our services.
                </p>
              </CardContent>
            </Card>

            {/* Information We Collect */}
            <Card className="shadow-lg border-0" id="info-collect">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Information We Collect
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div>
                  <h3 className="font-semibold mb-3">Personal Information</h3>
                  <ul className="list-disc list-inside space-y-2 text-muted-foreground">
                    <li>Name, email address, phone number</li>
                    <li>Government-issued identification documents</li>
                    <li>Address and proof of residence</li>
                    <li>Date of birth and nationality</li>
                    <li>Financial information (bank account details, transaction history)</li>
                  </ul>
                </div>
                <div>
                  <h3 className="font-semibold mb-3">Technical Information</h3>
                  <ul className="list-disc list-inside space-y-2 text-muted-foreground">
                    <li>IP address and device information</li>
                    <li>Browser type and version</li>
                    <li>Usage data and platform interactions</li>
                    <li>Cookies and similar tracking technologies</li>
                  </ul>
                </div>
                <div>
                  <h3 className="font-semibold mb-3">Transaction Information</h3>
                  <ul className="list-disc list-inside space-y-2 text-muted-foreground">
                    <li>Payment and transfer details</li>
                    <li>Cryptocurrency wallet addresses</li>
                    <li>Transaction amounts and frequencies</li>
                    <li>Recipient information for money transfers</li>
                  </ul>
                </div>
              </CardContent>
            </Card>

            {/* How We Use Your Information */}
            <Card className="shadow-lg border-0" id="info-use">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  How We Use Your Information
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="font-semibold mb-3">Service Provision</h3>
                    <ul className="list-disc list-inside space-y-2 text-sm text-muted-foreground">
                      <li>Process transactions and transfers</li>
                      <li>Verify your identity (KYC/AML compliance)</li>
                      <li>Provide customer support</li>
                      <li>Send service-related communications</li>
                    </ul>
                  </div>
                  <div>
                    <h3 className="font-semibold mb-3">Legal & Security</h3>
                    <ul className="list-disc list-inside space-y-2 text-sm text-muted-foreground">
                      <li>Comply with legal obligations</li>
                      <li>Prevent fraud and money laundering</li>
                      <li>Maintain platform security</li>
                      <li>Conduct risk assessments</li>
                    </ul>
                  </div>
                  <div>
                    <h3 className="font-semibold mb-3">Business Operations</h3>
                    <ul className="list-disc list-inside space-y-2 text-sm text-muted-foreground">
                      <li>Improve our services</li>
                      <li>Analyze usage patterns</li>
                      <li>Develop new features</li>
                      <li>Marketing (with consent)</li>
                    </ul>
                  </div>
                  <div>
                    <h3 className="font-semibold mb-3">Communication</h3>
                    <ul className="list-disc list-inside space-y-2 text-sm text-muted-foreground">
                      <li>Account notifications</li>
                      <li>Security alerts</li>
                      <li>Policy updates</li>
                      <li>Newsletter (optional)</li>
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Information Sharing */}
            <Card className="shadow-lg border-0" id="info-sharing">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Globe className="h-5 w-5" />
                  Information Sharing and Disclosure
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-muted-foreground">
                  We do not sell, trade, or rent your personal information to third parties. 
                  We may share your information only in the following circumstances:
                </p>
                <div className="space-y-4">
                  <div className="p-4 bg-muted/30 rounded-lg">
                    <h3 className="font-semibold mb-2">Legal Compliance</h3>
                    <p className="text-sm text-muted-foreground">
                      When required by law, regulation, legal process, or government request, 
                      including compliance with anti-money laundering (AML) and counter-terrorism 
                      financing (CTF) requirements.
                    </p>
                  </div>
                  <div className="p-4 bg-muted/30 rounded-lg">
                    <h3 className="font-semibold mb-2">Service Providers</h3>
                    <p className="text-sm text-muted-foreground">
                      With trusted third-party service providers who assist us in operating our 
                      platform, conducting business, or servicing you, under strict confidentiality agreements.
                    </p>
                  </div>
                  <div className="p-4 bg-muted/30 rounded-lg">
                    <h3 className="font-semibold mb-2">Business Transfers</h3>
                    <p className="text-sm text-muted-foreground">
                      In connection with any merger, sale, or transfer of company assets, 
                      subject to the same privacy protections.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Data Security */}
            <Card className="shadow-lg border-0" id="data-security">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Lock className="h-5 w-5" />
                  Data Security
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-muted-foreground">
                  We implement comprehensive security measures to protect your information:
                </p>
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="p-4 border rounded-lg">
                    <h3 className="font-semibold mb-2">Technical Safeguards</h3>
                    <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
                      <li>256-bit SSL encryption</li>
                      <li>Multi-factor authentication</li>
                      <li>Regular security audits</li>
                      <li>Secure data centers</li>
                    </ul>
                  </div>
                  <div className="p-4 border rounded-lg">
                    <h3 className="font-semibold mb-2">Administrative Safeguards</h3>
                    <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
                      <li>Access controls and permissions</li>
                      <li>Employee training programs</li>
                      <li>Incident response procedures</li>
                      <li>Regular security updates</li>
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Your Rights */}
            <Card className="shadow-lg border-0" id="your-rights">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Eye className="h-5 w-5" />
                  Your Privacy Rights
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-muted-foreground">
                  You have the following rights regarding your personal information:
                </p>
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <div className="w-2 h-2 bg-primary rounded-full mt-2"></div>
                    <div>
                      <h4 className="font-medium">Access</h4>
                      <p className="text-sm text-muted-foreground">Request a copy of your personal data</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="w-2 h-2 bg-primary rounded-full mt-2"></div>
                    <div>
                      <h4 className="font-medium">Correction</h4>
                      <p className="text-sm text-muted-foreground">Request correction of inaccurate information</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="w-2 h-2 bg-primary rounded-full mt-2"></div>
                    <div>
                      <h4 className="font-medium">Deletion</h4>
                      <p className="text-sm text-muted-foreground">Request deletion of your data (subject to legal requirements)</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="w-2 h-2 bg-primary rounded-full mt-2"></div>
                    <div>
                      <h4 className="font-medium">Portability</h4>
                      <p className="text-sm text-muted-foreground">Request transfer of your data in a structured format</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Contact */}
            <Card className="shadow-lg border-0" id="contact">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Mail className="h-5 w-5" />
                  Contact Us About Privacy
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-4">
                  If you have questions about this Privacy Policy or want to exercise your privacy rights, 
                  please contact us:
                </p>
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <Mail className="h-4 w-4 text-primary" />
                    <span>privacy@require.ng</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Globe className="h-4 w-4 text-primary" />
                    <span>Data Protection Officer, Require.ng</span>
                  </div>
                </div>
                <div className="mt-6">
                  <Link to="/contact">
                    <Button>Contact Privacy Team</Button>
                  </Link>
                </div>
              </CardContent>
            </Card>

            {/* Updates */}
            <Card className="shadow-lg border-0 bg-blue-50 border-blue-200">
              <CardHeader>
                <CardTitle className="text-blue-800">Policy Updates</CardTitle>
              </CardHeader>
              <CardContent className="text-blue-700">
                <p>
                  We may update this Privacy Policy from time to time. We will notify you of any 
                  significant changes by posting the new policy on our platform and updating the 
                  "Last Updated" date. Your continued use of our services after such modifications 
                  constitutes acceptance of the updated policy.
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

export default PrivacyPolicy;
