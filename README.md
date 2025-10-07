# MetricMate - Stripe Analytics Dashboard

A comprehensive Stripe analytics dashboard built with Next.js, providing detailed insights into your subscription business metrics.

## Features

- **One-click Stripe connection** - Connect your Stripe account with OAuth
- **MRR/ARR tracking** - Visual trends and growth analysis
- **Churn analysis** - Voluntary vs involuntary churn tracking
- **Cohort analysis** - Customer retention by signup month
- **LTV predictions** - Customer lifetime value analysis
- **Email alerts** - Automated notifications for unusual activity
- **CSV export** - Export data for external analysis
- **Background sync** - Automated Stripe data synchronization

## Tech Stack

- **Frontend**: Next.js 15, TypeScript, Tailwind CSS
- **Backend**: Next.js API Routes
- **Database**: PostgreSQL (Supabase)
- **Authentication**: NextAuth.js
- **Payments**: Stripe API
- **Charts**: Recharts
- **Background Jobs**: Node-cron
- **Email**: Nodemailer

## Getting Started

### Prerequisites

- Node.js 18+ 
- PostgreSQL database (Supabase recommended)
- Stripe account
- SMTP email service

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd metricmate
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.local.example .env.local
   ```
   
   Fill in your environment variables:
   ```env
   # Supabase Configuration
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

   # Stripe Configuration
   STRIPE_SECRET_KEY=your_stripe_secret_key
   NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=your_stripe_publishable_key
   STRIPE_WEBHOOK_SECRET=your_stripe_webhook_secret
   STRIPE_CLIENT_ID=your_stripe_client_id

   # Database
   DATABASE_URL=your_supabase_database_url
   DIRECT_URL=your_supabase_direct_url

   # Email Configuration
   SMTP_HOST=your_smtp_host
   SMTP_PORT=587
   SMTP_USER=your_smtp_user
   SMTP_PASS=your_smtp_password

   # App Configuration
   NEXTAUTH_URL=http://localhost:3000
   NEXTAUTH_SECRET=your_nextauth_secret
   GOOGLE_CLIENT_ID=your_google_client_id
   GOOGLE_CLIENT_SECRET=your_google_client_secret
   ```

4. **Set up the database**
   ```bash
   npx prisma generate
   npx prisma db push
   ```
   
   📖 **Detailed Supabase setup**: See [SUPABASE_SETUP.md](./SUPABASE_SETUP.md) for step-by-step instructions.

5. **Run the development server**
   ```bash
   npm run dev
   ```

6. **Open your browser**
   Navigate to [http://localhost:3000](http://localhost:3000)

## Configuration

### Stripe Setup

1. Create a Stripe account and get your API keys
2. Set up OAuth application in Stripe Dashboard
3. Configure webhook endpoints for real-time updates
4. Add your Stripe keys to environment variables

### Supabase Setup

1. Create a new Supabase project
2. Get your project URL and API keys
3. Run the Prisma migrations to set up the database schema
4. Add your Supabase credentials to environment variables

### Google OAuth Setup

1. Create a Google Cloud Console project
2. Enable Google+ API
3. Create OAuth 2.0 credentials
4. Add authorized redirect URIs
5. Add your Google credentials to environment variables

## API Endpoints

### Authentication
- `GET /api/auth/signin` - Sign in with Google
- `GET /api/auth/signout` - Sign out

### Stripe Integration
- `POST /api/stripe/connect` - Connect Stripe account
- `GET /api/stripe/status` - Check connection status
- `POST /api/stripe/sync` - Sync Stripe data
- `GET /api/stripe/oauth-url` - Get OAuth URL

### Analytics
- `GET /api/analytics/mrr` - Get MRR data
- `GET /api/analytics/churn` - Get churn analysis
- `GET /api/analytics/cohort` - Get cohort analysis
- `GET /api/analytics/ltv` - Get LTV data

### Alerts
- `GET /api/alerts` - Get user alerts
- `POST /api/alerts/check` - Check for new alerts
- `PATCH /api/alerts/[id]/read` - Mark alert as read

### Export
- `GET /api/export/csv?type=[type]` - Export data as CSV

## Background Jobs

The application includes automated background jobs:

- **Daily Stripe Sync** (2 AM) - Syncs all connected Stripe accounts
- **Alert Checks** (Every 6 hours) - Monitors for unusual activity

## Deployment

### Vercel (Recommended)

1. Push your code to GitHub
2. Connect your repository to Vercel
3. Add environment variables in Vercel dashboard
4. Deploy

### Other Platforms

The application can be deployed to any platform that supports Next.js:
- Netlify
- Railway
- DigitalOcean App Platform
- AWS Amplify

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

For support, email support@metricmate.com or create an issue in the GitHub repository.

## Roadmap

- [ ] Advanced cohort analysis
- [ ] Custom dashboard widgets
- [ ] Slack/Discord notifications
- [ ] Advanced LTV modeling
- [ ] Multi-currency support
- [ ] API rate limiting
- [ ] Data retention policies
- [ ] Advanced export options