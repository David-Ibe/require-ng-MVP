import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { ArrowLeft, Eye, EyeOff, Mail, Lock, User, AlertCircle, CheckCircle } from "lucide-react";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { useScrollToTop } from "@/hooks";
import { useAuth } from "@/contexts/AuthContext";

const SignIn = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  
  const { login, isLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  
  // Get the page they were trying to access and transaction data
  const from = location.state?.from?.pathname || "/dashboard";
  const transactionData = location.state?.data;
  const service = location.state?.service;
  
  // Scroll to top when component mounts
  useScrollToTop();

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    
    if (!email || !password) {
      setError("Please fill in all fields");
      return;
    }

    try {
      const success = await login(email, password);
      
      if (success) {
        setSuccess("Sign in successful! Redirecting...");
        setTimeout(() => {
          // If there's transaction data, continue the transaction
          if (transactionData && service) {
            navigate("/continue-transaction", { 
              state: { 
                service, 
                data: transactionData,
                fromAuth: true 
              },
              replace: true 
            });
          } else {
            navigate(from, { replace: true });
          }
        }, 1000);
      } else {
        setError("Invalid email or password. Try demo@require.ng with password: demo123");
      }
    } catch (err) {
      setError("An error occurred. Please try again.");
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Header />
      
      <main className="flex-1 flex items-center justify-center px-4 py-6">
        <div className="w-full max-w-md">
          {/* Sign In Card */}
          <Card className="rounded-xl shadow-md border border-gray-200">
            <CardHeader className="text-center p-5">
              <div className="w-10 h-10 bg-brand-blue rounded-lg flex items-center justify-center mx-auto mb-3">
                <User className="h-5 w-5 text-white" />
              </div>
              <CardTitle className="text-xl font-bold text-brand-charcoal-dark mb-1">Sign In</CardTitle>
              <CardDescription className="text-brand-charcoal-light text-sm">
                Access your Require.ng account
              </CardDescription>
              
              {/* Demo credentials info */}
              <div className="bg-brand-green/10 border border-brand-green/30 rounded-lg p-3 mt-3">
                <p className="text-xs text-center text-brand-blue font-medium">
                  <strong>Demo:</strong> demo@require.ng / demo123
                </p>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 p-5">
              {/* Error and Success Messages */}
              {error && (
                <div className="bg-brand-orange/10 border border-brand-orange/30 rounded-lg p-3 flex items-center space-x-2">
                  <AlertCircle className="h-4 w-4 text-brand-orange" />
                  <p className="text-sm text-brand-charcoal-dark font-medium">{error}</p>
                </div>
              )}
              
              {success && (
                <div className="bg-green-50 border border-green-200 rounded-lg p-3 flex items-center space-x-2">
                  <CheckCircle className="h-4 w-4 text-green-600" />
                  <p className="text-sm text-green-800 font-medium">{success}</p>
                </div>
              )}

              <form onSubmit={handleSignIn} className="space-y-4">
                <div>
                  <Label htmlFor="email" className="text-sm font-medium text-brand-charcoal-dark">
                    Email Address
                  </Label>
                  <div className="relative mt-1">
                    <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      id="email"
                      type="email"
                      placeholder="Enter your email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="h-10 pl-10"
                      required
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="password" className="text-sm font-medium text-brand-charcoal-dark">
                    Password
                  </Label>
                  <div className="relative mt-1">
                    <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="h-10 pl-10 pr-10"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id="remember"
                      className="h-4 w-4 text-brand-blue border-gray-300 rounded focus:ring-brand-blue"
                    />
                    <Label htmlFor="remember" className="text-xs text-brand-charcoal-light">
                      Remember me
                    </Label>
                  </div>
                  <Link 
                    to="/forgot-password" 
                    className="text-xs text-brand-blue hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>

                <Button
                  type="submit"
                  disabled={isLoading}
                  className="w-full h-10 bg-brand-blue hover:bg-brand-blue/90 text-white font-medium rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isLoading ? "Signing in..." : "Sign In"}
                </Button>
              </form>

              <div className="text-center">
                <p className="text-sm text-brand-charcoal-light">
                  Don't have an account?{" "}
                  <Link to="/signup" className="text-brand-blue hover:underline font-medium">
                    Create Account
                  </Link>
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

export default SignIn;
