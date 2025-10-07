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
    const months = parseInt(searchParams.get('months') || '12')

    // Get customer data with their first subscription date
    const customers = await prisma.customer.findMany({
      where: {
        userId: session.user.id,
      },
      include: {
        subscriptions: {
          orderBy: {
            created: 'asc'
          },
          take: 1
        }
      }
    })

    // Group customers by signup month
    const cohortData = new Map<string, { customerId: string; signupDate: Date; totalSpent: number; subscriptions: unknown[] }[]>()
    
    customers.forEach(customer => {
      if (customer.subscriptions.length === 0) return
      
      const firstSubscription = customer.subscriptions[0]
      const signupMonth = `${firstSubscription.created.getFullYear()}-${String(firstSubscription.created.getMonth() + 1).padStart(2, '0')}`
      
      if (!cohortData.has(signupMonth)) {
        cohortData.set(signupMonth, [])
      }
      
      cohortData.get(signupMonth)!.push({
        customerId: customer.id,
        signupDate: firstSubscription.created,
        totalSpent: customer.totalSpent,
        subscriptions: customer.subscriptions
      })
    })

    // Calculate retention for each cohort
    const cohorts = Array.from(cohortData.entries()).map(([month, customers]) => {
      const retention = []
      const signupDate = new Date(month + '-01')
      
      for (let i = 0; i < months; i++) {
        const periodStart = new Date(signupDate)
        periodStart.setMonth(periodStart.getMonth() + i)
        
        const periodEnd = new Date(periodStart)
        periodEnd.setMonth(periodEnd.getMonth() + 1)
        
        // Count customers who had active subscriptions in this period
        const activeInPeriod = customers.filter(customer => {
          return (customer.subscriptions as { status: string; currentPeriodStart: Date; currentPeriodEnd: Date }[]).some(sub => 
            sub.status === 'active' &&
            sub.currentPeriodStart <= periodEnd &&
            sub.currentPeriodEnd >= periodStart
          )
        }).length
        
        const retentionRate = customers.length > 0 ? (activeInPeriod / customers.length) * 100 : 0
        
        retention.push({
          period: i,
          periodStart: periodStart.toISOString(),
          periodEnd: periodEnd.toISOString(),
          activeCustomers: activeInPeriod,
          totalCustomers: customers.length,
          retentionRate: Math.round(retentionRate * 100) / 100
        })
      }
      
      return {
        cohort: month,
        signupDate: signupDate.toISOString(),
        totalCustomers: customers.length,
        retention
      }
    }).sort((a, b) => a.cohort.localeCompare(b.cohort))

    return NextResponse.json({ cohorts })

  } catch (error) {
    console.error('Cohort analytics error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch cohort data' },
      { status: 500 }
    )
  }
}
