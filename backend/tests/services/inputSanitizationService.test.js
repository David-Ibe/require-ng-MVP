const InputSanitizationService = require('../../services/inputSanitizationService');

describe('InputSanitizationService', () => {
  let inputSanitizer;
  
  beforeEach(() => {
    inputSanitizer = new InputSanitizationService();
  });
  
  describe('sanitizeInput', () => {
    it('should sanitize email input', () => {
      const email = 'test@example.com';
      const result = inputSanitizer.sanitizeInput(email, 'email');
      
      expect(result).toBe(email);
    });
    
    it('should reject invalid email', () => {
      const invalidEmail = 'invalid-email';
      
      expect(() => inputSanitizer.sanitizeInput(invalidEmail, 'email'))
        .toThrow('Invalid email format');
    });
    
    it('should sanitize phone number', () => {
      const phone = '+1234567890';
      const result = inputSanitizer.sanitizeInput(phone, 'phone');
      
      expect(result).toBeDefined();
    });
    
    it('should sanitize crypto address', () => {
      const address = '0x742d35Cc6634C0532925a3b8D4C9db96C4b4d8b6';
      const result = inputSanitizer.sanitizeInput(address, 'address');
      
      expect(result).toBe(address);
    });
    
    it('should reject invalid crypto address', () => {
      const invalidAddress = 'invalid-address';
      
      expect(() => inputSanitizer.sanitizeInput(invalidAddress, 'address'))
        .toThrow('Invalid cryptocurrency address');
    });
    
    it('should sanitize amount', () => {
      const amount = '1.5';
      const result = inputSanitizer.sanitizeInput(amount, 'amount');
      
      expect(result).toBe('1.50000000');
    });
    
    it('should reject invalid amount', () => {
      const invalidAmount = '-1.5';
      
      expect(() => inputSanitizer.sanitizeInput(invalidAmount, 'amount'))
        .toThrow('Invalid amount format');
    });
    
    it('should sanitize currency code', () => {
      const currency = 'btc';
      const result = inputSanitizer.sanitizeInput(currency, 'currency');
      
      expect(result).toBe('BTC');
    });
    
    it('should reject invalid currency', () => {
      const invalidCurrency = 'INVALID';
      
      expect(() => inputSanitizer.sanitizeInput(invalidCurrency, 'currency'))
        .toThrow('Invalid currency code');
    });
    
    it('should sanitize text input', () => {
      const text = '  Test Text  ';
      const result = inputSanitizer.sanitizeInput(text, 'text');
      
      expect(result).toBe('Test Text');
    });
    
    it('should handle null values with allowNull option', () => {
      const result = inputSanitizer.sanitizeInput(null, 'text', { allowNull: true });
      
      expect(result).toBeNull();
    });
    
    it('should enforce max length', () => {
      const longText = 'a'.repeat(100);
      
      expect(() => inputSanitizer.sanitizeInput(longText, 'text', { maxLength: 50 }))
        .toThrow('Input exceeds maximum length of 50');
    });
    
    it('should enforce min length', () => {
      const shortText = 'a';
      
      expect(() => inputSanitizer.sanitizeInput(shortText, 'text', { minLength: 5 }))
        .toThrow('Input below minimum length of 5');
    });
  });
  
  describe('sanitizeObject', () => {
    it('should sanitize object with multiple fields', () => {
      const obj = {
        email: 'test@example.com',
        amount: '1.5',
        currency: 'btc'
      };
      
      const schema = {
        email: { type: 'email' },
        amount: { type: 'amount' },
        currency: { type: 'currency' }
      };
      
      const result = inputSanitizer.sanitizeObject(obj, schema);
      
      expect(result.email).toBe('test@example.com');
      expect(result.amount).toBe('1.50000000');
      expect(result.currency).toBe('BTC');
    });
    
    it('should throw error for invalid fields', () => {
      const obj = {
        email: 'invalid-email',
        amount: '1.5'
      };
      
      const schema = {
        email: { type: 'email' },
        amount: { type: 'amount' }
      };
      
      expect(() => inputSanitizer.sanitizeObject(obj, schema))
        .toThrow('Validation errors');
    });
  });
  
  describe('sanitizeWalletCreationRequest', () => {
    it('should sanitize valid wallet creation request', () => {
      const request = {
        cryptoType: 'btc'
      };
      
      const result = inputSanitizer.sanitizeWalletCreationRequest(request);
      
      expect(result.cryptoType).toBe('BTC');
    });
    
    it('should reject invalid crypto type', () => {
      const request = {
        cryptoType: 'INVALID'
      };
      
      expect(() => inputSanitizer.sanitizeWalletCreationRequest(request))
        .toThrow('Invalid currency code');
    });
  });
  
  describe('sanitizeTransactionRequest', () => {
    it('should sanitize valid transaction request', () => {
      const request = {
        amount: '1.5',
        currency: 'btc',
        recipientAddress: '0x742d35Cc6634C0532925a3b8D4C9db96C4b4d8b6',
        memo: 'Test transaction'
      };
      
      const result = inputSanitizer.sanitizeTransactionRequest(request);
      
      expect(result.amount).toBe('1.50000000');
      expect(result.currency).toBe('BTC');
      expect(result.recipientAddress).toBe('0x742d35Cc6634C0532925a3b8D4C9db96C4b4d8b6');
      expect(result.memo).toBe('Test transaction');
    });
    
    it('should reject invalid transaction request', () => {
      const request = {
        amount: '-1.5',
        currency: 'btc',
        recipientAddress: 'invalid-address'
      };
      
      expect(() => inputSanitizer.sanitizeTransactionRequest(request))
        .toThrow('Validation errors');
    });
  });
  
  describe('sanitizeUserRegistrationRequest', () => {
    it('should sanitize valid registration request', () => {
      const request = {
        email: 'test@example.com',
        password: 'SecurePass123!',
        firstName: 'John',
        lastName: 'Doe',
        phone: '+1234567890'
      };
      
      const result = inputSanitizer.sanitizeUserRegistrationRequest(request);
      
      expect(result.email).toBe('test@example.com');
      expect(result.firstName).toBe('John');
      expect(result.lastName).toBe('Doe');
      expect(result.phone).toBeDefined();
    });
    
    it('should reject invalid registration request', () => {
      const request = {
        email: 'invalid-email',
        password: 'weak',
        firstName: '',
        lastName: 'Doe'
      };
      
      expect(() => inputSanitizer.sanitizeUserRegistrationRequest(request))
        .toThrow('Validation errors');
    });
  });
  
  describe('isValidCryptoAddress', () => {
    it('should validate Bitcoin addresses', () => {
      const btcAddress = '1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa';
      expect(inputSanitizer.isValidCryptoAddress(btcAddress)).toBe(true);
    });
    
    it('should validate Ethereum addresses', () => {
      const ethAddress = '0x742d35Cc6634C0532925a3b8D4C9db96C4b4d8b6';
      expect(inputSanitizer.isValidCryptoAddress(ethAddress)).toBe(true);
    });
    
    it('should validate TRON addresses', () => {
      const trxAddress = 'TLyqzVGLV1srkB7dToTAEqgDSfPtXRJZYH';
      expect(inputSanitizer.isValidCryptoAddress(trxAddress)).toBe(true);
    });
    
    it('should reject invalid addresses', () => {
      const invalidAddress = 'invalid-address';
      expect(inputSanitizer.isValidCryptoAddress(invalidAddress)).toBe(false);
    });
    
    it('should reject null or undefined addresses', () => {
      expect(inputSanitizer.isValidCryptoAddress(null)).toBe(false);
      expect(inputSanitizer.isValidCryptoAddress(undefined)).toBe(false);
    });
  });
  
  describe('isValidCurrency', () => {
    it('should validate supported cryptocurrencies', () => {
      expect(inputSanitizer.isValidCurrency('BTC')).toBe(true);
      expect(inputSanitizer.isValidCurrency('ETH')).toBe(true);
      expect(inputSanitizer.isValidCurrency('USDT')).toBe(true);
      expect(inputSanitizer.isValidCurrency('USDC-ETH')).toBe(true);
    });
    
    it('should validate fiat currencies', () => {
      expect(inputSanitizer.isValidCurrency('NGN')).toBe(true);
      expect(inputSanitizer.isValidCurrency('USD')).toBe(true);
      expect(inputSanitizer.isValidCurrency('EUR')).toBe(true);
    });
    
    it('should reject invalid currencies', () => {
      expect(inputSanitizer.isValidCurrency('INVALID')).toBe(false);
      expect(inputSanitizer.isValidCurrency('')).toBe(false);
      expect(inputSanitizer.isValidCurrency(null)).toBe(false);
    });
  });
  
  describe('sanitizeSQLParams', () => {
    it('should sanitize SQL parameters', () => {
      const params = {
        name: "John'; DROP TABLE users; --",
        email: 'test@example.com',
        amount: 100
      };
      
      const result = inputSanitizer.sanitizeSQLParams(params);
      
      expect(result.name).not.toContain("';");
      expect(result.name).not.toContain('DROP');
      expect(result.email).toBe('test@example.com');
      expect(result.amount).toBe(100);
    });
  });
  
  describe('validatePasswordStrength', () => {
    it('should validate strong password', () => {
      const strongPassword = 'StrongPass123!';
      const result = inputSanitizer.validatePasswordStrength(strongPassword);
      
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });
    
    it('should reject weak password', () => {
      const weakPassword = 'weak';
      const result = inputSanitizer.validatePasswordStrength(weakPassword);
      
      expect(result.isValid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });
    
    it('should require uppercase letter', () => {
      const password = 'lowercase123!';
      const result = inputSanitizer.validatePasswordStrength(password);
      
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Password must contain at least one uppercase letter');
    });
    
    it('should require lowercase letter', () => {
      const password = 'UPPERCASE123!';
      const result = inputSanitizer.validatePasswordStrength(password);
      
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Password must contain at least one lowercase letter');
    });
    
    it('should require number', () => {
      const password = 'NoNumbers!';
      const result = inputSanitizer.validatePasswordStrength(password);
      
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Password must contain at least one number');
    });
    
    it('should require special character', () => {
      const password = 'NoSpecialChars123';
      const result = inputSanitizer.validatePasswordStrength(password);
      
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Password must contain at least one special character');
    });
  });
  
  describe('removeXSS', () => {
    it('should remove script tags', () => {
      const maliciousInput = '<script>alert("xss")</script>Safe content';
      const result = inputSanitizer.removeXSS(maliciousInput);
      
      expect(result).not.toContain('<script>');
      expect(result).toContain('Safe content');
    });
    
    it('should remove iframe tags', () => {
      const maliciousInput = '<iframe src="malicious.com"></iframe>Safe content';
      const result = inputSanitizer.removeXSS(maliciousInput);
      
      expect(result).not.toContain('<iframe>');
      expect(result).toContain('Safe content');
    });
    
    it('should remove javascript: protocol', () => {
      const maliciousInput = 'javascript:alert("xss")';
      const result = inputSanitizer.removeXSS(maliciousInput);
      
      expect(result).not.toContain('javascript:');
    });
    
    it('should remove event handlers', () => {
      const maliciousInput = '<img onerror="alert(\'xss\')" src="x">';
      const result = inputSanitizer.removeXSS(maliciousInput);
      
      expect(result).not.toContain('onerror=');
    });
  });
  
  describe('getStats', () => {
    it('should return sanitization statistics', () => {
      const stats = inputSanitizer.getStats();
      
      expect(stats).toBeDefined();
      expect(stats.rulesCount).toBeGreaterThan(0);
      expect(stats.supportedTypes).toContain('email');
      expect(stats.supportedTypes).toContain('phone');
      expect(stats.supportedTypes).toContain('address');
    });
  });
});
