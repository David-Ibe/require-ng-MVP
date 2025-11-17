/**
 * Supabase Helper - Provides backward compatible database interface
 * This allows existing code to work with minimal changes during migration
 */

const { supabaseAdmin } = require('../config/supabase');

/**
 * Database wrapper that mimics Knex syntax but uses Supabase
 * Usage: db('table_name').select().where('id', 1).first()
 */
class SupabaseQueryBuilder {
  constructor(tableName) {
    this.tableName = tableName;
    this.selectColumns = '*';
    this.whereConditions = [];
    this.limitValue = null;
    this.orderByColumn = null;
    this.orderDirection = 'asc';
  }

  select(columns = '*') {
    if (Array.isArray(columns)) {
      this.selectColumns = columns.join(', ');
    } else if (columns) {
      this.selectColumns = columns;
    }
    return this;
  }

  where(field, value) {
    if (typeof field === 'object') {
      // Handle object with multiple conditions
      Object.entries(field).forEach(([key, val]) => {
        this.whereConditions.push({ field: key, value: val, operator: 'eq' });
      });
    } else {
      this.whereConditions.push({ field, value, operator: 'eq' });
    }
    return this;
  }

  whereIn(field, values) {
    this.whereConditions.push({ field, value: values, operator: 'in' });
    return this;
  }

  orderBy(column, direction = 'asc') {
    this.orderByColumn = column;
    this.orderDirection = direction;
    return this;
  }

  limit(count) {
    this.limitValue = count;
    return this;
  }

  async first() {
    if (!supabaseAdmin) {
      throw new Error('Supabase not configured');
    }

    let query = supabaseAdmin.from(this.tableName).select(this.selectColumns);

    // Apply where conditions
    this.whereConditions.forEach(({ field, value, operator }) => {
      if (operator === 'eq') {
        query = query.eq(field, value);
      } else if (operator === 'in') {
        query = query.in(field, value);
      }
    });

    const { data, error } = await query.single();
    if (error && error.code !== 'PGRST116') throw error; // PGRST116 = no rows
    return data;
  }

  async execute() {
    if (!supabaseAdmin) {
      throw new Error('Supabase not configured');
    }

    let query = supabaseAdmin.from(this.tableName).select(this.selectColumns);

    // Apply where conditions
    this.whereConditions.forEach(({ field, value, operator }) => {
      if (operator === 'eq') {
        query = query.eq(field, value);
      } else if (operator === 'in') {
        query = query.in(field, value);
      }
    });

    // Apply order
    if (this.orderByColumn) {
      query = query.order(this.orderByColumn, { ascending: this.orderDirection === 'asc' });
    }

    // Apply limit
    if (this.limitValue) {
      query = query.limit(this.limitValue);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  }

  async insert(data) {
    if (!supabaseAdmin) {
      throw new Error('Supabase not configured');
    }

    const { data: result, error } = await supabaseAdmin
      .from(this.tableName)
      .insert(data)
      .select();

    if (error) throw error;
    return result;
  }

  async update(data) {
    if (!supabaseAdmin) {
      throw new Error('Supabase not configured');
    }

    let query = supabaseAdmin.from(this.tableName).update(data);

    // Apply where conditions
    this.whereConditions.forEach(({ field, value, operator }) => {
      if (operator === 'eq') {
        query = query.eq(field, value);
      } else if (operator === 'in') {
        query = query.in(field, value);
      }
    });

    const { data: result, error } = await query.select();
    if (error) throw error;
    return result;
  }

  async delete() {
    if (!supabaseAdmin) {
      throw new Error('Supabase not configured');
    }

    let query = supabaseAdmin.from(this.tableName).delete();

    // Apply where conditions
    this.whereConditions.forEach(({ field, value, operator }) => {
      if (operator === 'eq') {
        query = query.eq(field, value);
      } else if (operator === 'in') {
        query = query.in(field, value);
      }
    });

    const { data, error } = await query.select();
    if (error) throw error;
    return data;
  }

  returning(columns) {
    // Supabase returns by default with .select()
    return this;
  }
}

/**
 * Main database function - mimics Knex interface
 * Usage: db('users').select().where('email', 'test@example.com').first()
 */
function db(tableName) {
  return new SupabaseQueryBuilder(tableName);
}

// Expose Supabase client for advanced operations
db.supabase = supabaseAdmin;

// Schema operations (disabled - use Supabase dashboard)
db.schema = {
  hasTable: async () => { 
    console.warn('Use Supabase dashboard to check tables');
    return true; 
  },
  hasColumn: async () => { 
    console.warn('Use Supabase dashboard to check columns');
    return true; 
  },
  createTable: async () => {
    throw new Error('Use Supabase dashboard or migrations to create tables');
  },
  alterTable: async () => {
    throw new Error('Use Supabase dashboard or migrations to alter tables');
  }
};

// Raw query support
db.raw = async (sql) => {
  console.warn('Raw SQL queries should be run in Supabase dashboard');
  return { rows: [] };
};

// Function namespace
db.fn = {
  now: () => new Date().toISOString()
};

module.exports = { db, supabaseAdmin };

