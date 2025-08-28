import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Wallet, Send, ArrowUpCircle, ArrowDownCircle, Repeat,
  Copy, Eye, EyeOff, QrCode, ArrowLeft, DollarSign,
  TrendingUp, Activity, RefreshCw, Target, Zap
} from 'lucide-react';
import { useExchangeRate } from '@/contexts/ExchangeRateContext';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import WalletService from '@/services/walletService';
import FXArbitrageEngine from '@/services/arbitrage';
import BlockchainService from '@/services/blockchain';

const DigitalWallet: React.FC = () => {
  const { user } = useAuth();
  const { getRate } = useExchangeRate();

  const [currentView, setCurrentView] = useState<'wallet' | 'send' | 'receive' | 'swap' | 'arbitrage'>('wallet');
  const [showBalances, setShowBalances] = useState(true);
  const [loading, setLoading] = useState(false);

  // Wallet state
  const [walletData, setWalletData] = useState<any>(null);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [arbitrageOpportunities, setArbitrageOpportunities] = useState<any[]>([]);

  // Services
  const [walletService] = useState(new WalletService());
  const [arbitrageEngine] = useState(new FXArbitrageEngine());
  const [blockchainService] = useState(new BlockchainService('testnet'));

  // Form states
  const [sendAmount, setSendAmount] = useState('');
  const [sendCurrency, setSendCurrency] = useState('USD');
  const [recipientAddress, setRecipientAddress] = useState('');
  const [arbitrageAmount, setArbitrageAmount] = useState('1000');
  const [selectedOpportunity, setSelectedOpportunity] = useState<any>(null);

  // Initialize wallet
  useEffect(() => {
    if (user?.id) {
      initializeWallet();
    }
  }, [user]);

  const initializeWallet = async () => {
    try {
      setLoading(true);
      let wallet = await walletService.getWallet(user.id);
      
      if (!wallet) {
        wallet = await walletService.createWallet(user.id);
        toast.success('New wallet created successfully!');
      }

      setWalletData(wallet);

      // Subscribe to real-time updates
      const unsubscribeWallet = walletService.subscribeToWalletUpdates(wallet.id, (updatedWallet) => {
        setWalletData(updatedWallet);
      });

      const unsubscribeTransactions = walletService.subscribeToTransactionUpdates(wallet.id, (updatedTransactions) => {
        setTransactions(updatedTransactions);
      });

      // Load arbitrage opportunities
      loadArbitrageOpportunities();

      return () => {
        unsubscribeWallet();
        unsubscribeTransactions();
      };
    } catch (error) {
      console.error('Error initializing wallet:', error);
      toast.error('Failed to initialize wallet');
    } finally {
      setLoading(false);
    }
  };

  const loadArbitrageOpportunities = () => {
    // Add sample exchange rates for arbitrage
    arbitrageEngine.addExchangeRate('USD', 'NGN', 750, 'Exchange A');
    arbitrageEngine.addExchangeRate('USD', 'NGN', 755, 'Exchange B');
    arbitrageEngine.addExchangeRate('NGN', 'USD', 0.00132, 'Exchange A');
    arbitrageEngine.addExchangeRate('NGN', 'USD', 0.00130, 'Exchange B');

    const opportunities = arbitrageEngine.findArbitrageOpportunities(parseFloat(arbitrageAmount));
    setArbitrageOpportunities(opportunities);
  };

  const totalBalanceUSD = walletData ? 
    walletData.balances.USD + 
    (walletData.balances.NGN / getRate('USD', 'NGN')) + 
    walletData.balances.USDT + 
    walletData.balances.ETH * getRate('USD', 'ETH') : 0;

  const formatCurrency = (amount: number, currency: string) => {
    if (currency === 'NGN') return `₦${amount.toLocaleString()}`;
    if (currency === 'USD') return `$${amount.toLocaleString()}`;
    return `${amount.toLocaleString()} ${currency}`;
  };

  const handleSend = async () => {
    if (!sendAmount || !recipientAddress) {
      toast.error('Please fill in all fields');
      return;
    }

    if (!walletData) {
      toast.error('Wallet not initialized');
      return;
    }

    try {
      setLoading(true);
      await walletService.sendMoney(
        walletData.id,
        sendCurrency,
        sendCurrency, // Same currency for now
        parseFloat(sendAmount),
        recipientAddress
      );
      
      toast.success('Transaction sent successfully!');
      setCurrentView('wallet');
      setSendAmount('');
      setRecipientAddress('');
    } catch (error) {
      console.error('Error sending money:', error);
      toast.error('Failed to send transaction');
    } finally {
      setLoading(false);
    }
  };

  const handleArbitrage = async () => {
    if (!selectedOpportunity || !arbitrageAmount) {
      toast.error('Please select an opportunity and enter amount');
      return;
    }

    if (!walletData) {
      toast.error('Wallet not initialized');
      return;
    }

    try {
      setLoading(true);
      await walletService.executeArbitrage(
        walletData.id,
        selectedOpportunity.fromCurrency,
        selectedOpportunity.toCurrency,
        parseFloat(arbitrageAmount),
        selectedOpportunity.buyRate,
        selectedOpportunity.sellRate
      );
      
      toast.success('Arbitrage trade executed successfully!');
      setCurrentView('wallet');
      setSelectedOpportunity(null);
      setArbitrageAmount('1000');
    } catch (error) {
      console.error('Error executing arbitrage:', error);
      toast.error('Failed to execute arbitrage trade');
    } finally {
      setLoading(false);
    }
  };

  const copyAddress = () => {
    if (walletData?.address) {
      navigator.clipboard.writeText(walletData.address);
      toast.success('Address copied to clipboard!');
    } else {
      toast.error('Wallet address not available');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-md mx-auto p-4">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <Wallet className="h-8 w-8 text-brand-blue" />
            <h1 className="text-2xl font-bold">My Wallet</h1>
          </div>
          <Button variant="ghost" onClick={() => setShowBalances(!showBalances)}>
            {showBalances ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
          </Button>
        </div>

        {currentView === 'wallet' && (
          <>
            <Card className="mb-6 bg-gradient-to-r from-brand-blue to-brand-green text-white">
              <CardContent className="p-6 text-center">
                <p className="text-sm opacity-90 mb-2">Total Balance</p>
                <h2 className="text-3xl font-bold">
                  {showBalances ? `$${totalBalanceUSD.toLocaleString()}` : '****'}
                </h2>
              </CardContent>
            </Card>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              <Button
                onClick={() => setCurrentView('send')}
                className="flex flex-col items-center gap-2 h-20 bg-white hover:bg-gray-50 text-gray-900 border-2"
              >
                <Send className="h-6 w-6 text-brand-blue" />
                <span className="text-sm font-medium">Send</span>
              </Button>
              <Button
                onClick={() => setCurrentView('receive')}
                className="flex flex-col items-center gap-2 h-20 bg-white hover:bg-gray-50 text-gray-900 border-2"
              >
                <ArrowDownCircle className="h-6 w-6 text-brand-green" />
                <span className="text-sm font-medium">Receive</span>
              </Button>
              <Button
                onClick={() => setCurrentView('swap')}
                className="flex flex-col items-center gap-2 h-20 bg-white hover:bg-gray-50 text-gray-900 border-2"
              >
                <Repeat className="h-6 w-6 text-brand-orange" />
                <span className="text-sm font-medium">Swap</span>
              </Button>
              <Button
                onClick={() => setCurrentView('arbitrage')}
                className="flex flex-col items-center gap-2 h-20 bg-white hover:bg-gray-50 text-gray-900 border-2"
              >
                <TrendingUp className="h-6 w-6 text-brand-purple" />
                <span className="text-sm font-medium">Arbitrage</span>
              </Button>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Balances</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {walletData ? Object.entries(walletData.balances).map(([currency, amount]) => (
                  <div key={currency} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <DollarSign className="h-5 w-5 text-green-600" />
                      <span className="font-medium">{currency}</span>
                    </div>
                    <span className="font-bold">
                      {showBalances ? formatCurrency(amount as number, currency) : '****'}
                    </span>
                  </div>
                )) : (
                  <div className="text-center py-4 text-gray-500">
                    {loading ? 'Loading wallet...' : 'No wallet data available'}
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        )}

        {currentView === 'send' && (
          <>
            <div className="flex items-center gap-3 mb-6">
              <Button variant="ghost" onClick={() => setCurrentView('wallet')}>
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <h2 className="text-xl font-bold">Send Money</h2>
            </div>

            <Card>
              <CardContent className="p-6 space-y-4">
                <div>
                  <Label>Amount</Label>
                  <Input
                    type="number"
                    value={sendAmount}
                    onChange={(e) => setSendAmount(e.target.value)}
                    placeholder="0.00"
                    className="text-lg"
                  />
                </div>

                <div>
                  <Label>Currency</Label>
                  <Select value={sendCurrency} onValueChange={setSendCurrency}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="USD">USD</SelectItem>
                      <SelectItem value="NGN">NGN</SelectItem>
                      <SelectItem value="USDT">USDT</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Recipient Address</Label>
                  <Input
                    value={recipientAddress}
                    onChange={(e) => setRecipientAddress(e.target.value)}
                    placeholder="Enter wallet address"
                  />
                </div>

                <Button onClick={handleSend} className="w-full h-12 bg-brand-blue">
                  Send Money
                </Button>
              </CardContent>
            </Card>
          </>
        )}

        {currentView === 'receive' && (
          <>
            <div className="flex items-center gap-3 mb-6">
              <Button variant="ghost" onClick={() => setCurrentView('wallet')}>
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <h2 className="text-xl font-bold">Receive Money</h2>
            </div>

            <Card>
              <CardContent className="p-6 text-center space-y-6">
                <div className="bg-gray-100 p-8 rounded-lg">
                  <QrCode className="h-32 w-32 mx-auto text-gray-600" />
                </div>

                <div>
                  <Label className="text-sm text-gray-600">Your Wallet Address</Label>
                  <div className="flex items-center gap-2 mt-2 p-3 bg-gray-50 rounded-lg">
                    <code className="text-sm flex-1 break-all">
                      {user?.id}_wallet_address
                    </code>
                    <Button variant="ghost" size="sm" onClick={copyAddress}>
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                <div className="flex gap-3">
                  <Button variant="outline" onClick={() => setCurrentView('wallet')} className="flex-1">
                    Back
                  </Button>
                  <Button onClick={copyAddress} className="flex-1 bg-brand-green">
                    Share Address
                  </Button>
                </div>
              </CardContent>
            </Card>
          </>
        )}

        {currentView === 'swap' && (
          <>
            <div className="flex items-center gap-3 mb-6">
              <Button variant="ghost" onClick={() => setCurrentView('wallet')}>
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <h2 className="text-xl font-bold">Swap Currency</h2>
            </div>

            <Card>
              <CardContent className="p-6 text-center">
                <p className="text-gray-600 mb-4">Swap functionality coming soon...</p>
                <Button onClick={() => setCurrentView('wallet')} className="bg-brand-orange">
                  Back to Wallet
                </Button>
              </CardContent>
            </Card>
          </>
        )}

        {currentView === 'arbitrage' && (
          <>
            <div className="flex items-center gap-3 mb-6">
              <Button variant="ghost" onClick={() => setCurrentView('wallet')}>
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <h2 className="text-xl font-bold">FX Arbitrage</h2>
            </div>

            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Target className="h-5 w-5" />
                    Arbitrage Opportunities
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {arbitrageOpportunities.length > 0 ? (
                    <div className="space-y-3">
                      {arbitrageOpportunities.map((opportunity, index) => (
                        <div
                          key={index}
                          className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                            selectedOpportunity === opportunity
                              ? 'border-brand-purple bg-purple-50'
                              : 'border-gray-200 hover:border-gray-300'
                          }`}
                          onClick={() => setSelectedOpportunity(opportunity)}
                        >
                          <div className="flex justify-between items-center">
                            <div>
                              <div className="font-medium">
                                {opportunity.fromCurrency} → {opportunity.toCurrency}
                              </div>
                              <div className="text-sm text-gray-600">
                                Buy: {opportunity.buyRate} | Sell: {opportunity.sellRate}
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="text-green-600 font-bold">
                                +{opportunity.profitPercentage.toFixed(2)}%
                              </div>
                              <div className="text-sm text-gray-600">
                                ${opportunity.profitAmount.toFixed(2)}
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-gray-500">
                      <Target className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                      <p>No arbitrage opportunities found</p>
                      <p className="text-sm">Try refreshing or adjusting your parameters</p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {selectedOpportunity && (
                <Card>
                  <CardHeader>
                    <CardTitle>Execute Trade</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <Label>Trade Amount (USD)</Label>
                      <Input
                        type="number"
                        value={arbitrageAmount}
                        onChange={(e) => setArbitrageAmount(e.target.value)}
                        placeholder="1000"
                      />
                    </div>

                    <div className="p-4 bg-gray-50 rounded-lg">
                      <div className="text-sm text-gray-600 mb-2">Trade Summary</div>
                      <div className="space-y-1">
                        <div className="flex justify-between">
                          <span>From:</span>
                          <span>{selectedOpportunity.fromCurrency}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>To:</span>
                          <span>{selectedOpportunity.toCurrency}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Expected Profit:</span>
                          <span className="text-green-600 font-medium">
                            ${(parseFloat(arbitrageAmount) * selectedOpportunity.profitPercentage / 100).toFixed(2)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <Button
                      onClick={handleArbitrage}
                      disabled={loading}
                      className="w-full bg-brand-purple hover:bg-brand-purple-dark"
                    >
                      {loading ? (
                        <>
                          <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                          Executing Trade...
                        </>
                      ) : (
                        <>
                          <Zap className="h-4 w-4 mr-2" />
                          Execute Arbitrage Trade
                        </>
                      )}
                    </Button>
                  </CardContent>
                </Card>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default DigitalWallet;
