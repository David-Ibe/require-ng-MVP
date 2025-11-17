const { db: knex } = require('../config/supabase');
const logger = require('../utils/logger');

class FiatService {
	constructor() {
		this.supportedFiat = {
			NGN: { symbol: 'NGN', name: 'Nigerian Naira', decimals: 2, country: 'Nigeria' },
			USD: { symbol: 'USD', name: 'US Dollar', decimals: 2, country: 'United States' },
			GBP: { symbol: 'GBP', name: 'British Pound', decimals: 2, country: 'United Kingdom' },
			EUR: { symbol: 'EUR', name: 'Euro', decimals: 2, country: 'European Union' }
		};
	}

	async createFiatWallets(userId) {
		const created = [];
		for (const symbol of Object.keys(this.supportedFiat)) {
			const existing = await knex('wallets')
				.where({ user_id: userId, crypto_type: symbol, wallet_type: 'fiat' })
				.first();
			if (existing) continue;
			const [wallet] = await knex('wallets')
				.insert({
					user_id: userId,
					crypto_type: symbol,
					wallet_type: 'fiat',
					currency: symbol,
					address: null,
					encrypted_private_key: null,
					network: null,
					balance: '0',
					status: 'active',
					created_at: new Date(),
					updated_at: new Date()
				})
				.returning('*');
			created.push(wallet);
		}
		return created;
	}

	async processFiatDeposit(userId, currency, amount, paymentMethod, paymentReference) {
		const wallet = await knex('wallets')
			.where({ user_id: userId, crypto_type: currency, wallet_type: 'fiat' })
			.first();
		if (!wallet) throw new Error(`Fiat wallet not found for ${currency}`);
		const newBalance = (parseFloat(wallet.balance || '0') + parseFloat(amount)).toString();
		await knex('wallets').where({ id: wallet.id }).update({ balance: newBalance, updated_at: new Date() });
		await knex('crypto_transactions').insert({
			user_id: userId,
			wallet_id: wallet.id,
			type: 'fiat_deposit',
			amount: amount.toString(),
			currency,
			status: 'completed',
			payment_method: paymentMethod,
			payment_reference: paymentReference,
			created_at: new Date(),
			updated_at: new Date()
		});
		return { success: true, currency, amount: parseFloat(amount), newBalance: parseFloat(newBalance) };
	}

	async buyCryptoWithFiat(userId, fromCurrency, toCurrency, amount) {
		const conversion = await this.convertCurrency(fromCurrency, toCurrency, amount);
		// deduct fiat
		const fiatWallet = await knex('wallets')
			.where({ user_id: userId, crypto_type: fromCurrency, wallet_type: 'fiat' })
			.first();
		if (!fiatWallet || parseFloat(fiatWallet.balance) < amount) throw new Error(`Insufficient ${fromCurrency} balance`);
		const newFiatBal = (parseFloat(fiatWallet.balance) - parseFloat(amount)).toString();
		await knex('wallets').where({ id: fiatWallet.id }).update({ balance: newFiatBal, updated_at: new Date() });
		// credit crypto wallet recordally (without chain movement)
		const cryptoWallet = await knex('wallets')
			.where({ user_id: userId, crypto_type: toCurrency })
			.first();
		if (!cryptoWallet) throw new Error(`Crypto wallet not found for ${toCurrency}`);
		const newCryptoBal = (parseFloat(cryptoWallet.balance || '0') + conversion.toAmount).toString();
		await knex('wallets').where({ id: cryptoWallet.id }).update({ balance: newCryptoBal, updated_at: new Date() });
		await knex('crypto_transactions').insert({
			user_id: userId,
			wallet_id: cryptoWallet.id,
			type: 'buy',
			amount: conversion.toAmount.toString(),
			currency: toCurrency,
			status: 'completed',
			conversion_rate: conversion.rate.toString(),
			created_at: new Date(),
			updated_at: new Date()
		});
		return conversion;
	}

	getAllSupportedAssets() {
		return {
			fiat: Object.keys(this.supportedFiat).map(symbol => ({
				symbol,
				name: this.supportedFiat[symbol].name,
				decimals: this.supportedFiat[symbol].decimals,
				country: this.supportedFiat[symbol].country
			})),
			total: Object.keys(this.supportedFiat).length
		};
	}

	async getUserFiatWallets(userId) {
		const wallets = await knex('wallets')
			.where({ user_id: userId, wallet_type: 'fiat' })
			.select('*');
		return wallets;
	}

	async getExchangeRate(from, to) {
		const rates = await this.getRates();
		if (!rates[from] || !rates[to]) throw new Error('Rate not available');
		return rates[to] / rates[from];
	}

	async convertCurrency(from, to, amount) {
		const rates = await this.getRates();
		if (!rates[from] || !rates[to]) throw new Error('Rate not available');
		const usdAmount = amount / rates[from];
		const toAmount = usdAmount * rates[to];
		return { fromCurrency: from, toCurrency: to, fromAmount: amount, toAmount, rate: rates[to] / rates[from], timestamp: new Date() };
	}

	async getRates() {
		// Base = USD
		return {
			USD: 1,
			NGN: 1 / 1531.69,
			GBP: 1.27,
			EUR: 1.17
		};
	}
}

module.exports = FiatService;
