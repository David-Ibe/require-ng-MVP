const express = require('express');
const router = express.Router();
const { supabaseAdmin } = require('../../config/supabase');

// Admin login with Supabase
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password required' });
    }

    // Sign in with Supabase
    const { data: authData, error: authError } = await supabaseAdmin.auth.signInWithPassword({
      email,
      password
    });

    if (authError || !authData.user) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    // Get admin user data
    const { data: admin, error: dbError } = await supabaseAdmin
      .from('admin_users')
      .select('*')
      .eq('email', email)
      .single();

    if (dbError || !admin) {
      return res.status(401).json({ success: false, message: 'Admin user not found' });
    }

    if (admin.status === 'suspended') {
      return res.status(403).json({ success: false, message: 'Account suspended' });
    }

    const token = authData.session.access_token;

    // Set http-only cookie
    res.cookie('admin_token', token, { 
      httpOnly: true, 
      secure: process.env.NODE_ENV === 'production', 
      sameSite: 'strict', 
      maxAge: 2 * 60 * 60 * 1000 
    });

    res.json({ 
      success: true, 
      data: { 
        id: admin.id, 
        email: admin.email, 
        role: admin.role 
      } 
    });
  } catch (e) {
    console.error('Admin login error:', e);
    res.status(500).json({ success: false, message: 'Login failed' });
  }
});

router.post('/logout', async (req, res) => {
  try {
    const token = req.cookies?.admin_token;
    
    if (token) {
      await supabaseAdmin.auth.signOut(token);
    }
    
    res.clearCookie('admin_token');
    res.json({ success: true });
  } catch (e) {
    res.clearCookie('admin_token');
    res.json({ success: true });
  }
});

// Ensure admin_users table exists (dev helper)
async function ensureAdminTables() {
  try {
    // Check if admin_users table exists by trying to query it
    const { error } = await supabaseAdmin
      .from('admin_users')
      .select('count')
      .limit(1);

    // If table doesn't exist, we can't create it here
    // Tables should be created via Supabase dashboard or migrations
    if (error && error.code === 'PGRST116') {
      console.warn('admin_users table does not exist. Please create it in Supabase dashboard.');
    }
  } catch (e) {
    console.warn('Could not verify admin tables:', e.message);
  }
}

// DEV ONLY: bootstrap an initial admin if none exists
router.post('/dev-bootstrap', async (req, res) => {
  try {
    if ((process.env.NODE_ENV || 'development') === 'production') {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    await ensureAdminTables();

    const email = req.body?.email || process.env.ADMIN_DEV_EMAIL || 'admin@example.com';
    const password = req.body?.password || process.env.ADMIN_DEV_PASSWORD || 'Admin123!';
    const role = req.body?.role || 'SuperAdmin';

    // Check if admin already exists
    const { data: existing } = await supabaseAdmin
      .from('admin_users')
      .select('*')
      .eq('email', email)
      .single();

    if (existing) {
      return res.json({ 
        success: true, 
        message: 'Admin already exists', 
        data: { id: existing.id, email: existing.email } 
      });
    }

    // Create admin user in Supabase Auth
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        role: role,
        is_admin: true
      }
    });

    if (authError) {
      return res.status(500).json({ success: false, message: 'Failed to create auth user' });
    }

    // Create admin record in database
    const { data: adminUser, error: dbError } = await supabaseAdmin
      .from('admin_users')
      .insert({
        id: authData.user.id,
        email,
        role,
        status: 'active',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .select()
      .single();

    if (dbError) {
      // Cleanup auth user if database insert fails
      await supabaseAdmin.auth.admin.deleteUser(authData.user.id);
      return res.status(500).json({ success: false, message: 'Failed to create admin record' });
    }

    return res.json({ 
      success: true, 
      data: { id: adminUser.id, email: adminUser.email } 
    });
  } catch (e) {
    console.error('Bootstrap error:', e);
    return res.status(500).json({ success: false, message: 'Bootstrap failed' });
  }
});

router.get('/me', async (req, res) => {
  try {
    const token = req.cookies?.admin_token;
    if (!token) {
      return res.status(401).json({ success: false, message: 'Not authenticated' });
    }

    // Verify token with Supabase
    const { data: { user }, error } = await supabaseAdmin.auth.getUser(token);

    if (error || !user) {
      return res.status(401).json({ success: false, message: 'Not authenticated' });
    }

    // Get admin data
    const { data: admin, error: dbError } = await supabaseAdmin
      .from('admin_users')
      .select('id, email, role, status')
      .eq('id', user.id)
      .single();

    if (dbError || !admin) {
      return res.status(401).json({ success: false, message: 'Admin not found' });
    }

    res.json({ 
      success: true, 
      data: {
        sub: admin.id,
        role: admin.role,
        email: admin.email,
        scope: 'admin'
      }
    });
  } catch (e) {
    console.error('Get me error:', e);
    res.status(401).json({ success: false, message: 'Not authenticated' });
  }
});

module.exports = router;
