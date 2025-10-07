'use client'

import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'

export default function Dashboard() {
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Simulate loading for demo purposes
    const timeout = setTimeout(() => {
      setLoading(false)
    }, 1000)
    
    return () => clearTimeout(timeout)
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  // Show setup screen since we don't have authentication configured
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
          Welcome to MetricMate
        </h2>
        <p className="mt-2 text-center text-sm text-gray-600">
          Your comprehensive Stripe analytics dashboard
        </p>
      </div>
      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
          <div className="mb-4 p-4 bg-yellow-50 border border-yellow-200 rounded-md">
            <h3 className="text-sm font-medium text-yellow-800">Setup Required</h3>
            <p className="mt-1 text-sm text-yellow-700">
              To use MetricMate, you need to configure environment variables for authentication and database connection.
            </p>
          </div>
          <div className="space-y-4">
            <div className="text-sm text-gray-600">
              <p className="font-medium">Required setup:</p>
              <ul className="mt-2 space-y-1 list-disc list-inside">
                <li>Create a <code className="bg-gray-100 px-1 rounded">.env.local</code> file</li>
                <li>Add Google OAuth credentials</li>
                <li>Configure database connection</li>
                <li>Set up Stripe API keys</li>
              </ul>
            </div>
            <Button 
              onClick={() => window.location.href = '/api/auth/signin'}
              className="w-full"
              disabled
            >
              Sign In with Google (Not Configured)
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}