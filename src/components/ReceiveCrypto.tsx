import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/Button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowLeft, Copy, AlertTriangle } from 'lucide-react';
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

  const selectedWallet = getSelectedWallet();
  const networkColor = getNetworkColor(selectedCurrency);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        <Button 
          variant="ghost" 
          onClick={onBack}
          className="hover:bg-white/50 backdrop-blur-sm"
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Receive Crypto</h2>
          <p className="text-slate-500">Share your wallet address to receive funds</p>
        </div>
      </div>

      <div className="max-w-2xl mx-auto space-y-6">
        {/* Currency Selector */}
        <Card className="bg-white/70 backdrop-blur-sm border-0 shadow-xl">
          <CardContent className="p-6">
            <Label className="text-slate-700 font-medium mb-3 block">Select Cryptocurrency</Label>
            <Select value={selectedCurrency} onValueChange={setSelectedCurrency}>
              <SelectTrigger className="h-14 border-2 border-slate-200 focus:border-blue-500 rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {wallets.map((wallet) => (
                  <SelectItem key={wallet.cryptoType} value={wallet.cryptoType}>
                    <div className="flex items-center justify-between w-full">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-gradient-to-br from-slate-100 to-slate-200 rounded-lg flex items-center justify-center text-lg font-bold">
                          {getCryptoIcon(wallet.cryptoType)}
                        </div>
                        <div>
                          <span className="font-semibold text-slate-800">
                            {getDisplayName(wallet.cryptoType)}
                          </span>
                          <div className="text-xs text-slate-500">{wallet.network}</div>
                        </div>
                      </div>
                      <span className="text-sm text-slate-600 font-medium">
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
        <Card className="bg-blue-50/70 backdrop-blur-sm border-2 border-blue-200 shadow-xl">
          <CardContent className="p-6">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center">
                <AlertTriangle className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <h3 className="font-semibold text-blue-900">
                  {selectedWallet?.network?.toUpperCase()} Network
                </h3>
                <p className="text-sm text-blue-700 leading-relaxed">
                  {getNetworkWarning(selectedCurrency)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* QR Code */}
        <Card className="bg-white/70 backdrop-blur-sm border-0 shadow-xl">
          <CardContent className="p-8 text-center">
            <div className="bg-white p-8 rounded-2xl border-2 border-slate-200 inline-block shadow-lg">
              <QRCode 
                value={selectedWallet?.address || ''}
                size={160}
                level="M"
                style={{ height: "auto", maxWidth: "100%", width: "100%" }}
              />
            </div>
            <p className="text-slate-600 text-sm mt-4">Scan to receive {selectedCurrency}</p>
          </CardContent>
        </Card>

        {/* Address Display */}
        <Card className="bg-white/70 backdrop-blur-sm border-0 shadow-xl">
          <CardContent className="p-6">
            <Label className="text-slate-700 font-medium mb-3 block">Wallet Address</Label>
            <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-xl border-2 border-slate-200">
              <code className="text-sm flex-1 break-all font-mono text-slate-800">
                {selectedWallet?.address || 'No address available'}
              </code>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={copyAddress}
                className="hover:bg-blue-100 text-blue-600"
              >
                <Copy className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Network Badge */}
        <div className="flex items-center justify-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-slate-100 rounded-full border border-slate-200">
            <div className={`w-3 h-3 bg-${networkColor}-500 rounded-full`}></div>
            <span className="text-sm font-medium text-slate-700">
              {selectedWallet?.network} Network
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-4">
          <Button 
            variant="outline" 
            onClick={onBack} 
            className="flex-1 h-12 border-2 border-slate-200 hover:border-slate-300 rounded-xl"
          >
            Back to Wallet
          </Button>
          <Button 
            onClick={copyAddress} 
            className="flex-1 h-12 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-semibold rounded-xl shadow-lg hover:shadow-xl transition-all duration-300"
          >
            <Copy className="h-4 w-4 mr-2" />
            Copy Address
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ReceiveCrypto;
