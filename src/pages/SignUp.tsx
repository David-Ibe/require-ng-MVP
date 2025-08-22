import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Eye, EyeOff, Mail, Lock, User, Phone, CheckCircle } from "lucide-react";
import Header from "@/components/layout/Header";

import Footer from "@/components/layout/Footer";
import { useScrollToTop } from "@/hooks";

const SignUp = () => {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    agreeToTerms: false
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  
  // Scroll to top when component mounts
  useScrollToTop();

  const handleInputChange = (field: string, value: string | boolean) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const nextStep = () => {
    if (step < 2) setStep(step + 1);
  };

  const prevStep = () => {
    if (step > 1) setStep(step - 1);
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    setTimeout(() => {
      setIsLoading(false);
      navigate("/dashboard");
    }, 2000);
  };

  const isStep1Valid = formData.firstName && formData.lastName && formData.email && formData.phone;
  const isStep2Valid = formData.password && formData.confirmPassword && formData.password === formData.confirmPassword && formData.agreeToTerms;

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />

      <main className="container mx-auto px-4 py-8">
        <div className="max-w-md mx-auto">
          <div className="mb-6">
            <Link to="/" className="inline-flex items-center text-sm text-brand-charcoal-light hover:text-brand-blue transition-colors">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Home
            </Link>
          </div>

          {/* Progress Steps */}
          <div className="flex justify-center mb-8">
            <div className="flex items-center space-x-4">
              {[1, 2].map((i) => (
                <div key={i} className="flex items-center">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 font-bold text-sm ${
                    step >= i ? 'bg-brand-blue text-white border-brand-blue' : 'bg-gray-100 text-brand-charcoal-light border-gray-200'
                  }`}>
                    {step > i ? <CheckCircle className="h-5 w-5" /> : i}
                  </div>
                  {i < 2 && (
                    <div className={`w-12 h-1 mx-4 rounded-full ${step > i ? 'bg-brand-blue' : 'bg-gray-200'}`}></div>
                  )}
                </div>
              ))}
            </div>
          </div>

          <Card className="rounded-2xl shadow-lg border border-gray-200">
            <CardHeader className="text-center p-6">
              <div className="w-12 h-12 bg-brand-blue rounded-xl flex items-center justify-center mx-auto mb-4">
                <User className="h-6 w-6 text-white" />
              </div>
              <CardTitle className="text-2xl font-bold text-brand-charcoal-dark mb-2">
                {step === 1 ? "Create Account" : "Set Password"}
              </CardTitle>
              <CardDescription className="text-brand-charcoal-light">
                {step === 1 ? "Enter your information" : "Secure your account"}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6 p-6">
              <form onSubmit={handleSignUp} className="space-y-4">
                
                {step === 1 && (
                  <>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-3">
                        <Label htmlFor="firstName" className="text-base font-semibold text-brand-charcoal-dark">First Name</Label>
                        <Input
                          id="firstName"
                          type="text"
                          placeholder="First name"
                          value={formData.firstName}
                          onChange={(e) => handleInputChange('firstName', e.target.value)}
                          className="h-12 border border-gray-300 focus:border-brand-blue rounded-lg"
                          required
                        />
                      </div>
                      <div className="space-y-3">
                        <Label htmlFor="lastName" className="text-base font-semibold text-brand-charcoal-dark">Last Name</Label>
                        <Input
                          id="lastName"
                          type="text"
                          placeholder="Last name"
                          value={formData.lastName}
                          onChange={(e) => handleInputChange('lastName', e.target.value)}
                          className="h-12 border border-gray-300 focus:border-brand-blue rounded-lg"
                          required
                        />
                      </div>
                    </div>

                    <div className="space-y-3">
                      <Label htmlFor="email" className="text-base font-semibold text-brand-charcoal-dark">Email Address</Label>
                      <div className="relative">
                        <Mail className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-brand-charcoal-light" />
                        <Input
                          id="email"
                          type="email"
                          placeholder="Enter your email address"
                          value={formData.email}
                          onChange={(e) => handleInputChange('email', e.target.value)}
                          className="pl-12 h-12 border border-gray-300 focus:border-brand-blue rounded-lg"
                          required
                        />
                      </div>
                    </div>

                    <div className="space-y-3">
                      <Label htmlFor="phone" className="text-base font-semibold text-brand-charcoal-dark">Phone Number</Label>
                      <div className="relative">
                        <Phone className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-brand-charcoal-light" />
                        <Input
                          id="phone"
                          type="tel"
                          placeholder="+234 801 234 5678"
                          value={formData.phone}
                          onChange={(e) => handleInputChange('phone', e.target.value)}
                          className="pl-12 h-12 border border-gray-300 focus:border-brand-blue rounded-lg"
                          required
                        />
                      </div>
                    </div>

                    <Button 
                      type="button" 
                      onClick={nextStep}
                      className="w-full h-12 bg-brand-blue hover:bg-brand-blue-dark text-white font-semibold rounded-xl transition-all duration-300"
                      disabled={!isStep1Valid}
                    >
                      Continue
                    </Button>
                  </>
                )}

                {step === 2 && (
                  <>
                    <div className="space-y-3">
                      <Label htmlFor="password" className="text-base font-semibold text-brand-charcoal-dark">Password</Label>
                      <div className="relative">
                        <Lock className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-brand-charcoal-light" />
                        <Input
                          id="password"
                          type={showPassword ? "text" : "password"}
                          placeholder="Create a strong password"
                          value={formData.password}
                          onChange={(e) => handleInputChange('password', e.target.value)}
                          className="pl-12 pr-12 h-12 border border-gray-300 focus:border-brand-blue rounded-lg"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-4 top-1/2 transform -translate-y-1/2 text-brand-charcoal-light hover:text-brand-blue transition-colors"
                        >
                          {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                        </button>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <Label htmlFor="confirmPassword" className="text-base font-semibold text-brand-charcoal-dark">Confirm Password</Label>
                      <div className="relative">
                        <Lock className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-brand-charcoal-light" />
                        <Input
                          id="confirmPassword"
                          type={showConfirmPassword ? "text" : "password"}
                          placeholder="Confirm your password"
                          value={formData.confirmPassword}
                          onChange={(e) => handleInputChange('confirmPassword', e.target.value)}
                          className="pl-12 pr-12 h-12 border border-gray-300 focus:border-brand-blue rounded-lg"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                          className="absolute right-4 top-1/2 transform -translate-y-1/2 text-brand-charcoal-light hover:text-brand-blue transition-colors"
                        >
                          {showConfirmPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                        </button>
                      </div>
                    </div>

                    <div className="flex items-start space-x-3">
                      <input
                        type="checkbox"
                        id="agreeToTerms"
                        checked={formData.agreeToTerms}
                        onChange={(e) => handleInputChange('agreeToTerms', e.target.checked)}
                        className="mt-1 rounded border border-gray-300 focus:border-brand-blue h-4 w-4"
                      />
                      <div>
                        <Label htmlFor="agreeToTerms" className="text-sm text-brand-charcoal-dark">
                          I agree to the <Link to="/terms" className="text-brand-blue hover:underline">Terms of Service</Link> and <Link to="/privacy" className="text-brand-blue hover:underline">Privacy Policy</Link>
                        </Label>
                      </div>
                    </div>

                    <div className="flex space-x-4">
                      <Button 
                        type="button" 
                        onClick={prevStep}
                        variant="outline"
                        className="flex-1 h-12 border border-gray-300 hover:border-brand-blue text-brand-charcoal-dark font-medium rounded-xl transition-all duration-300"
                      >
                        Back
                      </Button>
                      <Button 
                        type="submit"
                        className="flex-1 h-12 bg-brand-green hover:bg-brand-green-dark text-white font-semibold rounded-xl transition-all duration-300"
                        disabled={!isStep2Valid || isLoading}
                      >
                        {isLoading ? "Creating account..." : "Create Account"}
                      </Button>
                    </div>
                  </>
                )}
              </form>

              <div className="text-center">
                <span className="text-brand-charcoal-light text-base">Already have an account? </span>
                <Link to="/signin" className="text-brand-blue hover:text-brand-blue/80 font-semibold text-base transition-colors">
                  Sign in here
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default SignUp;
