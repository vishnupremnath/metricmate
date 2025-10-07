# Supabase Setup Guide

This guide will help you set up Supabase as your database for MetricMate.

## Step 1: Create a Supabase Project

1. Go to [supabase.com](https://supabase.com)
2. Sign up or log in to your account
3. Click "New Project"
4. Choose your organization
5. Enter project details:
   - **Name**: `metricmate` (or your preferred name)
   - **Database Password**: Create a strong password (save this!)
   - **Region**: Choose the closest region to your users
6. Click "Create new project"
7. Wait for the project to be created (this may take a few minutes)

## Step 2: Get Your Database URLs

1. Go to your project dashboard
2. Click on "Settings" in the left sidebar
3. Click on "Database"
4. Scroll down to "Connection string"
5. Copy the following URLs:

### For DATABASE_URL (with connection pooling):
- Select "URI" tab
- Copy the connection string (it will look like: `postgresql://postgres:[YOUR-PASSWORD]@db.[PROJECT-REF].supabase.co:5432/postgres?pgbouncer=true&connection_limit=1`)

### For DIRECT_URL (direct connection):
- Select "Direct connection" tab
- Copy the connection string (it will look like: `postgresql://postgres:[YOUR-PASSWORD]@db.[PROJECT-REF].supabase.co:5432/postgres`)

## Step 3: Get Your API Keys

1. In the same "Settings" > "API" section
2. Copy the following keys:
   - **Project URL**: `https://[PROJECT-REF].supabase.co`
   - **anon public**: The public anon key
   - **service_role**: The service role key (keep this secret!)

## Step 4: Configure Environment Variables

Update your `.env.local` file with the Supabase credentials:

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://[PROJECT-REF].supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key_here
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key_here

# Database
DATABASE_URL=postgresql://postgres:[YOUR-PASSWORD]@db.[PROJECT-REF].supabase.co:5432/postgres?pgbouncer=true&connection_limit=1
DIRECT_URL=postgresql://postgres:[YOUR-PASSWORD]@db.[PROJECT-REF].supabase.co:5432/postgres
```

## Step 5: Set Up the Database Schema

1. **Install Prisma CLI** (if not already installed):
   ```bash
   npm install -g prisma
   ```

2. **Generate Prisma Client**:
   ```bash
   npx prisma generate
   ```

3. **Push the schema to Supabase**:
   ```bash
   npx prisma db push
   ```

   This will create all the necessary tables in your Supabase database.

## Step 6: Verify the Setup

1. **Check your Supabase dashboard**:
   - Go to "Table Editor" in the left sidebar
   - You should see all the tables created (User, Customer, Subscription, Invoice, etc.)

2. **Test the connection**:
   ```bash
   npm run dev
   ```
   - Visit `http://localhost:3000/api/health`
   - You should see a response with `"database": "connected"`

## Step 7: Configure Row Level Security (RLS)

Supabase uses Row Level Security for data protection. You'll need to set up RLS policies:

1. Go to "Authentication" > "Policies" in your Supabase dashboard
2. For each table, create policies that allow users to access only their own data

### Example RLS Policy for User table:
```sql
-- Enable RLS
ALTER TABLE "User" ENABLE ROW LEVEL SECURITY;

-- Policy for users to access their own data
CREATE POLICY "Users can access own data" ON "User"
  FOR ALL USING (auth.uid()::text = id);
```

### Example RLS Policy for Customer table:
```sql
-- Enable RLS
ALTER TABLE "Customer" ENABLE ROW LEVEL SECURITY;

-- Policy for users to access their own customers
CREATE POLICY "Users can access own customers" ON "Customer"
  FOR ALL USING (auth.uid()::text = "userId");
```

## Step 8: Set Up Authentication (Optional)

If you want to use Supabase Auth instead of NextAuth:

1. Go to "Authentication" > "Settings"
2. Configure your authentication providers
3. Update the authentication configuration in your app

## Troubleshooting

### Common Issues:

1. **Connection Refused**:
   - Check if your DATABASE_URL is correct
   - Ensure your IP is not blocked (check Supabase dashboard)

2. **Schema Push Fails**:
   - Make sure you're using the DIRECT_URL for schema operations
   - Check if you have the correct permissions

3. **RLS Policy Issues**:
   - Ensure RLS policies are correctly configured
   - Check the Supabase logs for policy violations

### Getting Help:

- Check the [Supabase Documentation](https://supabase.com/docs)
- Visit the [Supabase Discord](https://discord.supabase.com)
- Check the [Prisma Documentation](https://www.prisma.io/docs)

## Next Steps

Once your Supabase database is set up:

1. Configure your Stripe integration
2. Set up Google OAuth
3. Configure email settings
4. Deploy your application

Your MetricMate dashboard is now ready to use with Supabase as the backend database!
