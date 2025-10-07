import { NextResponse } from 'next/server'
import { stripe } from '@/lib/stripe'

export async function GET() {
  try {
    const url = stripe.oauth.authorizeUrl({
      response_type: 'code',
      client_id: process.env.STRIPE_CLIENT_ID!,
      scope: 'read_write',
      redirect_uri: `${process.env.NEXTAUTH_URL || 'https://metricmate.vercel.app'}/api/stripe/connect`
    })

    return NextResponse.json({ url })

  } catch (error) {
    console.error('OAuth URL error:', error)
    return NextResponse.json(
      { error: 'Failed to generate OAuth URL' },
      { status: 500 }
    )
  }
}
