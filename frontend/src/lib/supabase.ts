import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Check if Supabase is properly configured
const isSupabaseConfigured = supabaseUrl && 
  supabaseAnonKey && 
  supabaseUrl !== 'https://your-project-id.supabase.co' &&
  supabaseAnonKey !== 'your-anon-key-here';

// In development, allow app to start without Supabase configured (with warnings)
if (!isSupabaseConfigured) {
  const isDev = import.meta.env.DEV || import.meta.env.MODE === 'development';
  
  if (isDev) {
    console.warn('⚠️  Missing or invalid Supabase environment variables.');
    console.warn('📝 Please update frontend/.env file with your actual Supabase credentials:');
    console.warn('   VITE_SUPABASE_URL=https://your-project-id.supabase.co');
    console.warn('   VITE_SUPABASE_ANON_KEY=your-anon-key');
    console.warn('📖 See SUPABASE_SETUP.md for instructions');
    console.warn('⚠️  Authentication will not work until Supabase is configured.');
  } else {
    // In production, throw error but provide helpful message
    console.error('❌ Missing Supabase environment variables in production.');
    console.error('Please configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your .env file.');
    throw new Error('Missing Supabase environment variables. Please check your .env file.');
  }
}

// Create Supabase client for frontend
// Use placeholder values if not configured (for development only)
export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-key',
  {
    auth: {
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true
    }
  }
);

// Database types (you can generate these from Supabase CLI)
export interface User {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  phone_number?: string;
  kyc_status: 'unverified' | 'pending' | 'approved' | 'rejected';
  kyc_level: string;
  status: 'active' | 'suspended' | 'inactive';
  email_verified: boolean;
  phone_verified: boolean;
  two_fa_enabled: boolean;
  role?: string;
  created_at: string;
  updated_at: string;
  last_login_at?: string;
}

export interface Wallet {
  id: string;
  user_id: string;
  wallet_type: 'crypto' | 'naira' | 'fiat';
  currency: string;
  crypto_type?: string;
  address?: string;
  wallet_address?: string;
  network?: string;
  available_balance: number;
  pending_balance: number;
  total_balance: number;
  balance?: string;
  status: 'active' | 'inactive' | 'suspended';
  is_primary: boolean;
  is_permanent: boolean;
  created_at: string;
  updated_at: string;
}

export interface Transaction {
  id: string;
  user_id: string;
  wallet_id?: string;
  type: 'deposit' | 'withdrawal' | 'transfer' | 'swap' | 'payment';
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled';
  amount: number;
  currency: string;
  from_address?: string;
  to_address?: string;
  transaction_hash?: string;
  network?: string;
  fee?: number;
  description?: string;
  metadata?: any;
  created_at: string;
  updated_at: string;
  completed_at?: string;
}

// Auth helper functions
export const signUp = async (email: string, password: string, metadata: {
  firstName: string;
  lastName: string;
  phone?: string;
}) => {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        first_name: metadata.firstName,
        last_name: metadata.lastName,
        phone_number: metadata.phone
      }
    }
  });

  return { data, error };
};

export const signIn = async (email: string, password: string) => {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password
  });

  return { data, error };
};

export const signOut = async () => {
  const { error } = await supabase.auth.signOut();
  return { error };
};

export const getCurrentUser = async () => {
  const { data: { user }, error } = await supabase.auth.getUser();
  return { user, error };
};

export const getSession = async () => {
  const { data: { session }, error } = await supabase.auth.getSession();
  return { session, error };
};

