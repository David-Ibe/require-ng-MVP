import { Button } from "@/components/ui/Button";
import { Separator } from "@/components/ui/separator";
import { Mail, Phone, MapPin, Twitter, Linkedin, Facebook } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useState } from "react";
import AuthModal from "@/components/ui/auth-modal";

const Footer = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  
  // Auth Modal States
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authModalData, setAuthModalData] = useState(null);
  const [authModalService, setAuthModalService] = useState("");

  const handleSocialClick = (platform: string) => {
    // For demo purposes, show alert. In production, these would link to actual social media profiles
    alert(`${platform} link will be implemented soon!`);
  };

  const handleContactClick = (type: string) => {
    // For demo purposes, show alert. In production, these would open contact forms or dialogs
    alert(`${type} functionality will be implemented soon!`);
  };

  // Auth Modal Handlers
  const handleSignUp = () => {
    setShowAuthModal(false);
    navigate("/signup", { 
      state: { 
        service: authModalService,
        data: authModalData
      }
    });
  };

  const handleSignIn = () => {
    setShowAuthModal(false);
    navigate("/signin", { 
      state: { 
        service: authModalService,
        data: authModalData
      }
    });
  };

  const handleCloseAuthModal = () => {
    setShowAuthModal(false);
    setAuthModalData(null);
    setAuthModalService("");
  };

  return (
    <footer className="bg-brand-charcoal-dark border-t border-gray-200">
      <div className="container mx-auto px-4 py-16">
        <div className="grid md:grid-cols-4 gap-8">
          {/* Company Info */}
          <div className="space-y-4">
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 bg-brand-blue rounded-xl flex items-center justify-center shadow-lg">
                <span className="text-white font-bold text-xl">R</span>
              </div>
              <span className="text-2xl font-bold text-white font-heading">Require.ng</span>
            </div>
            <p className="text-gray-300 text-lg">
              Empowering Nigerians with affordable and secure financial services using cryptocurrency.
            </p>
            <div className="flex space-x-2">
              <Button 
                variant="ghost" 
                size="icon"
                onClick={() => handleSocialClick('Twitter')}
                className="text-sm sm:text-base"
              >
                <Twitter className="h-4 w-4" />
              </Button>
              <Button 
                variant="ghost" 
                size="icon"
                onClick={() => handleSocialClick('LinkedIn')}
                className="text-sm sm:text-base"
              >
                <Linkedin className="h-4 w-4" />
              </Button>
              <Button 
                variant="ghost" 
                size="icon"
                onClick={() => handleSocialClick('Facebook')}
                className="text-sm sm:text-base"
              >
                <Facebook className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Services */}
          <div className="space-y-4">
            <h3 className="text-xl font-bold text-white font-heading">Services</h3>
            <div className="space-y-3">
              <button 
                onClick={() => {
                  if (isAuthenticated) {
                    navigate('/send-money');
                  } else {
                    setAuthModalService('send-money');
                    setAuthModalData(null);
                    setShowAuthModal(true);
                  }
                }}
                className="block text-gray-300 hover:text-brand-green transition-colors text-left w-full"
              >
                Require Pay
              </button>
              <button 
                onClick={() => {
                  if (isAuthenticated) {
                    navigate('/sell-crypto');
                  } else {
                    setAuthModalService('sell-crypto');
                    setAuthModalData(null);
                    setShowAuthModal(true);
                  }
                }}
                className="block text-gray-300 hover:text-brand-green transition-colors text-left w-full"
              >
                Require Trade
              </button>
              <Link to="/currency-converter" className="block text-gray-300 hover:text-brand-green transition-colors">
                Currency Converter
              </Link>
              <Link to="/how-it-works" className="block text-gray-300 hover:text-brand-green transition-colors">
                How It Works
              </Link>
            </div>
          </div>

          {/* Resources */}
          <div className="space-y-4">
            <h3 className="text-xl font-bold text-white font-heading">Resources</h3>
            <div className="space-y-2">
              <Link to="/about" className="block text-gray-300 hover:text-brand-green transition-colors">
                About Us
              </Link>
              <Link to="/help-center" className="block text-gray-300 hover:text-brand-green transition-colors">
                Help Center
              </Link>
              <Link to="/blog" className="block text-gray-300 hover:text-brand-green transition-colors">
                Blog
              </Link>
              <Link to="/fees" className="block text-gray-300 hover:text-brand-green transition-colors">
                Fees & Limits
              </Link>
              <Link to="/security" className="block text-gray-300 hover:text-brand-green transition-colors">
                Security
              </Link>
            </div>
          </div>

          {/* Contact */}
          <div className="space-y-4">
            <h3 className="text-xl font-bold text-white font-heading">Contact</h3>
            <div className="space-y-3">
              <div className="flex items-center space-x-2 text-gray-300 hover:text-brand-green transition-colors">
                <Mail className="h-4 w-4" />
                <span className="text-sm">support@require.ng</span>
              </div>
              <div className="flex items-center space-x-2 text-gray-300 hover:text-brand-green transition-colors">
                <Phone className="h-4 w-4" />
                <span className="text-sm">+234 (0) 800-REQUIRE</span>
              </div>
              <div className="flex items-center space-x-2 text-gray-300 hover:text-brand-green transition-colors">
                <MapPin className="h-4 w-4" />
                <span className="text-sm">Lagos, Nigeria</span>
              </div>
            </div>
          </div>
        </div>

        <Separator className="my-8" />

        <div className="flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
          <div className="text-sm text-muted-foreground">
            © 2024 Require.ng. All rights reserved.
          </div>
          <div className="flex flex-wrap justify-center md:justify-end gap-x-6 gap-y-2 text-sm">
            <Link to="/terms" className="text-muted-foreground hover:text-foreground transition-colors">
              Terms & Conditions
            </Link>
            <Link to="/privacy" className="text-muted-foreground hover:text-foreground transition-colors">
              Privacy Policy
            </Link>
            <Link to="/compliance" className="text-muted-foreground hover:text-foreground transition-colors">
              Compliance
            </Link>
          </div>
        </div>
      </div>
      
      {/* Auth Modal */}
      <AuthModal
        isOpen={showAuthModal}
        onClose={handleCloseAuthModal}
        onSignUp={handleSignUp}
        onSignIn={handleSignIn}
        service={authModalService}
        data={authModalData}
      />
    </footer>
  );
};

export default Footer;