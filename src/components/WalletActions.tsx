import React from 'react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Send, ArrowDownLeft, Plus, Minus, ArrowRight, Wallet, Globe } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

interface WalletActionsProps {
  className?: string;
}

const WalletActions: React.FC<WalletActionsProps> = ({ className }) => {
  const navigate = useNavigate();

  const handleActionClick = (action: string) => {
    switch (action) {
      case 'require-pay':
        navigate('/send-money');
        break;
      case 'send':
        navigate('/send-crypto');
        break;
      case 'receive':
        navigate('/deposit-crypto');
        break;
      case 'buy':
        navigate('/buy-crypto');
        break;
      case 'sell':
        navigate('/sell-crypto');
        break;
      case 'swap':
        navigate('/swap-crypto');
        break;
      default:
        toast.info(`${action.charAt(0).toUpperCase() + action.slice(1)} functionality coming soon!`);
    }
  };

  const actions = [
    {
      id: 'require-pay',
      label: 'Require Pay',
      icon: Globe,
      color: 'bg-brand-blue hover:bg-brand-blue-dark',
      description: 'Cross-border remittance service'
    },
    {
      id: 'send',
      label: 'Send',
      icon: Send,
      color: 'bg-blue-600 hover:bg-blue-700',
      description: 'Send crypto to any wallet'
    },
    {
      id: 'receive',
      label: 'Deposit',
      icon: ArrowDownLeft,
      color: 'bg-green-600 hover:bg-green-700',
      description: 'Receive payments'
    },
    {
      id: 'buy',
      label: 'Buy',
      icon: Plus,
      color: 'bg-orange-600 hover:bg-orange-700',
      description: 'Buy cryptocurrency'
    },
    {
      id: 'sell',
      label: 'Sell',
      icon: Minus,
      color: 'bg-red-600 hover:bg-red-700',
      description: 'Sell cryptocurrency'
    },
    {
      id: 'swap',
      label: 'Swap',
      icon: ArrowRight,
      color: 'bg-purple-600 hover:bg-purple-700',
      description: 'Exchange currencies'
    }
  ];

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Wallet className="h-5 w-5 text-blue-600" />
          Quick Actions
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {actions.map((action) => {
            const IconComponent = action.icon;
            return (
              <Button
                key={action.id}
                onClick={() => handleActionClick(action.id)}
                className={`h-20 flex flex-col items-center justify-center gap-2 ${action.color} text-white`}
                title={action.description}
              >
                <IconComponent className="h-6 w-6" />
                <span className="text-sm font-medium">{action.label}</span>
              </Button>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
};

export default WalletActions;
