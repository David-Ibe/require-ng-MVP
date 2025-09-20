import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/input';
import { ArrowLeft, Send, Check, AlertTriangle, RefreshCw, Wallet, Search, ArrowRight } from 'lucide-react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { useScrollToTop } from '@/hooks';
import { useRealTimeRates } from '@/contexts/RealTimeRatesContext';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';
import { walletAPI, cryptoAPI } from '@/services/api';
import { formatBalance } from '@/utils/formatBalance';

const SendCrypto = () => {
  useScrollToTop();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { getCryptoPrice } = useRealTimeRates();
  
  const [selectedCrypto, setSelectedCrypto] = useState('BTC');
  const [userWallets, setUserWallets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [recipientAddress, setRecipientAddress] = useState('');
  const [sendAmount, setSendAmount] = useState('');
  const [sendLoading, setSendLoading] = useState(false);

  // Supported cryptocurrencies - clean, focused list
  const supportedCryptocurrencies = [
    { symbol: 'BTC', name: 'Bitcoin', network: 'Bitcoin', color: 'orange' },
    { symbol: 'ETH', name: 'Ethereum', network: 'Ethereum', color: 'blue' },
    { symbol: 'USDT', name: 'Tether', network: 'ERC-20', color: 'green' },
    { symbol: 'USDC', name: 'USD Coin', network: 'ERC-20', color: 'blue' },
    { symbol: 'BNB', name: 'BNB', network: 'BSC', color: 'yellow' },
    { symbol: 'SOL', name: 'Solana', network: 'Solana', color: 'purple' },
    { symbol: 'ADA', name: 'Cardano', network: 'Cardano', color: 'blue' },
    { symbol: 'DOT', name: 'Polkadot', network: 'Polkadot', color: 'pink' },
    { symbol: 'MATIC', name: 'Polygon', network: 'Polygon', color: 'purple' },
    { symbol: 'AVAX', name: 'Avalanche', network: 'Avalanche', color: 'red' }
  ];

  // Filtered cryptocurrencies based on search
  const filteredCryptocurrencies = supportedCryptocurrencies.filter(crypto => 
    crypto.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    crypto.symbol.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Load user wallets
  const loadUserWallets = async () => {
    try {
      setLoading(true);
      const response = await walletAPI.getMe();
      console.log('📊 Wallet API Response:', response.data);
      
      if (response.data?.data?.wallets) {
        setUserWallets(response.data.data.wallets || []);
      } else {
        console.warn('⚠️ No wallets found in response');
        setUserWallets([]);
      }
    } catch (error) {
      console.error('❌ Error loading wallets:', error);
      toast.error('Failed to load wallets');
      setUserWallets([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      loadUserWallets();
    }
  }, [user]);

  // Send crypto function
  const sendCrypto = async () => {
    if (!sendAmount || !recipientAddress || !selectedCrypto) return;
    
    const selectedWallet = userWallets.find(w => (w.cryptoType === selectedCrypto || w.currency === selectedCrypto));
    if (!selectedWallet) {
      toast.error(`No wallet found for ${selectedCrypto}`);
      return;
    }
    if (selectedWallet.balance < parseFloat(sendAmount)) {
      toast.error('Insufficient balance');
      return;
    }
    
    try {
      setSendLoading(true);
      console.log(`🔄 Sending ${sendAmount} ${selectedCrypto} to ${recipientAddress}...`);
      
      const response = await walletAPI.send(selectedCrypto, recipientAddress, parseFloat(sendAmount));
      
      if (response.data?.success) {
        console.log('✅ Send successful:', response.data);
        toast.success(`Successfully sent ${sendAmount} ${selectedCrypto}!`);
        setSendAmount('');
        setRecipientAddress('');
        await loadUserWallets(); // Reload wallets to show updated balance
      }
    } catch (error) {
      console.error('❌ Error sending crypto:', error);
      toast.error('Failed to send crypto');
    } finally {
      setSendLoading(false);
    }
  };

  // Get selected crypto data
  const selectedCryptoConfig = supportedCryptocurrencies.find(crypto => crypto.symbol === selectedCrypto);
  const selectedWallet = userWallets.find(wallet => (wallet.cryptoType === selectedCrypto || wallet.currency === selectedCrypto));
  const currentPrice = getCryptoPrice(selectedCrypto) || 0;
  const usdValue = sendAmount ? (parseFloat(sendAmount) * currentPrice).toFixed(2) : '0.00';
  
  console.log('🔍 Debug - Selected Crypto:', selectedCrypto);
  console.log('🔍 Debug - User Wallets:', userWallets);
  console.log('🔍 Debug - Selected Wallet:', selectedWallet);

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <main className="max-w-6xl mx-auto px-6 py-8">
        {/* Clean Header */}
        <div className="mb-8">
          <Button
            variant="ghost"
            onClick={() => navigate(-1)}
            className="mb-6 text-gray-700 hover:text-gray-900 p-2 h-auto font-medium hover:bg-gray-100 rounded-lg border border-gray-200 hover:border-gray-300"
          >
            <ArrowLeft className="h-4 w-4 mr-2 text-gray-600" />
            Back
          </Button>
          <div className="mb-6">
            <h1 className="text-2xl font-semibold text-gray-900 mb-2">Send</h1>
            <p className="text-gray-600">Send crypto to any wallet address</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          {/* Asset Selection */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
            <div className="p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Select Asset</h2>
              
              {/* Search */}
              <div className="relative mb-4">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search assets..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 bg-gray-50 border-gray-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 text-gray-900 placeholder:text-gray-500"
                />
              </div>

              {/* Asset List */}
              <div className="space-y-1 max-h-96 overflow-y-auto">
                {loading ? (
                  <div className="flex items-center justify-center py-8">
                    <RefreshCw className="h-5 w-5 animate-spin text-gray-400" />
                  </div>
                ) : (
                  filteredCryptocurrencies.map((crypto) => {
                    const userWallet = userWallets.find(w => (w.cryptoType === crypto.symbol || w.currency === crypto.symbol));
                    const balance = userWallet?.balance || 0;
                    const isSelected = selectedCrypto === crypto.symbol;
                    
                    return (
                      <div
                        key={crypto.symbol}
                        onClick={() => setSelectedCrypto(crypto.symbol)}
                        className={`flex items-center justify-between p-4 rounded-lg cursor-pointer transition-all duration-200 ${
                          isSelected 
                            ? 'bg-blue-50 border border-blue-300 shadow-sm' 
                            : 'hover:bg-gray-50 border border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <div className="flex items-center space-x-3">
                          <div className={`w-10 h-10 rounded-full bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center border border-gray-200`}>
                            <span className="text-sm font-bold text-gray-700">{crypto.symbol.slice(0, 2)}</span>
                          </div>
                          <div>
                            <div className="font-semibold text-gray-900">{crypto.symbol}</div>
                            <div className="text-sm text-gray-500">{crypto.name}</div>
                          </div>
                        </div>
                        <div className="text-right">
                          {userWallet ? (
                            <div className="text-sm text-gray-900 font-medium">
                              {formatBalance(balance, crypto.symbol)}
                            </div>
                          ) : (
                            <div className="text-sm text-gray-400">
                              No wallet
                            </div>
                          )}
                          <div className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
                            {crypto.network}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* Send Details */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
            <div className="p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Send Details</h2>
              
              {selectedWallet ? (
                <div className="space-y-4">
                  {/* Available Balance */}
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-blue-700">Available Balance</span>
                      <span className="text-sm font-semibold text-blue-900">
                        {formatBalance(selectedWallet.balance, selectedCrypto)}
                      </span>
                    </div>
                  </div>

                  {/* Recipient Address */}
                  <div>
                    <label className="text-sm font-medium text-gray-900 mb-2 block">
                      Recipient Address
                    </label>
                    <Input
                      type="text"
                      placeholder={`Enter ${selectedCrypto} address`}
                      value={recipientAddress}
                      onChange={(e) => setRecipientAddress(e.target.value)}
                      className="bg-gray-50 border-gray-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 text-gray-900 placeholder:text-gray-500"
                    />
                  </div>

                  {/* Amount */}
                  <div>
                    <label className="text-sm font-medium text-gray-900 mb-2 block">
                      Amount
                    </label>
                    <div className="relative">
                      <Input
                        type="number"
                        placeholder="0.00"
                        value={sendAmount}
                        onChange={(e) => setSendAmount(e.target.value)}
                        className="bg-gray-50 border-gray-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 text-gray-900 placeholder:text-gray-500 pr-16"
                        step="0.000001"
                      />
                      <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-sm text-gray-500">
                        {selectedCrypto}
                      </div>
                    </div>
                    {sendAmount && (
                      <div className="text-xs text-gray-500 mt-1">
                        ≈ ${usdValue} USD
                      </div>
                    )}
                  </div>

                  {/* Max Button */}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSendAmount(selectedWallet.balance.toString())}
                    className="text-xs"
                  >
                    Send Max
                  </Button>

                  {/* Send Button */}
                  <Button
                    onClick={sendCrypto}
                    disabled={sendLoading || !sendAmount || !recipientAddress || parseFloat(sendAmount) > selectedWallet.balance}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium shadow-sm"
                  >
                    {sendLoading ? (
                      <RefreshCw className="h-4 w-4 animate-spin mr-2" />
                    ) : (
                      <Send className="h-4 w-4 mr-2" />
                    )}
                    {sendLoading ? 'Sending...' : `Send ${selectedCrypto}`}
                  </Button>

                  {/* Network Warning */}
                  <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                    <div className="flex items-start space-x-3">
                      <AlertTriangle className="h-5 w-5 text-amber-600 mt-0.5 flex-shrink-0" />
                      <div className="text-sm text-amber-800">
                        <p className="font-semibold mb-1">Network Warning</p>
                        <p>Ensure the recipient address supports {selectedCrypto} on the {selectedCryptoConfig?.network} network.</p>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="border border-gray-200 rounded-lg p-8 text-center bg-gray-50">
                  <Wallet className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">No {selectedCrypto} Wallet</h3>
                  <p className="text-sm text-gray-600 mb-6">
                    You don't have a {selectedCrypto} wallet yet. Create one to start sending.
                  </p>
                  <Button
                    onClick={() => navigate('/deposit-crypto')}
                    variant="outline"
                    className="border-gray-300 hover:border-gray-400"
                  >
                    <ArrowRight className="h-4 w-4 mr-2" />
                    Go to Deposit
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default SendCrypto;
