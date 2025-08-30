import React, { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useRealTimeRates } from '@/contexts/RealTimeRatesContext';
import { walletAPI } from '@/services/api';

const WalletDebug: React.FC = () => {
  const { user } = useAuth();
  const { rates, getCryptoPrice, getRate } = useRealTimeRates();
  const [walletData, setWalletData] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const testWalletData = async () => {
    if (!user?.id) return;
    
    try {
      setLoading(true);
      console.log('🧪 Testing wallet data...');
      
      const response = await walletAPI.getMe();
      console.log('📦 Raw API response:', response);
      
      setWalletData(response.data?.data || null);
      
      if (response.data?.data?.wallets) {
        console.log('✅ Wallets found:', response.data.data.wallets);
        
        // Test balance calculations
        let totalUSD = 0;
        response.data.data.wallets.forEach((wallet: any) => {
          const balance = parseFloat(wallet.balance || '0');
          const baseCrypto = wallet.cryptoType.split('-')[0];
          const cryptoPrice = getCryptoPrice(baseCrypto);
          const usdValue = balance * cryptoPrice;
          totalUSD += usdValue;
          
          console.log(`💰 ${baseCrypto}: ${balance} × $${cryptoPrice} = $${usdValue}`);
        });
        
        const usdToNgnRate = getRate('USD', 'NGN');
        const totalNGN = totalUSD * usdToNgnRate;
        
        console.log('💵 Total USD:', totalUSD);
        console.log('💱 USD to NGN rate:', usdToNgnRate);
        console.log('🇳🇬 Total NGN:', totalNGN);
      } else {
        console.log('⚠️ No wallets in response');
      }
    } catch (error) {
      console.error('❌ Error testing wallet data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    testWalletData();
  }, [user]);

  return (
    <div className="p-4 bg-yellow-100 border border-yellow-300 rounded-lg">
      <h3 className="font-bold text-yellow-800 mb-2">Wallet Debug Info</h3>
      <div className="text-sm text-yellow-700 space-y-1">
        <div>User ID: {user?.id || 'Not logged in'}</div>
        <div>Rates loaded: {Object.keys(rates).length > 0 ? 'Yes' : 'No'}</div>
        <div>Wallet data: {walletData ? 'Loaded' : 'Not loaded'}</div>
        <div>Wallets count: {walletData?.wallets?.length || 0}</div>
        <button 
          onClick={testWalletData}
          disabled={loading}
          className="mt-2 px-3 py-1 bg-yellow-600 text-white rounded text-xs"
        >
          {loading ? 'Testing...' : 'Test Wallet Data'}
        </button>
      </div>
    </div>
  );
};

export default WalletDebug;


