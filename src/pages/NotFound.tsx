import { useLocation } from "react-router-dom";
import { useEffect } from "react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/card";
import { Link } from "react-router-dom";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { useScrollToTop } from "@/hooks";

const NotFound = () => {
  const location = useLocation();
  
  // Scroll to top when component mounts
  useScrollToTop();

  useEffect(() => {
    console.error(
      "404 Error: User attempted to access non-existent route:",
      location.pathname
    );
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-white">
      <Header />
      
      {/* Modern Hero Section */}
      <div className="bg-brand-blue py-20 relative overflow-hidden">
        <div className="absolute inset-0 bg-black/5"></div>
        
        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-4xl mx-auto text-center">
            <div className="flex items-center justify-center mb-8">
              <div className="w-20 h-20 bg-white/20 backdrop-blur-sm rounded-3xl flex items-center justify-center shadow-2xl">
                <span className="text-4xl">🤔</span>
              </div>
            </div>
            
            <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold text-white mb-8 font-heading leading-tight">
              Page <span className="text-brand-green">Not Found</span>
            </h1>
            
            <p className="text-xl md:text-2xl text-white/90 mb-12 max-w-2xl mx-auto font-light leading-relaxed">
              The page you're looking for doesn't exist or has been moved to a new location
            </p>
          </div>
        </div>
      </div>

      <main className="container mx-auto px-4 py-16 -mt-12 relative z-20">
        <div className="max-w-md mx-auto">
          <Card className="rounded-3xl shadow-2xl border border-gray-100 backdrop-blur-sm">
            <CardContent className="text-center p-8">
              <div className="text-8xl sm:text-9xl font-bold mb-6 text-brand-blue font-heading">
                404
              </div>
              
              <h2 className="text-2xl font-bold text-brand-charcoal-dark mb-4 font-heading">
                Oops! Something went wrong
              </h2>
              
              <p className="text-lg text-brand-charcoal-light mb-8 leading-relaxed">
                The page you're looking for doesn't exist or has been moved. Let's get you back on track.
              </p>
              
              <div className="space-y-4">
                <Link to="/" className="block">
                  <Button className="w-full h-14 text-lg bg-brand-blue hover:bg-brand-blue-dark text-white font-bold rounded-xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300">
                    Return to Home
                  </Button>
                </Link>
                
                <Link to="/send-money" className="block">
                  <Button variant="outline" className="w-full h-14 text-lg border-2 border-gray-200 hover:border-brand-green hover:bg-brand-green/5 text-brand-charcoal-dark font-medium rounded-xl transition-all duration-300">
                    Send Money
                  </Button>
                </Link>
              </div>
              
              <div className="mt-8 pt-6 border-t border-gray-200">
                <p className="text-sm text-brand-charcoal-light">
                  Need help? <Link to="/contact" className="text-brand-blue hover:underline font-medium">Contact Support</Link>
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
      
      <Footer />
    </div>
  );
};

export default NotFound;
