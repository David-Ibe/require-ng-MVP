/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.seed = async function(knex) {
  // Clear existing data
  await knex('exchange_rates').del();
  await knex('users').del();

  // Insert initial exchange rates
  const exchangeRates = [
    { from_currency: 'USD', to_currency: 'NGN', rate: 1600.00, source: 'manual' },
    { from_currency: 'EUR', to_currency: 'NGN', rate: 1700.00, source: 'manual' },
    { from_currency: 'GBP', to_currency: 'NGN', rate: 2100.00, source: 'manual' },
    { from_currency: 'NGN', to_currency: 'USD', rate: 0.000625, source: 'manual' },
    { from_currency: 'NGN', to_currency: 'EUR', rate: 0.000588, source: 'manual' },
    { from_currency: 'NGN', to_currency: 'GBP', rate: 0.000476, source: 'manual' },
    { from_currency: 'BTC', to_currency: 'NGN', rate: 85000000.00, source: 'manual' },
    { from_currency: 'ETH', to_currency: 'NGN', rate: 2800000.00, source: 'manual' },
    { from_currency: 'USDT', to_currency: 'NGN', rate: 1600.00, source: 'manual' },
  ];

  await knex('exchange_rates').insert(exchangeRates);

  // Insert a test user (password: test123)
  const testUser = {
    email: 'test@requireng.com',
    phone_number: '+2348012345678',
    password_hash: '$2a$12$MbUjY70Igq2QWi12hF.N9OETogaW5.MG6wPrXLXD7Qe81FkOQ.Xu.', // test123
    first_name: 'Test',
    last_name: 'User',
    date_of_birth: '1990-01-01',
    country: 'NG',
    state: 'Lagos',
    city: 'Lagos',
    kyc_status: 'approved',
    status: 'active',
    email_verified: true,
    phone_verified: true
  };

  await knex('users').insert(testUser);

  console.log('✅ Seed data inserted successfully');
};
