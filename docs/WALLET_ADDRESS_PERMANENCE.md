# 🔒 Wallet Address Permanence - Require.ng Consistency

## 🎯 **CRITICAL REQUIREMENT**

**Wallet addresses in Require.ng MUST NEVER CHANGE.** This is a fundamental requirement for business consistency, user trust, and operational reliability.

## 🚨 **Why Address Permanence is Critical**

### Business Impact
- **User Trust**: Users expect their wallet addresses to remain constant
- **Business Continuity**: Changing addresses would break existing integrations
- **Regulatory Compliance**: Consistent addresses are required for financial regulations
- **Audit Trail**: Permanent addresses enable proper transaction tracking
- **Customer Support**: Consistent addresses simplify customer service

### Technical Impact
- **Integration Stability**: Third-party services rely on consistent addresses
- **Transaction History**: Permanent addresses maintain complete transaction records
- **API Reliability**: Consistent addresses ensure API stability
- **Database Integrity**: Permanent addresses prevent data inconsistencies

## 🔧 **Implementation Safeguards**

### 1. Database-Level Protection

```sql
-- Wallets table with permanence flags
CREATE TABLE wallets (
  id SERIAL PRIMARY KEY,
  user_id VARCHAR(255) NOT NULL,
  crypto_type VARCHAR(50) NOT NULL,
  address VARCHAR(255) NOT NULL,
  encrypted_private_key TEXT NOT NULL,
  network VARCHAR(50) NOT NULL,
  balance DECIMAL(20,8) DEFAULT '0',
  is_permanent BOOLEAN DEFAULT TRUE, -- CRITICAL: Always TRUE
  status VARCHAR(20) DEFAULT 'active',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Index for quick address lookups
CREATE INDEX idx_wallets_user_crypto ON wallets(user_id, crypto_type);
CREATE INDEX idx_wallets_address ON wallets(address);
```

### 2. Application-Level Validation

```javascript
// CRITICAL: Ensure wallet address permanence
async ensureWalletAddressPermanence(userId, cryptoType) {
  const wallet = await knex('wallets')
    .where({ user_id: userId, crypto_type: cryptoType })
    .first();

  if (!wallet) {
    throw new Error(`Wallet not found for ${cryptoType}`);
  }

  // CRITICAL: Log the permanent address
  logger.info(`REQUIRE.NG PERMANENT WALLET: User ${userId}, ${cryptoType}: ${wallet.address}`);

  // Ensure wallet is marked as permanent
  if (!wallet.is_permanent) {
    logger.warn(`CRITICAL: Wallet ${cryptoType} for user ${userId} was not marked as permanent. Fixing...`);
    await knex('wallets')
      .where({ user_id: userId, crypto_type: cryptoType })
      .update({ is_permanent: true });
  }

  return {
    address: wallet.address,
    isPermanent: true,
    cryptoType: wallet.crypto_type,
    network: wallet.network
  };
}
```

### 3. API-Level Protection

```javascript
// CRITICAL: Prevent address changes in all wallet operations
router.post('/send', authenticateToken, requireVerification, async (req, res) => {
  try {
    const { amount, currency, recipientAddress } = req.body;
    const userId = req.user.id;
    
    // CRITICAL: Ensure wallet address is permanent before sending
    await walletService.preventAddressChanges(userId, currency);
    
    // Continue with transaction...
  } catch (error) {
    // Handle error...
  }
});
```

## 📊 **Validation Methods**

### 1. Get Permanent Wallet Address

```javascript
// Get permanent wallet address for a specific cryptocurrency
const permanentAddress = await walletAPI.getPermanentAddress('BTC');
```

**Response:**
```json
{
  "success": true,
  "data": {
    "address": "bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh",
    "cryptoType": "BTC",
    "network": "bitcoin",
    "isPermanent": true,
    "createdAt": "2024-01-15T10:30:00Z"
  }
}
```

### 2. Validate All Wallet Addresses

```javascript
// Validate all wallet addresses for permanence
const validationResults = await walletAPI.validatePermanence();
```

**Response:**
```json
{
  "success": true,
  "data": {
    "userId": "user123",
    "validationResults": [
      {
        "cryptoType": "BTC",
        "address": "bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh",
        "network": "bitcoin",
        "isValid": true,
        "isPermanent": true
      },
      {
        "cryptoType": "ETH",
        "address": "0x742d35Cc6634C0532925a3b8D4C9db96C4b4d8b6",
        "network": "ethereum",
        "isValid": true,
        "isPermanent": true
      }
    ],
    "validatedAt": "2024-01-15T10:30:00Z"
  }
}
```

### 3. Lock Wallet Addresses

```javascript
// Lock wallet addresses to prevent changes
const lockResults = await walletAPI.lockAddresses(['BTC', 'ETH', 'TRX', 'BNB']);
```

**Response:**
```json
{
  "success": true,
  "data": {
    "userId": "user123",
    "lockResults": [
      {
        "cryptoType": "BTC",
        "success": true,
        "data": {
          "address": "bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh",
          "isLocked": true,
          "cryptoType": "BTC",
          "network": "bitcoin",
          "lockedAt": "2024-01-15T10:30:00Z"
        }
      }
    ],
    "lockedAt": "2024-01-15T10:30:00Z"
  }
}
```

## 🔍 **Monitoring and Logging**

### 1. Critical Log Messages

```javascript
// CRITICAL: Log permanent addresses
logger.info(`REQUIRE.NG PERMANENT WALLET: User ${userId}, ${cryptoType}: ${wallet.address}`);

// CRITICAL: Log address locks
logger.info(`REQUIRE.NG ADDRESS LOCK: User ${userId}, ${cryptoType}: ${wallet.address} - ADDRESS MUST NEVER CHANGE`);

// CRITICAL: Log validation results
logger.info(`REQUIRE.NG WALLET VALIDATION: User ${userId} - ${validationResults.length} wallets validated`);
```

### 2. Error Monitoring

```javascript
// CRITICAL: Monitor for address change attempts
logger.error(`CRITICAL: Attempted address change detected for user ${userId}, ${cryptoType}`);

// CRITICAL: Monitor for permanence violations
logger.error(`CRITICAL: Wallet ${cryptoType} for user ${userId} is not marked as permanent`);
```

## 🛡️ **Security Measures**

### 1. Database Constraints

```sql
-- Prevent address updates
CREATE OR REPLACE FUNCTION prevent_address_changes()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.address != NEW.address THEN
    RAISE EXCEPTION 'CRITICAL: Wallet address cannot be changed for Require.ng consistency';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER prevent_wallet_address_changes
  BEFORE UPDATE ON wallets
  FOR EACH ROW
  EXECUTE FUNCTION prevent_address_changes();
```

### 2. Application-Level Validation

```javascript
// CRITICAL: Validate address format before operations
validateAddress(address, cryptoType) {
  const cryptoConfig = this.supportedCryptos[cryptoType];
  if (!cryptoConfig) {
    return false;
  }

  switch (cryptoConfig.network) {
    case 'ethereum':
    case 'bsc':
      return ethers.isAddress(address);
    case 'bitcoin':
      return address.startsWith('bc1') || address.startsWith('1') || address.startsWith('3');
    case 'tron':
      return address.startsWith('T') && address.length === 34;
    default:
      return false;
  }
}
```

## 📋 **API Endpoints for Permanence**

### Wallet Permanence Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/wallets/permanent-address/:cryptoType` | GET | Get permanent wallet address |
| `/api/wallets/validate-permanence` | GET | Validate all wallet addresses |
| `/api/wallets/lock-addresses` | POST | Lock wallet addresses |

### Usage Examples

```javascript
// Frontend API calls
import { walletAPI } from '@/services/api';

// Get permanent address
const btcAddress = await walletAPI.getPermanentAddress('BTC');

// Validate all addresses
const validation = await walletAPI.validatePermanence();

// Lock addresses
const lockResults = await walletAPI.lockAddresses(['BTC', 'ETH', 'TRX', 'BNB']);
```

## 🔄 **Integration Points**

### 1. Wallet Creation

```javascript
// When creating wallets, ensure permanence
async createDefaultWallets(userId) {
  const defaultCryptos = ['BTC', 'ETH', 'TRX', 'BNB', 'USDC-ETH', 'USDC-BSC', 'USDC-TRON', 'USDC-BTC'];
  
  for (const cryptoType of defaultCryptos) {
    const walletData = await this.generateWallet(cryptoType, userId);
    
    // CRITICAL: Store with permanence flag
    const [wallet] = await knex('wallets').insert({
      user_id: userId,
      crypto_type: cryptoType,
      address: walletData.address, // This address will NEVER change
      is_permanent: true, // CRITICAL: Always TRUE
      // ... other fields
    });
    
    logger.info(`CRITICAL: Created permanent ${cryptoType} wallet: ${walletData.address}`);
  }
}
```

### 2. Transaction Operations

```javascript
// Before any transaction, validate permanence
async sendCryptocurrency(userId, currency, amount, recipientAddress) {
  // CRITICAL: Ensure wallet address is permanent
  await this.preventAddressChanges(userId, currency);
  
  // Continue with transaction...
}
```

### 3. Balance Updates

```javascript
// When updating balances, preserve address
async updateWalletBalance(userId, cryptoType, newBalance) {
  // CRITICAL: Only update balance, never address
  await knex('wallets')
    .where({ user_id: userId, crypto_type: cryptoType })
    .update({
      balance: newBalance.toString(),
      updated_at: new Date()
      // CRITICAL: Do NOT update address field
    });
}
```

## 🚨 **Emergency Procedures**

### 1. Address Validation Failure

If a wallet address validation fails:

1. **Immediate Action**: Log the error and alert administrators
2. **Investigation**: Check database integrity and application logs
3. **Recovery**: Restore from backup if necessary
4. **Prevention**: Implement additional safeguards

### 2. Address Change Attempt

If an address change is attempted:

1. **Block**: Prevent the change using database triggers
2. **Alert**: Send immediate notification to administrators
3. **Log**: Record the attempt for audit purposes
4. **Investigate**: Determine the source of the attempt

### 3. Permanence Violation

If a wallet is not marked as permanent:

1. **Fix**: Automatically mark as permanent
2. **Log**: Record the violation and fix
3. **Alert**: Notify administrators
4. **Audit**: Review all wallets for similar issues

## 📈 **Monitoring Dashboard**

### Key Metrics to Monitor

1. **Address Permanence Rate**: 100% of wallets must be permanent
2. **Validation Success Rate**: All address validations must pass
3. **Lock Success Rate**: All address locks must succeed
4. **Error Rate**: Zero address-related errors allowed

### Alert Thresholds

- **Critical**: Any address change attempt
- **High**: Any wallet not marked as permanent
- **Medium**: Address validation failures
- **Low**: Address format warnings

## ✅ **Compliance Checklist**

- [ ] All wallet addresses are marked as permanent in database
- [ ] Database triggers prevent address changes
- [ ] Application validates permanence before operations
- [ ] API endpoints include permanence validation
- [ ] Logging captures all permanence-related events
- [ ] Monitoring alerts for permanence violations
- [ ] Documentation clearly states permanence requirements
- [ ] Team training covers permanence importance

## 🎯 **Conclusion**

Wallet address permanence is **CRITICAL** for Require.ng's business consistency and user trust. The implemented safeguards ensure that:

1. **Addresses Never Change**: Multiple layers of protection prevent address modifications
2. **Validation is Automatic**: All operations validate address permanence
3. **Monitoring is Comprehensive**: Complete visibility into address-related activities
4. **Compliance is Maintained**: All regulatory and business requirements are met

**Remember**: Once a wallet address is created, it must remain constant for the lifetime of the Require.ng platform.
