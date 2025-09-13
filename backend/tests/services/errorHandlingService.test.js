const ErrorHandlingService = require('../../services/errorHandlingService');

describe('ErrorHandlingService', () => {
  let errorHandler;
  
  beforeEach(() => {
    errorHandler = new ErrorHandlingService();
  });
  
  describe('Error Classes', () => {
    it('should create ValidationError with correct properties', () => {
      const error = new ErrorHandlingService.ValidationError('Invalid input', 'email');
      
      expect(error.message).toBe('Invalid input');
      expect(error.statusCode).toBe(400);
      expect(error.isOperational).toBe(true);
      expect(error.code).toBe('VALIDATION_ERROR');
      expect(error.field).toBe('email');
      expect(error.timestamp).toBeDefined();
    });
    
    it('should create AuthenticationError with correct properties', () => {
      const error = new ErrorHandlingService.AuthenticationError('Login failed');
      
      expect(error.message).toBe('Login failed');
      expect(error.statusCode).toBe(401);
      expect(error.isOperational).toBe(true);
      expect(error.code).toBe('AUTHENTICATION_ERROR');
    });
    
    it('should create AuthorizationError with correct properties', () => {
      const error = new ErrorHandlingService.AuthorizationError('Access denied');
      
      expect(error.message).toBe('Access denied');
      expect(error.statusCode).toBe(403);
      expect(error.isOperational).toBe(true);
      expect(error.code).toBe('AUTHORIZATION_ERROR');
    });
    
    it('should create NotFoundError with correct properties', () => {
      const error = new ErrorHandlingService.NotFoundError('User not found');
      
      expect(error.message).toBe('User not found');
      expect(error.statusCode).toBe(404);
      expect(error.isOperational).toBe(true);
      expect(error.code).toBe('NOT_FOUND_ERROR');
    });
    
    it('should create ConflictError with correct properties', () => {
      const error = new ErrorHandlingService.ConflictError('Resource already exists');
      
      expect(error.message).toBe('Resource already exists');
      expect(error.statusCode).toBe(409);
      expect(error.isOperational).toBe(true);
      expect(error.code).toBe('CONFLICT_ERROR');
    });
    
    it('should create RateLimitError with correct properties', () => {
      const error = new ErrorHandlingService.RateLimitError('Too many requests');
      
      expect(error.message).toBe('Too many requests');
      expect(error.statusCode).toBe(429);
      expect(error.isOperational).toBe(true);
      expect(error.code).toBe('RATE_LIMIT_ERROR');
    });
    
    it('should create ExternalServiceError with correct properties', () => {
      const error = new ErrorHandlingService.ExternalServiceError('Paystack', 'Service unavailable');
      
      expect(error.message).toBe('Paystack: Service unavailable');
      expect(error.statusCode).toBe(502);
      expect(error.isOperational).toBe(true);
      expect(error.code).toBe('EXTERNAL_SERVICE_ERROR');
      expect(error.service).toBe('Paystack');
    });
    
    it('should create DatabaseError with correct properties', () => {
      const error = new ErrorHandlingService.DatabaseError('Connection failed');
      
      expect(error.message).toBe('Connection failed');
      expect(error.statusCode).toBe(500);
      expect(error.isOperational).toBe(true);
      expect(error.code).toBe('DATABASE_ERROR');
    });
    
    it('should create BlockchainError with correct properties', () => {
      const error = new ErrorHandlingService.BlockchainError('Ethereum', 'Network error');
      
      expect(error.message).toBe('Ethereum: Network error');
      expect(error.statusCode).toBe(502);
      expect(error.isOperational).toBe(true);
      expect(error.code).toBe('BLOCKCHAIN_ERROR');
      expect(error.network).toBe('Ethereum');
    });
    
    it('should create WalletError with correct properties', () => {
      const error = new ErrorHandlingService.WalletError('BTC', 'Insufficient funds');
      
      expect(error.message).toBe('BTC: Insufficient funds');
      expect(error.statusCode).toBe(400);
      expect(error.isOperational).toBe(true);
      expect(error.code).toBe('WALLET_ERROR');
      expect(error.cryptoType).toBe('BTC');
    });
    
    it('should create TransactionError with correct properties', () => {
      const error = new ErrorHandlingService.TransactionError('tx123', 'Transaction failed');
      
      expect(error.message).toBe('tx123: Transaction failed');
      expect(error.statusCode).toBe(400);
      expect(error.isOperational).toBe(true);
      expect(error.code).toBe('TRANSACTION_ERROR');
      expect(error.transactionId).toBe('tx123');
    });
    
    it('should create PaymentError with correct properties', () => {
      const error = new ErrorHandlingService.PaymentError('Paystack', 'Payment failed');
      
      expect(error.message).toBe('Paystack: Payment failed');
      expect(error.statusCode).toBe(400);
      expect(error.isOperational).toBe(true);
      expect(error.code).toBe('PAYMENT_ERROR');
      expect(error.provider).toBe('Paystack');
    });
    
    it('should create ConfigurationError with correct properties', () => {
      const error = new ErrorHandlingService.ConfigurationError('Missing API key');
      
      expect(error.message).toBe('Missing API key');
      expect(error.statusCode).toBe(500);
      expect(error.isOperational).toBe(true);
      expect(error.code).toBe('CONFIGURATION_ERROR');
    });
    
    it('should create SecurityError with correct properties', () => {
      const error = new ErrorHandlingService.SecurityError('Suspicious activity');
      
      expect(error.message).toBe('Suspicious activity');
      expect(error.statusCode).toBe(403);
      expect(error.isOperational).toBe(true);
      expect(error.code).toBe('SECURITY_ERROR');
    });
  });
  
  describe('Error Creation Methods', () => {
    it('should create validation error', () => {
      const error = errorHandler.createValidationError('Invalid email', 'email');
      
      expect(error).toBeInstanceOf(ErrorHandlingService.ValidationError);
      expect(error.message).toBe('Invalid email');
      expect(error.field).toBe('email');
    });
    
    it('should create authentication error', () => {
      const error = errorHandler.createAuthenticationError('Invalid credentials');
      
      expect(error).toBeInstanceOf(ErrorHandlingService.AuthenticationError);
      expect(error.message).toBe('Invalid credentials');
    });
    
    it('should create authorization error', () => {
      const error = errorHandler.createAuthorizationError('Insufficient permissions');
      
      expect(error).toBeInstanceOf(ErrorHandlingService.AuthorizationError);
      expect(error.message).toBe('Insufficient permissions');
    });
    
    it('should create not found error', () => {
      const error = errorHandler.createNotFoundError('Wallet not found');
      
      expect(error).toBeInstanceOf(ErrorHandlingService.NotFoundError);
      expect(error.message).toBe('Wallet not found');
    });
    
    it('should create conflict error', () => {
      const error = errorHandler.createConflictError('Wallet already exists');
      
      expect(error).toBeInstanceOf(ErrorHandlingService.ConflictError);
      expect(error.message).toBe('Wallet already exists');
    });
    
    it('should create rate limit error', () => {
      const error = errorHandler.createRateLimitError('Too many requests');
      
      expect(error).toBeInstanceOf(ErrorHandlingService.RateLimitError);
      expect(error.message).toBe('Too many requests');
    });
    
    it('should create external service error', () => {
      const error = errorHandler.createExternalServiceError('Paystack', 'Service down');
      
      expect(error).toBeInstanceOf(ErrorHandlingService.ExternalServiceError);
      expect(error.message).toBe('Paystack: Service down');
      expect(error.service).toBe('Paystack');
    });
    
    it('should create database error', () => {
      const error = errorHandler.createDatabaseError('Connection timeout');
      
      expect(error).toBeInstanceOf(ErrorHandlingService.DatabaseError);
      expect(error.message).toBe('Connection timeout');
    });
    
    it('should create blockchain error', () => {
      const error = errorHandler.createBlockchainError('Ethereum', 'Network congestion');
      
      expect(error).toBeInstanceOf(ErrorHandlingService.BlockchainError);
      expect(error.message).toBe('Ethereum: Network congestion');
      expect(error.network).toBe('Ethereum');
    });
    
    it('should create wallet error', () => {
      const error = errorHandler.createWalletError('BTC', 'Invalid address');
      
      expect(error).toBeInstanceOf(ErrorHandlingService.WalletError);
      expect(error.message).toBe('BTC: Invalid address');
      expect(error.cryptoType).toBe('BTC');
    });
    
    it('should create transaction error', () => {
      const error = errorHandler.createTransactionError('tx123', 'Insufficient gas');
      
      expect(error).toBeInstanceOf(ErrorHandlingService.TransactionError);
      expect(error.message).toBe('tx123: Insufficient gas');
      expect(error.transactionId).toBe('tx123');
    });
    
    it('should create payment error', () => {
      const error = errorHandler.createPaymentError('Flutterwave', 'Card declined');
      
      expect(error).toBeInstanceOf(ErrorHandlingService.PaymentError);
      expect(error.message).toBe('Flutterwave: Card declined');
      expect(error.provider).toBe('Flutterwave');
    });
    
    it('should create configuration error', () => {
      const error = errorHandler.createConfigurationError('Missing database URL');
      
      expect(error).toBeInstanceOf(ErrorHandlingService.ConfigurationError);
      expect(error.message).toBe('Missing database URL');
    });
    
    it('should create security error', () => {
      const error = errorHandler.createSecurityError('Suspicious login attempt');
      
      expect(error).toBeInstanceOf(ErrorHandlingService.SecurityError);
      expect(error.message).toBe('Suspicious login attempt');
    });
  });
  
  describe('asyncHandler', () => {
    it('should handle successful async function', async () => {
      const mockReq = {};
      const mockRes = {};
      const mockNext = jest.fn();
      
      const asyncFn = jest.fn().mockResolvedValue('success');
      const handler = errorHandler.asyncHandler(asyncFn);
      
      await handler(mockReq, mockRes, mockNext);
      
      expect(asyncFn).toHaveBeenCalledWith(mockReq, mockRes, mockNext);
      expect(mockNext).not.toHaveBeenCalled();
    });
    
    it('should handle async function that throws error', async () => {
      const mockReq = {};
      const mockRes = {};
      const mockNext = jest.fn();
      
      const error = new Error('Test error');
      const asyncFn = jest.fn().mockRejectedValue(error);
      const handler = errorHandler.asyncHandler(asyncFn);
      
      await handler(mockReq, mockRes, mockNext);
      
      expect(asyncFn).toHaveBeenCalledWith(mockReq, mockRes, mockNext);
      expect(mockNext).toHaveBeenCalledWith(error);
    });
  });
  
  describe('validateRequiredFields', () => {
    it('should pass validation for all required fields present', () => {
      const data = {
        email: 'test@example.com',
        password: 'password123',
        name: 'John Doe'
      };
      const requiredFields = ['email', 'password', 'name'];
      
      expect(() => errorHandler.validateRequiredFields(data, requiredFields))
        .not.toThrow();
    });
    
    it('should throw error for missing required fields', () => {
      const data = {
        email: 'test@example.com',
        password: 'password123'
      };
      const requiredFields = ['email', 'password', 'name'];
      
      expect(() => errorHandler.validateRequiredFields(data, requiredFields))
        .toThrow('Missing required fields: name');
    });
    
    it('should throw error for null required fields', () => {
      const data = {
        email: 'test@example.com',
        password: null,
        name: 'John Doe'
      };
      const requiredFields = ['email', 'password', 'name'];
      
      expect(() => errorHandler.validateRequiredFields(data, requiredFields))
        .toThrow('Missing required fields: password');
    });
    
    it('should throw error for empty string required fields', () => {
      const data = {
        email: 'test@example.com',
        password: '',
        name: 'John Doe'
      };
      const requiredFields = ['email', 'password', 'name'];
      
      expect(() => errorHandler.validateRequiredFields(data, requiredFields))
        .toThrow('Missing required fields: password');
    });
  });
  
  describe('validateFieldTypes', () => {
    it('should pass validation for correct field types', () => {
      const data = {
        name: 'John Doe',
        age: 25,
        isActive: true
      };
      const fieldTypes = {
        name: 'string',
        age: 'number',
        isActive: 'boolean'
      };
      
      expect(() => errorHandler.validateFieldTypes(data, fieldTypes))
        .not.toThrow();
    });
    
    it('should throw error for incorrect field types', () => {
      const data = {
        name: 'John Doe',
        age: '25', // Should be number
        isActive: true
      };
      const fieldTypes = {
        name: 'string',
        age: 'number',
        isActive: 'boolean'
      };
      
      expect(() => errorHandler.validateFieldTypes(data, fieldTypes))
        .toThrow("Field 'age' must be of type number, got string");
    });
    
    it('should allow null values', () => {
      const data = {
        name: 'John Doe',
        age: null,
        isActive: true
      };
      const fieldTypes = {
        name: 'string',
        age: 'number',
        isActive: 'boolean'
      };
      
      expect(() => errorHandler.validateFieldTypes(data, fieldTypes))
        .not.toThrow();
    });
  });
  
  describe('validateFieldValues', () => {
    it('should pass validation for valid field values', () => {
      const data = {
        email: 'test@example.com',
        age: 25
      };
      const fieldValidators = {
        email: (value) => value.includes('@'),
        age: (value) => value >= 18
      };
      
      expect(() => errorHandler.validateFieldValues(data, fieldValidators))
        .not.toThrow();
    });
    
    it('should throw error for invalid field values', () => {
      const data = {
        email: 'invalid-email',
        age: 16
      };
      const fieldValidators = {
        email: (value) => value.includes('@'),
        age: (value) => value >= 18
      };
      
      expect(() => errorHandler.validateFieldValues(data, fieldValidators))
        .toThrow("Field 'email' has invalid value");
    });
    
    it('should skip validation for undefined values', () => {
      const data = {
        email: 'test@example.com'
      };
      const fieldValidators = {
        email: (value) => value.includes('@'),
        age: (value) => value >= 18 // This should not be called
      };
      
      expect(() => errorHandler.validateFieldValues(data, fieldValidators))
        .not.toThrow();
    });
  });
  
  describe('handleDatabaseError', () => {
    it('should handle unique constraint violation', () => {
      const error = { code: '23505', message: 'duplicate key value' };
      const result = errorHandler.handleDatabaseError(error);
      
      expect(result).toBeInstanceOf(ErrorHandlingService.ConflictError);
      expect(result.message).toBe('Resource already exists');
    });
    
    it('should handle foreign key constraint violation', () => {
      const error = { code: '23503', message: 'foreign key violation' };
      const result = errorHandler.handleDatabaseError(error);
      
      expect(result).toBeInstanceOf(ErrorHandlingService.ValidationError);
      expect(result.message).toBe('Referenced resource does not exist');
    });
    
    it('should handle not null constraint violation', () => {
      const error = { code: '23502', message: 'null value in column' };
      const result = errorHandler.handleDatabaseError(error);
      
      expect(result).toBeInstanceOf(ErrorHandlingService.ValidationError);
      expect(result.message).toBe('Required field is missing');
    });
    
    it('should handle check constraint violation', () => {
      const error = { code: '23514', message: 'check constraint violation' };
      const result = errorHandler.handleDatabaseError(error);
      
      expect(result).toBeInstanceOf(ErrorHandlingService.ValidationError);
      expect(result.message).toBe('Field value violates constraint');
    });
    
    it('should handle generic database error', () => {
      const error = { code: '50000', message: 'Generic database error' };
      const result = errorHandler.handleDatabaseError(error);
      
      expect(result).toBeInstanceOf(ErrorHandlingService.DatabaseError);
      expect(result.message).toBe('Generic database error');
    });
  });
  
  describe('handleExternalServiceError', () => {
    it('should handle connection refused error', () => {
      const error = { code: 'ECONNREFUSED', message: 'Connection refused' };
      const result = errorHandler.handleExternalServiceError('Paystack', error);
      
      expect(result).toBeInstanceOf(ErrorHandlingService.ExternalServiceError);
      expect(result.message).toBe('Paystack: Service unavailable');
    });
    
    it('should handle timeout error', () => {
      const error = { code: 'ETIMEDOUT', message: 'Timeout' };
      const result = errorHandler.handleExternalServiceError('Flutterwave', error);
      
      expect(result).toBeInstanceOf(ErrorHandlingService.ExternalServiceError);
      expect(result.message).toBe('Flutterwave: Service timeout');
    });
    
    it('should handle 401 status', () => {
      const error = { status: 401, message: 'Unauthorized' };
      const result = errorHandler.handleExternalServiceError('Paystack', error);
      
      expect(result).toBeInstanceOf(ErrorHandlingService.ExternalServiceError);
      expect(result.message).toBe('Paystack: Authentication failed');
    });
    
    it('should handle 403 status', () => {
      const error = { status: 403, message: 'Forbidden' };
      const result = errorHandler.handleExternalServiceError('Paystack', error);
      
      expect(result).toBeInstanceOf(ErrorHandlingService.ExternalServiceError);
      expect(result.message).toBe('Paystack: Access denied');
    });
    
    it('should handle 404 status', () => {
      const error = { status: 404, message: 'Not found' };
      const result = errorHandler.handleExternalServiceError('Paystack', error);
      
      expect(result).toBeInstanceOf(ErrorHandlingService.ExternalServiceError);
      expect(result.message).toBe('Paystack: Resource not found');
    });
    
    it('should handle 5xx status', () => {
      const error = { status: 500, message: 'Internal server error' };
      const result = errorHandler.handleExternalServiceError('Paystack', error);
      
      expect(result).toBeInstanceOf(ErrorHandlingService.ExternalServiceError);
      expect(result.message).toBe('Paystack: Service error');
    });
    
    it('should handle generic error', () => {
      const error = { message: 'Generic error' };
      const result = errorHandler.handleExternalServiceError('Paystack', error);
      
      expect(result).toBeInstanceOf(ErrorHandlingService.ExternalServiceError);
      expect(result.message).toBe('Paystack: Generic error');
    });
  });
  
  describe('handleBlockchainError', () => {
    it('should handle insufficient funds error', () => {
      const error = { code: 'INSUFFICIENT_FUNDS', message: 'Not enough funds' };
      const result = errorHandler.handleBlockchainError('Ethereum', error);
      
      expect(result).toBeInstanceOf(ErrorHandlingService.BlockchainError);
      expect(result.message).toBe('Ethereum: Insufficient funds');
    });
    
    it('should handle invalid address error', () => {
      const error = { code: 'INVALID_ADDRESS', message: 'Invalid address format' };
      const result = errorHandler.handleBlockchainError('Bitcoin', error);
      
      expect(result).toBeInstanceOf(ErrorHandlingService.BlockchainError);
      expect(result.message).toBe('Bitcoin: Invalid address');
    });
    
    it('should handle invalid amount error', () => {
      const error = { code: 'INVALID_AMOUNT', message: 'Amount too small' };
      const result = errorHandler.handleBlockchainError('Ethereum', error);
      
      expect(result).toBeInstanceOf(ErrorHandlingService.BlockchainError);
      expect(result.message).toBe('Ethereum: Invalid amount');
    });
    
    it('should handle network error', () => {
      const error = { code: 'NETWORK_ERROR', message: 'Network unreachable' };
      const result = errorHandler.handleBlockchainError('Ethereum', error);
      
      expect(result).toBeInstanceOf(ErrorHandlingService.BlockchainError);
      expect(result.message).toBe('Ethereum: Network error');
    });
    
    it('should handle timeout error', () => {
      const error = { code: 'TIMEOUT', message: 'Transaction timeout' };
      const result = errorHandler.handleBlockchainError('Bitcoin', error);
      
      expect(result).toBeInstanceOf(ErrorHandlingService.BlockchainError);
      expect(result.message).toBe('Bitcoin: Transaction timeout');
    });
    
    it('should handle generic error', () => {
      const error = { message: 'Generic blockchain error' };
      const result = errorHandler.handleBlockchainError('Ethereum', error);
      
      expect(result).toBeInstanceOf(ErrorHandlingService.BlockchainError);
      expect(result.message).toBe('Ethereum: Generic blockchain error');
    });
  });
  
  describe('getErrorStats', () => {
    it('should return error statistics', () => {
      const stats = errorHandler.getErrorStats();
      
      expect(stats).toBeDefined();
      expect(stats.errorTypes).toBeInstanceOf(Array);
      expect(stats.errorTypes.length).toBeGreaterThan(0);
      expect(stats.errorTypes).toContain('ValidationError');
      expect(stats.errorTypes).toContain('AuthenticationError');
      expect(stats.errorTypes).toContain('DatabaseError');
    });
  });
});
