import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ArrowRight, DollarSign, TrendingUp, Shield, Zap } from 'lucide-react';

interface PricingTransparencyProps {
  transferAmount?: number;
  transferFee?: number;
  cryptoProfit?: number;
  className?: string;
}

const PricingTransparency: React.FC<PricingTransparencyProps> = ({
  transferAmount = 0,
  transferFee = 0,
  cryptoProfit = 0,
  className = ""
}) => {
  const savingsPercentage = transferAmount > 0 ? ((cryptoProfit - transferFee) / transferAmount) * 100 : 0;
  
  return (
    <Card className={`border-brand-green/20 bg-gradient-to-br from-brand-green/5 to-brand-blue/5 ${className}`}>
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2 text-lg">
          <DollarSign className="h-5 w-5 text-brand-green" />
          How We Keep Your Fees Low
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Business Model Explanation */}
        <div className="space-y-3">
          <p className="text-sm text-brand-charcoal-light leading-relaxed">
            Require.ng uses a unique <strong>profit-for-subsidy</strong> model. Our crypto arbitrage engine 
            generates profit that we use to subsidize your international transfer fees.
          </p>
          
          {/* Value Proposition Pills */}
          <div className="flex flex-wrap gap-2">
            <Badge variant="secondary" className="bg-brand-green/10 text-brand-green border-brand-green/20">
              <Zap className="h-3 w-3 mr-1" />
              50-80% Lower Fees
            </Badge>
            <Badge variant="secondary" className="bg-brand-blue/10 text-brand-blue border-brand-blue/20">
              <Shield className="h-3 w-3 mr-1" />
              Bank-Level Security
            </Badge>
            <Badge variant="secondary" className="bg-brand-orange/10 text-brand-orange border-brand-orange/20">
              <TrendingUp className="h-3 w-3 mr-1" />
              Instant Transfers
            </Badge>
          </div>
        </div>

        {/* How It Works */}
        <div className="space-y-3">
          <h4 className="font-semibold text-brand-charcoal-dark">How It Works:</h4>
          <div className="space-y-2 text-sm">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-brand-green rounded-full"></div>
              <span>You send money internationally with minimal fees (1%)</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-brand-blue rounded-full"></div>
              <span>Our crypto arbitrage engine generates profit from crypto conversions</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-brand-orange rounded-full"></div>
              <span>This profit subsidizes your transfer fees, keeping them low</span>
            </div>
          </div>
        </div>

        {/* Competitive Comparison */}
        <div className="space-y-3">
          <h4 className="font-semibold text-brand-charcoal-dark">vs Traditional Remittance:</h4>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="space-y-1">
              <div className="font-medium text-red-600">Traditional Services</div>
              <div className="text-brand-charcoal-light">• 3-5% fees</div>
              <div className="text-brand-charcoal-light">• 3-5 business days</div>
              <div className="text-brand-charcoal-light">• Hidden charges</div>
            </div>
            <div className="space-y-1">
              <div className="font-medium text-brand-green">Require.ng</div>
              <div className="text-brand-charcoal-light">• 1% fees</div>
              <div className="text-brand-charcoal-light">• Instant transfers</div>
              <div className="text-brand-charcoal-light">• Transparent pricing</div>
            </div>
          </div>
        </div>

        {/* Learn More Link */}
        <div className="pt-2 border-t border-gray-200">
          <button className="text-brand-blue hover:text-brand-blue-dark text-sm font-medium flex items-center gap-1 transition-colors">
            Learn more about our model
            <ArrowRight className="h-3 w-3" />
          </button>
        </div>
      </CardContent>
    </Card>
  );
};

export default PricingTransparency;
