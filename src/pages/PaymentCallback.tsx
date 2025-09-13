import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/Button';
import { CheckCircle, XCircle, Clock, AlertCircle, ArrowRight } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';

const PaymentCallback = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [paymentStatus, setPaymentStatus] = useState<'success' | 'failed' | 'pending' | 'unknown'>('unknown');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Simulate processing payment callback
    const processCallback = async () => {
      try {
        // Get payment parameters from URL
        const status = searchParams.get('status');
        const transactionId = searchParams.get('transaction_id');
        const amount = searchParams.get('amount');
        const currency = searchParams.get('currency');

        // Simulate API call to verify payment
        await new Promise(resolve => setTimeout(resolve, 2000));

        if (status === 'success') {
          setPaymentStatus('success');
          toast.success('Payment completed successfully!');
        } else if (status === 'failed') {
          setPaymentStatus('failed');
          toast.error('Payment failed. Please try again.');
        } else if (status === 'pending') {
          setPaymentStatus('pending');
          toast.info('Payment is being processed...');
        } else {
          setPaymentStatus('unknown');
          toast.error('Invalid payment status.');
        }
      } catch (error) {
        setPaymentStatus('failed');
        toast.error('Error processing payment callback.');
      } finally {
        setLoading(false);
      }
    };

    processCallback();
  }, [searchParams]);

  const getStatusIcon = () => {
    switch (paymentStatus) {
      case 'success':
        return <CheckCircle className="h-16 w-16 text-green-500" />;
      case 'failed':
        return <XCircle className="h-16 w-16 text-red-500" />;
      case 'pending':
        return <Clock className="h-16 w-16 text-yellow-500" />;
      default:
        return <AlertCircle className="h-16 w-16 text-gray-500" />;
    }
  };

  const getStatusTitle = () => {
    switch (paymentStatus) {
      case 'success':
        return 'Payment Successful!';
      case 'failed':
        return 'Payment Failed';
      case 'pending':
        return 'Payment Pending';
      default:
        return 'Processing Payment...';
    }
  };

  const getStatusMessage = () => {
    switch (paymentStatus) {
      case 'success':
        return 'Your payment has been processed successfully. You will receive a confirmation email shortly.';
      case 'failed':
        return 'Your payment could not be processed. Please check your payment details and try again.';
      case 'pending':
        return 'Your payment is being processed. This may take a few minutes. You will be notified once it\'s complete.';
      default:
        return 'We are processing your payment. Please wait...';
    }
  };

  const getStatusColor = () => {
    switch (paymentStatus) {
      case 'success':
        return 'text-green-600';
      case 'failed':
        return 'text-red-600';
      case 'pending':
        return 'text-yellow-600';
      default:
        return 'text-gray-600';
    }
  };

  const handleContinue = () => {
    if (paymentStatus === 'success') {
      navigate('/dashboard');
    } else {
      navigate('/send-money');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardContent className="p-8 text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">Processing Payment...</h2>
            <p className="text-gray-600">Please wait while we verify your payment.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <Card className="w-full max-w-md">
        <CardContent className="p-8 text-center">
          <div className="mb-6">
            {getStatusIcon()}
          </div>
          
          <h1 className={`text-2xl font-bold mb-4 ${getStatusColor()}`}>
            {getStatusTitle()}
          </h1>
          
          <p className="text-gray-600 mb-6">
            {getStatusMessage()}
          </p>

          {/* Payment Details */}
          <div className="bg-gray-50 rounded-lg p-4 mb-6 text-left">
            <h3 className="font-semibold text-gray-900 mb-2">Payment Details</h3>
            <div className="space-y-1 text-sm text-gray-600">
              <div className="flex justify-between">
                <span>Transaction ID:</span>
                <span className="font-mono">{searchParams.get('transaction_id') || 'N/A'}</span>
              </div>
              <div className="flex justify-between">
                <span>Amount:</span>
                <span>{searchParams.get('amount') || 'N/A'} {searchParams.get('currency') || 'USD'}</span>
              </div>
              <div className="flex justify-between">
                <span>Status:</span>
                <span className="capitalize">{paymentStatus}</span>
              </div>
              <div className="flex justify-between">
                <span>Date:</span>
                <span>{new Date().toLocaleDateString()}</span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="space-y-3">
            <Button
              onClick={handleContinue}
              className="w-full flex items-center justify-center gap-2"
            >
              {paymentStatus === 'success' ? 'Go to Dashboard' : 'Try Again'}
              <ArrowRight className="h-4 w-4" />
            </Button>
            
            {paymentStatus === 'success' && (
              <Button
                variant="outline"
                onClick={() => navigate('/transactions')}
                className="w-full"
              >
                View Transaction History
              </Button>
            )}
          </div>

          {/* Support */}
          <div className="mt-6 pt-6 border-t">
            <p className="text-sm text-gray-500">
              Need help? Contact our{' '}
              <button
                onClick={() => navigate('/help-center')}
                className="text-blue-600 hover:underline"
              >
                support team
              </button>
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default PaymentCallback;





