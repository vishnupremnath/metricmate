import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { stripe } from '@/lib/stripe'
import { prisma } from '@/lib/database'

export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { code } = await request.json()

    if (!code) {
      return NextResponse.json({ error: 'Authorization code required' }, { status: 400 })
    }

    // Exchange authorization code for access token
    const response = await stripe.oauth.token({
      grant_type: 'authorization_code',
      code,
    })

    if (!response.access_token) {
      return NextResponse.json({ error: 'Failed to get access token' }, { status: 400 })
    }

    // Get account information
    const account = await stripe.accounts.retrieve(response.stripe_user_id!)

    // Update user with Stripe connection
    await prisma.user.update({
      where: { id: session.user.id },
      data: {
        stripeAccountId: account.id,
        stripeConnected: true,
        lastSyncAt: new Date(),
      }
    })

    return NextResponse.json({ 
      success: true, 
      accountId: account.id,
      accountName: account.business_profile?.name || account.email || 'Unknown'
    })

  } catch (error) {
    console.error('Stripe connection error:', error)
    return NextResponse.json(
      { error: 'Failed to connect Stripe account' },
      { status: 500 }
    )
  }
}
