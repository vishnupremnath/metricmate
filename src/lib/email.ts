import nodemailer from 'nodemailer'

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
})

export interface AlertData {
  type: 'churn_spike' | 'revenue_drop' | 'unusual_activity'
  message: string
  data: Record<string, unknown>
  userId: string
}

export async function sendAlert(alertData: AlertData) {
  try {
    // Get user email from database
    const { prisma } = await import('./database')
    const user = await prisma.user.findUnique({
      where: { id: alertData.userId },
      select: { email: true, name: true }
    })

    if (!user) return

    const subject = `MetricMate Alert: ${alertData.type.replace('_', ' ').toUpperCase()}`
    
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #dc2626;">🚨 MetricMate Alert</h2>
        <p>Hello ${user.name || 'there'},</p>
        <p>${alertData.message}</p>
        
        <div style="background-color: #f3f4f6; padding: 16px; border-radius: 8px; margin: 16px 0;">
          <h3>Alert Details:</h3>
          <pre style="white-space: pre-wrap; font-size: 14px;">${JSON.stringify(alertData.data, null, 2)}</pre>
        </div>
        
        <p>Please log in to your MetricMate dashboard to investigate further.</p>
        
        <div style="margin-top: 24px; padding-top: 16px; border-top: 1px solid #e5e7eb;">
          <p style="color: #6b7280; font-size: 14px;">
            This is an automated alert from MetricMate. 
            You can manage your alert preferences in your dashboard settings.
          </p>
        </div>
      </div>
    `

    await transporter.sendMail({
      from: process.env.SMTP_USER,
      to: user.email,
      subject,
      html,
    })

    console.log(`Alert sent to ${user.email}: ${alertData.type}`)
  } catch (error) {
    console.error('Failed to send alert email:', error)
  }
}
