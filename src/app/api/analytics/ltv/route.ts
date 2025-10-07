import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/database'

export async function GET() {
  try {
    const session = await auth()
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get customer data with their lifetime value
    const customers = await prisma.customer.findMany({
      where: {
        userId: session.user.id,
      },
      include: {
        subscriptions: {
          where: {
            status: 'active'
          }
        },
        invoices: {
          where: {
            status: 'paid'
          }
        }
      }
    })

    // Calculate LTV for each customer
    const ltvData = customers.map(customer => {
      const totalSpent = customer.invoices.reduce((sum, invoice) => sum + invoice.amountPaid, 0)
      const avgMonthlyRevenue = customer.subscriptions.length > 0 
        ? customer.subscriptions.reduce((sum, sub) => {
            const monthlyAmount = sub.planInterval === 'year' ? sub.planAmount / 12 : sub.planAmount
            return sum + monthlyAmount
          }, 0) / customer.subscriptions.length
        : 0
      
      // Simple LTV calculation: (Average Monthly Revenue * 12) / Churn Rate
      // Using industry average churn rate of 5% if no churn data available
      const churnRate = 0.05 // This could be calculated from actual churn data
      const ltv = avgMonthlyRevenue > 0 ? (avgMonthlyRevenue * 12) / churnRate : 0
      
      return {
        customerId: customer.id,
        email: customer.email,
        totalSpent,
        avgMonthlyRevenue: Math.round(avgMonthlyRevenue * 100) / 100,
        ltv: Math.round(ltv * 100) / 100,
        subscriptionCount: customer.subscriptions.length,
        firstSubscription: customer.subscriptions[0]?.created || null
      }
    })

    // Calculate average LTV
    const avgLTV = ltvData.length > 0 
      ? ltvData.reduce((sum, customer) => sum + customer.ltv, 0) / ltvData.length 
      : 0

    // Calculate LTV distribution
    const ltvRanges = [
      { range: '0-100', count: 0, percentage: 0 },
      { range: '100-500', count: 0, percentage: 0 },
      { range: '500-1000', count: 0, percentage: 0 },
      { range: '1000-5000', count: 0, percentage: 0 },
      { range: '5000+', count: 0, percentage: 0 }
    ]

    ltvData.forEach(customer => {
      if (customer.ltv < 100) ltvRanges[0].count++
      else if (customer.ltv < 500) ltvRanges[1].count++
      else if (customer.ltv < 1000) ltvRanges[2].count++
      else if (customer.ltv < 5000) ltvRanges[3].count++
      else ltvRanges[4].count++
    })

    ltvRanges.forEach(range => {
      range.percentage = ltvData.length > 0 ? Math.round((range.count / ltvData.length) * 100) : 0
    })

    return NextResponse.json({
      customers: ltvData,
      averageLTV: Math.round(avgLTV * 100) / 100,
      totalCustomers: ltvData.length,
      ltvDistribution: ltvRanges
    })

  } catch (error) {
    console.error('LTV analytics error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch LTV data' },
      { status: 500 }
    )
  }
}
