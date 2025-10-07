'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { CheckCircle, ExternalLink, AlertCircle } from 'lucide-react'

interface StripeConnection {
  connected: boolean
  accountId?: string
  accountName?: string
}

export function ConnectStripe() {
  const [connection, setConnection] = useState<StripeConnection>({ connected: false })
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    checkConnection()
  }, [])

  const checkConnection = async () => {
    try {
      const response = await fetch('/api/stripe/status')
      if (response.ok) {
        const data = await response.json()
        setConnection(data)
      }
    } catch (error) {
      console.error('Failed to check Stripe connection:', error)
    }
  }

  const handleConnect = async () => {
    setLoading(true)
    try {
      // Redirect to Stripe OAuth
      const response = await fetch('/api/stripe/oauth-url')
      const { url } = await response.json()
      window.location.href = url
    } catch (error) {
      console.error('Failed to initiate Stripe connection:', error)
    } finally {
      setLoading(false)
    }
  }

  if (connection.connected) {
    return (
      <Card className="mb-6 border-green-200 bg-green-50">
        <CardHeader>
          <div className="flex items-center space-x-2">
            <CheckCircle className="h-5 w-5 text-green-600" />
            <CardTitle className="text-green-800">Stripe Connected</CardTitle>
          </div>
          <CardDescription className="text-green-700">
            Connected to account: {connection.accountName || connection.accountId}
          </CardDescription>
        </CardHeader>
      </Card>
    )
  }

  return (
    <Card className="mb-6 border-orange-200 bg-orange-50">
      <CardHeader>
        <div className="flex items-center space-x-2">
          <AlertCircle className="h-5 w-5 text-orange-600" />
          <CardTitle className="text-orange-800">Connect Your Stripe Account</CardTitle>
        </div>
        <CardDescription className="text-orange-700">
          Connect your Stripe account to start tracking your metrics and analytics
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Button 
          onClick={handleConnect} 
          disabled={loading}
          className="bg-blue-600 hover:bg-blue-700"
        >
          {loading ? (
            'Connecting...'
          ) : (
            <>
              <ExternalLink className="h-4 w-4 mr-2" />
              Connect Stripe Account
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  )
}
