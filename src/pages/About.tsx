import React from 'react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/Button';
import { useScrollToTop } from '@/hooks';
import { useNavigate } from 'react-router-dom';
import { 
  Shield, 
  Users, 
  Globe, 
  Target, 
  Award, 
  Zap,
  Heart,
  TrendingUp,
  CheckCircle
} from 'lucide-react';

const About: React.FC = () => {
  useScrollToTop();
  const navigate = useNavigate();

  const values = [
    {
      icon: <Shield className="h-8 w-8" />,
      title: "Security First",
      description: "Bank-level security with multi-signature wallets and advanced encryption to protect your funds."
    },
    {
      icon: <Users className="h-8 w-8" />,
      title: "Customer Focused",
      description: "24/7 support and user-friendly design to make financial services accessible to everyone."
    },
    {
      icon: <Globe className="h-8 w-8" />,
      title: "Global Reach",
      description: "Connecting Nigeria to the world through seamless international money transfers."
    },
    {
      icon: <Zap className="h-8 w-8" />,
      title: "Innovation",
      description: "Leveraging cutting-edge technology to provide fast, efficient financial solutions."
    }
  ];

  const achievements = [
    { metric: "24/7", label: "Customer Support" },
    { metric: "99.9%", label: "Uptime Commitment" },
    { metric: "15+", label: "Countries Supported" },
    { metric: "2024", label: "Founded" }
  ];

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Header />
      
      <main className="flex-grow">
        {/* Hero Section */}
        <section className="bg-gradient-to-r from-brand-blue to-brand-blue-dark text-white py-20">
          <div className="container mx-auto px-4 text-center">
            <div className="max-w-4xl mx-auto">
              <h1 className="text-4xl md:text-6xl font-heading font-bold mb-6">
                About Require.ng
              </h1>
              <p className="text-xl md:text-2xl text-white/90 mb-8 font-light">
                Your trusted bridge to global finance. Empowering Nigerians with secure, 
                affordable, and fast financial services through innovative technology.
              </p>
              <Button 
                onClick={() => navigate('/how-it-works')}
                className="bg-brand-orange hover:bg-brand-orange/90 text-white font-semibold px-8 py-3 rounded-lg"
              >
                See How It Works
              </Button>
            </div>
          </div>
        </section>

        {/* Mission & Vision */}
        <section className="py-16">
          <div className="container mx-auto px-4">
            <div className="grid md:grid-cols-2 gap-12 max-w-6xl mx-auto">
              <Card className="border-0 shadow-lg">
                <CardHeader>
                  <div className="flex items-center space-x-3 mb-4">
                    <div className="w-12 h-12 bg-brand-orange/10 rounded-lg flex items-center justify-center">
                      <Target className="h-6 w-6 text-brand-orange" />
                    </div>
                    <CardTitle className="text-2xl font-heading text-brand-blue">Our Mission</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground text-lg leading-relaxed">
                    To democratize access to global financial services for every Nigerian by providing 
                    secure, fast, and affordable money transfer and cryptocurrency conversion solutions 
                    that bridge the gap between local and international finance.
                  </p>
                </CardContent>
              </Card>

              <Card className="border-0 shadow-lg">
                <CardHeader>
                  <div className="flex items-center space-x-3 mb-4">
                    <div className="w-12 h-12 bg-brand-green/10 rounded-lg flex items-center justify-center">
                      <TrendingUp className="h-6 w-6 text-brand-green" />
                    </div>
                    <CardTitle className="text-2xl font-heading text-brand-blue">Our Vision</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground text-lg leading-relaxed">
                    To become a trusted leader in Nigerian fintech, empowering millions with seamless 
                    access to global markets while maintaining the highest standards of security, 
                    transparency, and customer service.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* Our Values */}
        <section className="py-16 bg-white">
          <div className="container mx-auto px-4">
            <div className="text-center mb-12">
              <h2 className="text-3xl md:text-4xl font-heading font-bold text-brand-blue mb-4">
                Our Core Values
              </h2>
              <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
                The principles that guide everything we do at Require.ng
              </p>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8 max-w-6xl mx-auto">
              {values.map((value, index) => (
                <Card key={index} className="border-0 shadow-lg text-center hover:shadow-xl transition-all duration-300">
                  <CardContent className="p-6">
                    <div className="w-16 h-16 bg-gradient-to-br from-brand-blue to-brand-green rounded-full flex items-center justify-center mx-auto mb-4 text-white">
                      {value.icon}
                    </div>
                    <h3 className="text-xl font-heading font-semibold text-brand-blue mb-3">
                      {value.title}
                    </h3>
                    <p className="text-muted-foreground">
                      {value.description}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Our Story */}
        <section className="py-16">
          <div className="container mx-auto px-4">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-12">
                <h2 className="text-3xl md:text-4xl font-heading font-bold text-brand-blue mb-4">
                  Our Story
                </h2>
                <p className="text-muted-foreground text-lg">
                  Building bridges between Nigeria and the global economy
                </p>
              </div>

              <Card className="border-0 shadow-lg">
                <CardContent className="p-8">
                  <div className="space-y-6 text-lg leading-relaxed text-muted-foreground">
                    <p>
                      Require.ng was founded with a simple yet powerful vision: to make international 
                      money transfers and cryptocurrency conversion accessible, secure, and affordable 
                      for every Nigerian.
                    </p>
                    
                    <p>
                      Recognizing the challenges faced by millions of Nigerians in accessing global 
                      financial services, our team of fintech experts and blockchain enthusiasts came 
                      together to build a platform that would serve as a bridge between local and 
                      international finance.
                    </p>
                    
                    <p>
                      Today, we're proud to be building a community of early adopters, processing our first 
                      transactions with a commitment to security and excellence. Our focus on innovation 
                      and customer-first approach drives us to continuously improve and expand our services 
                      as we grow.
                    </p>

                    <div className="flex items-center space-x-2 pt-4">
                      <CheckCircle className="h-5 w-5 text-green-600" />
                      <span className="text-brand-blue font-semibold">Licensed and regulated in Nigeria</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* Achievements */}
        <section className="py-16 bg-gradient-to-r from-brand-blue to-brand-blue-dark text-white">
          <div className="container mx-auto px-4">
            <div className="text-center mb-12">
              <h2 className="text-3xl md:text-4xl font-heading font-bold mb-4">
                Our Commitment
              </h2>
              <p className="text-white/90 text-lg">
                What we bring to Nigeria's fintech landscape
              </p>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-8 max-w-4xl mx-auto">
              {achievements.map((achievement, index) => (
                <div key={index} className="text-center">
                  <div className="text-3xl md:text-4xl font-bold text-brand-orange mb-2">
                    {achievement.metric}
                  </div>
                  <div className="text-white/80">
                    {achievement.label}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-16">
          <div className="container mx-auto px-4 text-center">
            <div className="max-w-2xl mx-auto">
              <h2 className="text-3xl font-heading font-bold text-brand-blue mb-4">
                Ready to Get Started?
              </h2>
              <p className="text-muted-foreground text-lg mb-8">
                Join our growing community of early adopters and be part of Nigeria's fintech revolution.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button 
                  onClick={() => navigate('/signup')}
                  className="bg-brand-orange hover:bg-brand-orange/90 text-white font-semibold px-8 py-3 rounded-lg"
                >
                  Get Started
                </Button>
                <Button 
                  onClick={() => navigate('/contact')}
                  variant="outline"
                  className="border-brand-blue text-brand-blue hover:bg-brand-blue/10 px-8 py-3 rounded-lg"
                >
                  Contact Us
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default About;
