import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/badge";
import { 
  Shield, 
  Scale, 
  FileCheck, 
  Globe,
  Users,
  Eye,
  AlertCircle,
  CheckCircle,
  Building,
  Gavel,
  Flag,
  Lock
} from "lucide-react";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { useScrollToTop } from "@/hooks";
import { Link } from "react-router-dom";

const Compliance = () => {
  useScrollToTop();

  const complianceAreas = [
    {
      icon: <Scale className="h-8 w-8" />,
      title: "Anti-Money Laundering (AML)",
      description: "Comprehensive AML policies to detect and prevent money laundering activities",
      details: [
        "Customer Due Diligence (CDD) procedures",
        "Enhanced Due Diligence for high-risk customers",
        "Ongoing monitoring of customer transactions",
        "Suspicious Activity Reporting (SAR)"
      ],
      status: "Fully Compliant"
    },
    {
      icon: <Users className="h-8 w-8" />,
      title: "Know Your Customer (KYC)",
      description: "Robust identity verification processes for all customers",
      details: [
        "Identity document verification",
        "Address verification",
        "Enhanced verification for high-value transactions",
        "Continuous customer monitoring"
      ],
      status: "Fully Compliant"
    },
    {
      icon: <Flag className="h-8 w-8" />,
      title: "Counter-Terrorism Financing (CTF)",
      description: "Measures to prevent financing of terrorism and terrorist organizations",
      details: [
        "Sanctions screening",
        "Politically Exposed Persons (PEP) checks",
        "Terrorist financing risk assessments",
        "Regular compliance training"
      ],
      status: "Fully Compliant"
    },
    {
      icon: <Building className="h-8 w-8" />,
      title: "Regulatory Compliance",
      description: "Adherence to all applicable financial services regulations",
      details: [
        "Central Bank of Nigeria (CBN) guidelines",
        "Financial Intelligence Unit (NFIU) requirements",
        "International compliance standards",
        "Regular regulatory reporting"
      ],
      status: "Fully Compliant"
    }
  ];

  const certifications = [
    {
      title: "CBN License",
      description: "Licensed by the Central Bank of Nigeria",
      issuer: "Central Bank of Nigeria",
      status: "Active",
      icon: <Building className="h-6 w-6" />
    },
    {
      title: "ISO 27001",
      description: "Information Security Management System",
      issuer: "International Organization for Standardization",
      status: "Certified",
      icon: <Shield className="h-6 w-6" />
    },
    {
      title: "PCI DSS",
      description: "Payment Card Industry Data Security Standard",
      issuer: "PCI Security Standards Council",
      status: "Compliant",
      icon: <Lock className="h-6 w-6" />
    },
    {
      title: "SOC 2 Type II",
      description: "Service Organization Control 2 Audit",
      issuer: "AICPA",
      status: "Audited",
      icon: <FileCheck className="h-6 w-6" />
    }
  ];

  const reportingStandards = [
    {
      title: "Suspicious Transaction Reports (STR)",
      frequency: "As required",
      authority: "Nigerian Financial Intelligence Unit (NFIU)",
      description: "Immediate reporting of suspicious financial activities"
    },
    {
      title: "Currency Transaction Reports (CTR)",
      frequency: "Real-time",
      authority: "Central Bank of Nigeria (CBN)",
      description: "Reporting of large currency transactions"
    },
    {
      title: "Regulatory Returns",
      frequency: "Monthly/Quarterly",
      authority: "CBN & NFIU",
      description: "Regular submission of operational and financial reports"
    },
    {
      title: "Audit Reports",
      frequency: "Annually",
      authority: "External Auditors",
      description: "Independent audit of compliance procedures"
    }
  ];

  const riskManagement = [
    {
      area: "Customer Risk Assessment",
      description: "Comprehensive risk scoring for all customers",
      measures: ["Risk-based approach", "Regular reassessment", "Enhanced monitoring"]
    },
    {
      area: "Transaction Monitoring",
      description: "Real-time monitoring of all transactions",
      measures: ["Automated screening", "Pattern recognition", "Manual review processes"]
    },
    {
      area: "Sanctions Screening",
      description: "Screening against global sanctions lists",
      measures: ["Real-time checks", "Regular list updates", "False positive management"]
    },
    {
      area: "Record Keeping",
      description: "Comprehensive record maintenance",
      measures: ["5-year retention", "Secure storage", "Audit trail maintenance"]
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
            Compliance & Regulation
          </h1>
          <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
            We maintain the highest standards of regulatory compliance to ensure safe, 
            secure, and legal financial services for all our customers.
          </p>
        </div>

        {/* Compliance Overview */}
        <div className="mb-16">
          <h2 className="text-3xl font-bold text-center mb-12">Our Compliance Framework</h2>
          <div className="grid md:grid-cols-2 gap-8">
            {complianceAreas.map((area, index) => (
              <Card key={index} className="shadow-lg border-0">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-4">
                      <div className="p-3 bg-primary/10 rounded-lg text-primary">
                        {area.icon}
                      </div>
                      <div>
                        <CardTitle className="text-xl">{area.title}</CardTitle>
                        <CardDescription className="text-base">{area.description}</CardDescription>
                      </div>
                    </div>
                    <Badge variant="secondary" className="bg-green-100 text-green-700">
                      {area.status}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {area.details.map((detail, detailIndex) => (
                      <li key={detailIndex} className="flex items-center gap-2">
                        <CheckCircle className="h-4 w-4 text-green-500" />
                        <span className="text-sm text-muted-foreground">{detail}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Certifications */}
        <div className="mb-16">
          <h2 className="text-3xl font-bold text-center mb-12">Licenses & Certifications</h2>
          <div className="grid md:grid-cols-4 gap-6">
            {certifications.map((cert, index) => (
              <Card key={index} className="shadow-lg border-0 text-center">
                <CardContent className="pt-6">
                  <div className="p-3 bg-blue-100 rounded-lg inline-flex mb-4 text-blue-600">
                    {cert.icon}
                  </div>
                  <h3 className="font-semibold mb-2">{cert.title}</h3>
                  <p className="text-sm text-muted-foreground mb-3">{cert.description}</p>
                  <Badge variant="secondary" className="bg-green-100 text-green-700">
                    {cert.status}
                  </Badge>
                  <p className="text-xs text-muted-foreground mt-2">{cert.issuer}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Risk Management */}
        <div className="mb-16">
          <h2 className="text-3xl font-bold text-center mb-12">Risk Management</h2>
          <div className="grid md:grid-cols-2 gap-6">
            {riskManagement.map((risk, index) => (
              <Card key={index} className="shadow-lg border-0">
                <CardHeader>
                  <CardTitle className="text-lg">{risk.area}</CardTitle>
                  <CardDescription>{risk.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {risk.measures.map((measure, measureIndex) => (
                      <div key={measureIndex} className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-primary rounded-full"></div>
                        <span className="text-sm text-muted-foreground">{measure}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Reporting Standards */}
        <div className="mb-16">
          <h2 className="text-3xl font-bold text-center mb-12">Regulatory Reporting</h2>
          <div className="space-y-4">
            {reportingStandards.map((report, index) => (
              <Card key={index} className="shadow-lg border-0">
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <h3 className="font-semibold mb-1">{report.title}</h3>
                      <p className="text-sm text-muted-foreground mb-2">{report.description}</p>
                      <div className="flex items-center gap-4 text-xs text-muted-foreground">
                        <span>Authority: {report.authority}</span>
                        <span>Frequency: {report.frequency}</span>
                      </div>
                    </div>
                    <CheckCircle className="h-6 w-6 text-green-500" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Compliance Metrics */}
        <div className="mb-16">
          <Card className="shadow-lg border-0 bg-gradient-to-r from-primary/5 to-secondary/5">
            <CardContent className="pt-6">
              <h2 className="text-2xl font-bold text-center mb-8">Compliance Metrics</h2>
              <div className="grid md:grid-cols-4 gap-8 text-center">
                <div>
                  <div className="text-3xl font-bold text-primary mb-2">100%</div>
                  <p className="text-muted-foreground">KYC Completion Rate</p>
                </div>
                <div>
                  <div className="text-3xl font-bold text-primary mb-2">24/7</div>
                  <p className="text-muted-foreground">Transaction Monitoring</p>
                </div>
                <div>
                  <div className="text-3xl font-bold text-primary mb-2">&lt; 1%</div>
                  <p className="text-muted-foreground">False Positive Rate</p>
                </div>
                <div>
                  <div className="text-3xl font-bold text-primary mb-2">0</div>
                  <p className="text-muted-foreground">Regulatory Violations</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Transparency Statement */}
        <div className="mb-16">
          <Card className="shadow-lg border-0">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Eye className="h-5 w-5" />
                Transparency & Accountability
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-muted-foreground">
                We believe in transparency and accountability in all our compliance activities. 
                Our commitment includes:
              </p>
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <h3 className="font-semibold mb-3">Regular Audits</h3>
                  <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
                    <li>Annual independent compliance audits</li>
                    <li>Internal audit programs</li>
                    <li>Third-party security assessments</li>
                    <li>Regulatory examinations</li>
                  </ul>
                </div>
                <div>
                  <h3 className="font-semibold mb-3">Continuous Improvement</h3>
                  <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
                    <li>Regular policy updates</li>
                    <li>Staff training programs</li>
                    <li>Technology upgrades</li>
                    <li>Best practice implementation</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Whistleblower Protection */}
        <div className="mb-16">
          <Card className="shadow-lg border-0 bg-orange-50 border-orange-200">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-orange-800">
                <AlertCircle className="h-5 w-5" />
                Report Compliance Concerns
              </CardTitle>
            </CardHeader>
            <CardContent className="text-orange-700">
              <p className="mb-4">
                We encourage the reporting of any compliance violations or concerns. 
                All reports are treated confidentially and with appropriate protections for whistleblowers.
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <Button variant="outline" className="border-orange-300 text-orange-700 hover:bg-orange-100">
                  compliance@require.ng
                </Button>
                <Link to="/contact">
                  <Button variant="outline" className="border-orange-300 text-orange-700 hover:bg-orange-100">
                    Anonymous Reporting
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Contact Section */}
        <div className="text-center">
          <Card className="shadow-lg border-0 bg-gradient-to-r from-primary to-secondary">
            <CardContent className="pt-6">
              <Gavel className="h-12 w-12 text-white mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-white mb-4">
                Compliance Questions?
              </h2>
              <p className="text-white/90 mb-6 max-w-2xl mx-auto">
                Our compliance team is available to answer questions about our regulatory 
                framework, policies, and procedures.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link to="/contact">
                  <Button size="lg" className="bg-white text-primary hover:bg-white/90">
                    Contact Compliance Team
                  </Button>
                </Link>
                <Link to="/help-center">
                  <Button size="lg" variant="outline" className="border-white text-white hover:bg-white/10">
                    Compliance FAQ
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

export default Compliance;
