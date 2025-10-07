import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/database'

export async function GET() {
  try {
    const session = await auth()
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        stripeConnected: true,
        stripeAccountId: true,
        lastSyncAt: true
      }
    })

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    return NextResponse.json({
      connected: user.stripeConnected,
      accountId: user.stripeAccountId,
      lastSyncAt: user.lastSyncAt
    })

  } catch (error) {
    console.error('Stripe status error:', error)
    return NextResponse.json(
      { error: 'Failed to get Stripe status' },
      { status: 500 }
    )
  }
}
