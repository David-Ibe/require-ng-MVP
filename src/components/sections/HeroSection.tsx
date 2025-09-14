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
      <div className="bg-brand-blue min-h-screen relative overflow-hidden flex items-center justify-center">
        <div 
          className="absolute inset-0 bg-cover bg-center bg-no-repeat"
          style={{ backgroundImage: 'url(/hero-background.jpg.jpg)' }}
        ></div>
        <div className="absolute inset-0 bg-brand-blue/80"></div>
        <div className="absolute inset-0 bg-black/20"></div>
        
        <div className="container mx-auto px-4 relative z-10">
          <div className="w-full text-center">
            
            <h1 className="text-6xl md:text-7xl lg:text-8xl font-black text-white mb-12 font-inter leading-tight">
              The <span className="text-brand-green-light">Fastest</span> & <span className="text-brand-orange">Cheapest</span> Way to Send Money
            </h1>
            
            <p className="text-2xl md:text-3xl lg:text-4xl text-white font-bold mb-16 max-w-5xl mx-auto leading-relaxed font-inter">
              Your Nigerian gateway to instant global transfers, crypto conversions, and international payments with near-zero fees.
            </p>

            {/* Modern CTA Buttons - Aligned with Business Model */}
            <div className="flex flex-col sm:flex-row gap-8 justify-center items-center mb-12">
              <Button 
                size="lg" 
                onClick={handleGetStarted}
                className="bg-brand-orange hover:bg-brand-orange-dark text-white font-black px-16 py-6 rounded-2xl shadow-2xl hover:shadow-3xl transition-all duration-300 transform hover:scale-110 border-0 text-xl font-inter"
              >
                Get Started
              </Button>
              
              <Button 
                size="lg" 
                onClick={handleLearnMore}
                className="bg-white text-brand-blue hover:bg-gray-100 font-black px-16 py-6 rounded-2xl shadow-2xl hover:shadow-3xl transition-all duration-300 transform hover:scale-110 border-0 text-xl font-inter"
              >
                How it Works
              </Button>
            </div>
            
            {/* Prominent Download Mobile App Section */}
            <div className="bg-white/10 backdrop-blur-sm rounded-3xl p-8 max-w-2xl mx-auto border border-white/20">
              <div className="flex items-center justify-center mb-6">
                <Smartphone className="h-12 w-12 text-brand-green-light mr-4" />
                <div className="text-left">
                  <h3 className="text-2xl font-black text-white mb-2 font-inter">Download Mobile App</h3>
                  <p className="text-white/90 text-lg font-medium">Get instant access on your phone</p>
                </div>
              </div>
              
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button 
                  size="lg" 
                  onClick={handleDownloadApp}
                  className="bg-brand-green hover:bg-brand-green-dark text-white font-black px-8 py-4 rounded-xl shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:scale-105 border-0 text-lg font-inter flex items-center justify-center"
                >
                  <Download className="h-5 w-5 mr-2" />
                  Download Now
                </Button>
                
                <div className="flex items-center justify-center space-x-4 text-white/80">
                  <div className="flex items-center space-x-2">
                    <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center">
                      <span className="text-xs font-bold">iOS</span>
                    </div>
                    <span className="text-sm">App Store</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center">
                      <span className="text-xs font-bold">AND</span>
                    </div>
                    <span className="text-sm">Google Play</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Hero;
