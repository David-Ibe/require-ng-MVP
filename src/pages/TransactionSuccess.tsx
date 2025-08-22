import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle, Download, Copy, Check, ArrowRight, Share, Receipt, DollarSign } from "lucide-react";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { useScrollToTop } from "@/hooks";

const TransactionSuccess = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);
  
  useScrollToTop();

  // Get transaction details from navigation state
  const {
    transactionId,
    amount,
    sendCurrency,
    receiveCurrency,
    recipientAmount,
    recipientName,
    transferFee
  } = location.state || {};

  // If no transaction data, redirect to home
  if (!transactionId) {
    navigate('/');
    return null;
  }

  const currencies = [
    { code: "NGN", name: "Nigerian Naira", symbol: "₦" },
    { code: "USD", name: "US Dollar", symbol: "$" },
    { code: "EUR", name: "Euro", symbol: "€" },
    { code: "GBP", name: "British Pound", symbol: "£" },
    { code: "CAD", name: "Canadian Dollar", symbol: "C$" },
    { code: "AUD", name: "Australian Dollar", symbol: "A$" },
  ];

  const getCurrencySymbol = (code: string) => {
    return currencies.find(c => c.code === code)?.symbol || code;
  };

  const copyTransactionId = () => {
    navigator.clipboard.writeText(transactionId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const downloadReceipt = () => {
    // Generate and download PDF receipt
    generatePDFReceipt();
  };

  const generatePDFReceipt = () => {
    // Create a comprehensive HTML receipt for PDF conversion
    const receiptHTML = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>Require.ng Transaction Receipt</title>
        <style>
          body {
            font-family: 'Inter', Arial, sans-serif;
            line-height: 1.6;
            margin: 0;
            padding: 20px;
            color: #333;
            background: white;
          }
          .receipt {
            max-width: 600px;
            margin: 0 auto;
            border: 2px solid #e5e7eb;
            border-radius: 12px;
            overflow: hidden;
          }
          .header {
            background: linear-gradient(135deg, #1e3a8a, #47b7d6);
            color: white;
            padding: 30px;
            text-align: center;
          }
          .logo {
            width: 60px;
            height: 60px;
            background: linear-gradient(135deg, #1e3a8a, #47b7d6, #ea580c);
            border-radius: 12px;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            font-size: 32px;
            font-weight: 900;
            margin-bottom: 15px;
          }
          .company-name {
            font-size: 32px;
            font-weight: 900;
            margin: 10px 0 5px 0;
          }
          .tagline {
            font-size: 16px;
            opacity: 0.9;
            margin: 0;
          }
          .content {
            padding: 40px;
          }
          .receipt-title {
            text-align: center;
            color: #1e3a8a;
            font-size: 24px;
            font-weight: bold;
            margin-bottom: 30px;
            border-bottom: 2px solid #e5e7eb;
            padding-bottom: 15px;
          }
          .transaction-id {
            background: #f8fafc;
            padding: 20px;
            border-radius: 8px;
            text-align: center;
            margin-bottom: 30px;
            border-left: 4px solid #1e3a8a;
          }
          .transaction-id strong {
            font-size: 18px;
            color: #1e3a8a;
            font-family: monospace;
          }
          .details-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 30px;
            margin-bottom: 30px;
          }
          .detail-section {
            background: #f8fafc;
            padding: 20px;
            border-radius: 8px;
          }
          .detail-section h3 {
            color: #1e3a8a;
            margin: 0 0 15px 0;
            font-size: 18px;
            border-bottom: 2px solid #e5e7eb;
            padding-bottom: 8px;
          }
          .detail-row {
            display: flex;
            justify-content: space-between;
            margin-bottom: 10px;
            padding: 5px 0;
          }
          .detail-row:last-child {
            margin-bottom: 0;
          }
          .detail-row.total {
            border-top: 2px solid #e5e7eb;
            padding-top: 10px;
            font-weight: bold;
            font-size: 16px;
          }
          .amount-highlight {
            color: #ea580c;
            font-weight: bold;
            font-size: 18px;
          }
          .timeline {
            background: #f0fdf4;
            padding: 20px;
            border-radius: 8px;
            margin-bottom: 30px;
            border-left: 4px solid #22c55e;
          }
          .timeline h3 {
            color: #22c55e;
            margin: 0 0 15px 0;
          }
          .timeline-item {
            margin-bottom: 8px;
            font-size: 14px;
          }
          .timeline-item::before {
            content: "✓ ";
            color: #22c55e;
            font-weight: bold;
          }
          .footer {
            background: #f8fafc;
            padding: 30px;
            text-align: center;
            border-top: 2px solid #e5e7eb;
          }
          .support-info {
            margin-bottom: 20px;
          }
          .support-info h4 {
            color: #1e3a8a;
            margin: 0 0 10px 0;
          }
          .official-notice {
            font-size: 12px;
            color: #6b7280;
            border-top: 1px solid #e5e7eb;
            padding-top: 15px;
            margin-top: 15px;
          }
          @media print {
            body { margin: 0; padding: 0; }
            .receipt { border: none; }
          }
        </style>
      </head>
      <body>
        <div class="receipt">
          <div class="header">
            <div class="logo">R</div>
            <h1 class="company-name">Require.ng</h1>
            <p class="tagline">Your Bridge to Global Finance</p>
          </div>
          
          <div class="content">
            <h2 class="receipt-title">Transaction Receipt</h2>
            
            <div class="transaction-id">
              <p style="margin: 0; color: #6b7280;">Transaction ID</p>
              <strong>${transactionId}</strong><br>
              <small style="color: #6b7280;">Receipt Date: ${new Date().toLocaleDateString()} at ${new Date().toLocaleTimeString()}</small>
            </div>
            
            <div class="details-grid">
              <div class="detail-section">
                <h3>You Sent</h3>
                <div class="detail-row">
                  <span>Amount:</span>
                  <strong>${getCurrencySymbol(sendCurrency)}${parseFloat(amount).toLocaleString()}</strong>
                </div>
                <div class="detail-row">
                  <span>Transfer Fee:</span>
                  <span>${getCurrencySymbol(sendCurrency)}${transferFee.toFixed(2)}</span>
                </div>
                <div class="detail-row total">
                  <span>Total Cost:</span>
                  <strong>${getCurrencySymbol(sendCurrency)}${(parseFloat(amount) + transferFee).toFixed(2)}</strong>
                </div>
              </div>
              
              <div class="detail-section">
                <h3>Recipient Receives</h3>
                <div class="detail-row">
                  <span>Recipient:</span>
                  <strong>${recipientName}</strong>
                </div>
                <div class="detail-row">
                  <span>Amount:</span>
                  <span class="amount-highlight">${getCurrencySymbol(receiveCurrency)} ${recipientAmount.toFixed(2)}</span>
                </div>
                <div class="detail-row">
                  <span>Delivery:</span>
                  <span style="color: #22c55e; font-weight: bold;">Same day</span>
                </div>
              </div>
            </div>
            
            <div class="timeline">
              <h3>Transfer Timeline</h3>
              <div class="timeline-item">Transfer initiated - ${new Date().toLocaleTimeString()}</div>
              <div class="timeline-item">Payment processed - ${new Date().toLocaleTimeString()}</div>
              <div class="timeline-item">Funds sent to recipient bank - ${new Date().toLocaleTimeString()}</div>
              <div class="timeline-item" style="color: #ea580c;">Expected delivery - Within 24 hours</div>
            </div>
          </div>
          
          <div class="footer">
            <div class="support-info">
              <h4>Need Help?</h4>
              <p>Email: support@require.ng<br>
              Phone: +234 (0) 800-REQUIRE<br>
              Reference: ${transactionId}</p>
            </div>
            
            <div class="official-notice">
              This is an official receipt from Require.ng<br>
              Lagos, Nigeria<br>
              Your trusted bridge to global finance
            </div>
          </div>
        </div>
      </body>
      </html>
    `;

    // Create and download the receipt as HTML file
    // In production, you would use jsPDF, Puppeteer, or a PDF service
    const blob = new Blob([receiptHTML], { type: 'text/html' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Require-ng-Receipt-${transactionId}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);

    // Show success message
    setTimeout(() => {
      alert('Receipt downloaded! Open the HTML file and print/save as PDF for a professional receipt.');
    }, 100);
  };

  const shareTransaction = () => {
    // In a real app, this would open share dialog
    const shareText = `Transfer successful! Transaction ID: ${transactionId}. Sent ${getCurrencySymbol(sendCurrency)}${amount} to ${recipientName}.`;
    
    if (navigator.share) {
      navigator.share({
        title: 'Money Transfer Successful',
        text: shareText,
        url: window.location.href
      });
    } else {
      navigator.clipboard.writeText(shareText);
      alert('Transaction details copied to clipboard!');
    }
  };

  return (
    <div className="min-h-screen bg-bridge-light/30">
      <Header />
      <main className="pt-20">
        <section className="py-16">
          <div className="container mx-auto px-4 max-w-4xl">
            
            {/* Success Header */}
            <div className="text-center mb-12 fade-in-up">
              <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <CheckCircle className="h-12 w-12 text-green-600" />
              </div>
              <h1 className="text-4xl lg:text-5xl font-heading font-bold text-brand-blue mb-4">
                Transfer Successful!
              </h1>
              <p className="text-xl text-gray-600 max-w-3xl mx-auto">
                Your money has been successfully sent to {recipientName}
              </p>
            </div>

            {/* Transaction Details Card */}
            <Card className="shadow-2xl border-0 mb-8">
              <CardHeader className="bg-gradient-to-r from-green-50 to-bridge-light border-b">
                {/* Company Logo and Branding */}
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-3">
                    <div className="w-12 h-12 bg-gradient-to-br from-brand-blue via-brand-green to-brand-orange rounded-xl flex items-center justify-center shadow-lg">
                      <span className="text-white font-black text-xl font-heading">R</span>
                    </div>
                    <div>
                      <h2 className="text-2xl font-black font-heading text-brand-blue">Require.ng</h2>
                      <p className="text-sm text-gray-600">Your Bridge to Global Finance</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-gray-600">Receipt Date</p>
                    <p className="font-semibold">{new Date().toLocaleDateString()}</p>
                  </div>
                </div>
                
                <CardTitle className="flex items-center space-x-3 text-2xl font-heading text-brand-blue">
                  <Receipt className="h-6 w-6" />
                  <span>Transaction Receipt</span>
                </CardTitle>
                <CardDescription className="text-lg">
                  Keep this information for your records
                </CardDescription>
              </CardHeader>
              <CardContent className="p-8">
                
                {/* Transaction ID */}
                <div className="mb-8 p-4 bg-gray-50 rounded-lg">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600 mb-1">Transaction ID</p>
                      <p className="text-xl font-bold text-brand-blue font-mono">{transactionId}</p>
                    </div>
                    <Button
                      onClick={copyTransactionId}
                      variant="ghost"
                      size="sm"
                      className="flex items-center space-x-2"
                    >
                      {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                      <span>{copied ? 'Copied!' : 'Copy'}</span>
                    </Button>
                  </div>
                </div>

                {/* Transfer Details */}
                <div className="grid md:grid-cols-2 gap-8 mb-8">
                  
                  {/* Sender Info */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold text-brand-blue border-b border-gray-200 pb-2">
                      You Sent
                    </h3>
                    <div className="space-y-3">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Amount:</span>
                        <span className="font-bold text-xl text-brand-blue">
                          {getCurrencySymbol(sendCurrency)}{parseFloat(amount).toLocaleString()}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Transfer fee:</span>
                        <span className="font-semibold text-gray-700">
                          {getCurrencySymbol(sendCurrency)}{transferFee.toFixed(2)}
                        </span>
                      </div>
                      <div className="flex justify-between pt-2 border-t border-gray-200">
                        <span className="text-gray-600">Total cost:</span>
                        <span className="font-bold text-lg text-brand-blue">
                          {getCurrencySymbol(sendCurrency)}{(parseFloat(amount) + transferFee).toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Recipient Info */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold text-brand-blue border-b border-gray-200 pb-2">
                      Recipient Receives
                    </h3>
                    <div className="space-y-3">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Recipient:</span>
                        <span className="font-semibold">{recipientName}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Amount:</span>
                        <span className="font-bold text-2xl text-brand-orange">
                          {getCurrencySymbol(receiveCurrency)} {recipientAmount.toFixed(2)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Delivery:</span>
                        <span className="font-semibold text-green-600">Same day</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Timeline */}
                <div className="mb-8 p-6 bg-bridge-light/50 rounded-lg">
                  <h4 className="font-semibold text-brand-blue mb-4">Transfer Timeline</h4>
                  <div className="space-y-3">
                    <div className="flex items-center space-x-3">
                      <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                      <span className="text-sm">Transfer initiated - {new Date().toLocaleTimeString()}</span>
                    </div>
                    <div className="flex items-center space-x-3">
                      <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                      <span className="text-sm">Payment processed - {new Date().toLocaleTimeString()}</span>
                    </div>
                    <div className="flex items-center space-x-3">
                      <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                      <span className="text-sm">Funds sent to recipient bank - {new Date().toLocaleTimeString()}</span>
                    </div>
                    <div className="flex items-center space-x-3">
                      <div className="w-3 h-3 bg-yellow-500 rounded-full animate-pulse"></div>
                      <span className="text-sm">Expected delivery - Within 24 hours</span>
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="grid md:grid-cols-3 gap-4">
                  <Button 
                    onClick={downloadReceipt}
                    variant="secondary"
                    className="flex items-center space-x-2 h-12"
                  >
                    <Download className="h-4 w-4" />
                    <span>Download Receipt</span>
                  </Button>
                  
                  <Button 
                    onClick={shareTransaction}
                    variant="secondary"
                    className="flex items-center space-x-2 h-12"
                  >
                    <Share className="h-4 w-4" />
                    <span>Share</span>
                  </Button>
                  
                  <Button 
                    onClick={() => navigate('/send-money')}
                    className="bg-brand-orange hover:bg-brand-orange/90 text-white flex items-center space-x-2 h-12"
                  >
                    <DollarSign className="h-4 w-4" />
                    <span>Send Again</span>
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* What's Next */}
            <Card className="shadow-lg border-0">
              <CardContent className="p-6">
                <h3 className="text-xl font-semibold text-brand-blue mb-4">What happens next?</h3>
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <h4 className="font-semibold">Notification</h4>
                    <p className="text-sm text-gray-600">
                      Both you and the recipient will receive email confirmations with transfer details.
                    </p>
                  </div>
                  <div className="space-y-2">
                    <h4 className="font-semibold">Tracking</h4>
                    <p className="text-sm text-gray-600">
                      You can track your transfer status using the transaction ID above.
                    </p>
                  </div>
                  <div className="space-y-2">
                    <h4 className="font-semibold">Delivery</h4>
                    <p className="text-sm text-gray-600">
                      Funds will be available in the recipient's account within 24 hours.
                    </p>
                  </div>
                  <div className="space-y-2">
                    <h4 className="font-semibold">Support</h4>
                    <p className="text-sm text-gray-600">
                      Need help? Contact our support team 24/7 using the transaction ID.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Navigation */}
            <div className="text-center mt-12 space-y-4">
              <Button 
                onClick={() => navigate('/dashboard')}
                size="lg"
                className="bg-brand-blue hover:bg-brand-blue/90 text-white px-8 py-4"
              >
                Go to Dashboard <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
              <p className="text-gray-600">
                or <button onClick={() => navigate('/')} className="text-brand-blue hover:underline">return to homepage</button>
              </p>
            </div>

          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default TransactionSuccess;
