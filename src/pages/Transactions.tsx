import { useEffect, useState } from 'react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Activity, ArrowDownRight, ArrowUpRight, Repeat, RefreshCw } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import WalletService from '@/services/walletService';
import { useScrollToTop } from '@/hooks';

const Transactions = () => {
  const { user } = useAuth();
  const [walletService] = useState(new WalletService());
  const [loading, setLoading] = useState(false);
  const [transactions, setTransactions] = useState<any[]>([]);

  useScrollToTop();

  useEffect(() => {
    const init = async () => {
      if (!user?.id) return;
      setLoading(true);
      try {
        const tx = await walletService.getTransactionHistory(user.id, 100);
        setTransactions(tx);
        const unsubscribe = walletService.subscribeToTransactionUpdates(user.id, (updated) => {
          setTransactions(updated);
        });
        return () => unsubscribe();
      } finally {
        setLoading(false);
      }
    };
    init();
  }, [user]);

  const getIcon = (type: string) => {
    switch (type) {
      case 'sent': return <ArrowUpRight className="h-4 w-4 text-red-500" />;
      case 'received': return <ArrowDownRight className="h-4 w-4 text-green-500" />;
      case 'swap': return <Repeat className="h-4 w-4 text-blue-500" />;
      default: return <Activity className="h-4 w-4 text-gray-500" />;
    }
  };

  const formatAmount = (amount: number, currency: string) => {
    if (currency === 'NGN') return `₦${amount.toLocaleString()}`;
    if (currency === 'USD') return `$${amount.toLocaleString()}`;
    if (currency === 'USDT') return `${amount.toLocaleString(undefined, { maximumFractionDigits: 6 })} USDT`;
    return `${amount.toLocaleString()} ${currency}`;
  };

  const formatDate = (d: string | number | Date) => new Date(d).toLocaleString();

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <main className="container mx-auto px-4 py-8 max-w-3xl">
        <Card className="bg-white border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5" />
              Transaction History
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center gap-2 py-16 text-gray-600">
                <RefreshCw className="h-4 w-4 animate-spin" />
                Loading transactions...
              </div>
            ) : transactions.length === 0 ? (
              <div className="text-center py-16 text-gray-500">
                <Activity className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                No transactions yet
              </div>
            ) : (
              <div className="space-y-3">
                {transactions.map((tx) => (
                  <div key={tx.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-3">
                      {getIcon(tx.type)}
                      <div>
                        <div className="font-medium text-sm text-gray-900">
                          {tx.type === 'swap' ? `Swapped ${tx.fromCurrency} → ${tx.toCurrency}` : tx.type}
                        </div>
                        <div className="text-xs text-gray-600">
                          {formatDate(tx.createdAt)}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-medium text-sm text-gray-900">
                        {formatAmount(tx.amount, tx.type === 'swap' ? tx.toCurrency : tx.fromCurrency)}
                      </div>
                      <Badge 
                        variant="secondary" 
                        className={`text-xs ${
                          tx.status === 'completed' ? 'bg-green-100 text-green-700' :
                          tx.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                          'bg-gray-100 text-gray-700'
                        }`}
                      >
                        {tx.status}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  );
};

export default Transactions;


