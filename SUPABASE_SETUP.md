# Supabase Setup Instructions

## Quick Start

### 1. Create Supabase Project

1. Go to [https://supabase.com](https://supabase.com) and sign up
2. Click "New Project"
3. Fill in:
   - **Project Name**: `require-ng` (or your preferred name)
   - **Database Password**: Generate a strong password
   - **Region**: Choose closest to your users
4. Wait for project initialization (2-3 minutes)

### 2. Get Your API Keys

1. Go to **Settings** > **API**
2. Copy these values:
   - **Project URL**: `https://xxxxxxxxxxxxx.supabase.co`
   - **anon/public key**: Starts with `eyJhbG...`
   - **service_role key**: Starts with `eyJhbG...` (keep this secret!)

### 3. Set Up Database Schema

**Option 1: Use the Complete Schema File (Recommended)**

Go to **SQL Editor** in your Supabase dashboard and run the complete schema from `database/schema.sql`. This includes all tables, indexes, RLS policies, and triggers.

**Option 2: Use the Basic Schema Below**

Alternatively, you can use this basic schema (but the complete schema file is recommended):

\`\`\`sql
-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users table (synced with Supabase Auth)
CREATE TABLE public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  phone_number TEXT,
  kyc_status TEXT DEFAULT 'unverified' CHECK (kyc_status IN ('unverified', 'pending', 'approved', 'rejected')),
  kyc_level TEXT DEFAULT 'none',
  kyc_verification_date TIMESTAMPTZ,
  kyc_verified_at TIMESTAMPTZ, -- Added: Used in codebase
  kyc_rejection_reason TEXT,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'inactive')),
  email_verified BOOLEAN DEFAULT FALSE,
  phone_verified BOOLEAN DEFAULT FALSE,
  two_fa_enabled BOOLEAN DEFAULT FALSE,
  two_fa_factor_id TEXT,
  two_fa_challenge_id TEXT,
  two_fa_secret TEXT,
  role TEXT DEFAULT 'user',
  referral_code TEXT UNIQUE,
  referred_by UUID REFERENCES public.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  last_login_at TIMESTAMPTZ
);

-- Wallets table
CREATE TABLE public.wallets (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  wallet_type TEXT NOT NULL CHECK (wallet_type IN ('crypto', 'naira', 'fiat')),
  currency TEXT NOT NULL,
  crypto_type TEXT,
  address TEXT,
  wallet_address TEXT,
  network TEXT,
  available_balance NUMERIC DEFAULT 0 CHECK (available_balance >= 0),
  pending_balance NUMERIC DEFAULT 0 CHECK (pending_balance >= 0),
  total_balance NUMERIC DEFAULT 0 CHECK (total_balance >= 0),
  balance TEXT DEFAULT '0',
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'suspended')),
  is_primary BOOLEAN DEFAULT FALSE,
  is_permanent BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, currency, network)
);

-- Transactions table
CREATE TABLE public.transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  wallet_id UUID REFERENCES public.wallets(id),
  type TEXT NOT NULL CHECK (type IN ('deposit', 'withdrawal', 'transfer', 'swap', 'payment')),
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed', 'cancelled')),
  amount NUMERIC NOT NULL CHECK (amount > 0),
  currency TEXT NOT NULL,
  from_address TEXT,
  to_address TEXT,
  transaction_hash TEXT,
  network TEXT,
  fee NUMERIC DEFAULT 0 CHECK (fee >= 0),
  description TEXT,
  metadata JSONB,
  error_message TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

-- KYC Documents table
CREATE TABLE public.kyc_documents (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  document_type TEXT NOT NULL CHECK (document_type IN ('national_id', 'passport', 'drivers_license', 'selfie', 'proof_of_address')),
  document_number TEXT,
  document_url TEXT,
  verification_status TEXT DEFAULT 'pending' CHECK (verification_status IN ('pending', 'approved', 'rejected')),
  rejection_reason TEXT,
  submitted_at TIMESTAMPTZ DEFAULT NOW(),
  verified_at TIMESTAMPTZ,
  verified_by UUID REFERENCES public.users(id)
);

-- Admin users table
CREATE TABLE public.admin_users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('SuperAdmin', 'Admin', 'UserManager', 'FinanceManager', 'Support')),
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Audit logs table
CREATE TABLE public.audit_logs (
  id BIGSERIAL PRIMARY KEY,
  admin_id UUID REFERENCES public.admin_users(id),
  action TEXT NOT NULL,
  subject_type TEXT,
  subject_id TEXT,
  payload TEXT,
  ip TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Exchange rates cache table
CREATE TABLE public.exchange_rates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  from_currency TEXT NOT NULL,
  to_currency TEXT NOT NULL,
  rate NUMERIC NOT NULL,
  source TEXT NOT NULL,
  is_active BOOLEAN DEFAULT TRUE, -- Added: Used in codebase
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(from_currency, to_currency, source) -- Updated: Include source in unique constraint
);

-- Create indexes for performance
CREATE INDEX idx_wallets_user_id ON public.wallets(user_id);
CREATE INDEX idx_wallets_currency ON public.wallets(currency);
CREATE INDEX idx_transactions_user_id ON public.transactions(user_id);
CREATE INDEX idx_transactions_wallet_id ON public.transactions(wallet_id);
CREATE INDEX idx_transactions_status ON public.transactions(status);
CREATE INDEX idx_transactions_created_at ON public.transactions(created_at DESC);
CREATE INDEX idx_kyc_documents_user_id ON public.kyc_documents(user_id);
CREATE INDEX idx_audit_logs_admin_id ON public.audit_logs(admin_id);
CREATE INDEX idx_audit_logs_created_at ON public.audit_logs(created_at DESC);

-- Enable Row Level Security (RLS)
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kyc_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exchange_rates ENABLE ROW LEVEL SECURITY;

-- RLS Policies for users
CREATE POLICY "Users can view own data"
  ON public.users FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update own data"
  ON public.users FOR UPDATE
  USING (auth.uid() = id);

-- RLS Policies for wallets
CREATE POLICY "Users can view own wallets"
  ON public.wallets FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own wallets"
  ON public.wallets FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own wallets"
  ON public.wallets FOR UPDATE
  USING (auth.uid() = user_id);

-- RLS Policies for transactions
CREATE POLICY "Users can view own transactions"
  ON public.transactions FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own transactions"
  ON public.transactions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- RLS Policies for KYC documents
CREATE POLICY "Users can view own kyc documents"
  ON public.kyc_documents FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own kyc documents"
  ON public.kyc_documents FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- RLS Policies for exchange rates (public read)
CREATE POLICY "Anyone can view exchange rates"
  ON public.exchange_rates FOR SELECT
  TO authenticated, anon
  USING (true);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers for updated_at
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON public.users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_wallets_updated_at BEFORE UPDATE ON public.wallets
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_transactions_updated_at BEFORE UPDATE ON public.transactions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_exchange_rates_updated_at BEFORE UPDATE ON public.exchange_rates
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to sync auth.users to public.users on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (
    id,
    email,
    first_name,
    last_name,
    phone_number,
    email_verified,
    created_at,
    updated_at
  )
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'first_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'last_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'phone_number', NULL),
    NEW.email_confirmed_at IS NOT NULL,
    NOW(),
    NOW()
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to call handle_new_user function
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
\`\`\`

**⚠️ Important Notes:**

The basic schema above includes the core tables. However, your application also uses these additional tables that are included in the complete `database/schema.sql` file:

- `crypto_transactions` - For cryptocurrency transaction records
- `ngn_transactions` - For NGN (Nigerian Naira) transaction records  
- `deposit_addresses` - For managing deposit addresses

**It is strongly recommended to use the complete schema file (`database/schema.sql`) which includes:**
- All required tables with proper fields
- Comprehensive indexes for performance
- Complete RLS policies
- All necessary triggers
- Proper constraints and relationships

### 4. Configure Environment Variables

#### Backend (.env)
Create `backend/.env` with:

\`\`\`env
# Supabase Configuration
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_ANON_KEY=your-anon-key-here
SUPABASE_SERVICE_KEY=your-service-role-key-here

# Other configs...
NODE_ENV=development
PORT=5000
\`\`\`

#### Frontend (.env)
Create `.env` in project root with:

\`\`\`env
# Supabase Configuration
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here

# API Configuration
VITE_API_URL=http://localhost:5000/api
\`\`\`

### 5. Configure Auth Settings (Optional)

Go to **Authentication** > **Settings** in Supabase:

1. **Site URL**: Set to your frontend URL (e.g., `http://localhost:5173`)
2. **Redirect URLs**: Add your callback URLs
3. **Email Templates**: Customize email templates if needed
4. **Enable Email Confirmations**: Toggle based on your needs

### 6. Install Dependencies

\`\`\`bash
# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ..
npm install
\`\`\`

### 7. Start Development Servers

\`\`\`bash
# Terminal 1: Start backend
cd backend
npm run dev

# Terminal 2: Start frontend (from root)
npm run dev
\`\`\`

## Testing Your Setup

1. **Test Registration**:
   - Go to http://localhost:5173/signup
   - Create a new account
   - Check Supabase Authentication > Users to see the new user

2. **Test Login**:
   - Go to http://localhost:5173/signin
   - Login with your credentials
   - You should be redirected to dashboard

3. **Test Database**:
   - Check Supabase Table Editor
   - You should see data in `users` and `wallets` tables

## Troubleshooting

### Can't connect to Supabase
- Verify your `SUPABASE_URL` and keys are correct
- Check if your project is active in Supabase dashboard
- Ensure you're using the correct keys (anon vs service_role)

### RLS Errors
- Use `supabaseAdmin` (with service_role key) for backend operations
- Regular `supabase` client respects RLS policies
- Check your RLS policies in Supabase dashboard

### Authentication Issues
- Clear browser localStorage
- Check Supabase Auth logs for errors
- Verify email templates are configured
- Check that auth trigger is working

## Next Steps

1. Review the [SUPABASE_MIGRATION_GUIDE.md](./SUPABASE_MIGRATION_GUIDE.md) for remaining migration tasks
2. Test all features thoroughly
3. Configure production environment variables
4. Set up proper RLS policies for production
5. Enable additional Supabase features (Storage, Edge Functions, etc.)

## Additional Resources

- [Supabase Documentation](https://supabase.com/docs)
- [Supabase JavaScript Client](https://supabase.com/docs/reference/javascript)
- [Row Level Security Guide](https://supabase.com/docs/guides/auth/row-level-security)
- [Supabase Auth](https://supabase.com/docs/guides/auth)

