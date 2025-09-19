/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.up = function(knex) {
  return knex.schema.createTable('kyc_documents', function(table) {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.integer('user_id').references('id').inTable('users').onDelete('CASCADE');
    
    // Document Information
    table.enum('document_type', [
      'national_id',
      'drivers_license',
      'passport',
      'voters_card',
      'utility_bill',
      'bank_statement',
      'proof_of_address',
      'selfie',
      'business_registration'
    ]).notNullable();
    
    table.string('document_number');
    table.date('issue_date');
    table.date('expiry_date');
    table.string('issuing_authority');
    
    // File Information
    table.string('file_url').notNullable();
    table.string('file_type'); // pdf, jpg, png, etc.
    table.integer('file_size');
    table.string('cloudinary_public_id');
    
    // Verification Status
    table.enum('verification_status', [
      'pending',
      'in_review',
      'approved',
      'rejected',
      'expired'
    ]).defaultTo('pending');
    
    table.text('rejection_reason');
    table.uuid('reviewed_by'); // Admin user ID
    table.timestamp('reviewed_at');
    
    // OCR/AI Extracted Data
    table.json('extracted_data');
    table.decimal('confidence_score', 5, 4);
    
    // Metadata
    table.json('metadata');
    table.timestamps(true, true);
    
    // Indexes
    table.index(['user_id']);
    table.index(['document_type']);
    table.index(['verification_status']);
    table.index(['document_number']);
  });
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.down = function(knex) {
  return knex.schema.dropTable('kyc_documents');
};
