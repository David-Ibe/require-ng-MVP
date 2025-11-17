import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CreditCard, DollarSign, TrendingUp, Eye, EyeOff, Plus, Minus, ArrowUpRight, ArrowDownLeft } from 'lucide-react';
import { useRealTimeRates } from '@/contexts/RealTimeRatesContext';
import { toast } from 'sonner';

interface FiatWalletInterfaceProps {
  className?: string;
}

const FiatWalletInterface: React.FC<FiatWalletInterfaceProps> = ({ className }) => {
  const { usdToNgnRate } = useRealTimeRates();
  const [showBalance, setShowBalance] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

  // Mock fiat wallet data
  const fiatWallets = [
    {
      id: 'usd',
      currency: 'USD',
      name: 'US Dollar',
      balance: 1250.75,
      icon: '$',
      color: 'text-green-600',
      change24h: 0.0
    },
    {
      id: 'ngn',
      currency: 'NGN',
      name: 'Nigerian Naira',
      balance: 1895000.00,
      icon: '₦',
      color: 'text-green-700',
      change24h: 0.0
    },
    {
      id: 'eur',
      currency: 'EUR',
      name: 'Euro',
      balance: 850.25,
      icon: '€',
      color: 'text-blue-600',
      change24h: 0.0
    },
    {
      id: 'gbp',
      currency: 'GBP',
      name: 'British Pound',
      balance: 650.50,
      icon: '£',
      color: 'text-purple-600',
      change24h: 0.0
    }
  ];

  const recentTransactions = [
    {
      id: '1',
      type: 'send',
      amount: 100.00,
      currency: 'USD',
      recipient: 'John Doe',
      status: 'completed',
      timestamp: new Date(Date.now() - 3600000),
      description: 'Payment to John Doe'
    },
    {
      id: '2',
      type: 'receive',
      amount: 500.00,
      currency: 'USD',
      sender: 'Jane Smith',
      status: 'completed',
      timestamp: new Date(Date.now() - 7200000),
      description: 'Payment from Jane Smith'
    },
    {
      id: '3',
      type: 'send',
      amount: 250.00,
      currency: 'EUR',
      recipient: 'Business Account',
      status: 'pending',
      timestamp: new Date(Date.now() - 10800000),
      description: 'Business payment'
    }
  ];

  const totalValueUSD = fiatWallets.reduce((sum, wallet) => {
    if (wallet.currency === 'USD') return sum + wallet.balance;
    if (wallet.currency === 'NGN') return sum + (wallet.balance / usdToNgnRate);
    if (wallet.currency === 'EUR') return sum + (wallet.balance * 1.08); // Mock EUR to USD rate
    if (wallet.currency === 'GBP') return sum + (wallet.balance * 1.25); // Mock GBP to USD rate
    return sum;
  }, 0);

  const handleAction = (action: string) => {
    toast.info(`${action.charAt(0).toUpperCase() + action.slice(1)} functionality coming soon!`);
  };

  return (
    <div className={className}>
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="wallets">Wallets</TabsTrigger>
          <TabsTrigger value="transactions">Transactions</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          {/* Portfolio Summary */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="bg-gradient-to-r from-green-50 to-green-100 border-green-200">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-green-600">Total Portfolio</p>
                    <p className="text-2xl font-bold text-green-900">
                      {showBalance ? `$${totalValueUSD.toFixed(2)}` : '••••••'}
                    </p>
                  </div>
                  <div className="p-2 bg-green-200 rounded-full">
                    <DollarSign className="h-6 w-6 text-green-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-r from-blue-50 to-blue-100 border-blue-200">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-blue-600">Active Wallets</p>
                    <p className="text-2xl font-bold text-blue-900">
                      {fiatWallets.filter(wallet => wallet.balance > 0).length}
                    </p>
                  </div>
                  <div className="p-2 bg-blue-200 rounded-full">
                    <CreditCard className="h-6 w-6 text-blue-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-r from-purple-50 to-purple-100 border-purple-200">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-purple-600">Monthly Volume</p>
                    <p className="text-2xl font-bold text-purple-900">
                      {showBalance ? '$12,450' : '••••••'}
                    </p>
                  </div>
                  <div className="p-2 bg-purple-200 rounded-full">
                    <TrendingUp className="h-6 w-6 text-purple-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="h-5 w-5 text-blue-600" />
                Quick Actions
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <Button
                  onClick={() => handleAction('send')}
                  className="h-16 flex flex-col items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700"
                >
                  <ArrowUpRight className="h-5 w-5" />
                  <span className="text-sm font-medium">Send</span>
                </Button>
                <Button
                  onClick={() => handleAction('receive')}
                  className="h-16 flex flex-col items-center justify-center gap-2 bg-green-600 hover:bg-green-700"
                >
                  <ArrowDownLeft className="h-5 w-5" />
                  <span className="text-sm font-medium">Receive</span>
                </Button>
                <Button
                  onClick={() => handleAction('add funds')}
                  className="h-16 flex flex-col items-center justify-center gap-2 bg-orange-600 hover:bg-orange-700"
                >
                  <Plus className="h-5 w-5" />
                  <span className="text-sm font-medium">Add Funds</span>
                </Button>
                <Button
                  onClick={() => handleAction('withdraw')}
                  className="h-16 flex flex-col items-center justify-center gap-2 bg-red-600 hover:bg-red-700"
                >
                  <Minus className="h-5 w-5" />
                  <span className="text-sm font-medium">Withdraw</span>
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Balance Visibility Toggle */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowBalance(!showBalance)}
                className="flex items-center gap-2"
              >
                {showBalance ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                {showBalance ? 'Hide' : 'Show'} Balance
              </Button>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="wallets" className="space-y-4">
          {fiatWallets.map((wallet) => (
            <Card key={wallet.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className={`text-3xl ${wallet.color}`}>
                      {wallet.icon}
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">{wallet.name}</h3>
                      <p className="text-sm text-gray-500">{wallet.currency}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-gray-900">
                      {showBalance ? `${wallet.balance.toLocaleString()} ${wallet.currency}` : '••••••'}
                    </p>
                    <p className="text-sm text-gray-500">
                      {showBalance && wallet.currency !== 'USD' ? 
                        `≈ $${(wallet.currency === 'NGN' ? wallet.balance / usdToNgnRate : 
                              wallet.currency === 'EUR' ? wallet.balance * 1.08 :
                              wallet.currency === 'GBP' ? wallet.balance * 1.25 : wallet.balance).toFixed(2)}` 
                        : ''}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="transactions" className="space-y-4">
          {recentTransactions.map((tx) => (
            <Card key={tx.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-full ${
                      tx.type === 'send' ? 'bg-red-100' : 'bg-green-100'
                    }`}>
                      {tx.type === 'send' ? 
                        <ArrowUpRight className="h-4 w-4 text-red-600" /> :
                        <ArrowDownLeft className="h-4 w-4 text-green-600" />
                      }
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{tx.description}</p>
                      <p className="text-sm text-gray-500">
                        {tx.timestamp.toLocaleDateString()} {tx.timestamp.toLocaleTimeString()}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-gray-900">
                      {tx.type === 'send' ? '-' : '+'}{tx.amount.toFixed(2)} {tx.currency}
                    </p>
                    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                      tx.status === 'completed' ? 'bg-green-100 text-green-800' :
                      tx.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-red-100 text-red-800'
                    }`}>
                      {tx.status}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default FiatWalletInterface;





