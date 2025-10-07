'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

interface CohortData {
  cohort: string
  signupDate: string
  totalCustomers: number
  retention: {
    period: number
    periodStart: string
    periodEnd: string
    activeCustomers: number
    totalCustomers: number
    retentionRate: number
  }[]
}

export function CohortAnalysis() {
  const [data, setData] = useState<CohortData[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchCohortData()
  }, [])

  const fetchCohortData = async () => {
    try {
      const response = await fetch('/api/analytics/cohort?months=12')
      const result = await response.json()
      setData(result.cohorts || [])
    } catch (error) {
      console.error('Failed to fetch cohort data:', error)
    } finally {
      setLoading(false)
    }
  }

  const getRetentionColor = (rate: number) => {
    if (rate >= 80) return 'bg-green-100 text-green-800'
    if (rate >= 60) return 'bg-yellow-100 text-yellow-800'
    if (rate >= 40) return 'bg-orange-100 text-orange-800'
    return 'bg-red-100 text-red-800'
  }

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Cohort Analysis</CardTitle>
          <CardDescription>Customer retention by signup month</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-96 flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (data.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Cohort Analysis</CardTitle>
          <CardDescription>Customer retention by signup month</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-gray-500">
            No cohort data available. Connect your Stripe account and sync data to see cohort analysis.
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Cohort Analysis</CardTitle>
          <CardDescription>Customer retention by signup month</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b">
                  <th className="text-left p-2 font-medium">Cohort</th>
                  <th className="text-left p-2 font-medium">Customers</th>
                  {Array.from({ length: 12 }, (_, i) => (
                    <th key={i} className="text-center p-2 font-medium text-sm">
                      Month {i}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.map((cohort) => (
                  <tr key={cohort.cohort} className="border-b hover:bg-gray-50">
                    <td className="p-2 font-medium">
                      {new Date(cohort.signupDate).toLocaleDateString('en-US', { 
                        year: 'numeric', 
                        month: 'short' 
                      })}
                    </td>
                    <td className="p-2 text-center font-medium">
                      {cohort.totalCustomers}
                    </td>
                    {cohort.retention.map((retention, index) => (
                      <td key={index} className="p-2 text-center">
                        <div className={`inline-block px-2 py-1 rounded text-xs font-medium ${getRetentionColor(retention.retentionRate)}`}>
                          {retention.retentionRate.toFixed(0)}%
                        </div>
                        <div className="text-xs text-gray-500 mt-1">
                          {retention.activeCustomers}/{retention.totalCustomers}
                        </div>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Retention Insights</CardTitle>
            <CardDescription>Key retention metrics</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium">Average Month 1 Retention</span>
                <span className="text-lg font-bold text-green-600">
                  {data.length > 0 
                    ? (data.reduce((sum, cohort) => sum + (cohort.retention[0]?.retentionRate || 0), 0) / data.length).toFixed(1)
                    : 0}%
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium">Average Month 3 Retention</span>
                <span className="text-lg font-bold text-blue-600">
                  {data.length > 0 
                    ? (data.reduce((sum, cohort) => sum + (cohort.retention[2]?.retentionRate || 0), 0) / data.length).toFixed(1)
                    : 0}%
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium">Average Month 6 Retention</span>
                <span className="text-lg font-bold text-purple-600">
                  {data.length > 0 
                    ? (data.reduce((sum, cohort) => sum + (cohort.retention[5]?.retentionRate || 0), 0) / data.length).toFixed(1)
                    : 0}%
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Legend</CardTitle>
            <CardDescription>Retention rate color coding</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex items-center space-x-2">
                <div className="w-4 h-4 bg-green-100 rounded"></div>
                <span className="text-sm">80%+ (Excellent)</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-4 h-4 bg-yellow-100 rounded"></div>
                <span className="text-sm">60-79% (Good)</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-4 h-4 bg-orange-100 rounded"></div>
                <span className="text-sm">40-59% (Fair)</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-4 h-4 bg-red-100 rounded"></div>
                <span className="text-sm">Below 40% (Needs Attention)</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
