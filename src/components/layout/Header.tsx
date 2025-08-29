import { Button } from "@/components/ui/Button";
import { ChevronDown, Globe, HelpCircle, Calculator, FileText, TrendingUp, Send, Coins, ArrowRight, User, LogOut, Download, Smartphone } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useRealTimeRates } from "@/contexts/RealTimeRatesContext";
import { useAuth } from "@/contexts/AuthContext";
import { Link } from "react-router-dom";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import AuthModal from "@/components/ui/auth-modal";

const Header = () => {
  const { rates, loading } = useRealTimeRates();
  const { user, isAuthenticated, logout } = useAuth();
  const usdToNgn = rates['USD']?.ngn || 1600;
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const navigate = useNavigate();

  // Auth Modal States
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authModalData, setAuthModalData] = useState(null);
  const [authModalService, setAuthModalService] = useState("");

  const getUserInitials = () => {
    if (user) {
      return `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase();
    }
    return "U";
  };

  const handleSignUp = () => {
    setShowAuthModal(false);
    navigate("/signup", { 
      state: { 
        service: authModalService,
        data: authModalData
      }
    });
  };

  const handleSignInModal = () => {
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

  const handleSignIn = () => {
    navigate("/signin");
  };

  const handleGetStarted = () => {
    navigate("/signup");
  };

  const handleDownloadApp = () => {
    // In production, this would detect the user's device and redirect to appropriate app store
    const userAgent = navigator.userAgent || navigator.vendor;
    
    if (/android/i.test(userAgent)) {
      // Android - redirect to Google Play Store
      window.open('https://play.google.com/store/apps/details?id=com.require.ng', '_blank');
    } else if (/iPad|iPhone|iPod/.test(userAgent)) {
      // iOS - redirect to App Store
      window.open('https://apps.apple.com/app/require-ng/id123456789', '_blank');
    } else {
      // Desktop or unknown - show download options
      alert('Download our mobile app:\n\n📱 iOS: Available on App Store\n🤖 Android: Available on Google Play\n\nComing soon to all platforms!');
    }
  };

  const handleMobileMenuToggle = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  return (
    <header className="bg-white/95 backdrop-blur-md border-b border-gray-100 text-gray-900 sticky top-0 z-50 shadow-sm">
      <div className="container mx-auto px-4 h-20 flex items-center justify-between">
        {/* Logo and Brand */}
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-brand-blue rounded-xl flex items-center justify-center shadow-lg">
            <span className="text-white font-bold text-lg font-heading">R</span>
          </div>
          <Link to="/" className="text-2xl font-bold font-heading text-brand-charcoal-dark hover:text-brand-blue transition-all duration-300">
            Require.ng
          </Link>
        </div>

        {/* Center Navigation - Hidden on mobile */}
        <div className="hidden lg:flex items-center space-x-8">
          {/* Main Navigation Links */}
          <button 
            onClick={() => {
              if (isAuthenticated) {
                navigate('/send-money');
              } else {
                setAuthModalService('send-money');
                setAuthModalData(null); // No dummy data - only show summary if there's real transaction data
                setShowAuthModal(true);
              }
            }}
            className="flex items-center space-x-2 text-brand-charcoal-light hover:text-brand-blue font-semibold text-sm transition-colors px-3 py-2 rounded-lg hover:bg-brand-blue/5"
          >
            <Send className="h-4 w-4" />
            <span>Send Money</span>
          </button>
          <button 
            onClick={() => {
              if (isAuthenticated) {
                navigate('/sell-crypto');
              } else {
                setAuthModalService('sell-crypto');
                setAuthModalData(null); // No dummy data - only show summary if there's real transaction data
                setShowAuthModal(true);
              }
            }}
            className="flex items-center space-x-2 text-brand-charcoal-light hover:text-brand-green font-semibold text-sm transition-colors px-3 py-2 rounded-lg hover:bg-brand-green/5"
          >
            <Coins className="h-4 w-4" />
            <span>Sell Crypto</span>
          </button>
          <Link 
            to="/live-crypto-rates"
            className="flex items-center space-x-2 text-brand-charcoal-light hover:text-brand-blue font-semibold text-sm transition-colors px-3 py-2 rounded-lg hover:bg-brand-blue/5"
          >
            <TrendingUp className="h-4 w-4" />
            <span>Rates</span>
          </Link>
          <Link 
            to="/how-it-works" 
            className="text-brand-charcoal-light hover:text-brand-blue font-semibold text-sm transition-colors px-3 py-2 rounded-lg hover:bg-brand-blue/5"
          >
            How it works
          </Link>
        </div>

        {/* Right Side Navigation */}
        <div className="flex items-center space-x-3">
          {/* Help */}
          <Link 
            to="/help-center" 
            className="hidden md:flex items-center space-x-1 cursor-pointer text-brand-charcoal-light hover:text-brand-blue transition-colors px-3 py-2 rounded-lg hover:bg-brand-blue/5"
          >
            <HelpCircle className="h-4 w-4" />
            <span className="text-sm font-medium">Help</span>
          </Link>

          {/* Auth Buttons */}
          <div className="flex items-center space-x-3">
            {isAuthenticated ? (
              <>
                <Link 
                  to="/dashboard"
                  className="text-brand-charcoal-light hover:text-brand-blue font-semibold text-sm transition-colors px-3 py-2 rounded-lg hover:bg-brand-blue/5"
                >
                  Dashboard
                </Link>
                <Link 
                  to="/wallet"
                  className="text-brand-charcoal-light hover:text-brand-green font-semibold text-sm transition-colors px-3 py-2 rounded-lg hover:bg-brand-green/5"
                >
                  Wallet
                </Link>
                <div className="flex items-center space-x-2">
                  <Avatar className="h-9 w-9">
                    <AvatarImage src={user?.profileImage} />
                    <AvatarFallback className="bg-gradient-to-br from-brand-blue to-brand-green text-white text-sm font-bold">
                      {getUserInitials()}
                    </AvatarFallback>
                  </Avatar>
                  <span className="text-sm font-semibold text-brand-charcoal-dark">
                    {user?.firstName}
                  </span>
                </div>
                <Button 
                  onClick={() => { logout(); navigate('/'); }}
                  variant="ghost"
                  size="sm"
                  className="text-brand-charcoal-light hover:text-brand-orange hover:bg-brand-orange/5 flex items-center space-x-1 px-3 py-2 rounded-lg transition-all duration-300"
                >
                  <LogOut className="h-3 w-3" />
                  <span>Sign Out</span>
                </Button>
              </>
            ) : (
              <>
                <Link 
                  to="/signin"
                  className="text-brand-charcoal-light hover:text-brand-blue font-semibold text-sm transition-colors px-4 py-2 rounded-lg hover:bg-brand-blue/5"
                >
                  Sign In
                </Link>
                <Button 
                  onClick={handleGetStarted}
                  className="bg-brand-blue hover:bg-brand-blue-dark text-white font-semibold px-6 py-2 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 border-0 flex items-center space-x-2"
                  size="sm"
                >
                  <span>Get Started</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </>
            )}
          </div>

          {/* Mobile Menu Button */}
          <Button 
            variant="ghost" 
            size="icon" 
            className="lg:hidden text-gray-700 hover:bg-gray-100"
            onClick={handleMobileMenuToggle}
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </Button>
        </div>
      </div>

      {/* Mobile Menu */}
      {isMobileMenuOpen && (
        <div className="lg:hidden bg-white border-t border-gray-200">
          <div className="container mx-auto px-4 py-4 space-y-4">


            {/* Main Navigation Links */}
            <div className="space-y-3">
              <button 
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  if (isAuthenticated) {
                    navigate('/send-money');
                  } else {
                    setAuthModalService('send-money');
                    setAuthModalData(null); // No dummy data - only show summary if there's real transaction data
                    setShowAuthModal(true);
                  }
                }}
                className="flex items-center space-x-2 py-2 w-full text-left"
              >
                <Send className="h-4 w-4" />
                <span className="text-sm text-gray-600">Send Money</span>
              </button>
              
              <button 
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  if (isAuthenticated) {
                    navigate('/sell-crypto');
                  } else {
                    setAuthModalService('sell-crypto');
                    setAuthModalData(null); // No dummy data - only show summary if there's real transaction data
                    setShowAuthModal(true);
                  }
                }}
                className="flex items-center space-x-2 py-2 w-full text-left"
              >
                <Coins className="h-4 w-4" />
                <span className="text-sm text-gray-600">Sell Crypto</span>
              </button>
              
              <Link 
                to="/live-crypto-rates"
                className="flex items-center space-x-2 py-2"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                <TrendingUp className="h-4 w-4" />
                <span className="text-sm text-gray-600">Rates</span>
              </Link>
              
              <Link 
                to="/how-it-works"
                className="flex items-center space-x-2 py-2"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                <span className="text-sm text-gray-600">How it works</span>
              </Link>
              
                            <Link 
                to="/help-center"
                className="flex items-center space-x-2 py-2"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                <HelpCircle className="h-4 w-4" />
                <span className="text-sm text-gray-600">Help</span>
              </Link>
            </div>

            {/* Auth Buttons */}
            <div className="pt-4 border-t border-gray-200 space-y-2">
              {isAuthenticated ? (
                <>
                  <div className="flex items-center space-x-3 py-2">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={user?.profileImage} />
                      <AvatarFallback className="bg-gradient-to-br from-brand-blue to-brand-green text-white text-xs font-bold">
                        {getUserInitials()}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="text-sm font-medium text-gray-700">{user?.firstName} {user?.lastName}</p>
                      <p className="text-xs text-gray-500">{user?.email}</p>
                    </div>
                  </div>
                  <Link 
                    to="/dashboard"
                    className="flex items-center space-x-2 py-2 text-gray-600 hover:text-gray-900"
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    <User className="h-4 w-4" />
                    <span className="text-sm">Dashboard</span>
                  </Link>
                  <Link 
                    to="/wallet"
                    className="flex items-center space-x-2 py-2 text-gray-600 hover:text-gray-900"
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    <span className="text-sm">Wallet</span>
                  </Link>
                  <Button 
                    onClick={() => { logout(); navigate('/'); setIsMobileMenuOpen(false); }}
                    variant="ghost"
                    className="w-full justify-start text-gray-600 hover:text-gray-900"
                  >
                    <LogOut className="h-4 w-4 mr-2" />
                    Sign Out
                  </Button>
                </>
              ) : (
                <>
                  <Link 
                    to="/signin"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="block text-center py-2 text-gray-600 hover:text-gray-900 font-medium transition-colors"
                  >
                    Sign In
                  </Link>
                  <Button 
                    onClick={() => { handleGetStarted(); setIsMobileMenuOpen(false); }}
                    className="w-full bg-brand-orange hover:bg-brand-orange-dark text-white font-semibold py-3 rounded-xl flex items-center justify-center space-x-2 shadow-[0_4px_16px_hsl(var(--brand-orange)_/_0.25)] hover:shadow-[0_6px_20px_hsl(var(--brand-orange)_/_0.35)] transition-all duration-300"
                  >
                    <span>Get Started</span>
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                  
                  {/* Download App - Less Prominent in Mobile */}
                  <button 
                    onClick={() => { handleDownloadApp(); setIsMobileMenuOpen(false); }}
                    className="w-full text-center py-2 text-brand-blue hover:text-brand-blue/80 font-medium text-sm transition-colors flex items-center justify-center space-x-2"
                  >
                    <Download className="h-3 w-3" />
                    <span>Download App</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
      
      {/* Auth Modal */}
      <AuthModal
        isOpen={showAuthModal}
        onClose={handleCloseAuthModal}
        onSignUp={handleSignUp}
        onSignIn={handleSignInModal}
        service={authModalService}
        data={authModalData}
      />
    </header>
  );
};

export default Header;