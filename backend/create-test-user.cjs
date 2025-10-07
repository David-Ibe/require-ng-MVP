const knex = require('knex');
const knexfile = require('./knexfile');

const db = knex(knexfile.development);

async function createTestUser() {
  try {
    console.log('🔧 Creating test user...');
    
    // Check if user already exists
    const existingUser = await db('users').where({ email: 'test@example.com' }).first();
    
    if (existingUser) {
      console.log('✅ Test user already exists:', existingUser);
      return;
    }
    
    // Create test user
    const userId = await db('users').insert({
      email: 'test@example.com',
      password: 'password', // In production, this should be hashed
      name: 'Test User',
      phone: '+2341234567890',
      country: 'Nigeria',
      created_at: new Date(),
      updated_at: new Date()
    }).returning('id');
    
    console.log('✅ Test user created with ID:', userId[0]);
    
    // Also create a user with the email you tried to use
    const existingUser2 = await db('users').where({ email: 'amara@gmail.com' }).first();
    
    if (!existingUser2) {
      const userId2 = await db('users').insert({
        email: 'amara@gmail.com',
        password: 'password',
        name: 'Amara User',
        phone: '+2341234567891',
        country: 'Nigeria',
        created_at: new Date(),
        updated_at: new Date()
      }).returning('id');
      
      console.log('✅ Amara user created with ID:', userId2[0]);
    } else {
      console.log('✅ Amara user already exists');
    }
    
  } catch (error) {
    console.error('❌ Error creating test user:', error);
  } finally {
    await db.destroy();
  }
}

createTestUser();
