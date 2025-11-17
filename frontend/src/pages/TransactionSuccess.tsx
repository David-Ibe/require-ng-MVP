import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/badge";
import { 
  CheckCircle, 
  Copy, 
  Clock, 
  ArrowRight,
  Wallet,
  RefreshCw,
  AlertCircle,
  ExternalLink,
  QrCode
} from "lucide-react";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { useScrollToTop } from "@/hooks";
import { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import api from "@/services/api";
import { toast } from "sonner";
import { getCurrencySymbol } from "@/data/currencies";

const TransactionSuccess = () => {
  useScrollToTop();
  const location = useLocation();
  const navigate = useNavigate();
  
  const [copied, setCopied] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState("");
  const [transactionStatus, setTransactionStatus] = useState("awaiting_deposit");

  // Get transaction data from navigation state
  const transactionData = location.state as any;
  const transactionType = transactionData?.transactionType || 'crypto';

  // Helpers for fiat formatting
  const normalizeAmount = (value: any): number => {
    if (value === null || value === undefined) return 0;
    const str = String(value).replace(/,/g, '');
    const n = parseFloat(str);
    return Number.isFinite(n) ? n : 0;
  };
  const formatNumber = (value: number, fractionDigits: number = 2) => {
    const numeric = typeof value === 'number' ? value : parseFloat(String(value)) || 0;
    if (!Number.isFinite(numeric)) return (0).toFixed(fractionDigits);
    return numeric.toLocaleString(undefined, { minimumFractionDigits: fractionDigits, maximumFractionDigits: fractionDigits });
  };

  useEffect(() => {
    if (!transactionData) {
      navigate('/sell-crypto');
      return;
    }
  }, [transactionData, navigate]);

  // Calculate time remaining
  useEffect(() => {
    if (!transactionData?.expiresAt) return;

    const calculateTimeRemaining = () => {
      const now = new Date().getTime();
      const expiry = new Date(transactionData.expiresAt).getTime();
      const difference = expiry - now;

      if (difference > 0) {
        const hours = Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((difference % (1000 * 60)) / 1000);
        
        setTimeRemaining(`${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`);
      } else {
        setTimeRemaining("Expired");
      }
    };

    calculateTimeRemaining();
    const interval = setInterval(calculateTimeRemaining, 1000);

    return () => clearInterval(interval);
  }, [transactionData?.expiresAt]);

  // Poll transaction status (crypto only, fiat has no async status here)
  useEffect(() => {
    if (transactionType !== 'crypto' || !transactionData?.transactionId) return;

    const pollStatus = async () => {
      try {
        const response = await api.get(`/wallets/transaction/${transactionData.transactionId}`);
        const data = response.data;
        if (data.success) {
          setTransactionStatus(data.data.status);
          if (data.data.status === 'completed') {
            toast.success('Payment completed! Check your bank account.');
          } else if (data.data.status === 'failed') {
            toast.error('Transaction failed. Please contact support.');
          }
        }
      } catch (error) {
        console.error('Status poll error:', error);
      }
    };

    const interval = setInterval(pollStatus, 10000);
    pollStatus();
    return () => clearInterval(interval);
  }, [transactionType, transactionData?.transactionId]);

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    toast.success('Address copied to clipboard!');
    setTimeout(() => setCopied(false), 2000);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'awaiting_deposit': return 'bg-yellow-100 text-yellow-800';
      case 'crypto_received': return 'bg-blue-100 text-blue-800';
      case 'processing': return 'bg-blue-100 text-blue-800';
      case 'completed': return 'bg-green-100 text-green-800';
      case 'failed': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'awaiting_deposit': return 'Awaiting Crypto Deposit';
      case 'crypto_received': return 'Crypto Received';
      case 'processing': return 'Processing Payment';
      case 'completed': return 'Payment Completed';
      case 'failed': return 'Transaction Failed';
      default: return 'Unknown Status';
    }
  };

  if (!transactionData) {
    return (
      <div className="min-h-screen bg-white">
        <Header />
        <div className="container mx-auto px-4 py-16 text-center">
          <AlertCircle className="h-16 w-16 text-red-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold mb-4">Transaction Not Found</h1>
          <p className="text-gray-600 mb-8">Please initiate a new transaction.</p>
          <Link to={transactionType === 'fiat' ? "/send-money" : "/sell-crypto"}>
            <Button>Start New Transaction</Button>
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      <Header />
      
      {/* Success Hero */}
      <div className="bg-green-50 py-16">
        <div className="container mx-auto px-4 text-center">
          <div className="w-20 h-20 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-4xl font-bold text-green-800 mb-4">
            {transactionType === 'fiat' ? 'Transfer Submitted!' : 'Transaction Initiated Successfully!'}
          </h1>
          <p className="text-xl text-green-700 max-w-2xl mx-auto">
            {transactionType === 'fiat'
              ? 'Your cross-border transfer has been submitted successfully.'
              : 'Your crypto sale has been set up. Follow the instructions below to complete the transaction.'}
          </p>
        </div>
      </div>

      <main className="container mx-auto px-4 py-16 -mt-8 relative z-10">
        <div className="max-w-4xl mx-auto">
          {/* Status/Details Card */}
          {transactionType === 'fiat' ? (
            <Card className="mb-8 shadow-lg border-0">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-3">
                    <Wallet className="h-6 w-6" />
                    Transfer Summary
                  </CardTitle>
                  <Badge className="bg-green-100 text-green-800">Submitted</Badge>
                </div>
                <CardDescription>
                  Reference: {transactionData.transactionId}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between">
                    <span>You send:</span>
                    <span className="font-semibold">
                      {getCurrencySymbol(transactionData.sendCurrency)}{formatNumber(normalizeAmount(transactionData.amount), 2)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Transfer fee:</span>
                    <span className="font-semibold">
                      {getCurrencySymbol(transactionData.sendCurrency)}{formatNumber(normalizeAmount(transactionData.transferFee), 2)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Recipient receives:</span>
                    <span className="font-semibold text-green-600">
                      {getCurrencySymbol(transactionData.receiveCurrency)}{formatNumber(normalizeAmount(transactionData.recipientAmount), 2)}
                    </span>
                  </div>
                  {transactionData.recipientName && (
                    <div className="flex justify-between">
                      <span>Recipient:</span>
                      <span className="font-semibold">{transactionData.recipientName}</span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card className="mb-8 shadow-lg border-0">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-3">
                    <Wallet className="h-6 w-6" />
                    Transaction Status
                  </CardTitle>
                  <Badge className={getStatusColor(transactionStatus)}>
                    {getStatusText(transactionStatus)}
                  </Badge>
                </div>
                <CardDescription>
                  Transaction ID: {transactionData.transactionId}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <h4 className="font-semibold mb-2">Transaction Details</h4>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span>Amount:</span>
                        <span className="font-medium">{transactionData.amount} {transactionData.currency}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Network:</span>
                        <span className="font-medium">{transactionData.network}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Expected Payout:</span>
                        <span className="font-medium text-green-600">
                          ₦{transactionData.expectedPayout?.toLocaleString('en-NG')}
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  <div>
                    <h4 className="font-semibold mb-2">Time Remaining</h4>
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-orange-500" />
                      <span className={`font-mono text-lg ${timeRemaining === 'Expired' ? 'text-red-500' : 'text-orange-600'}`}>
                        {timeRemaining}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      Transaction expires at {new Date(transactionData.expiresAt).toLocaleString()}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Instructions Card (crypto only) */}
          {transactionType !== 'fiat' && (
          <Card className="mb-8 shadow-lg border-0">
            <CardHeader>
              <CardTitle className="text-xl">Send Your Cryptocurrency</CardTitle>
              <CardDescription>
                Follow these instructions carefully to complete your transaction
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Deposit Address */}
              <div className="bg-blue-50 rounded-lg p-6">
                <h4 className="font-semibold mb-3 flex items-center gap-2">
                  <Wallet className="h-5 w-5" />
                  Deposit Address ({transactionData.network})
                </h4>
                <div className="bg-white rounded-lg p-4 border-2 border-dashed border-blue-200">
                  <div className="flex items-center justify-between">
                    <code className="text-sm font-mono break-all text-blue-900">
                      {transactionData.depositAddress}
                    </code>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => copyToClipboard(transactionData.depositAddress)}
                      className="ml-2 flex-shrink-0"
                    >
                      {copied ? <CheckCircle className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    </Button>
                  </div>
                </div>
                <div className="mt-3 flex gap-3">
                  <Button variant="outline" size="sm">
                    <QrCode className="h-4 w-4 mr-2" />
                    Show QR Code
                  </Button>
                  <Button variant="outline" size="sm">
                    <ExternalLink className="h-4 w-4 mr-2" />
                    View on Explorer
                  </Button>
                </div>
              </div>

              {/* Important Instructions */}
              <div className="bg-yellow-50 rounded-lg p-6">
                <h4 className="font-semibold mb-3 flex items-center gap-2 text-yellow-800">
                  <AlertCircle className="h-5 w-5" />
                  Important Instructions
                </h4>
                <ul className="space-y-2 text-sm text-yellow-800">
                  <li className="flex items-start gap-2">
                    <span className="w-2 h-2 rounded-full bg-yellow-600 mt-2 flex-shrink-0"></span>
                    Send exactly <strong>{transactionData.amount} {transactionData.currency}</strong> to the address above
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="w-2 h-2 rounded-full bg-yellow-600 mt-2 flex-shrink-0"></span>
                    Use the <strong>{transactionData.network}</strong> network only
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="w-2 h-2 rounded-full bg-yellow-600 mt-2 flex-shrink-0"></span>
                    Do not send from exchange wallets (use personal wallet)
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="w-2 h-2 rounded-full bg-yellow-600 mt-2 flex-shrink-0"></span>
                    Transaction will be processed automatically after confirmation
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="w-2 h-2 rounded-full bg-yellow-600 mt-2 flex-shrink-0"></span>
                    Payment will be sent to your verified bank account
                  </li>
                </ul>
              </div>

              {/* Process Steps */}
              <div>
                <h4 className="font-semibold mb-4">What Happens Next?</h4>
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-blue-500 text-white flex items-center justify-center text-sm font-bold">
                      1
                    </div>
                    <span className="text-sm">You send crypto to the address above</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-blue-500 text-white flex items-center justify-center text-sm font-bold">
                      2
                    </div>
                    <span className="text-sm">We detect your transaction on the blockchain</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-blue-500 text-white flex items-center justify-center text-sm font-bold">
                      3
                    </div>
                    <span className="text-sm">Your crypto is sold at market rate</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-green-500 text-white flex items-center justify-center text-sm font-bold">
                      4
                    </div>
                    <span className="text-sm">Naira is instantly sent to your bank account</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
          )}

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            {transactionType === 'fiat' && (
              <Link to="/send-money">
                <Button className="flex items-center gap-2">
                  Start another transfer
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            )}
            <Button 
              onClick={() => window.location.reload()}
              variant="outline"
              className="flex items-center gap-2"
            >
              <RefreshCw className="h-4 w-4" />
              Refresh Status
            </Button>
            
            <Link to="/transactions">
              <Button className="flex items-center gap-2">
                View Transaction History
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>

          {/* Support */}
          <div className="mt-12 text-center">
            <Card className="shadow-lg border-0 bg-gradient-to-r from-blue-500 to-green-500">
              <CardContent className="pt-6">
                <h3 className="text-xl font-bold text-white mb-4">
                  Need Help?
                </h3>
                <p className="text-white/90 mb-6">
                  Our support team is available 24/7 to assist you with your transaction.
                </p>
                <div className="flex flex-col sm:flex-row gap-4 justify-center">
                  <Link to="/help">
                    <Button variant="secondary">
                      Contact Support
                    </Button>
                  </Link>
                  <Link to="/faq">
                    <Button variant="outline" className="border-white text-white hover:bg-white/10">
                      View FAQ
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default TransactionSuccess;