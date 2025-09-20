const axios = require('axios');
const SecureLoggingService = require('./secureLoggingService');

/**
 * Fiat On-Ramp Integration Service
 * Handles integration with fiat payment providers for buying crypto
 * Supports Transak, MoonPay, Ramp, and other major providers
 */
class FiatOnRampService {
  constructor() {
    this.secureLogger = new SecureLoggingService();
    
    // Payment provider configurations
    this.providers = {
      transak: {
        apiKey: process.env.TRANSAK_API_KEY,
        secretKey: process.env.TRANSAK_SECRET_KEY,
        baseUrl: process.env.TRANSAK_BASE_URL || 'https://api.transak.com/api/v1',
        widgetUrl: 'https://global.transak.com',
        supportedCountries: ['NG', 'US', 'GB', 'CA', 'AU', 'DE', 'FR', 'IT', 'ES', 'NL']
      },
      moonpay: {
        apiKey: process.env.MOONPAY_API_KEY,
        secretKey: process.env.MOONPAY_SECRET_KEY,
        baseUrl: process.env.MOONPAY_BASE_URL || 'https://api.moonpay.com/v1',
        widgetUrl: 'https://buy.moonpay.com',
        supportedCountries: ['NG', 'US', 'GB', 'CA', 'AU', 'DE', 'FR', 'IT', 'ES', 'NL']
      },
      ramp: {
        apiKey: process.env.RAMP_API_KEY,
        secretKey: process.env.RAMP_SECRET_KEY,
        baseUrl: process.env.RAMP_BASE_URL || 'https://api.ramp.network/api/v1',
        widgetUrl: 'https://buy.ramp.network',
        supportedCountries: ['NG', 'US', 'GB', 'CA', 'AU', 'DE', 'FR', 'IT', 'ES', 'NL']
      }
    };
    
    // Supported payment methods
    this.paymentMethods = {
      'NG': ['bank_transfer', 'card', 'mobile_money'],
      'US': ['bank_transfer', 'card', 'ach'],
      'GB': ['bank_transfer', 'card', 'faster_payments'],
      'CA': ['bank_transfer', 'card', 'interac'],
      'AU': ['bank_transfer', 'card', 'payid'],
      'DE': ['bank_transfer', 'card', 'sepa'],
      'FR': ['bank_transfer', 'card', 'sepa'],
      'IT': ['bank_transfer', 'card', 'sepa'],
      'ES': ['bank_transfer', 'card', 'sepa'],
      'NL': ['bank_transfer', 'card', 'sepa']
    };
  }

  /**
   * Initiate fiat to crypto purchase
   */
  async initiatePurchase(userId, cryptoType, fiatAmount, fiatCurrency, paymentMethod, userInfo) {
    try {
      this.secureLogger.transaction('FIAT_PURCHASE_START', userId, {
        cryptoType,
        fiatAmount,
        fiatCurrency,
        paymentMethod
      });

      // Validate user info
      this.validateUserInfo(userInfo);
      
      // Get best provider for user's country
      const provider = this.getBestProvider(userInfo.country, paymentMethod);
      if (!provider) {
        throw new Error(`No payment provider available for ${userInfo.country} with ${paymentMethod}`);
      }

      // Create purchase order
      const orderData = await this.createPurchaseOrder(
        provider,
        userId,
        cryptoType,
        fiatAmount,
        fiatCurrency,
        paymentMethod,
        userInfo
      );

      this.secureLogger.transaction('FIAT_PURCHASE_ORDER_CREATED', userId, {
        provider: provider.name,
        orderId: orderData.orderId,
        cryptoType,
        fiatAmount
      });

      return {
        success: true,
        orderId: orderData.orderId,
        provider: provider.name,
        paymentUrl: orderData.paymentUrl,
        widgetUrl: orderData.widgetUrl,
        cryptoType,
        fiatAmount,
        fiatCurrency,
        estimatedCryptoAmount: orderData.estimatedCryptoAmount,
        exchangeRate: orderData.exchangeRate,
        fees: orderData.fees,
        expiresAt: orderData.expiresAt,
        status: 'pending_payment'
      };

    } catch (error) {
      this.secureLogger.error('Fiat purchase initiation failed:', {
        userId: this.secureLogger.hashUserId(userId),
        cryptoType,
        error: error.message
      });
      
      throw new Error(`Failed to initiate purchase: ${error.message}`);
    }
  }

  /**
   * Create purchase order with provider
   */
  async createPurchaseOrder(provider, userId, cryptoType, fiatAmount, fiatCurrency, paymentMethod, userInfo) {
    switch (provider.name) {
      case 'transak':
        return await this.createTransakOrder(userId, cryptoType, fiatAmount, fiatCurrency, paymentMethod, userInfo);
      case 'moonpay':
        return await this.createMoonPayOrder(userId, cryptoType, fiatAmount, fiatCurrency, paymentMethod, userInfo);
      case 'ramp':
        return await this.createRampOrder(userId, cryptoType, fiatAmount, fiatCurrency, paymentMethod, userInfo);
      default:
        throw new Error(`Provider ${provider.name} not implemented`);
    }
  }

  /**
   * Create Transak order
   */
  async createTransakOrder(userId, cryptoType, fiatAmount, fiatCurrency, paymentMethod, userInfo) {
    try {
      const config = this.providers.transak;
      
      const orderData = {
        walletAddress: userInfo.walletAddress,
        fiatCurrency: fiatCurrency.toUpperCase(),
        cryptoCurrency: cryptoType.toUpperCase(),
        fiatAmount: fiatAmount,
        paymentMethod: paymentMethod,
        userInfo: {
          firstName: userInfo.firstName,
          lastName: userInfo.lastName,
          email: userInfo.email,
          mobileNumber: userInfo.phone,
          address: userInfo.address,
          city: userInfo.city,
          state: userInfo.state,
          postCode: userInfo.postalCode,
          countryCode: userInfo.country
        },
        redirectURL: `${process.env.FRONTEND_URL}/purchase/success`,
        themeColor: '#3B82F6'
      };

      const response = await axios.post(`${config.baseUrl}/orders`, orderData, {
        headers: {
          'Authorization': `Bearer ${config.apiKey}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.data && response.data.data) {
        const order = response.data.data;
        return {
          orderId: order.id,
          paymentUrl: order.paymentLink,
          widgetUrl: `${config.widgetUrl}?orderId=${order.id}`,
          estimatedCryptoAmount: order.cryptoAmount,
          exchangeRate: order.exchangeRate,
          fees: {
            providerFee: order.fee,
            networkFee: order.networkFee,
            totalFee: order.totalFee
          },
          expiresAt: order.expiresAt
        };
      }

      throw new Error('Invalid response from Transak');

    } catch (error) {
      this.secureLogger.error('Transak order creation failed:', { error: error.message });
      throw new Error(`Transak order failed: ${error.message}`);
    }
  }

  /**
   * Create MoonPay order
   */
  async createMoonPayOrder(userId, cryptoType, fiatAmount, fiatCurrency, paymentMethod, userInfo) {
    try {
      const config = this.providers.moonpay;
      
      const orderData = {
        walletAddress: userInfo.walletAddress,
        currencyCode: cryptoType.toUpperCase(),
        baseCurrencyAmount: fiatAmount,
        baseCurrencyCode: fiatCurrency.toUpperCase(),
        paymentMethod: paymentMethod,
        externalCustomerId: userId.toString(),
        customer: {
          firstName: userInfo.firstName,
          lastName: userInfo.lastName,
          email: userInfo.email,
          phone: userInfo.phone,
          address: {
            address1: userInfo.address,
            city: userInfo.city,
            state: userInfo.state,
            postCode: userInfo.postalCode,
            country: userInfo.country
          }
        },
        redirectUrl: `${process.env.FRONTEND_URL}/purchase/success`
      };

      const response = await axios.post(`${config.baseUrl}/transactions`, orderData, {
        headers: {
          'Authorization': `Bearer ${config.apiKey}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.data) {
        const transaction = response.data;
        return {
          orderId: transaction.id,
          paymentUrl: transaction.url,
          widgetUrl: `${config.widgetUrl}?transactionId=${transaction.id}`,
          estimatedCryptoAmount: transaction.quoteCurrencyAmount,
          exchangeRate: transaction.quoteCurrencyPrice,
          fees: {
            providerFee: transaction.feeAmount,
            networkFee: transaction.networkFeeAmount,
            totalFee: transaction.totalFeeAmount
          },
          expiresAt: transaction.expiresAt
        };
      }

      throw new Error('Invalid response from MoonPay');

    } catch (error) {
      this.secureLogger.error('MoonPay order creation failed:', { error: error.message });
      throw new Error(`MoonPay order failed: ${error.message}`);
    }
  }

  /**
   * Create Ramp order
   */
  async createRampOrder(userId, cryptoType, fiatAmount, fiatCurrency, paymentMethod, userInfo) {
    try {
      const config = this.providers.ramp;
      
      const orderData = {
        userAddress: userInfo.walletAddress,
        swapAsset: cryptoType.toUpperCase(),
        swapAmount: fiatAmount,
        fiatCurrency: fiatCurrency.toUpperCase(),
        fiatValue: fiatAmount,
        userEmailAddress: userInfo.email,
        selectedCountryCode: userInfo.country,
        defaultAsset: cryptoType.toUpperCase(),
        finalUrl: `${process.env.FRONTEND_URL}/purchase/success`
      };

      const response = await axios.post(`${config.baseUrl}/host-api/create-purchase`, orderData, {
        headers: {
          'Authorization': `Bearer ${config.apiKey}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.data && response.data.purchase) {
        const purchase = response.data.purchase;
        return {
          orderId: purchase.id,
          paymentUrl: purchase.purchaseViewToken,
          widgetUrl: `${config.widgetUrl}?purchaseToken=${purchase.purchaseViewToken}`,
          estimatedCryptoAmount: purchase.asset.amount,
          exchangeRate: purchase.asset.price,
          fees: {
            providerFee: purchase.asset.fee,
            networkFee: purchase.asset.networkFee,
            totalFee: purchase.asset.totalFee
          },
          expiresAt: purchase.expiresAt
        };
      }

      throw new Error('Invalid response from Ramp');

    } catch (error) {
      this.secureLogger.error('Ramp order creation failed:', { error: error.message });
      throw new Error(`Ramp order failed: ${error.message}`);
    }
  }

  /**
   * Check purchase status
   */
  async checkPurchaseStatus(orderId, provider) {
    try {
      switch (provider) {
        case 'transak':
          return await this.checkTransakStatus(orderId);
        case 'moonpay':
          return await this.checkMoonPayStatus(orderId);
        case 'ramp':
          return await this.checkRampStatus(orderId);
        default:
          throw new Error(`Provider ${provider} not implemented`);
      }
    } catch (error) {
      this.secureLogger.error('Error checking purchase status:', { error: error.message });
      return { status: 'unknown', error: error.message };
    }
  }

  /**
   * Check Transak order status
   */
  async checkTransakStatus(orderId) {
    try {
      const config = this.providers.transak;
      const response = await axios.get(`${config.baseUrl}/orders/${orderId}`, {
        headers: {
          'Authorization': `Bearer ${config.apiKey}`
        }
      });

      if (response.data && response.data.data) {
        const order = response.data.data;
        return {
          status: this.mapTransakStatus(order.status),
          cryptoAmount: order.cryptoAmount,
          fiatAmount: order.fiatAmount,
          transactionHash: order.transactionHash,
          completedAt: order.completedAt
        };
      }

      return { status: 'unknown' };
    } catch (error) {
      return { status: 'error', error: error.message };
    }
  }

  /**
   * Check MoonPay transaction status
   */
  async checkMoonPayStatus(transactionId) {
    try {
      const config = this.providers.moonpay;
      const response = await axios.get(`${config.baseUrl}/transactions/${transactionId}`, {
        headers: {
          'Authorization': `Bearer ${config.apiKey}`
        }
      });

      if (response.data) {
        const transaction = response.data;
        return {
          status: this.mapMoonPayStatus(transaction.status),
          cryptoAmount: transaction.quoteCurrencyAmount,
          fiatAmount: transaction.baseCurrencyAmount,
          transactionHash: transaction.cryptoTransactionId,
          completedAt: transaction.completedAt
        };
      }

      return { status: 'unknown' };
    } catch (error) {
      return { status: 'error', error: error.message };
    }
  }

  /**
   * Check Ramp purchase status
   */
  async checkRampStatus(purchaseId) {
    try {
      const config = this.providers.ramp;
      const response = await axios.get(`${config.baseUrl}/host-api/purchases/${purchaseId}`, {
        headers: {
          'Authorization': `Bearer ${config.apiKey}`
        }
      });

      if (response.data && response.data.purchase) {
        const purchase = response.data.purchase;
        return {
          status: this.mapRampStatus(purchase.status),
          cryptoAmount: purchase.asset.amount,
          fiatAmount: purchase.fiatValue,
          transactionHash: purchase.asset.transactionHash,
          completedAt: purchase.completedAt
        };
      }

      return { status: 'unknown' };
    } catch (error) {
      return { status: 'error', error: error.message };
    }
  }

  /**
   * Get best provider for country and payment method
   */
  getBestProvider(country, paymentMethod) {
    const availableProviders = Object.entries(this.providers).filter(([name, config]) => {
      return config.apiKey && config.supportedCountries.includes(country);
    });

    // Simple logic to select best provider
    // In production, you'd have more sophisticated selection criteria
    if (availableProviders.length > 0) {
      const [name, config] = availableProviders[0];
      return { name, ...config };
    }

    return null;
  }

  /**
   * Validate user information
   */
  validateUserInfo(userInfo) {
    const requiredFields = ['firstName', 'lastName', 'email', 'country', 'walletAddress'];
    
    for (const field of requiredFields) {
      if (!userInfo[field]) {
        throw new Error(`Missing required field: ${field}`);
      }
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(userInfo.email)) {
      throw new Error('Invalid email format');
    }

    // Validate country code
    if (userInfo.country.length !== 2) {
      throw new Error('Invalid country code');
    }
  }

  /**
   * Map provider status to our status
   */
  mapTransakStatus(status) {
    const statusMap = {
      'PENDING_PAYMENT_FROM_USER': 'pending_payment',
      'ON_HOLD_PENDING_DELIVERY_FROM_TRANSAK': 'processing',
      'PENDING_DELIVERY_FROM_TRANSAK': 'processing',
      'ON_HOLD_PENDING_DELIVERY_FROM_USER': 'processing',
      'PENDING_DELIVERY_FROM_USER': 'processing',
      'COMPLETED': 'completed',
      'CANCELLED': 'cancelled',
      'FAILED': 'failed'
    };
    
    return statusMap[status] || 'unknown';
  }

  mapMoonPayStatus(status) {
    const statusMap = {
      'waitingPayment': 'pending_payment',
      'pending': 'processing',
      'waitingAuthorization': 'processing',
      'waitingCard3DS': 'processing',
      'waitingDelivery': 'processing',
      'completed': 'completed',
      'cancelled': 'cancelled',
      'failed': 'failed'
    };
    
    return statusMap[status] || 'unknown';
  }

  mapRampStatus(status) {
    const statusMap = {
      'PENDING': 'pending_payment',
      'PROCESSING': 'processing',
      'COMPLETED': 'completed',
      'CANCELLED': 'cancelled',
      'FAILED': 'failed'
    };
    
    return statusMap[status] || 'unknown';
  }

  /**
   * Get supported payment methods for country
   */
  getSupportedPaymentMethods(country) {
    return this.paymentMethods[country] || [];
  }

  /**
   * Get supported countries
   */
  getSupportedCountries() {
    return Object.keys(this.paymentMethods);
  }

  /**
   * Get purchase history
   */
  async getPurchaseHistory(userId, limit = 20) {
    try {
      // In a real implementation, you'd query the database for purchase records
      // For now, return empty array
      return [];
    } catch (error) {
      this.secureLogger.error('Error getting purchase history:', { error: error.message });
      return [];
    }
  }
}

module.exports = FiatOnRampService;
