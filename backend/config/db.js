/**
 * Database Helper - Supabase Client Wrapper
 * This file provides a consistent interface for database operations
 * making it easier to migrate from Knex to Supabase
 */

const { supabaseAdmin } = require('./supabase');

/**
 * Database query builder helper
 * Provides a simple interface similar to Knex for common operations
 */
class DatabaseHelper {
  constructor(tableName) {
    this.tableName = tableName;
    this.supabase = supabaseAdmin;
  }

  /**
   * Select records from table
   * @param {string|Array} columns - Columns to select (default: '*')
   * @returns {Object} Query builder
   */
  select(columns = '*') {
    const cols = Array.isArray(columns) ? columns.join(', ') : columns;
    this.query = this.supabase.from(this.tableName).select(cols);
    return this;
  }

  /**
   * Add where condition
   * @param {string|Object} field - Field name or object with field-value pairs
   * @param {any} value - Value to match
   */
  where(field, value) {
    if (typeof field === 'object') {
      // Handle object with multiple conditions
      Object.entries(field).forEach(([key, val]) => {
        this.query = this.query.eq(key, val);
      });
    } else {
      this.query = this.query.eq(field, value);
    }
    return this;
  }

  /**
   * Get first matching record
   */
  async first() {
    const { data, error } = await this.query.single();
    if (error) throw error;
    return data;
  }

  /**
   * Execute query and return all results
   */
  async execute() {
    const { data, error } = await this.query;
    if (error) throw error;
    return data;
  }

  /**
   * Insert records
   * @param {Object|Array} data - Data to insert
   */
  async insert(data) {
    const { data: result, error } = await this.supabase
      .from(this.tableName)
      .insert(data)
      .select();
    
    if (error) throw error;
    return result;
  }

  /**
   * Update records
   * @param {Object} data - Data to update
   */
  async update(data) {
    const { data: result, error } = await this.query.update(data).select();
    if (error) throw error;
    return result;
  }

  /**
   * Delete records
   */
  async delete() {
    const { data, error } = await this.query.delete().select();
    if (error) throw error;
    return data;
  }

  /**
   * Add limit
   */
  limit(count) {
    this.query = this.query.limit(count);
    return this;
  }

  /**
   * Add order by
   */
  orderBy(column, direction = 'asc') {
    this.query = this.query.order(column, { ascending: direction === 'asc' });
    return this;
  }
}

/**
 * Main database interface
 * Usage: db('table_name').select().where('id', 1).first()
 */
function db(tableName) {
  return new DatabaseHelper(tableName);
}

// Expose supabase admin client for advanced operations
db.supabase = supabaseAdmin;

// Raw query support
db.raw = async (query, params = []) => {
  const { data, error } = await supabaseAdmin.rpc('execute_sql', { 
    query, 
    params 
  });
  if (error) throw error;
  return data;
};

module.exports = { db, supabaseAdmin };

