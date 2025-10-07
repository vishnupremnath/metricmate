import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/database'

export async function GET(request: NextRequest) {
  try {
    const session = await auth()
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check if database is configured
    if (!process.env.DATABASE_URL) {
      return NextResponse.json({ 
        error: 'Database not configured',
        currentMRR: 0,
        growthRate: 0,
        arr: 0
      }, { status: 200 })
    }

    const { searchParams } = new URL(request.url)
    const period = searchParams.get('period') || '12' // months
    const interval = searchParams.get('interval') || 'month'

    const startDate = new Date()
    startDate.setMonth(startDate.getMonth() - parseInt(period))

    // Get MRR data
    const mrrData = await prisma.subscription.findMany({
      where: {
        userId: session.user.id,
        status: 'active',
        currentPeriodStart: {
          gte: startDate
        }
      },
      select: {
        currentPeriodStart: true,
        planAmount: true,
        planInterval: true,
      }
    })

    // Calculate MRR by period
    const mrrByPeriod = new Map<string, number>()
    
    mrrData.forEach(sub => {
      const date = new Date(sub.currentPeriodStart)
      const periodKey = interval === 'month' 
        ? `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
        : `${date.getFullYear()}-W${String(Math.ceil(date.getDate() / 7)).padStart(2, '0')}`
      
      const mrr = sub.planInterval === 'year' ? sub.planAmount / 12 : sub.planAmount
      mrrByPeriod.set(periodKey, (mrrByPeriod.get(periodKey) || 0) + mrr)
    })

    // Convert to array and sort
    const result = Array.from(mrrByPeriod.entries())
      .map(([period, mrr]) => ({ period, mrr: Math.round(mrr * 100) / 100 }))
      .sort((a, b) => a.period.localeCompare(b.period))

    // Calculate growth rate
    const currentMRR = result[result.length - 1]?.mrr || 0
    const previousMRR = result[result.length - 2]?.mrr || 0
    const growthRate = previousMRR > 0 ? ((currentMRR - previousMRR) / previousMRR) * 100 : 0

    return NextResponse.json({
      data: result,
      currentMRR,
      growthRate: Math.round(growthRate * 100) / 100,
      arr: currentMRR * 12
    })

  } catch (error) {
    console.error('MRR analytics error:', error)
    // Return default values instead of error to prevent app crash
    return NextResponse.json({
      data: [],
      currentMRR: 0,
      growthRate: 0,
      arr: 0,
      error: 'Database not available'
    })
  }
}
