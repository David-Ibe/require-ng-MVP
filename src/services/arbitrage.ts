interface ExchangeRate {
  from: string;
  to: string;
  rate: number;
  source: string;
  timestamp: number;
}

interface ArbitrageOpportunity {
  fromCurrency: string;
  toCurrency: string;
  buyRate: number;
  sellRate: number;
  profitPercentage: number;
  profitAmount: number;
  buyExchange: string;
  sellExchange: string;
  timestamp: number;
}

class FXArbitrageEngine {
  private exchangeRates: Map<string, ExchangeRate[]> = new Map();
  private minProfitThreshold: number = 0.5; // 0.5% minimum profit
  private maxTradeAmount: number = 10000; // $10,000 max trade

  // Add exchange rate data
  addExchangeRate(from: string, to: string, rate: number, source: string) {
    const key = `${from}-${to}`;
    const rateData: ExchangeRate = {
      from,
      to,
      rate,
      source,
      timestamp: Date.now()
    };

    if (!this.exchangeRates.has(key)) {
      this.exchangeRates.set(key, []);
    }
    this.exchangeRates.get(key)!.push(rateData);
  }

  // Find arbitrage opportunities
  findArbitrageOpportunities(amount: number = 1000): ArbitrageOpportunity[] {
    const opportunities: ArbitrageOpportunity[] = [];
    const processedPairs = new Set<string>();

    for (const [key, rates] of this.exchangeRates) {
      if (rates.length < 2) continue;

      const [fromCurrency, toCurrency] = key.split('-');
      const reverseKey = `${toCurrency}-${fromCurrency}`;

      // Avoid processing the same pair twice
      if (processedPairs.has(key) || processedPairs.has(reverseKey)) continue;
      processedPairs.add(key);
      processedPairs.add(reverseKey);

      // Get rates for both directions
      const forwardRates = rates.filter(r => r.timestamp > Date.now() - 300000); // Last 5 minutes
      const reverseRates = this.exchangeRates.get(reverseKey)?.filter(r => r.timestamp > Date.now() - 300000) || [];

      if (forwardRates.length === 0 || reverseRates.length === 0) continue;

      // Find best buy and sell rates
      const bestForwardRate = Math.min(...forwardRates.map(r => r.rate));
      const bestReverseRate = Math.max(...reverseRates.map(r => r.rate));

      const forwardSource = forwardRates.find(r => r.rate === bestForwardRate)?.source || '';
      const reverseSource = reverseRates.find(r => r.rate === bestReverseRate)?.source || '';

      // Calculate potential profit
      const buyAmount = amount;
      const sellAmount = buyAmount * bestForwardRate;
      const finalAmount = sellAmount * bestReverseRate;
      const profitAmount = finalAmount - buyAmount;
      const profitPercentage = (profitAmount / buyAmount) * 100;

      // Check if profit meets threshold
      if (profitPercentage >= this.minProfitThreshold && profitAmount > 0) {
        opportunities.push({
          fromCurrency,
          toCurrency,
          buyRate: bestForwardRate,
          sellRate: bestReverseRate,
          profitPercentage,
          profitAmount,
          buyExchange: forwardSource,
          sellExchange: reverseSource,
          timestamp: Date.now()
        });
      }
    }

    // Sort by profit percentage (highest first)
    return opportunities.sort((a, b) => b.profitPercentage - a.profitPercentage);
  }

  // Execute arbitrage trade
  async executeArbitrageTrade(opportunity: ArbitrageOpportunity, amount: number): Promise<boolean> {
    try {
      // Simulate trade execution
      console.log(`Executing arbitrage trade: ${amount} ${opportunity.fromCurrency} -> ${opportunity.toCurrency}`);
      console.log(`Expected profit: ${opportunity.profitAmount.toFixed(2)} ${opportunity.fromCurrency}`);
      
      // In a real implementation, this would:
      // 1. Place buy order on first exchange
      // 2. Wait for confirmation
      // 3. Place sell order on second exchange
      // 4. Wait for confirmation
      // 5. Calculate actual profit/loss

      // Simulate processing time
      await new Promise(resolve => setTimeout(resolve, 2000));

      return true;
    } catch (error) {
      console.error('Error executing arbitrage trade:', error);
      return false;
    }
  }

  // Get market analysis
  getMarketAnalysis(): {
    totalOpportunities: number;
    averageProfit: number;
    bestOpportunity: ArbitrageOpportunity | null;
    marketVolatility: number;
  } {
    const opportunities = this.findArbitrageOpportunities();
    
    if (opportunities.length === 0) {
      return {
        totalOpportunities: 0,
        averageProfit: 0,
        bestOpportunity: null,
        marketVolatility: 0
      };
    }

    const totalProfit = opportunities.reduce((sum, opp) => sum + opp.profitPercentage, 0);
    const averageProfit = totalProfit / opportunities.length;

    // Calculate market volatility (standard deviation of rates)
    const allRates = Array.from(this.exchangeRates.values()).flat().map(r => r.rate);
    const meanRate = allRates.reduce((sum, rate) => sum + rate, 0) / allRates.length;
    const variance = allRates.reduce((sum, rate) => sum + Math.pow(rate - meanRate, 2), 0) / allRates.length;
    const volatility = Math.sqrt(variance);

    return {
      totalOpportunities: opportunities.length,
      averageProfit,
      bestOpportunity: opportunities[0],
      marketVolatility: volatility
    };
  }

  // Set profit threshold
  setProfitThreshold(threshold: number) {
    this.minProfitThreshold = threshold;
  }

  // Set max trade amount
  setMaxTradeAmount(amount: number) {
    this.maxTradeAmount = amount;
  }

  // Clear old rates (older than 1 hour)
  clearOldRates() {
    const oneHourAgo = Date.now() - 3600000;
    
    for (const [key, rates] of this.exchangeRates) {
      const filteredRates = rates.filter(rate => rate.timestamp > oneHourAgo);
      this.exchangeRates.set(key, filteredRates);
    }
  }
}

export default FXArbitrageEngine;
