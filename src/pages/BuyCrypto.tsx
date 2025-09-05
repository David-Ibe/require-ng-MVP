import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ArrowLeft, Search, TrendingUp, TrendingDown, Coins } from 'lucide-react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { useScrollToTop } from '@/hooks';
import { useNavigate } from '@/contexts/AuthContext';

const BuyCrypto = () => {
  useScrollToTop();
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');

  const cryptocurrencies = [
    {
      id: 'bitcoin',
      name: 'Bitcoin',
      symbol: 'BTC',
      price: 43250.12,
      change24h: 2.5,
      icon: '₿',
      color: 'text-orange-500'
    },
    {
      id: 'ethereum',
      name: 'Ethereum',
      symbol: 'ETH',
      price: 2650.45,
      change24h: -1.2,
      icon: 'Ξ',
      color: 'text-blue-500'
    },
    {
      id: 'tether',
      name: 'Tether',
      symbol: 'USDT',
      price: 1.00,
      change24h: 0.1,
      icon: '₮',
      color: 'text-green-500'
    },
    {
      id: 'usd-coin',
      name: 'USD Coin',
      symbol: 'USDC',
      price: 1.00,
      change24h: 0.0,
      icon: '💵',
      color: 'text-blue-600'
    },
    {
      id: 'cardano',
      name: 'Cardano',
      symbol: 'ADA',
      price: 0.45,
      change24h: 3.2,
      icon: '₳',
      color: 'text-purple-500'
    },
    {
      id: 'solana',
      name: 'Solana',
      symbol: 'SOL',
      price: 98.75,
      change24h: -2.1,
      icon: '◎',
      color: 'text-purple-600'
    },
    {
      id: 'celo-dollar',
      name: 'Celo Dollar',
      symbol: 'CUSD',
      price: 1.00,
      change24h: 0.0,
      icon: '🌍',
      color: 'text-green-600'
    },
    {
      id: 'polygon',
      name: 'Polygon',
      symbol: 'MATIC',
      price: 0.85,
      change24h: 1.8,
      icon: '⬟',
      color: 'text-purple-700'
    }
  ];

  const filteredCryptos = cryptocurrencies.filter(crypto =>
    crypto.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    crypto.symbol.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const popularCryptos = filteredCryptos.slice(0, 4);
  const otherCryptos = filteredCryptos.slice(4);

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(price * 1525.99); // Convert USD to NGN
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <main className="max-w-4xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <Button
            variant="outline"
            onClick={() => navigate(-1)}
            className="mb-4 flex items-center gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">What do you want to buy?</h1>
          <p className="text-gray-600">Choose a cryptocurrency to purchase</p>
        </div>

        {/* Search Bar */}
        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
            <Input
              placeholder="Search cryptocurrencies..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        {/* Cryptocurrency List */}
        <Tabs defaultValue="popular" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="popular">Popular</TabsTrigger>
            <TabsTrigger value="other">Other</TabsTrigger>
          </TabsList>

          <TabsContent value="popular" className="space-y-4">
            {popularCryptos.map((crypto) => (
              <Card key={crypto.id} className="hover:shadow-md transition-shadow cursor-pointer">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className={`text-3xl ${crypto.color}`}>
                        {crypto.icon}
                      </div>
                      <div>
                        <h3 className="font-semibold text-gray-900">{crypto.name}</h3>
                        <p className="text-sm text-gray-500">{crypto.symbol}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-gray-900">{formatPrice(crypto.price)}</p>
                      <div className="flex items-center gap-1">
                        {crypto.change24h >= 0 ? (
                          <TrendingUp className="h-4 w-4 text-green-500" />
                        ) : (
                          <TrendingDown className="h-4 w-4 text-red-500" />
                        )}
                        <span className={`text-sm ${
                          crypto.change24h >= 0 ? 'text-green-600' : 'text-red-600'
                        }`}>
                          {crypto.change24h >= 0 ? '+' : ''}{crypto.change24h.toFixed(2)}%
                        </span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </TabsContent>

          <TabsContent value="other" className="space-y-4">
            {otherCryptos.map((crypto) => (
              <Card key={crypto.id} className="hover:shadow-md transition-shadow cursor-pointer">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className={`text-3xl ${crypto.color}`}>
                        {crypto.icon}
                      </div>
                      <div>
                        <h3 className="font-semibold text-gray-900">{crypto.name}</h3>
                        <p className="text-sm text-gray-500">{crypto.symbol}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-gray-900">{formatPrice(crypto.price)}</p>
                      <div className="flex items-center gap-1">
                        {crypto.change24h >= 0 ? (
                          <TrendingUp className="h-4 w-4 text-green-500" />
                        ) : (
                          <TrendingDown className="h-4 w-4 text-red-500" />
                        )}
                        <span className={`text-sm ${
                          crypto.change24h >= 0 ? 'text-green-600' : 'text-red-600'
                        }`}>
                          {crypto.change24h >= 0 ? '+' : ''}{crypto.change24h.toFixed(2)}%
                        </span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </TabsContent>
        </Tabs>

        {filteredCryptos.length === 0 && (
          <div className="text-center py-12">
            <Coins className="h-12 w-12 mx-auto mb-4 text-gray-300" />
            <p className="text-gray-500">No cryptocurrencies found</p>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default BuyCrypto;
