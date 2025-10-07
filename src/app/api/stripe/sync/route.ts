import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { stripe } from '@/lib/stripe'
import { prisma } from '@/lib/database'

export async function POST() {
  try {
    const session = await auth()
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id }
    })

    if (!user?.stripeAccountId || !user?.stripeConnected) {
      return NextResponse.json({ error: 'Stripe not connected' }, { status: 400 })
    }

    // Sync customers
    await syncCustomers(user.stripeAccountId, user.id)
    
    // Sync subscriptions
    await syncSubscriptions(user.stripeAccountId, user.id)
    
    // Sync invoices
    await syncInvoices(user.stripeAccountId, user.id)

    // Update last sync time
    await prisma.user.update({
      where: { id: user.id },
      data: { lastSyncAt: new Date() }
    })

    return NextResponse.json({ success: true })

  } catch (error) {
    console.error('Stripe sync error:', error)
    return NextResponse.json(
      { error: 'Failed to sync Stripe data' },
      { status: 500 }
    )
  }
}

async function syncCustomers(accountId: string, userId: string) {
  let hasMore = true
  let startingAfter: string | undefined

  while (hasMore) {
    const customers = await stripe.customers.list({
      limit: 100,
      starting_after: startingAfter,
    }, {
      stripeAccount: accountId
    })

    for (const customer of customers.data) {
      await prisma.customer.upsert({
        where: { stripeCustomerId: customer.id },
        update: {
          email: customer.email || '',
          name: customer.name,
          lastActivityAt: new Date(customer.created * 1000),
        },
        create: {
          stripeCustomerId: customer.id,
          email: customer.email || '',
          name: customer.name,
          created: new Date(customer.created * 1000),
          userId,
        }
      })
    }

    hasMore = customers.has_more
    startingAfter = customers.data[customers.data.length - 1]?.id
  }
}

async function syncSubscriptions(accountId: string, userId: string) {
  let hasMore = true
  let startingAfter: string | undefined

  while (hasMore) {
    const subscriptions = await stripe.subscriptions.list({
      limit: 100,
      starting_after: startingAfter,
      expand: ['data.items.data.price']
    }, {
      stripeAccount: accountId
    })

    for (const subscription of subscriptions.data) {
      const customer = await prisma.customer.findUnique({
        where: { stripeCustomerId: subscription.customer as string }
      })

      if (!customer) continue

      const price = subscription.items.data[0]?.price
      const planName = price?.nickname || (typeof price?.product === 'string' ? price.product : 'Unknown Plan')

      await prisma.subscription.upsert({
        where: { stripeSubscriptionId: subscription.id },
        update: {
          status: subscription.status,
          currentPeriodStart: new Date((subscription as unknown as { current_period_start: number }).current_period_start * 1000),
          currentPeriodEnd: new Date((subscription as unknown as { current_period_end: number }).current_period_end * 1000),
          cancelAtPeriodEnd: (subscription as unknown as { cancel_at_period_end: boolean }).cancel_at_period_end,
          canceledAt: (subscription as unknown as { canceled_at: number | null }).canceled_at ? new Date((subscription as unknown as { canceled_at: number }).canceled_at * 1000) : null,
          updated: new Date((subscription as unknown as { updated: number }).updated * 1000),
          planId: price?.id || '',
          planName,
          planAmount: (price?.unit_amount || 0) / 100,
          planInterval: price?.recurring?.interval || 'month',
          trialStart: subscription.trial_start ? new Date(subscription.trial_start * 1000) : null,
          trialEnd: subscription.trial_end ? new Date(subscription.trial_end * 1000) : null,
        },
        create: {
          stripeSubscriptionId: subscription.id,
          customerId: customer.id,
          userId,
          status: subscription.status,
          currentPeriodStart: new Date((subscription as unknown as { current_period_start: number }).current_period_start * 1000),
          currentPeriodEnd: new Date((subscription as unknown as { current_period_end: number }).current_period_end * 1000),
          cancelAtPeriodEnd: (subscription as unknown as { cancel_at_period_end: boolean }).cancel_at_period_end,
          canceledAt: (subscription as unknown as { canceled_at: number | null }).canceled_at ? new Date((subscription as unknown as { canceled_at: number }).canceled_at * 1000) : null,
          created: new Date((subscription as unknown as { created: number }).created * 1000),
          updated: new Date((subscription as unknown as { updated: number }).updated * 1000),
          planId: price?.id || '',
          planName,
          planAmount: (price?.unit_amount || 0) / 100,
          planInterval: price?.recurring?.interval || 'month',
          trialStart: subscription.trial_start ? new Date(subscription.trial_start * 1000) : null,
          trialEnd: subscription.trial_end ? new Date(subscription.trial_end * 1000) : null,
        }
      })
    }

    hasMore = subscriptions.has_more
    startingAfter = subscriptions.data[subscriptions.data.length - 1]?.id
  }
}

async function syncInvoices(accountId: string, userId: string) {
  let hasMore = true
  let startingAfter: string | undefined

  while (hasMore) {
    const invoices = await stripe.invoices.list({
      limit: 100,
      starting_after: startingAfter,
    }, {
      stripeAccount: accountId
    })

    for (const invoice of invoices.data) {
      const customer = await prisma.customer.findUnique({
        where: { stripeCustomerId: invoice.customer as string }
      })

      if (!customer) continue

      const subscription = (invoice as unknown as { subscription: string | null }).subscription ? await prisma.subscription.findUnique({
        where: { stripeSubscriptionId: (invoice as unknown as { subscription: string }).subscription }
      }) : null

      await prisma.invoice.upsert({
        where: { stripeInvoiceId: invoice.id },
        update: {
          amount: invoice.amount_due / 100,
          amountPaid: invoice.amount_paid / 100,
          status: invoice.status || 'open',
          dueDate: invoice.due_date ? new Date(invoice.due_date * 1000) : null,
          paidAt: invoice.status_transitions?.paid_at ? new Date(invoice.status_transitions.paid_at * 1000) : null,
          periodStart: invoice.period_start ? new Date(invoice.period_start * 1000) : null,
          periodEnd: invoice.period_end ? new Date(invoice.period_end * 1000) : null,
        },
        create: {
          stripeInvoiceId: invoice.id,
          customerId: customer.id,
          subscriptionId: subscription?.id,
          userId,
          amount: invoice.amount_due / 100,
          amountPaid: invoice.amount_paid / 100,
          status: invoice.status || 'open',
          created: new Date(invoice.created * 1000),
          dueDate: invoice.due_date ? new Date(invoice.due_date * 1000) : null,
          paidAt: invoice.status_transitions?.paid_at ? new Date(invoice.status_transitions.paid_at * 1000) : null,
          periodStart: invoice.period_start ? new Date(invoice.period_start * 1000) : null,
          periodEnd: invoice.period_end ? new Date(invoice.period_end * 1000) : null,
        }
      })
    }

    hasMore = invoices.has_more
    startingAfter = invoices.data[invoices.data.length - 1]?.id
  }
}
