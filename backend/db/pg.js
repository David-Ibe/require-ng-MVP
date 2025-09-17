const knex = require('knex');
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

// Prefer explicit env over DATABASE_URL for local dev
const connection = process.env.DATABASE_URL || {
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 5432),
  database: process.env.DB_NAME || 'requireng',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD,
};

const db = knex({
  client: 'pg',
  connection,
  pool: { min: 1, max: 10 },
  migrations: { tableName: 'knex_migrations' },
});

module.exports = { db };


