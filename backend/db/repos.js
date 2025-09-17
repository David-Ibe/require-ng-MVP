const { db } = require('./pg');

class UserRepo {
  static async upsert(user) {
    const existing = await db('users').where({ email: user.email }).first();
    if (existing) {
      await db('users').where({ id: existing.id }).update({ ...user, updated_at: db.fn.now() });
      return { ...existing, ...user };
    }
    const [row] = await db('users').insert(user).returning('*');
    return row;
  }

  static async findByEmail(email) {
    return db('users').where({ email }).first();
  }
}

class WalletRepo {
  static async upsert(wallet) {
    const existing = await db('wallets')
      .where({ user_id: wallet.user_id, crypto_type: wallet.crypto_type, network: wallet.network })
      .first();
    if (existing) {
      await db('wallets').where({ id: existing.id }).update({ ...wallet, updated_at: db.fn.now() });
      return { ...existing, ...wallet };
    }
    const [row] = await db('wallets').insert(wallet).returning('*');
    return row;
  }
}

class TransactionRepo {
  static async insert(tx) {
    const [row] = await db('transactions').insert(tx).returning('*');
    return row;
  }
}

class RevenueRepo {
  static async addFee({ type, amount_ngn }) {
    // Minimal placeholder: aggregate fees in a simple table if exists
    try {
      await db('platform_revenue').insert({ type, amount_ngn, created_at: db.fn.now(), updated_at: db.fn.now() });
    } catch (e) {
      // table may not exist yet; ignore for now in phased migration
    }
  }
}

module.exports = { UserRepo, WalletRepo, TransactionRepo, RevenueRepo };


