#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

console.log('🚀 MetricMate Supabase Setup Helper\n');

// Check if .env.local exists
const envPath = path.join(process.cwd(), '.env.local');
if (!fs.existsSync(envPath)) {
  console.log('❌ .env.local file not found!');
  console.log('Please copy .env.local.example to .env.local first:');
  console.log('cp .env.local.example .env.local\n');
  process.exit(1);
}

// Read current .env.local
const envContent = fs.readFileSync(envPath, 'utf8');

// Check for required Supabase variables
const requiredVars = [
  'NEXT_PUBLIC_SUPABASE_URL',
  'NEXT_PUBLIC_SUPABASE_ANON_KEY',
  'SUPABASE_SERVICE_ROLE_KEY',
  'DATABASE_URL',
  'DIRECT_URL'
];

const missingVars = requiredVars.filter(varName => {
  const regex = new RegExp(`^${varName}=`, 'm');
  return !regex.test(envContent);
});

if (missingVars.length > 0) {
  console.log('⚠️  Missing required Supabase environment variables:');
  missingVars.forEach(varName => {
    console.log(`   - ${varName}`);
  });
  console.log('\n📖 Please follow the setup guide: SUPABASE_SETUP.md\n');
} else {
  console.log('✅ All required Supabase environment variables are present!');
}

// Check if DATABASE_URL looks like a Supabase URL
if (envContent.includes('DATABASE_URL=')) {
  const dbUrlMatch = envContent.match(/DATABASE_URL=(.+)/);
  if (dbUrlMatch && dbUrlMatch[1] !== 'your_supabase_database_url') {
    const dbUrl = dbUrlMatch[1];
    if (dbUrl.includes('supabase.co')) {
      console.log('✅ DATABASE_URL appears to be a valid Supabase URL');
    } else {
      console.log('⚠️  DATABASE_URL does not appear to be a Supabase URL');
    }
  } else {
    console.log('⚠️  DATABASE_URL is not configured');
  }
}

console.log('\n🔧 Next steps:');
console.log('1. Make sure all environment variables are configured');
console.log('2. Run: npx prisma generate');
console.log('3. Run: npx prisma db push');
console.log('4. Run: npm run dev');
console.log('\n📚 For detailed instructions, see: SUPABASE_SETUP.md');
