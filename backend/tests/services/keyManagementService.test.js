const KeyManagementService = require('../../services/keyManagementService');

describe('KeyManagementService', () => {
  let keyManagementService;
  
  beforeEach(() => {
    keyManagementService = new KeyManagementService();
  });
  
  afterEach(() => {
    // Clear key cache after each test
    keyManagementService.clearKeyCache();
  });
  
  describe('generateWallet', () => {
    it('should generate a wallet for supported cryptocurrency', async () => {
      const cryptoType = 'BTC';
      const userId = 'test-user-123';
      
      const walletData = await keyManagementService.generateWallet(cryptoType, userId);
      
      expect(walletData).toBeDefined();
      expect(walletData.userId).toBe(userId);
      expect(walletData.cryptoType).toBe(cryptoType);
      expect(walletData.address).toBeDefined();
      expect(walletData.encryptedSeedPhrase).toBeDefined();
      expect(walletData.network).toBeDefined();
      expect(walletData.isPermanent).toBe(true);
    });
    
    it('should throw error for unsupported cryptocurrency', async () => {
      const cryptoType = 'UNSUPPORTED';
      const userId = 'test-user-123';
      
      await expect(keyManagementService.generateWallet(cryptoType, userId))
        .rejects.toThrow('Unsupported cryptocurrency: UNSUPPORTED');
    });
    
    it('should generate different addresses for different users', async () => {
      const cryptoType = 'ETH';
      const userId1 = 'user-1';
      const userId2 = 'user-2';
      
      const wallet1 = await keyManagementService.generateWallet(cryptoType, userId1);
      const wallet2 = await keyManagementService.generateWallet(cryptoType, userId2);
      
      expect(wallet1.address).not.toBe(wallet2.address);
    });
    
    it('should generate consistent address for same user and crypto type', async () => {
      const cryptoType = 'BTC';
      const userId = 'test-user-123';
      
      const wallet1 = await keyManagementService.generateWallet(cryptoType, userId);
      const wallet2 = await keyManagementService.generateWallet(cryptoType, userId);
      
      expect(wallet1.address).toBe(wallet2.address);
    });
  });
  
  describe('getTemporaryPrivateKey', () => {
    it('should return private key for valid crypto type and user', async () => {
      const cryptoType = 'ETH';
      const userId = 'test-user-123';
      const encryptedSeedPhrase = {
        encrypted: 'test-encrypted-seed',
        iv: 'test-iv',
        authTag: 'test-auth-tag'
      };
      
      // Mock the decryptSeedPhrase method
      keyManagementService.decryptSeedPhrase = jest.fn().mockReturnValue('test seed phrase');
      keyManagementService.derivePrivateKeyFromSeed = jest.fn().mockResolvedValue('test-private-key');
      
      const privateKey = await keyManagementService.getTemporaryPrivateKey(
        cryptoType, 
        userId, 
        encryptedSeedPhrase
      );
      
      expect(privateKey).toBe('test-private-key');
      expect(keyManagementService.decryptSeedPhrase).toHaveBeenCalledWith(encryptedSeedPhrase, userId);
      expect(keyManagementService.derivePrivateKeyFromSeed).toHaveBeenCalledWith('test seed phrase', cryptoType);
    });
    
    it('should cache private key temporarily', async () => {
      const cryptoType = 'BTC';
      const userId = 'test-user-123';
      const encryptedSeedPhrase = { encrypted: 'test' };
      
      keyManagementService.decryptSeedPhrase = jest.fn().mockReturnValue('test seed');
      keyManagementService.derivePrivateKeyFromSeed = jest.fn().mockResolvedValue('cached-key');
      
      // First call
      const key1 = await keyManagementService.getTemporaryPrivateKey(cryptoType, userId, encryptedSeedPhrase);
      
      // Second call should use cache
      const key2 = await keyManagementService.getTemporaryPrivateKey(cryptoType, userId, encryptedSeedPhrase);
      
      expect(key1).toBe(key2);
      expect(keyManagementService.derivePrivateKeyFromSeed).toHaveBeenCalledTimes(1);
    });
    
    it('should clear cache after timeout', async () => {
      const cryptoType = 'ETH';
      const userId = 'test-user-123';
      const encryptedSeedPhrase = { encrypted: 'test' };
      
      keyManagementService.decryptSeedPhrase = jest.fn().mockReturnValue('test seed');
      keyManagementService.derivePrivateKeyFromSeed = jest.fn().mockResolvedValue('test-key');
      
      // Set short timeout for testing
      keyManagementService.cacheTimeout = 100;
      
      await keyManagementService.getTemporaryPrivateKey(cryptoType, userId, encryptedSeedPhrase);
      
      // Wait for cache to expire
      await new Promise(resolve => setTimeout(resolve, 150));
      
      // Next call should not use cache
      await keyManagementService.getTemporaryPrivateKey(cryptoType, userId, encryptedSeedPhrase);
      
      expect(keyManagementService.derivePrivateKeyFromSeed).toHaveBeenCalledTimes(2);
    });
  });
  
  describe('signTransaction', () => {
    it('should sign EVM transaction', async () => {
      const cryptoType = 'ETH';
      const transaction = { to: '0x123', value: '1000000000000000000' };
      const privateKey = 'test-private-key';
      
      keyManagementService.signEVMTransaction = jest.fn().mockResolvedValue('signed-transaction');
      
      const result = await keyManagementService.signTransaction(cryptoType, transaction, privateKey);
      
      expect(result).toBe('signed-transaction');
      expect(keyManagementService.signEVMTransaction).toHaveBeenCalledWith(transaction, privateKey);
    });
    
    it('should sign Bitcoin transaction', async () => {
      const cryptoType = 'BTC';
      const transaction = { to: 'bc1test', value: '100000000' };
      const privateKey = 'test-private-key';
      
      keyManagementService.signBitcoinTransaction = jest.fn().mockResolvedValue('signed-bitcoin-tx');
      
      const result = await keyManagementService.signTransaction(cryptoType, transaction, privateKey);
      
      expect(result).toBe('signed-bitcoin-tx');
      expect(keyManagementService.signBitcoinTransaction).toHaveBeenCalledWith(transaction, privateKey);
    });
    
    it('should throw error for unsupported network', async () => {
      const cryptoType = 'UNSUPPORTED';
      const transaction = { to: 'test', value: '100' };
      const privateKey = 'test-key';
      
      await expect(keyManagementService.signTransaction(cryptoType, transaction, privateKey))
        .rejects.toThrow('Unsupported network for signing: undefined');
    });
  });
  
  describe('encryptSeedPhrase', () => {
    it('should encrypt seed phrase', () => {
      const seedPhrase = 'test seed phrase for encryption';
      const userId = 'test-user-123';
      
      const encrypted = keyManagementService.encryptSeedPhrase(seedPhrase, userId);
      
      expect(encrypted).toBeDefined();
      expect(encrypted.encrypted).toBeDefined();
      expect(encrypted.iv).toBeDefined();
      expect(encrypted.authTag).toBeDefined();
      expect(encrypted.encrypted).not.toBe(seedPhrase);
    });
    
    it('should produce different encrypted data for same input', () => {
      const seedPhrase = 'test seed phrase';
      const userId = 'test-user-123';
      
      const encrypted1 = keyManagementService.encryptSeedPhrase(seedPhrase, userId);
      const encrypted2 = keyManagementService.encryptSeedPhrase(seedPhrase, userId);
      
      expect(encrypted1.encrypted).not.toBe(encrypted2.encrypted);
      expect(encrypted1.iv).not.toBe(encrypted2.iv);
    });
  });
  
  describe('decryptSeedPhrase', () => {
    it('should decrypt seed phrase correctly', () => {
      const seedPhrase = 'test seed phrase for decryption';
      const userId = 'test-user-123';
      
      const encrypted = keyManagementService.encryptSeedPhrase(seedPhrase, userId);
      const decrypted = keyManagementService.decryptSeedPhrase(encrypted, userId);
      
      expect(decrypted).toBe(seedPhrase);
    });
    
    it('should throw error for invalid encrypted data', () => {
      const invalidEncrypted = { encrypted: 'invalid', iv: 'invalid', authTag: 'invalid' };
      const userId = 'test-user-123';
      
      expect(() => keyManagementService.decryptSeedPhrase(invalidEncrypted, userId))
        .toThrow('Failed to decrypt seed phrase');
    });
  });
  
  describe('getCryptoConfig', () => {
    it('should return config for supported cryptocurrencies', () => {
      const btcConfig = keyManagementService.getCryptoConfig('BTC');
      const ethConfig = keyManagementService.getCryptoConfig('ETH');
      const trxConfig = keyManagementService.getCryptoConfig('TRX');
      
      expect(btcConfig).toBeDefined();
      expect(ethConfig).toBeDefined();
      expect(trxConfig).toBeDefined();
      
      expect(btcConfig.network).toBe('bitcoin');
      expect(ethConfig.network).toBe('ethereum');
      expect(trxConfig.network).toBe('tron');
    });
    
    it('should return undefined for unsupported cryptocurrency', () => {
      const config = keyManagementService.getCryptoConfig('UNSUPPORTED');
      expect(config).toBeUndefined();
    });
  });
  
  describe('clearKeyCache', () => {
    it('should clear all cached keys', () => {
      // Add some keys to cache
      keyManagementService.keyCache.set('key1', { privateKey: 'test1', timestamp: Date.now() });
      keyManagementService.keyCache.set('key2', { privateKey: 'test2', timestamp: Date.now() });
      
      expect(keyManagementService.keyCache.size).toBe(2);
      
      keyManagementService.clearKeyCache();
      
      expect(keyManagementService.keyCache.size).toBe(0);
    });
  });
  
  describe('getCacheStats', () => {
    it('should return cache statistics', () => {
      keyManagementService.keyCache.set('test-key', { privateKey: 'test', timestamp: Date.now() });
      
      const stats = keyManagementService.getCacheStats();
      
      expect(stats).toBeDefined();
      expect(stats.size).toBe(1);
      expect(stats.timeout).toBeDefined();
      expect(stats.keys).toContain('test-key');
    });
  });
});
