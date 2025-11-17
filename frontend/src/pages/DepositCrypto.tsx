import { FEATURE_FLAGS } from '@/config/featureFlags';
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/input';
import { ArrowLeft, Copy, Check, QrCode, AlertTriangle, RefreshCw, Wallet, Plus, Search, Info } from 'lucide-react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { useScrollToTop } from '@/hooks';
import { useRealTimeRates } from '@/contexts/RealTimeRatesContext';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';
import { walletAPI } from '@/services/api';
import { formatBalance } from '@/utils/formatBalance';
import QRCode from 'qrcode';
import { CRYPTO_CONFIG } from '@/config/crypto';

// Type definitions for better type safety
interface Wallet {
  id?: string;
  cryptoType: string;
  currency: string;
  walletAddress: string;
  availableBalance: number;
  balance?: number;
  network?: string;
}

interface WalletAPIResponse {
  success: boolean;
  data?: {
    wallets: Wallet[];
    walletsCreated?: number;
    wallet?: Wallet;
  };
  message?: string;
}

interface CryptoConfig {
  symbol: string;
  name: string;
  network: string;
}

const DepositCrypto = () => {
  useScrollToTop();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { getCryptoPrice } = useRealTimeRates();
  
  const [selectedCrypto, setSelectedCrypto] = useState<string>('BTC');
  const [copied, setCopied] = useState<boolean>(false);
  const [showQR, setShowQR] = useState<boolean>(false);
  const [userWallets, setUserWallets] = useState<Wallet[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [simulateAmount, setSimulateAmount] = useState<string>('');
  const [simulateLoading, setSimulateLoading] = useState<boolean>(false);
  const [walletCreationAttempts, setWalletCreationAttempts] = useState<number>(0);
  const [qrError, setQrError] = useState<string>('');
  const qrCanvasRef = useRef<HTMLCanvasElement>(null);


  // Enabled assets (from centralized config + flags)
  const supportedCryptocurrencies = useMemo(() => {
    return Object.values(CRYPTO_CONFIG).filter(crypto => {
      const flagKey = `enable${crypto.symbol}` as keyof typeof FEATURE_FLAGS;
      return FEATURE_FLAGS[flagKey];
    });
  }, []);

  // Load user wallets on component mount
  useEffect(() => {
    if (user?.id) {
      loadUserWallets();
    }
  }, [user]);

  const loadUserWallets = async () => {
    try {
      setLoading(true);
      console.log('🔄 Loading user wallets...');
      
      const response = await walletAPI.getMe();
      console.log('📦 Wallet response:', response.data);
      
      if (response.data?.success) {
        const wallets = response.data.data?.wallets || [];
        setUserWallets(wallets);
        console.log('✅ Loaded wallets:', wallets);
        
        // Check if we need to create default wallets (only once)
        const walletsWithoutAddresses = wallets.filter(wallet => !wallet.walletAddress);
        const needsDefaultWallets = wallets.length === 0 || walletsWithoutAddresses.length > 0;
        
        if (needsDefaultWallets && walletCreationAttempts === 0) {
          console.log('🔄 No wallets or wallets without addresses found, creating default wallets...');
          console.log('🔄 Attempt:', walletCreationAttempts + 1, 'of 1');
          await createDefaultWallets();
          // After creating wallets, reload the wallet data
          const updatedWalletResponse = await walletAPI.getMe();
          if (updatedWalletResponse.data?.success) {
            const updatedWallets = updatedWalletResponse.data.data?.wallets || [];
            setUserWallets(updatedWallets);
            console.log('✅ Wallet data updated after creation:', updatedWallets);
          }
        } else if (walletCreationAttempts > 0) {
          console.log('⚠️ Wallet creation already attempted. Skipping to prevent infinite loop.');
        } else if (wallets.length > 0 && walletsWithoutAddresses.length === 0) {
          console.log('✅ All wallets have addresses. No creation needed.');
        }
      } else {
        const errorMessage = response.data?.message || 'Failed to load wallet data';
        console.error('❌ API returned error:', errorMessage);
        toast.error(errorMessage);
      }
    } catch (error: any) {
      console.error('❌ Error loading wallets:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Failed to load wallet data';
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const createDefaultWallets = async () => {
    try {
      setWalletCreationAttempts(prev => prev + 1);
      console.log('🔄 Creating default wallets...');
      const response = await walletAPI.createDefaults();
      
      if (response.data?.success) {
        console.log('✅ Default wallets created:', response.data.data?.wallets);
        const createdCount = response.data.data?.walletsCreated || 0;
        
        // Only show notification if wallets were actually created
        if (createdCount > 0) {
          toast.success(`Created ${createdCount} wallets successfully!`);
        } else {
          console.log('ℹ️ No new wallets created (they already exist)');
        }
        
        // Don't reload wallets here to prevent infinite loop
        // The wallets will be loaded on next component mount or manual refresh
      } else {
        console.log('❌ Wallet creation failed:', response.data);
        // Don't show error notification - this is expected when wallets already exist
      }
    } catch (error) {
      console.error('❌ Error creating default wallets:', error);
      // Don't show error notification - wallet creation is optional
    }
  };

  const simulateDeposit = async () => {
    if (!simulateAmount || !selectedCrypto) {
      toast.error('Please enter an amount to simulate');
      return;
    }
    
    // Validate amount
    const amount = parseFloat(simulateAmount);
    if (isNaN(amount) || amount <= 0) {
      toast.error('Please enter a valid positive amount');
      return;
    }
    
    if (amount > 1000000) {
      toast.error('Amount too large. Please enter a smaller amount.');
      return;
    }
    
    try {
      setSimulateLoading(true);
      console.log(`🔄 Simulating ${simulateAmount} ${selectedCrypto} deposit...`);
      
      const response = await walletAPI.simulateDeposit(selectedCrypto, amount);
      
      if (response.data?.success) {
        console.log('✅ Deposit simulated:', response.data.wallet);
        toast.success(`Successfully deposited ${simulateAmount} ${selectedCrypto}!`);
        setSimulateAmount('');
        await loadUserWallets(); // Reload wallets to show updated balance
      } else {
        const errorMessage = response.data?.message || 'Failed to simulate deposit';
        toast.error(errorMessage);
      }
    } catch (error: any) {
      console.error('❌ Error simulating deposit:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Failed to simulate deposit';
      toast.error(errorMessage);
    } finally {
      setSimulateLoading(false);
    }
  };


  // Get selected crypto data
  const selectedCryptoConfig = supportedCryptocurrencies.find(crypto => crypto.symbol === selectedCrypto);
  const selectedWallet = userWallets.find(wallet => wallet.cryptoType === selectedCrypto || wallet.currency === selectedCrypto);
  const currentPrice = getCryptoPrice(selectedCrypto) || 0;

  // Filtered cryptocurrencies based on search
  const filteredCryptocurrencies = useMemo(() => {
    return supportedCryptocurrencies.filter(crypto =>
      crypto.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      crypto.symbol.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [supportedCryptocurrencies, searchTerm]);

  // Generate QR code when wallet address changes
  useEffect(() => {
    if (selectedWallet && showQR && qrCanvasRef.current) {
      const generateQR = async () => {
        try {
          const canvas = qrCanvasRef.current;
          if (!canvas) {
            console.error('QR canvas element not found');
            setQrError('Failed to generate QR code: Canvas not available');
            return;
          }

          if (!selectedWallet.walletAddress) {
            console.error('Wallet address is empty');
            setQrError('Failed to generate QR code: No wallet address');
            return;
          }

          await QRCode.toCanvas(canvas, selectedWallet.walletAddress, {
            width: 200,
            margin: 2,
            color: {
              dark: '#000000',
              light: '#FFFFFF'
            }
          });
          setQrError(''); // Clear any previous errors
        } catch (error: any) {
          console.error('Error generating QR code:', error);
          setQrError(`Failed to generate QR code: ${error.message}`);
          toast.error('Failed to generate QR code');
        }
      };
      
      generateQR();
    }
  }, [selectedWallet, showQR]);

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success('Address copied to clipboard');
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      toast.error('Failed to copy address');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <main className="max-w-6xl mx-auto px-6 py-8">
        {/* Clean Header */}
        <div className="mb-8">
          <Button
            variant="outline"
            onClick={() => navigate(-1)}
            className="mb-6 p-2 h-auto font-semibold rounded-lg border border-gray-400 text-gray-900 hover:text-blue-800 hover:border-blue-500 hover:bg-blue-50"
          >
            <ArrowLeft className="h-4 w-4 mr-2 text-gray-800" />
            Back
          </Button>
          <div className="mb-6">
            <h1 className="text-2xl font-semibold text-gray-900 mb-2">Deposit</h1>
            <p className="text-gray-600">Send crypto to your wallet address</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          {/* Asset Selection */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Select Asset</h2>
              
              {/* Search */}
              <div className="relative mb-4">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search assets..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 bg-gray-50 border-gray-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 text-gray-900 placeholder:text-gray-500"
                  aria-label="Search cryptocurrencies"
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
                    const userWallet = userWallets.find(w => w.cryptoType === crypto.symbol || w.currency === crypto.symbol);
                    const balance = userWallet?.availableBalance || 0;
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
                          {userWallet && balance > 0 && (
                            <div className="text-sm text-gray-900 font-medium">
                              {formatBalance(balance, crypto.symbol)}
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

          {/* Deposit Details */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Deposit Address</h2>
              
              {selectedWallet ? (
                <div className="space-y-4">
                  {/* Address Display */}
                  <div className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center space-x-2">
                        <span className="text-sm font-semibold text-gray-900">{selectedCrypto}</span>
                        <span className="text-xs text-gray-600 bg-gray-200 px-2 py-1 rounded-full">
                          {selectedCryptoConfig?.network}
                        </span>
                      </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => copyToClipboard(selectedWallet.walletAddress)}
                      className="h-8 text-xs border-gray-300 hover:border-gray-400 text-gray-700 hover:text-gray-900 font-medium"
                      aria-label={copied ? 'Address copied to clipboard' : 'Copy wallet address to clipboard'}
                    >
                      {copied ? <Check className="h-3 w-3 mr-1 text-green-600" /> : <Copy className="h-3 w-3 mr-1 text-gray-600" />}
                      {copied ? 'Copied' : 'Copy'}
                    </Button>
                      </div>
                    <div className="font-mono text-sm text-gray-900 bg-white border border-gray-200 p-3 rounded break-all">
                      {selectedWallet.walletAddress}
                      </div>
                    </div>

                  {/* QR Code Toggle */}
                    <div className="text-center">
                    <Button
                      variant="ghost"
                      onClick={() => setShowQR(!showQR)}
                      className="text-sm text-gray-700 hover:text-gray-900 hover:bg-gray-100 font-medium border border-gray-200 hover:border-gray-300"
                      aria-label={showQR ? 'Hide QR code' : 'Show QR code for wallet address'}
                    >
                      <QrCode className="h-4 w-4 mr-2 text-gray-600" />
                      {showQR ? 'Hide' : 'Show'} QR Code
                    </Button>
                    
                    {showQR && (
                      <div className="mt-4 p-6 border border-gray-200 rounded-lg bg-white">
                        {qrError ? (
                          <div className="text-center">
                            <div className="text-red-600 text-sm mb-2">⚠️ {qrError}</div>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setShowQR(false)}
                              className="text-xs"
                            >
                              Close
                            </Button>
                          </div>
                        ) : (
                          <>
                            <div className="flex justify-center mb-4">
                              <canvas 
                                ref={qrCanvasRef}
                                className="border border-gray-200 rounded-lg"
                                style={{ width: '200px', height: '200px' }}
                                aria-label={`QR code for ${selectedCrypto} wallet address`}
                              />
                            </div>
                            <p className="text-xs text-gray-500">Scan to get {selectedCrypto} address</p>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => copyToClipboard(selectedWallet.walletAddress)}
                              className="mt-3 text-xs border-gray-300 hover:border-gray-400 text-gray-700 hover:text-gray-900 font-medium"
                              aria-label="Copy wallet address to clipboard"
                            >
                              {copied ? <Check className="h-3 w-3 mr-1 text-green-600" /> : <Copy className="h-3 w-3 mr-1 text-gray-600" />}
                              Copy Address
                            </Button>
                          </>
                        )}
                      </div>
                    )}
                    </div>

                  {/* Balance Info */}
                  {selectedWallet.availableBalance > 0 && (
                    <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-green-700">Current Balance</span>
                        <span className="text-sm font-semibold text-green-900">
                          {formatBalance(selectedWallet.availableBalance, selectedCrypto)}
                        </span>
                  </div>
                </div>
                  )}

                  {/* Important Notice */}
                  <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                    <div className="flex items-start space-x-3">
                      <AlertTriangle className="h-5 w-5 text-amber-600 mt-0.5 flex-shrink-0" />
                      <div className="text-sm text-amber-800">
                        <p className="font-semibold mb-1">Network Warning</p>
                        <p>Only send {selectedCrypto} on the {selectedCryptoConfig?.network} network. Sending on wrong networks will result in permanent loss.</p>
                        </div>
                      </div>
                        </div>
                        </div>
              ) : (
                <div className="border border-gray-200 rounded-lg p-8 text-center bg-gray-50">
                  <Wallet className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">No {selectedCrypto} Wallet</h3>
                  <p className="text-sm text-gray-600 mb-6">
                    Your {selectedCrypto} wallet will be created automatically when you receive your first deposit.
                  </p>
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-left">
                    <div className="flex items-start space-x-3">
                      <Info className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
                      <div className="text-sm text-blue-800">
                        <p className="font-medium mb-1">Auto-Creation</p>
                        <p>Make your first deposit or use the test feature below to create your {selectedCrypto} wallet.</p>
                        </div>
                        </div>
                      </div>
                    </div>
              )}
                </div>

            {/* Automatic Deposit Detection */}
            <div className="border-t border-gray-200 p-6 bg-green-50">
              <h3 className="text-sm font-semibold text-green-800 mb-3 flex items-center">
                <RefreshCw className="h-4 w-4 mr-2" />
                Automatic Deposit Detection
              </h3>
              <p className="text-xs text-green-700 mb-2">
                ✅ Your wallet is being monitored for incoming {selectedCrypto} transactions
              </p>
              <p className="text-xs text-green-600">
                Deposits will appear automatically within 30 seconds of confirmation on the blockchain
              </p>
                  </div>

            {/* Test Deposit */}
            <div className="border-t border-gray-200 p-6">
              <h3 className="text-sm font-semibold text-gray-900 mb-3">Test Deposit</h3>
              <div className="flex space-x-3">
                <Input
                  type="number"
                  placeholder="0.001"
                  value={simulateAmount}
                  onChange={(e) => setSimulateAmount(e.target.value)}
                  className="flex-1 text-sm bg-gray-50 border-gray-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 text-gray-900 placeholder:text-gray-500"
                  step="0.000001"
                  aria-label="Amount to simulate for deposit"
                />
                <Button
                  onClick={simulateDeposit}
                  disabled={simulateLoading || !simulateAmount}
                  size="sm"
                  className="px-6 bg-blue-600 hover:bg-blue-700 text-white font-medium shadow-sm"
                  aria-label={simulateLoading ? 'Simulating deposit...' : `Simulate deposit of ${simulateAmount} ${selectedCrypto}`}
                >
                  {simulateLoading ? (
                    <RefreshCw className="h-4 w-4 animate-spin text-white" />
                  ) : (
                    'Test'
                  )}
                </Button>
              <p className="text-xs text-gray-500 mt-2">
                Simulate a deposit to test automatic wallet creation
              </p>
          </div>
        </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default DepositCrypto;





