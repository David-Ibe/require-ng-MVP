import React from 'react';
import { Button } from '../ui/Button';
import { useNavigate } from 'react-router-dom';
import { Download, Smartphone, Zap, DollarSign, Shield } from 'lucide-react';

const Hero: React.FC = () => {
  const navigate = useNavigate();

  const handleGetStarted = () => {
    navigate("/signup");
  };

  const handleLearnMore = () => {
    // Scroll to services section
    const element = document.getElementById('services');
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleDownloadApp = () => {
    // Same logic as in Header
    const userAgent = navigator.userAgent || navigator.vendor;
    
    if (/android/i.test(userAgent)) {
      window.open('https://play.google.com/store/apps/details?id=com.require.ng', '_blank');
    } else if (/iPad|iPhone|iPod/.test(userAgent)) {
      window.open('https://apps.apple.com/app/require-ng/id123456789', '_blank');
    } else {
      alert('Download our mobile app:\n\n📱 iOS: Available on App Store\n🤖 Android: Available on Google Play\n\nComing soon to all platforms!');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Modern Hero Section - Aligned with Business Model */}
      <div className="bg-brand-blue min-h-screen relative overflow-hidden flex items-center justify-center py-20">
        <div 
          className="absolute inset-0 bg-cover bg-center bg-no-repeat"
          style={{ backgroundImage: 'url(/hero-background.jpg.jpg)' }}
        ></div>
        <div className="absolute inset-0 bg-brand-blue/80"></div>
        <div className="absolute inset-0 bg-black/20"></div>
        
        <div className="container mx-auto px-4 relative z-10 max-w-4xl">
          <div className="text-center space-y-8">
            
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-black text-white font-inter leading-tight">
              The <span className="text-brand-green-light">Fastest</span> & <span className="text-brand-orange">Cheapest</span><br />
              Way to Send Money
            </h1>
            
            <p className="text-lg md:text-xl lg:text-2xl text-white/90 font-medium max-w-3xl mx-auto leading-relaxed font-inter">
              Your Nigerian gateway to instant global transfers, crypto conversions, and international payments with near-zero fees.
            </p>

            {/* Open Account Button */}
            <div className="pt-8 flex flex-col sm:flex-row items-center justify-center space-y-4 sm:space-y-0 sm:space-x-4">
              <Button 
                size="lg" 
                onClick={handleGetStarted}
                className="bg-brand-orange hover:bg-brand-orange-dark text-white font-bold px-12 py-4 rounded-xl shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:scale-105 border-0 text-lg font-inter"
              >
                Open an Account
              </Button>
              
              {/* Demo Button */}
              <Button 
                size="lg" 
                onClick={() => window.location.href = '/dashboard?demo=true'}
                className="bg-brand-green hover:bg-brand-green-dark text-white font-bold px-12 py-4 rounded-xl shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:scale-105 border-0 text-lg font-inter"
              >
                Try Demo
              </Button>
            </div>

            {/* Download Mobile App */}
            <div className="pt-6">
              <button 
                onClick={handleDownloadApp}
                className="text-white/80 hover:text-white text-base font-medium transition-colors flex items-center space-x-2 mx-auto font-inter group"
              >
                <Smartphone className="h-4 w-4 group-hover:scale-110 transition-transform" />
                <span className="underline underline-offset-4 decoration-white/50 group-hover:decoration-white">Download Mobile App</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Hero;
