import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/database'

export async function GET(request: NextRequest) {
  try {
    const session = await auth()
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const period = searchParams.get('period') || '12' // months

    const startDate = new Date()
    startDate.setMonth(startDate.getMonth() - parseInt(period))

    // Get subscription data
    const subscriptions = await prisma.subscription.findMany({
      where: {
        userId: session.user.id,
        created: {
          gte: startDate
        }
      },
      select: {
        created: true,
        status: true,
        canceledAt: true,
        cancelAtPeriodEnd: true,
        planAmount: true,
        planInterval: true,
      }
    })

    // Calculate churn by month
    const churnByMonth = new Map<string, { total: number, churned: number, voluntary: number, involuntary: number }>()
    
    subscriptions.forEach(sub => {
      const month = `${sub.created.getFullYear()}-${String(sub.created.getMonth() + 1).padStart(2, '0')}`
      
      if (!churnByMonth.has(month)) {
        churnByMonth.set(month, { total: 0, churned: 0, voluntary: 0, involuntary: 0 })
      }
      
      const monthData = churnByMonth.get(month)!
      monthData.total++
      
      if (sub.status === 'canceled') {
        monthData.churned++
        
        // Determine if voluntary or involuntary
        if (sub.cancelAtPeriodEnd) {
          monthData.voluntary++
        } else {
          monthData.involuntary++
        }
      }
    })

    // Convert to array and calculate rates
    const result = Array.from(churnByMonth.entries())
      .map(([month, data]) => ({
        month,
        totalSubscriptions: data.total,
        churnedSubscriptions: data.churned,
        voluntaryChurn: data.voluntary,
        involuntaryChurn: data.involuntary,
        churnRate: data.total > 0 ? (data.churned / data.total) * 100 : 0,
        voluntaryChurnRate: data.total > 0 ? (data.voluntary / data.total) * 100 : 0,
        involuntaryChurnRate: data.total > 0 ? (data.involuntary / data.total) * 100 : 0,
      }))
      .sort((a, b) => a.month.localeCompare(b.month))

    // Calculate average churn rate
    const totalChurned = result.reduce((sum, month) => sum + month.churnedSubscriptions, 0)
    const totalSubscriptions = result.reduce((sum, month) => sum + month.totalSubscriptions, 0)
    const averageChurnRate = totalSubscriptions > 0 ? (totalChurned / totalSubscriptions) * 100 : 0

    return NextResponse.json({
      data: result,
      averageChurnRate: Math.round(averageChurnRate * 100) / 100,
      totalChurned,
      totalSubscriptions
    })

  } catch (error) {
    console.error('Churn analytics error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch churn data' },
      { status: 500 }
    )
  }
}
