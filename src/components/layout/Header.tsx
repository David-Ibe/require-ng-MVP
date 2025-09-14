import { Button } from "@/components/ui/Button";
import { ChevronDown, TrendingUp, Send, Wallet, User, LogOut, Download, Menu } from "lucide-react";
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
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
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
    <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        {/* Logo */}
        <Link to="/" className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-gradient-to-br from-brand-blue to-brand-blue-dark rounded-lg flex items-center justify-center">
            <span className="text-white font-bold text-sm">R</span>
          </div>
          <span className="text-xl font-bold text-brand-charcoal-dark font-inter">Require.ng</span>
        </Link>

                 {/* Desktop Navigation */}
         <nav className="hidden md:flex items-center space-x-8 font-inter">
           {/* Primary Actions */}
           <div className="flex items-center space-x-1">
             <Button
               onClick={() => {
                 if (isAuthenticated) {
                   navigate('/send-money');
                 } else {
                   setAuthModalService('send-money');
                   setAuthModalData(null);
                   setShowAuthModal(true);
                 }
               }}
               variant="ghost"
               className="flex items-center space-x-2 text-brand-charcoal hover:text-brand-blue hover:bg-brand-blue/10 font-inter"
             >
               <Send className="h-4 w-4" />
               <span>Send Money</span>
             </Button>
             
             <Link to="/dashboard">
               <Button
                 variant="ghost"
                 className="flex items-center space-x-2 text-brand-charcoal hover:text-brand-green hover:bg-brand-green/10 font-inter"
               >
                 <Wallet className="h-4 w-4" />
                 <span>Dashboard</span>
               </Button>
             </Link>
           </div>

           {/* Secondary Links */}
           <div className="flex items-center space-x-6 text-sm">
             <Link 
               to="/live-crypto-rates"
               className="text-brand-charcoal-light hover:text-brand-blue transition-colors font-inter"
             >
               Rates
             </Link>
             <Link 
               to="/how-it-works"
               className="text-brand-charcoal-light hover:text-brand-blue transition-colors font-inter"
             >
               How it works
             </Link>
             <Link 
               to="/help-center"
               className="text-brand-charcoal-light hover:text-brand-blue transition-colors font-inter"
             >
               Help
             </Link>
           </div>
         </nav>

                 {/* Right Side */}
         <div className="flex items-center space-x-4 font-inter">
           {/* Live Rate Display */}
           <div className="hidden lg:flex items-center space-x-2 text-sm text-gray-600 bg-gray-50 px-3 py-1 rounded-full">
             <span className="font-mono">$1 = ₦{usdToNgn.toLocaleString()}</span>
             {loading && <div className="w-2 h-2 bg-brand-blue rounded-full animate-pulse"></div>}
           </div>

           {/* Auth Section */}
           {isAuthenticated ? (
             <div className="flex items-center space-x-3">
               {/* User Menu */}
               <div className="relative">
                 <button
                   onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                   className="flex items-center space-x-2 p-2 rounded-lg hover:bg-gray-100 transition-colors"
                 >
                   <Avatar className="h-8 w-8">
                     <AvatarImage src={user?.profileImage} />
                     <AvatarFallback className="bg-gradient-to-br from-brand-blue to-brand-green text-white text-sm font-semibold">
                       {getUserInitials()}
                     </AvatarFallback>
                   </Avatar>
                   <span className="text-sm font-medium text-gray-700 font-inter">{user?.firstName}</span>
                   <ChevronDown className="h-4 w-4 text-gray-500" />
                 </button>
                
                                 {/* User Dropdown */}
                 {isUserMenuOpen && (
                   <div className="absolute top-full right-0 mt-2 w-56 bg-white rounded-lg shadow-lg border border-gray-200 py-2 font-inter">
                     <div className="px-4 py-2 border-b border-gray-100">
                       <p className="text-sm font-medium text-gray-900 font-inter">{user?.firstName} {user?.lastName}</p>
                       <p className="text-xs text-gray-500 font-inter">{user?.email}</p>
                     </div>
                     <div className="py-1">
                       <Link 
                         to="/profile"
                         className="flex items-center space-x-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 font-inter"
                         onClick={() => setIsUserMenuOpen(false)}
                       >
                         <User className="h-4 w-4" />
                         <span>Profile</span>
                       </Link>
                       <button 
                         onClick={() => { handleDownloadApp(); setIsUserMenuOpen(false); }}
                         className="flex items-center space-x-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 w-full text-left font-inter"
                       >
                         <Download className="h-4 w-4" />
                         <span>Download App</span>
                       </button>
                       <hr className="my-1 border-gray-100" />
                       <button 
                         onClick={() => { logout(); navigate('/'); setIsUserMenuOpen(false); }}
                         className="flex items-center space-x-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50 w-full text-left font-inter"
                       >
                         <LogOut className="h-4 w-4" />
                         <span>Sign Out</span>
                       </button>
                     </div>
                   </div>
                 )}
              </div>
            </div>
                       ) : (
               <div className="flex items-center space-x-3">
                 <Link to="/signin">
                   <Button variant="ghost" className="text-brand-charcoal hover:text-brand-blue font-inter">
                     Sign In
                   </Button>
                 </Link>
                 <Button 
                   onClick={handleGetStarted}
                   className="bg-brand-orange hover:bg-brand-orange-dark text-white px-6 font-inter"
                 >
                   Get Started
                 </Button>
               </div>
             )}

          {/* Mobile Menu Button */}
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          >
            <Menu className="h-5 w-5" />
          </Button>
        </div>
      </div>

      {/* Mobile Menu */}
      {isMobileMenuOpen && (
        <div className="md:hidden bg-white border-t border-gray-200 font-inter">
          <div className="px-4 py-4 space-y-4">
            {/* Primary Actions */}
            <div className="space-y-2">
              <button 
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  if (isAuthenticated) {
                    navigate('/send-money');
                  } else {
                    setAuthModalService('send-money');
                    setAuthModalData(null);
                    setShowAuthModal(true);
                  }
                }}
                className="flex items-center space-x-3 w-full p-3 text-left rounded-lg hover:bg-gray-50 font-inter"
              >
                <Send className="h-5 w-5 text-brand-blue" />
                <span className="font-medium">Send Money</span>
              </button>
              
              <Link 
                to="/dashboard"
                className="flex items-center space-x-3 w-full p-3 text-left rounded-lg hover:bg-gray-50 font-inter"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                <Wallet className="h-5 w-5 text-brand-green" />
                <span className="font-medium">Dashboard</span>
              </Link>
            </div>

            {/* Secondary Links */}
            <div className="space-y-2 pt-4 border-t border-gray-100">
              <Link 
                to="/live-crypto-rates"
                className="flex items-center space-x-3 w-full p-3 text-left rounded-lg hover:bg-gray-50 font-inter"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                <TrendingUp className="h-5 w-5 text-gray-500" />
                <span>Rates</span>
              </Link>
              
              <Link 
                to="/how-it-works"
                className="flex items-center space-x-3 w-full p-3 text-left rounded-lg hover:bg-gray-50 font-inter"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                <span>How it works</span>
              </Link>
              
              <Link 
                to="/help-center"
                className="flex items-center space-x-3 w-full p-3 text-left rounded-lg hover:bg-gray-50 font-inter"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                <span>Help</span>
              </Link>
            </div>

            {/* Auth Section */}
            {!isAuthenticated && (
              <div className="pt-4 border-t border-gray-100 space-y-3">
                <Link 
                  to="/signin"
                  className="block w-full text-center py-3 text-gray-700 font-medium font-inter"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  Sign In
                </Link>
                <Button 
                  onClick={() => { handleGetStarted(); setIsMobileMenuOpen(false); }}
                  className="w-full bg-brand-orange hover:bg-brand-orange-dark text-white py-3 font-inter"
                >
                  Get Started
                </Button>
              </div>
            )}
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