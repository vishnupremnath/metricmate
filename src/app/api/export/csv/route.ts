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
    const type = searchParams.get('type') || 'customers'
    const startDate = searchParams.get('startDate') || undefined
    const endDate = searchParams.get('endDate') || undefined

    let csvData = ''

    switch (type) {
      case 'customers':
        csvData = await exportCustomers(session.user.id, startDate, endDate)
        break
      case 'subscriptions':
        csvData = await exportSubscriptions(session.user.id, startDate, endDate)
        break
      case 'invoices':
        csvData = await exportInvoices(session.user.id, startDate, endDate)
        break
      case 'analytics':
        csvData = await exportAnalytics(session.user.id)
        break
      default:
        return NextResponse.json({ error: 'Invalid export type' }, { status: 400 })
    }

    const filename = `metricmate-${type}-${new Date().toISOString().split('T')[0]}.csv`

    return new NextResponse(csvData, {
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    })

  } catch (error) {
    console.error('CSV export error:', error)
    return NextResponse.json(
      { error: 'Failed to export data' },
      { status: 500 }
    )
  }
}

async function exportCustomers(userId: string, startDate?: string, endDate?: string) {
  const whereClause: { userId: string; created?: { gte: Date; lte: Date } } = { userId }
  
  if (startDate && endDate) {
    whereClause.created = {
      gte: new Date(startDate),
      lte: new Date(endDate)
    }
  }

  const customers = await prisma.customer.findMany({
    where: whereClause,
    include: {
      subscriptions: {
        where: { status: 'active' }
      },
      invoices: {
        where: { status: 'paid' }
      }
    }
  })

  const headers = [
    'Customer ID',
    'Email',
    'Name',
    'Created',
    'Active Subscriptions',
    'Total Spent',
    'Last Activity'
  ]

  const rows = customers.map(customer => [
    customer.stripeCustomerId,
    customer.email,
    customer.name || '',
    customer.created.toISOString(),
    customer.subscriptions.length,
    customer.invoices.reduce((sum, invoice) => sum + invoice.amountPaid, 0),
    customer.lastActivityAt?.toISOString() || ''
  ])

  return [headers, ...rows].map(row => 
    row.map(field => `"${String(field).replace(/"/g, '""')}"`).join(',')
  ).join('\n')
}

async function exportSubscriptions(userId: string, startDate?: string, endDate?: string) {
  const whereClause: { userId: string; created?: { gte: Date; lte: Date } } = { userId }
  
  if (startDate && endDate) {
    whereClause.created = {
      gte: new Date(startDate),
      lte: new Date(endDate)
    }
  }

  const subscriptions = await prisma.subscription.findMany({
    where: whereClause,
    include: {
      customer: true
    }
  })

  const headers = [
    'Subscription ID',
    'Customer Email',
    'Status',
    'Plan Name',
    'Amount',
    'Interval',
    'Created',
    'Current Period Start',
    'Current Period End',
    'Canceled At'
  ]

  const rows = subscriptions.map(sub => [
    sub.stripeSubscriptionId,
    sub.customer.email,
    sub.status,
    sub.planName,
    sub.planAmount,
    sub.planInterval,
    sub.created.toISOString(),
    sub.currentPeriodStart.toISOString(),
    sub.currentPeriodEnd.toISOString(),
    sub.canceledAt?.toISOString() || ''
  ])

  return [headers, ...rows].map(row => 
    row.map(field => `"${String(field).replace(/"/g, '""')}"`).join(',')
  ).join('\n')
}

async function exportInvoices(userId: string, startDate?: string, endDate?: string) {
  const whereClause: { userId: string; created?: { gte: Date; lte: Date } } = { userId }
  
  if (startDate && endDate) {
    whereClause.created = {
      gte: new Date(startDate),
      lte: new Date(endDate)
    }
  }

  const invoices = await prisma.invoice.findMany({
    where: whereClause,
    include: {
      customer: true,
      subscription: true
    }
  })

  const headers = [
    'Invoice ID',
    'Customer Email',
    'Subscription ID',
    'Amount',
    'Amount Paid',
    'Status',
    'Created',
    'Due Date',
    'Paid At',
    'Period Start',
    'Period End'
  ]

  const rows = invoices.map(invoice => [
    invoice.stripeInvoiceId,
    invoice.customer.email,
    invoice.subscription?.stripeSubscriptionId || '',
    invoice.amount,
    invoice.amountPaid,
    invoice.status,
    invoice.created.toISOString(),
    invoice.dueDate?.toISOString() || '',
    invoice.paidAt?.toISOString() || '',
    invoice.periodStart?.toISOString() || '',
    invoice.periodEnd?.toISOString() || ''
  ])

  return [headers, ...rows].map(row => 
    row.map(field => `"${String(field).replace(/"/g, '""')}"`).join(',')
  ).join('\n')
}

async function exportAnalytics(userId: string) {
  // Get MRR data for the last 12 months
  const twelveMonthsAgo = new Date()
  twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12)

  const subscriptions = await prisma.subscription.findMany({
    where: {
      userId,
      status: 'active',
      currentPeriodStart: {
        gte: twelveMonthsAgo
      }
    }
  })

  // Calculate MRR by month
  const mrrByMonth = new Map<string, number>()
  
  subscriptions.forEach(sub => {
    const date = new Date(sub.currentPeriodStart)
    const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
    
    const mrr = sub.planInterval === 'year' ? sub.planAmount / 12 : sub.planAmount
    mrrByMonth.set(monthKey, (mrrByMonth.get(monthKey) || 0) + mrr)
  })

  const headers = ['Month', 'MRR', 'ARR']
  const rows = Array.from(mrrByMonth.entries())
    .map(([month, mrr]) => [month, mrr, mrr * 12])
    .sort((a, b) => String(a[0]).localeCompare(String(b[0])))

  return [headers, ...rows].map(row => 
    row.map(field => `"${String(field).replace(/"/g, '""')}"`).join(',')
  ).join('\n')
}
