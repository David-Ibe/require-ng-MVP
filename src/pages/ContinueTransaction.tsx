import { useState, useEffect } from "react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useNavigate, useLocation } from "react-router-dom";
import { ArrowLeft, CheckCircle, Send, Coins, Shield, Clock, CreditCard, ArrowRight, RefreshCw } from "lucide-react";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { useScrollToTop } from "@/hooks";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

const ContinueTransaction = () => {
  const [step, setStep] = useState(1);
  const [processing, setProcessing] = useState(false);
  const [transactionId, setTransactionId] = useState("");
  
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  
  // Get transaction data from location state
  const transactionData = location.state?.data;
  const service = location.state?.service;
  const fromAuth = location.state?.fromAuth;
  
  useScrollToTop();

  // Redirect if no transaction data
  useEffect(() => {
    if (!transactionData || !service) {
      toast.error("No transaction data found");
      navigate("/");
      return;
    }
  }, [transactionData, service, navigate]);

  // Generate transaction ID
  const generateTransactionId = () => {
    return 'TXN' + Date.now() + Math.random().toString(36).substr(2, 9).toUpperCase();
  };

  // Process the transaction
  const processTransaction = async () => {
    setProcessing(true);
    
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      const txnId = generateTransactionId();
      setTransactionId(txnId);
      
      // Simulate success
      setTimeout(() => {
        navigate('/transaction-success', { 
          state: { 
            transactionId: txnId,
            service,
            data: transactionData,
            user
          }
        });
      }, 1000);
      
    } catch (error) {
      console.error('Transaction failed:', error);
      toast.error('Transaction failed. Please try again.');
    } finally {
      setProcessing(false);
    }
  };

  const getServiceTitle = () => {
    switch (service) {
      case "send-money":
        return "Send Money";
      case "sell-crypto":
        return "Sell Crypto";
      default:
        return "Complete Transaction";
    }
  };

  const getServiceIcon = () => {
    switch (service) {
      case "send-money":
        return <Send className="h-6 w-6 text-white" />;
      case "sell-crypto":
        return <Coins className="h-6 w-6 text-white" />;
      default:
        return <CheckCircle className="h-6 w-6 text-white" />;
    }
  };

  if (!transactionData || !service) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="max-w-2xl mx-auto">
          {/* Back Button */}
          <div className="mb-6">
            <Button
              variant="ghost"
              onClick={() => navigate("/")}
              className="inline-flex items-center text-sm text-brand-charcoal-light hover:text-brand-blue transition-colors"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Home
            </Button>
          </div>

          {/* Welcome Message */}
          {fromAuth && (
            <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg">
              <div className="flex items-center gap-3">
                <CheckCircle className="h-5 w-5 text-green-600" />
                <div>
                  <h3 className="font-medium text-green-800">Welcome back, {user?.firstName}!</h3>
                  <p className="text-sm text-green-600">Your transaction is ready to continue.</p>
                </div>
              </div>
            </div>
          )}

          {/* Main Transaction Card */}
          <Card className="rounded-xl shadow-md border border-gray-100 overflow-hidden">
            <CardHeader className="bg-brand-blue text-white text-center p-5">
              <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center mx-auto mb-3">
                {getServiceIcon()}
              </div>
              <CardTitle className="text-xl font-bold mb-1">{getServiceTitle()}</CardTitle>
              <CardDescription className="text-white/90 text-sm">
                Complete your transaction securely
              </CardDescription>
            </CardHeader>

            <CardContent className="p-5 space-y-4">
              {/* Transaction Summary */}
              <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                <h4 className="font-semibold text-gray-900 mb-3">Transaction Summary</h4>
                
                {service === "send-money" && (
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Amount:</span>
                      <span className="font-medium">
                        {transactionData.sendCurrency} {parseFloat(transactionData.amount || "0").toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Recipient:</span>
                      <span className="font-medium">{transactionData.recipientName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Bank:</span>
                      <span className="font-medium">{transactionData.recipientBank}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Fee:</span>
                      <span className="font-medium">
                        {transactionData.sendCurrency} {transactionData.transferFee?.toFixed(2) || "0"}
                      </span>
                    </div>
                    <div className="flex justify-between pt-2 border-t border-gray-200">
                      <span className="text-gray-600 font-medium">Total:</span>
                      <span className="font-bold text-brand-blue">
                        {transactionData.sendCurrency} {(parseFloat(transactionData.amount || "0") + (transactionData.transferFee || 0)).toFixed(2)}
                      </span>
                    </div>
                  </div>
                )}

                {service === "sell-crypto" && (
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Crypto Amount:</span>
                      <span className="font-medium">
                        {transactionData.cryptoAmount} {transactionData.selectedCrypto}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Network:</span>
                      <span className="font-medium">{transactionData.selectedNetwork}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Bank:</span>
                      <span className="font-medium">{transactionData.bankName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Exchange Rate:</span>
                      <span className="font-medium">₦{transactionData.cryptoExchangeRate?.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between pt-2 border-t border-gray-200">
                      <span className="text-gray-600 font-medium">You'll Receive:</span>
                      <span className="font-bold text-brand-green">
                        ₦{(parseFloat(transactionData.cryptoAmount) * (transactionData.cryptoExchangeRate || 0) - (transactionData.cryptoFee || 0)).toLocaleString()}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Security Features */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="flex items-center gap-2 p-3 bg-green-50 rounded-lg border border-green-200">
                  <Shield className="h-4 w-4 text-green-600" />
                  <div>
                    <p className="text-xs font-medium text-green-800">Secure</p>
                    <p className="text-xs text-green-600">256-bit encryption</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 p-3 bg-blue-50 rounded-lg border border-blue-200">
                  <Clock className="h-4 w-4 text-blue-600" />
                  <div>
                    <p className="text-xs font-medium text-blue-800">Fast</p>
                    <p className="text-xs text-blue-600">2-5 minutes</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 p-3 bg-purple-50 rounded-lg border border-purple-200">
                  <CreditCard className="h-4 w-4 text-purple-600" />
                  <div>
                    <p className="text-xs font-medium text-purple-800">Low Fees</p>
                    <p className="text-xs text-purple-600">Starting at 1.5%</p>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 pt-4">
                <Button
                  variant="outline"
                  onClick={() => navigate("/")}
                  className="flex-1 h-12 border-2 border-gray-300 text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </Button>
                <Button
                  onClick={processTransaction}
                  disabled={processing}
                  className="flex-1 h-12 bg-brand-blue hover:bg-brand-blue/90 text-white font-semibold rounded-lg shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
                >
                  {processing ? (
                    <>
                      <RefreshCw className="animate-spin h-5 w-5 mr-2" />
                      Processing...
                    </>
                  ) : (
                    <>
                      Complete Transaction <ArrowRight className="ml-2 h-5 w-5" />
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
      
      <Footer />
    </div>
  );
};

export default ContinueTransaction;
