import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/Button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowLeft, Copy, AlertTriangle, X, Download, QrCode } from 'lucide-react';
import QRCode from 'react-qr-code';
import { toast } from 'sonner';

interface Wallet {
  id: string;
  cryptoType: string;
  address: string;
  network: string;
  balance: string;
  lastUpdated: string;
}

interface ReceiveCryptoProps {
  wallets: Wallet[];
  onBack: () => void;
  formatCurrency: (amount: number, currency: string) => string;
}

const ReceiveCrypto: React.FC<ReceiveCryptoProps> = ({ wallets, onBack, formatCurrency }) => {
  const [selectedCurrency, setSelectedCurrency] = useState(wallets[0]?.cryptoType || 'ETH');
  const [showModal, setShowModal] = useState(true);

  const getSelectedWallet = () => {
    return wallets.find(w => w.cryptoType === selectedCurrency);
  };

  const getDisplayName = (cryptoType: string) => {
    const displayNames: { [key: string]: string } = {
      'ETH': 'Ethereum',
      'BNB': 'Binance Coin',
      'USDT-ETH': 'USDT (Ethereum)',
      'USDT-TRON': 'USDT (TRON)',
      'USDT-BSC': 'USDT (BSC)',
      'USDC': 'USD Coin',
      'BTC': 'Bitcoin',
      'TRX': 'TRON'
    };
    
    return displayNames[cryptoType] || cryptoType;
  };

  const getNetworkWarning = (currency: string) => {
    const wallet = wallets.find(w => w.cryptoType === currency);
    if (!wallet) return 'Network information not available.';

    const warnings: { [key: string]: string } = {
      'ETH': 'This address accepts ETH and all ERC-20 tokens (USDT, USDC, etc.) on the Ethereum network.',
      'BNB': 'This address accepts only Binance Coin (BNB) on the BSC network. Do not send any other cryptocurrency to this address.',
      'USDT-ETH': 'This address accepts USDT on Ethereum network only. Do not send USDT from other networks like BSC or TRON.',
      'USDT-TRON': 'This address accepts USDT on TRON network only. Do not send USDT from other networks like Ethereum or BSC.',
      'USDT-BSC': 'This address accepts USDT on BSC network only. Do not send USDT from other networks like Ethereum or TRON.',
      'USDC': 'This address accepts USDC on Ethereum network only. Do not send USDC from other networks.',
      'BTC': 'This address accepts only Bitcoin (BTC). Do not send any other cryptocurrency to this address.',
      'TRX': 'This address accepts only TRON (TRX). Do not send any other cryptocurrency to this address.'
    };
    
    return warnings[currency] || `Send only ${currency} to this address on the ${wallet.network} network.`;
  };

  const getNetworkColor = (currency: string) => {
    const wallet = wallets.find(w => w.cryptoType === currency);
    if (!wallet) return 'gray';
    
    const colors: { [key: string]: string } = {
      'ethereum': 'blue',
      'bitcoin': 'orange',
      'tron': 'red',
      'bsc': 'yellow'
    };
    
    return colors[wallet.network] || 'gray';
  };

  const getCryptoIcon = (cryptoType: string) => {
    const icons: { [key: string]: string } = {
      'BTC': '₿',
      'ETH': 'Ξ',
      'USDT': '₮',
      'USDC': '₵',
      'BNB': '🟡',
      'TRX': '⚡',
      'USD': '$',
      'NGN': '₦'
    };
    return icons[cryptoType] || '💎';
  };

  const copyAddress = () => {
    const wallet = getSelectedWallet();
    if (wallet?.address) {
      navigator.clipboard.writeText(wallet.address);
      toast.success(`${getDisplayName(selectedCurrency)} address copied to clipboard!`);
    } else {
      toast.error('No address available');
    }
  };

  const handleBack = () => {
    onBack();
  };

  const handleCancel = () => {
    setShowModal(false);
    onBack();
  };

  if (!showModal) {
    return null;
  }

  const selectedWallet = getSelectedWallet();
  const networkColor = getNetworkColor(selectedCurrency);

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={handleCancel}>
      <div className="bg-white rounded-lg shadow-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="bg-gradient-to-r from-brand-blue to-brand-blue-dark text-white p-6 rounded-t-lg">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <button
                onClick={handleBack}
                className="p-2 text-white/80 hover:text-white transition-colors mr-2 hover:bg-white/10 rounded-lg"
                title="Go back"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
              <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                <QrCode className="h-5 w-5 text-white" />
              </div>
              <div>
                <h2 className="text-xl font-bold">Receive Crypto</h2>
              </div>
            </div>
            <button
              onClick={handleCancel}
              className="p-2 text-white/80 hover:text-white transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6">

                <div className="space-y-6">
            {/* Currency Selector */}
            <Card className="bg-white shadow-sm border border-gray-200">
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <QrCode className="h-5 w-5 text-brand-blue" />
                  Select Cryptocurrency
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Select value={selectedCurrency} onValueChange={setSelectedCurrency}>
                  <SelectTrigger className="h-12 border-gray-200 focus:border-brand-blue">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {wallets.map((wallet) => (
                      <SelectItem key={wallet.cryptoType} value={wallet.cryptoType}>
                        <div className="flex items-center justify-between w-full">
                                                     <div className="flex items-center gap-3">
                             <div className="w-8 h-8 bg-gray-100 rounded-lg flex items-center justify-center text-lg font-bold text-gray-700">
                               {getCryptoIcon(wallet.cryptoType)}
                             </div>
                             <div>
                               <span className="font-semibold text-gray-900">
                                 {getDisplayName(wallet.cryptoType)}
                               </span>
                               <div className="text-xs text-gray-500">{wallet.network}</div>
                             </div>
                           </div>
                           <span className="text-sm text-gray-600 font-medium">
                             {formatCurrency(parseFloat(wallet.balance), wallet.cryptoType)}
                           </span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </CardContent>
            </Card>

                         {/* Network Warning */}
             <Card className="bg-gray-50 border border-gray-200">
               <CardContent className="p-6">
                 <div className="flex items-center gap-3 mb-3">
                   <div className="w-10 h-10 bg-brand-blue/10 rounded-xl flex items-center justify-center">
                     <AlertTriangle className="h-5 w-5 text-brand-blue" />
                   </div>
                   <div>
                     <h3 className="font-semibold text-gray-900">
                       {selectedWallet?.network?.toUpperCase()} Network
                     </h3>
                     <p className="text-sm text-gray-600 leading-relaxed">
                       {getNetworkWarning(selectedCurrency)}
                     </p>
                   </div>
                 </div>
               </CardContent>
             </Card>

            {/* QR Code */}
            <Card className="bg-white shadow-sm border border-gray-200">
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <QrCode className="h-5 w-5 text-brand-blue" />
                  QR Code
                </CardTitle>
              </CardHeader>
              <CardContent className="text-center">
                                 <div className="bg-white p-8 rounded-2xl border border-gray-200 inline-block shadow-lg">
                   <QRCode 
                     value={selectedWallet?.address || ''}
                     size={160}
                     level="M"
                     style={{ height: "auto", maxWidth: "100%", width: "100%" }}
                   />
                 </div>
                 <p className="text-gray-600 text-sm mt-4">Scan to receive {selectedCurrency}</p>
              </CardContent>
            </Card>

            {/* Address Display */}
            <Card className="bg-white shadow-sm border border-gray-200">
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Copy className="h-5 w-5 text-brand-blue" />
                  Wallet Address
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                                 <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-xl border border-gray-200">
                   <code className="text-sm flex-1 break-all font-mono text-gray-800">
                     {selectedWallet?.address || 'No address available'}
                   </code>
                   <Button 
                     variant="ghost" 
                     size="sm" 
                     onClick={copyAddress}
                     className="hover:bg-brand-blue/10 text-brand-blue"
                   >
                     <Copy className="h-4 w-4" />
                   </Button>
                 </div>
              </CardContent>
            </Card>

            {/* Action Buttons */}
            <div className="flex gap-4">
              <Button 
                variant="outline" 
                onClick={handleBack} 
                className="flex-1 h-12 border-2 border-brand-blue text-brand-blue hover:bg-brand-blue hover:text-white transition-all duration-300"
              >
                Back to Wallet
              </Button>
              <Button 
                onClick={copyAddress} 
                className="flex-1 h-12 bg-brand-blue hover:bg-brand-blue/90 text-white font-semibold rounded-xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300"
              >
                <Copy className="h-4 w-4 mr-2" />
                Copy Address
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReceiveCrypto;
