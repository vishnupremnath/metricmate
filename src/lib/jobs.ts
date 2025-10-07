import cron from 'node-cron'
import { prisma } from './database'
import { stripe } from './stripe'
import { sendAlert } from './email'

// Schedule daily Stripe sync at 2 AM
cron.schedule('0 2 * * *', async () => {
  console.log('Running daily Stripe sync...')
  await syncAllUsers()
})

// Schedule alert checks every 6 hours
cron.schedule('0 */6 * * *', async () => {
  console.log('Running alert checks...')
  await checkAllAlerts()
})

async function syncAllUsers() {
  try {
    const users = await prisma.user.findMany({
      where: {
        stripeConnected: true,
        stripeAccountId: { not: null }
      }
    })

    for (const user of users) {
      try {
        await syncUserData(user.id, user.stripeAccountId!)
      } catch (error) {
        console.error(`Failed to sync user ${user.id}:`, error)
      }
    }

    console.log(`Synced ${users.length} users`)
  } catch (error) {
    console.error('Daily sync failed:', error)
  }
}

async function syncUserData(userId: string, accountId: string) {
  // Sync customers
  await syncCustomers(accountId, userId)
  
  // Sync subscriptions
  await syncSubscriptions(accountId, userId)
  
  // Sync invoices
  await syncInvoices(accountId, userId)

  // Update last sync time
  await prisma.user.update({
    where: { id: userId },
    data: { lastSyncAt: new Date() }
  })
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

async function checkAllAlerts() {
  try {
    const users = await prisma.user.findMany({
      where: {
        stripeConnected: true
      }
    })

    for (const user of users) {
      try {
        await checkUserAlerts(user.id)
      } catch (error) {
        console.error(`Failed to check alerts for user ${user.id}:`, error)
      }
    }

    console.log(`Checked alerts for ${users.length} users`)
  } catch (error) {
    console.error('Alert check failed:', error)
  }
}

async function checkUserAlerts(userId: string) {
  // Check for churn spike
  await checkChurnSpike(userId)
  
  // Check for revenue drop
  await checkRevenueDrop(userId)
  
  // Check for unusual activity
  await checkUnusualActivity(userId)
}

async function checkChurnSpike(userId: string) {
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
