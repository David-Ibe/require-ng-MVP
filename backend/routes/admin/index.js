const express = require('express');
const router = express.Router();

const authRoutes = require('./auth');
const kycRoutes = require('./kyc');
const userRoutes = require('./users');
const transactionRoutes = require('./transactions');

router.use('/auth', authRoutes);
router.use('/kyc', kycRoutes);
router.use('/users', userRoutes);
router.use('/transactions', transactionRoutes);

module.exports = router;


