# Deployment Guide

This guide covers deploying MetricMate to various platforms.

## Vercel (Recommended)

### Prerequisites
- Vercel account
- GitHub repository
- Supabase project
- Stripe account

### Steps

1. **Push to GitHub**
   ```bash
   git add .
   git commit -m "Initial commit"
   git push origin main
   ```

2. **Connect to Vercel**
   - Go to [vercel.com](https://vercel.com)
   - Click "New Project"
   - Import your GitHub repository
   - Select the metricmate folder

3. **Configure Environment Variables**
   In Vercel dashboard, go to Settings > Environment Variables and add:
   ```
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
   STRIPE_SECRET_KEY=your_stripe_secret_key
   NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=your_stripe_publishable_key
   STRIPE_WEBHOOK_SECRET=your_stripe_webhook_secret
   STRIPE_CLIENT_ID=your_stripe_client_id
   DATABASE_URL=your_supabase_database_url
   DIRECT_URL=your_supabase_direct_url
   SMTP_HOST=your_smtp_host
   SMTP_PORT=587
   SMTP_USER=your_smtp_user
   SMTP_PASS=your_smtp_password
   NEXTAUTH_URL=https://your-app.vercel.app
   NEXTAUTH_SECRET=your_nextauth_secret
   GOOGLE_CLIENT_ID=your_google_client_id
   GOOGLE_CLIENT_SECRET=your_google_client_secret
   ```

4. **Deploy**
   - Click "Deploy"
   - Wait for deployment to complete

5. **Set up Database**
   ```bash
   npx prisma generate
   npx prisma db push
   ```

## Railway

### Prerequisites
- Railway account
- GitHub repository

### Steps

1. **Connect Repository**
   - Go to [railway.app](https://railway.app)
   - Click "New Project"
   - Select "Deploy from GitHub repo"
   - Choose your repository

2. **Add Database**
   - Click "New" > "Database" > "PostgreSQL"
   - Copy the connection string

3. **Configure Environment Variables**
   - Go to Variables tab
   - Add all required environment variables
   - Set DATABASE_URL to your PostgreSQL connection string

4. **Deploy**
   - Railway will automatically deploy on push

## DigitalOcean App Platform

### Prerequisites
- DigitalOcean account
- GitHub repository

### Steps

1. **Create App**
   - Go to DigitalOcean App Platform
   - Click "Create App"
   - Connect your GitHub repository

2. **Configure App Spec**
   ```yaml
   name: metricmate
   services:
   - name: web
     source_dir: /
     github:
       repo: your-username/metricmate
       branch: main
     run_command: npm start
     environment_slug: node-js
     instance_count: 1
     instance_size_slug: basic-xxs
     envs:
     - key: NODE_ENV
       value: production
     - key: DATABASE_URL
       value: your_database_url
     # Add other environment variables
   ```

3. **Add Database**
   - Add PostgreSQL database
   - Update DATABASE_URL

4. **Deploy**
   - Click "Create Resources"

## Environment Variables Reference

### Required Variables
- `NEXT_PUBLIC_SUPABASE_URL` - Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` - Supabase anonymous key
- `SUPABASE_SERVICE_ROLE_KEY` - Supabase service role key
- `STRIPE_SECRET_KEY` - Stripe secret key
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` - Stripe publishable key
- `STRIPE_WEBHOOK_SECRET` - Stripe webhook secret
- `STRIPE_CLIENT_ID` - Stripe OAuth client ID
- `DATABASE_URL` - Supabase connection string (with pooling)
- `DIRECT_URL` - Supabase direct connection string
- `NEXTAUTH_URL` - Your app URL
- `NEXTAUTH_SECRET` - Random secret for NextAuth
- `GOOGLE_CLIENT_ID` - Google OAuth client ID
- `GOOGLE_CLIENT_SECRET` - Google OAuth client secret

### Optional Variables
- `SMTP_HOST` - SMTP server for email alerts
- `SMTP_PORT` - SMTP port (default: 587)
- `SMTP_USER` - SMTP username
- `SMTP_PASS` - SMTP password
- `REDIS_URL` - Redis URL for background jobs

## Post-Deployment Setup

1. **Set up Stripe Webhooks**
   - Go to Stripe Dashboard > Webhooks
   - Add endpoint: `https://your-app.com/api/stripe/webhook`
   - Select events: `customer.created`, `customer.updated`, `customer.deleted`, `subscription.created`, `subscription.updated`, `subscription.deleted`, `invoice.created`, `invoice.updated`, `invoice.payment_succeeded`

2. **Configure Google OAuth**
   - Go to Google Cloud Console
   - Add authorized redirect URI: `https://your-app.com/api/auth/callback/google`

3. **Set up Background Jobs**
   - Use a service like Railway, Heroku Scheduler, or Vercel Cron
   - Run the jobs script: `npm run jobs`

## Monitoring

### Health Checks
- `GET /api/health` - Basic health check
- `GET /api/stripe/status` - Stripe connection status

### Logs
- Check platform logs for errors
- Monitor Stripe webhook deliveries
- Watch for failed background jobs

## Troubleshooting

### Common Issues

1. **Database Connection Errors**
   - Check DATABASE_URL format
   - Ensure database is accessible
   - Run `npx prisma db push`

2. **Stripe Webhook Failures**
   - Verify webhook URL is correct
   - Check webhook secret
   - Ensure endpoint is accessible

3. **Authentication Issues**
   - Verify Google OAuth credentials
   - Check NEXTAUTH_URL matches your domain
   - Ensure NEXTAUTH_SECRET is set

4. **Background Jobs Not Running**
   - Check if jobs service is running
   - Verify environment variables
   - Check logs for errors

### Support
- Check the main README for setup instructions
- Review platform-specific documentation
- Open an issue on GitHub for bugs
