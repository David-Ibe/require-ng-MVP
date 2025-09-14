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
      icon: <Heart className="h-8 w-8" />,
      title: "You First",
      description: "Our users are at the heart of everything we do. We design with your needs in mind, offering intuitive tools and dedicated support to make finance simple."
    },
    {
      icon: <Shield className="h-8 w-8" />,
      title: "Security by Design",
      description: "We use advanced encryption and blockchain technology to protect your funds and data. Trust isn't just a word; it's our promise."
    },
    {
      icon: <Zap className="h-8 w-8" />,
      title: "Built for Now",
      description: "The world moves fast, and so should your money. We're committed to leveraging the latest innovations to provide a service that is always a step ahead."
    }
  ];

  const achievements = [
    { metric: "2024", label: "Founded" },
    { metric: "15+", label: "Supported Currencies" },
    { metric: "99.9%", label: "Uptime Commitment" },
    { metric: "24/7", label: "Customer Support" }
  ];

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Header />
      
      <main className="flex-grow">
        {/* Hero Section */}
        <section className="bg-gradient-to-r from-brand-blue to-brand-blue-dark text-white py-20">
          <div className="container mx-auto px-4 text-center">
            <div className="max-w-4xl mx-auto">
              <h1 className="text-4xl md:text-6xl font-inter font-bold mb-6">
                About Require.ng
              </h1>
              <p className="text-xl md:text-2xl text-white/90 mb-8 font-light">
                From a frustration to a solution. Building a financial platform that truly works for Nigeria.
              </p>
            </div>
          </div>
        </section>

        {/* Our Story */}
        <section className="py-16">
          <div className="container mx-auto px-4">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-12">
                <h2 className="text-3xl md:text-4xl font-inter font-bold text-brand-blue mb-4">
                  Our Story: The Vision to Connect Nigeria to the World
                </h2>
              </div>

              <Card className="border-0 shadow-lg">
                <CardContent className="p-8">
                  <div className="space-y-6 text-lg leading-relaxed text-muted-foreground">
                    <p>
                      The idea for Require.ng began with a simple belief: that every Nigerian should have seamless access to the global economy. We saw how traditional finance was a barrier, not a bridge. It was a system built for bureaucracy, not for people. We founded Require.ng to change that.
                    </p>
                    
                    <p>
                      So, our team of fintech experts and blockchain pioneers came together with one goal: to build a financial platform that truly works for Nigeria. We set out to create a digital bridge—a fast, secure, and affordable way for Nigerians to connect to the global economy.
                    </p>
                    
                    <p>
                      Today, we're proud to be that bridge. We're building a community of people who are tired of waiting and ready for a financial experience that matches the speed of their lives.
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* Our Mission */}
        <section className="py-16 bg-white">
          <div className="container mx-auto px-4">
            <div className="max-w-4xl mx-auto text-center">
              <h2 className="text-3xl md:text-4xl font-inter font-bold text-brand-blue mb-6">
                Our Mission
              </h2>
              <p className="text-xl text-muted-foreground leading-relaxed">
                Our mission is to give every Nigerian seamless access to global finance. We do this by providing simple, secure, and instant financial services, from international transfers to crypto conversions, that empower you to take control of your money.
              </p>
            </div>
          </div>
        </section>

        {/* Our Values */}
        <section className="py-16">
          <div className="container mx-auto px-4">
            <div className="text-center mb-12">
              <h2 className="text-3xl md:text-4xl font-inter font-bold text-brand-blue mb-4">
                Our Values
              </h2>
              <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
                We believe in a better way to do finance. Our core values guide everything we build and every decision we make.
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
              {values.map((value, index) => (
                <Card key={index} className="border-0 shadow-lg text-center hover:shadow-xl transition-all duration-300">
                  <CardContent className="p-6">
                    <div className="w-16 h-16 bg-gradient-to-br from-brand-blue to-brand-green rounded-full flex items-center justify-center mx-auto mb-4 text-white">
                      {value.icon}
                    </div>
                    <h3 className="text-xl font-inter font-semibold text-brand-blue mb-3">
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

        {/* Key Facts */}
        <section className="py-16 bg-gradient-to-r from-brand-blue to-brand-blue-dark text-white">
          <div className="container mx-auto px-4">
            <div className="text-center mb-12">
              <h2 className="text-3xl md:text-4xl font-inter font-bold mb-4">
                Key Facts
              </h2>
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
              <h2 className="text-3xl font-inter font-bold text-brand-blue mb-4">
                Ready to Get Started?
              </h2>
              <p className="text-muted-foreground text-lg mb-8">
                Join thousands of other Nigerians who are taking control of their finances with Require.ng.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button 
                  onClick={() => navigate('/signup')}
                  className="bg-brand-orange hover:bg-brand-orange/90 text-white font-semibold px-8 py-3 rounded-lg"
                >
                  Get Started
                </Button>
                <Button 
                  onClick={() => navigate('/help-center')}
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
