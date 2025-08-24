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
      <div className="bg-brand-blue py-20 relative overflow-hidden">
        <div 
          className="absolute inset-0 bg-cover bg-center bg-no-repeat"
          style={{ backgroundImage: 'url(/hero-background.jpg.jpg)' }}
        ></div>
        <div className="absolute inset-0 bg-brand-blue/80"></div>
        <div className="absolute inset-0 bg-black/20"></div>
        
        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-4xl mx-auto text-center">
            
            <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold text-white mb-8 font-heading leading-tight">
              The <span className="text-brand-green-light">Fastest</span> & <span className="text-brand-orange">Cheapest</span> Way to Send Money
            </h1>
            
            <p className="text-xl md:text-2xl text-white/90 mb-12 max-w-3xl mx-auto font-light leading-relaxed">
              Send money worldwide instantly with near-zero fees. Sell crypto for instant Naira. 
              Built for Nigeria, powered by blockchain technology.
            </p>


          </div>
        </div>
      </div>

      <main className="container mx-auto px-4 py-16 -mt-12 relative z-20">
        <div className="max-w-5xl mx-auto text-center">
          <div className="space-y-6">
          
            {/* Modern CTA Buttons - Aligned with Business Model */}
            <div className="flex flex-col sm:flex-row gap-6 justify-center items-center">
              <Button 
                size="lg" 
                onClick={handleGetStarted}
                className="bg-brand-orange hover:bg-brand-orange-dark text-white font-bold px-12 py-5 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105 border-0 text-lg"
              >
                Start Sending Money
              </Button>
              
              <Button 
                size="lg" 
                onClick={handleLearnMore}
                className="bg-white text-brand-blue hover:bg-gray-100 font-bold px-12 py-5 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105 border-0 text-lg"
              >
                How it Works
              </Button>
            </div>
            
            {/* Download App */}
            <div className="pt-6">
              <button 
                onClick={handleDownloadApp}
                className="text-white/80 hover:text-white text-sm font-medium transition-colors flex items-center space-x-2 mx-auto"
              >
                <Smartphone className="h-4 w-4" />
                <span>Download Mobile App</span>
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Hero;
