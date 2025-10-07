'use client'

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Download, FileText, Users, CreditCard, BarChart3 } from 'lucide-react'

export function ExportPanel() {
  const [exporting, setExporting] = useState<string | null>(null)

  const handleExport = async (type: string) => {
    setExporting(type)
    try {
      const response = await fetch(`/api/export/csv?type=${type}`)
      
      if (response.ok) {
        const blob = await response.blob()
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `metricmate-${type}-${new Date().toISOString().split('T')[0]}.csv`
        document.body.appendChild(a)
        a.click()
        window.URL.revokeObjectURL(url)
        document.body.removeChild(a)
      } else {
        console.error('Export failed')
      }
    } catch (error) {
      console.error('Export error:', error)
    } finally {
      setExporting(null)
    }
  }

  const exportOptions = [
    {
      id: 'customers',
      title: 'Customers',
      description: 'Export customer data including contact info, subscription count, and total spent',
      icon: <Users className="h-6 w-6" />,
      color: 'text-blue-600'
    },
    {
      id: 'subscriptions',
      title: 'Subscriptions',
      description: 'Export subscription data including plans, status, and billing periods',
      icon: <CreditCard className="h-6 w-6" />,
      color: 'text-green-600'
    },
    {
      id: 'invoices',
      title: 'Invoices',
      description: 'Export invoice data including amounts, payment status, and dates',
      icon: <FileText className="h-6 w-6" />,
      color: 'text-purple-600'
    },
    {
      id: 'analytics',
      title: 'Analytics',
      description: 'Export MRR/ARR data and key metrics for external analysis',
      icon: <BarChart3 className="h-6 w-6" />,
      color: 'text-orange-600'
    }
  ]

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Export Data</CardTitle>
          <CardDescription>
            Download your Stripe data in CSV format for external analysis or backup
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {exportOptions.map((option) => (
              <div
                key={option.id}
                className="p-4 border rounded-lg hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-start space-x-3">
                  <div className={`${option.color} flex-shrink-0`}>
                    {option.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-lg font-medium text-gray-900">
                      {option.title}
                    </h3>
                    <p className="mt-1 text-sm text-gray-600">
                      {option.description}
                    </p>
                    <div className="mt-3">
                      <Button
                        onClick={() => handleExport(option.id)}
                        disabled={exporting === option.id}
                        variant="outline"
                        size="sm"
                        className="w-full"
                      >
                        {exporting === option.id ? (
                          <>
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-600 mr-2"></div>
                            Exporting...
                          </>
                        ) : (
                          <>
                            <Download className="h-4 w-4 mr-2" />
                            Export CSV
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Export Settings</CardTitle>
          <CardDescription>
            Configure date ranges and filters for your exports
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Start Date
                </label>
                <input
                  type="date"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  defaultValue={new Date(Date.now() - 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  End Date
                </label>
                <input
                  type="date"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  defaultValue={new Date().toISOString().split('T')[0]}
                />
              </div>
            </div>
            
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="includeInactive"
                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
              />
              <label htmlFor="includeInactive" className="text-sm text-gray-700">
                Include inactive/canceled subscriptions
              </label>
            </div>
            
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="includeTestData"
                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
              />
              <label htmlFor="includeTestData" className="text-sm text-gray-700">
                Include test data
              </label>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Export History</CardTitle>
          <CardDescription>
            View your recent exports and download them again if needed
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-gray-500">
            <FileText className="h-12 w-12 mx-auto mb-4 text-gray-300" />
            <p>No export history available</p>
            <p className="text-sm">Your exports will appear here after you download data</p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
