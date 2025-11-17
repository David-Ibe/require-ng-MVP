const express = require('express');
const router = express.Router();
const { db: knex } = require('../config/supabase');
const { authenticateToken } = require('../middleware/auth');
const logger = require('../utils/logger');

// Test endpoint to verify the route is working
router.get('/test', (req, res) => {
    res.json({ success: true, message: 'Profile routes are working!' });
});

// GET /api/profile/me - Get user profile with comprehensive data
router.get('/me', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;

        // Get user data
        const user = await knex('users').where({ id: userId }).first();
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        // Get user wallets (check if table exists first)
        let wallets = [];
        try {
            const tableExists = await knex.schema.hasTable('wallets');
            if (tableExists) {
                wallets = await knex('wallets').where({ user_id: userId }).orderBy('created_at', 'desc');
            }
        } catch (error) {
            logger.warn('wallets table not found, skipping wallet data');
        }
        
        // Calculate total portfolio value
        let totalValueUSD = 0;
        let totalValueNGN = 0;

        // For demo purposes, we'll use static conversion rates
        // In production, this should come from your exchange rate service
        const conversionRates = {
            BTC: 43000, // USD
            ETH: 2600,  // USD
            BNB: 300,   // USD
            USDT: 1     // USD
        };

        const usdToNgnRate = 1487; // Static rate for demo

        for (const wallet of wallets) {
            const balance = parseFloat(wallet.balance || 0);
            const cryptoType = wallet.crypto_type || wallet.currency;
            
            if (cryptoType === 'NGN') {
                totalValueNGN += balance;
                totalValueUSD += balance / usdToNgnRate;
            } else if (conversionRates[cryptoType]) {
                const valueUSD = balance * conversionRates[cryptoType];
                totalValueUSD += valueUSD;
                totalValueNGN += valueUSD * usdToNgnRate;
                
                // Add valueInNgn to wallet object for frontend
                wallet.valueInNgn = (valueUSD * usdToNgnRate).toString();
            }
        }

        // Get recent transactions (check if table exists first)
        let recentTransactions = [];
        try {
            const tableExists = await knex.schema.hasTable('crypto_transactions');
            if (tableExists) {
                recentTransactions = await knex('crypto_transactions')
                    .where({ user_id: userId })
                    .orderBy('created_at', 'desc')
                    .limit(10);
            }
        } catch (error) {
            logger.warn('crypto_transactions table not found, skipping crypto transactions');
        }

        // Get NGN transactions (check if table exists first)
        let ngnTransactions = [];
        try {
            const tableExists = await knex.schema.hasTable('ngn_transactions');
            if (tableExists) {
                ngnTransactions = await knex('ngn_transactions')
                    .where({ user_id: userId })
                    .orderBy('created_at', 'desc')
                    .limit(5);
            }
        } catch (error) {
            logger.warn('ngn_transactions table not found, skipping NGN transactions');
        }

        // Combine and format transactions
        const allTransactions = [
            ...recentTransactions.map(t => ({
                id: t.id,
                type: t.type,
                amount: t.amount,
                currency: t.currency,
                status: t.status,
                created_at: t.created_at,
                reference: t.id
            })),
            ...ngnTransactions.map(t => ({
                id: t.id,
                type: t.type,
                amount: t.amount,
                currency: 'NGN',
                status: t.status,
                created_at: t.created_at,
                reference: t.id
            }))
        ].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).slice(0, 10);

        // Get bank accounts (placeholder - you'll need to create this table)
        const bankAccounts = []; // await knex('bank_accounts').where({ user_id: userId });

        // Format response
        const profileData = {
            id: user.id,
            firstName: user.first_name || user.firstName || 'User',
            lastName: user.last_name || user.lastName || '',
            email: user.email,
            phone: user.phone,
            kycStatus: user.kyc_status || 'unverified',
            profileImage: user.profile_image || user.profileImage,
            createdAt: user.created_at,
            wallets: wallets.map(w => ({
                id: w.id,
                cryptoType: w.crypto_type || w.currency,
                currency: w.currency || w.crypto_type,
                balance: w.balance,
                walletType: w.wallet_type || 'crypto',
                valueInNgn: w.valueInNgn
            })),
            totalValueUSD,
            totalValueNGN,
            recentTransactions: allTransactions,
            bankAccounts
        };

        res.json({
            success: true,
            data: profileData
        });

    } catch (error) {
        logger.error('Error fetching user profile:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch profile data'
        });
    }
});

// PUT /api/profile/me - Update user profile
router.put('/me', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        const { first_name, last_name, phone, firstName, lastName } = req.body;

        const updateData = {};
        if (first_name || firstName) updateData.first_name = first_name || firstName;
        if (last_name || lastName) updateData.last_name = last_name || lastName;
        if (phone) updateData.phone_number = phone;
        
        updateData.updated_at = new Date();

        await knex('users').where({ id: userId }).update(updateData);

        res.json({
            success: true,
            message: 'Profile updated successfully'
        });

    } catch (error) {
        logger.error('Error updating user profile:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update profile'
        });
    }
});

// Bank Account Management Endpoints (placeholder implementations)
router.get('/bank-accounts', authenticateToken, async (req, res) => {
    try {
        // Placeholder - implement when you have a bank_accounts table
        res.json({
            success: true,
            data: []
        });
    } catch (error) {
        logger.error('Error fetching bank accounts:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch bank accounts'
        });
    }
});

router.post('/bank-accounts', authenticateToken, async (req, res) => {
    try {
        // Placeholder - implement when you have a bank_accounts table
        res.json({
            success: true,
            message: 'Bank account functionality coming soon'
        });
    } catch (error) {
        logger.error('Error adding bank account:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to add bank account'
        });
    }
});

module.exports = router;
