# MVP Scope: Perfect and Limited

## What to Leave Out
- B2B/Merchant features
- Additional chains/currencies beyond BTC and USDT (Polygon)
- Advanced features: hardware wallets, batch tx, DeFi/staking, analytics
- Secondary fiats beyond NGN and USD (EUR/GBP deferred)

## What to Perfect
- Security & Compliance: complete KYC/AML, security audit, remediate all issues
- Testing Coverage: unit tests for financial math; integration and E2E for core flows
- Onboarding Journey: smooth signup → KYC → first successful transaction

## What to Keep
- Stack: React, Node.js, PostgreSQL, Docker
- Core wallet & transaction flow with precise BigNumber handling
- Modular services: `walletService.js`, `transactionService.js`, related essentials

## Launch Slice
- Core remittance service
- Single crypto-to-fiat path: USDT (Polygon) → NGN

## Immediate Actions
1. Freeze scope to C2C remittance only; disable non-core routes/services
2. Limit assets to BTC and USDT (Polygon) in configuration
3. Implement/finish KYC middleware and routes; enforce on tx endpoints
4. Harden security: validation, headers, rate limiting, secret management, logging
5. Add idempotency and double-spend protections on transaction APIs
6. Build tests: unit (BigNumber), integration (quote/send/receive), E2E (onboarding)
7. Observability and alerts for failed/at-risk transactions
8. Prepare compliance artifacts (KYC policy, AML rules, data retention)
9. Run dependency/security audits; fix criticals; perform pen test
10. Execute launch-readiness checklist and freeze build
