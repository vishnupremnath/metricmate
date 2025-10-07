import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/database'
import { sendAlert } from '@/lib/email'

export async function POST() {
  try {
    const session = await auth()
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const userId = session.user.id

    // Check for churn spike
    await checkChurnSpike(userId)
    
    // Check for revenue drop
    await checkRevenueDrop(userId)
    
    // Check for unusual activity
    await checkUnusualActivity(userId)

    return NextResponse.json({ success: true })

  } catch (error) {
    console.error('Alert check error:', error)
    return NextResponse.json(
      { error: 'Failed to check alerts' },
      { status: 500 }
    )
  }
}

async function checkChurnSpike(userId: string) {
  // Get churn data for the last 30 days vs previous 30 days
  const thirtyDaysAgo = new Date()
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
  
  const sixtyDaysAgo = new Date()
  sixtyDaysAgo.setDate(sixtyDaysAgo.getDate() - 60)

  const recentChurn = await prisma.subscription.count({
    where: {
      userId,
      status: 'canceled',
      canceledAt: {
        gte: thirtyDaysAgo
      }
    }
  })

  const previousChurn = await prisma.subscription.count({
    where: {
      userId,
      status: 'canceled',
      canceledAt: {
        gte: sixtyDaysAgo,
        lt: thirtyDaysAgo
      }
    }
  })

  // Alert if churn increased by more than 50%
  if (previousChurn > 0 && recentChurn > previousChurn * 1.5) {
    const increase = ((recentChurn - previousChurn) / previousChurn) * 100
    
    await prisma.alert.create({
      data: {
        userId,
        type: 'churn_spike',
        message: `Churn rate has increased by ${Math.round(increase)}% in the last 30 days`,
        data: {
          recentChurn,
          previousChurn,
          increase: Math.round(increase)
        }
      }
    })

    await sendAlert({
      type: 'churn_spike',
      message: `Churn rate has increased by ${Math.round(increase)}% in the last 30 days`,
      data: { recentChurn, previousChurn, increase: Math.round(increase) },
      userId
    })
  }
}

async function checkRevenueDrop(userId: string) {
  // Get revenue data for the last 30 days vs previous 30 days
  const thirtyDaysAgo = new Date()
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
  
  const sixtyDaysAgo = new Date()
  sixtyDaysAgo.setDate(sixtyDaysAgo.getDate() - 60)

  const recentRevenue = await prisma.invoice.aggregate({
    where: {
      userId,
      status: 'paid',
      paidAt: {
        gte: thirtyDaysAgo
      }
    },
    _sum: {
      amountPaid: true
    }
  })

  const previousRevenue = await prisma.invoice.aggregate({
    where: {
      userId,
      status: 'paid',
      paidAt: {
        gte: sixtyDaysAgo,
        lt: thirtyDaysAgo
      }
    },
    _sum: {
      amountPaid: true
    }
  })

  const recentAmount = recentRevenue._sum.amountPaid || 0
  const previousAmount = previousRevenue._sum.amountPaid || 0

  // Alert if revenue dropped by more than 20%
  if (previousAmount > 0 && recentAmount < previousAmount * 0.8) {
    const decrease = ((previousAmount - recentAmount) / previousAmount) * 100
    
    await prisma.alert.create({
      data: {
        userId,
        type: 'revenue_drop',
        message: `Revenue has decreased by ${Math.round(decrease)}% in the last 30 days`,
        data: {
          recentRevenue: recentAmount,
          previousRevenue: previousAmount,
          decrease: Math.round(decrease)
        }
      }
    })

    await sendAlert({
      type: 'revenue_drop',
      message: `Revenue has decreased by ${Math.round(decrease)}% in the last 30 days`,
      data: { recentRevenue: recentAmount, previousRevenue: previousAmount, decrease: Math.round(decrease) },
      userId
    })
  }
}

async function checkUnusualActivity(userId: string) {
  // Check for unusual subscription patterns
  const last24Hours = new Date()
  last24Hours.setHours(last24Hours.getHours() - 24)

  const recentCancellations = await prisma.subscription.count({
    where: {
      userId,
      status: 'canceled',
      canceledAt: {
        gte: last24Hours
      }
    }
  })

  // Alert if more than 10 cancellations in 24 hours
  if (recentCancellations > 10) {
    await prisma.alert.create({
      data: {
        userId,
        type: 'unusual_activity',
        message: `Unusual activity detected: ${recentCancellations} cancellations in the last 24 hours`,
        data: {
          cancellations: recentCancellations,
          timeWindow: '24 hours'
        }
      }
    })

    await sendAlert({
      type: 'unusual_activity',
      message: `Unusual activity detected: ${recentCancellations} cancellations in the last 24 hours`,
      data: { cancellations: recentCancellations, timeWindow: '24 hours' },
      userId
    })
  }
}
