'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'

interface LTVData {
  customerId: string
  email: string
  totalSpent: number
  avgMonthlyRevenue: number
  ltv: number
  subscriptionCount: number
  firstSubscription: string | null
}

interface LTVDistribution {
  range: string
  count: number
  percentage: number
}

export function LTVAnalysis() {
  const [customers, setCustomers] = useState<LTVData[]>([])
  const [distribution, setDistribution] = useState<LTVDistribution[]>([])
  const [averageLTV, setAverageLTV] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchLTVData()
  }, [])

  const fetchLTVData = async () => {
    try {
      const response = await fetch('/api/analytics/ltv')
      const result = await response.json()
      setCustomers(result.customers || [])
      setDistribution(result.ltvDistribution || [])
      setAverageLTV(result.averageLTV || 0)
    } catch (error) {
      console.error('Failed to fetch LTV data:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Customer Lifetime Value</CardTitle>
            <CardDescription>LTV analysis and distribution</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-80 flex items-center justify-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>LTV Distribution</CardTitle>
            <CardDescription>Customer distribution by LTV range</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-80 flex items-center justify-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Average LTV</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-blue-600">
              ${averageLTV.toLocaleString()}
            </div>
            <p className="text-sm text-gray-600 mt-1">
              Per customer
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Total Customers</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-green-600">
              {customers.length.toLocaleString()}
            </div>
            <p className="text-sm text-gray-600 mt-1">
              Analyzed
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">High Value Customers</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-purple-600">
              {customers.filter(c => c.ltv > 1000).length}
            </div>
            <p className="text-sm text-gray-600 mt-1">
              LTV &gt; $1,000
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>LTV Distribution</CardTitle>
            <CardDescription>Customer distribution by LTV range</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={distribution}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis 
                    dataKey="range" 
                    tick={{ fontSize: 12 }}
                  />
                  <YAxis 
                    tick={{ fontSize: 12 }}
                  />
                  <Tooltip 
                    formatter={(value: number, name: string) => [
                      value, 
                      name === 'count' ? 'Customers' : 'Percentage'
                    ]}
                    labelFormatter={(label) => `LTV Range: ${label}`}
                  />
                  <Bar dataKey="count" fill="#3b82f6" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Top Customers by LTV</CardTitle>
            <CardDescription>Highest value customers</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 max-h-80 overflow-y-auto">
              {customers
                .sort((a, b) => b.ltv - a.ltv)
                .slice(0, 10)
                .map((customer, index) => (
                  <div key={customer.customerId} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center text-sm font-medium text-blue-600">
                        {index + 1}
                      </div>
                      <div>
                        <div className="font-medium text-sm">{customer.email}</div>
                        <div className="text-xs text-gray-500">
                          {customer.subscriptionCount} subscription{customer.subscriptionCount !== 1 ? 's' : ''}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-green-600">
                        ${customer.ltv.toLocaleString()}
                      </div>
                      <div className="text-xs text-gray-500">
                        ${customer.totalSpent.toLocaleString()} spent
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>LTV Insights</CardTitle>
          <CardDescription>Key insights and recommendations</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-medium mb-3">Distribution Breakdown</h4>
              <div className="space-y-2">
                {distribution.map((item) => (
                  <div key={item.range} className="flex justify-between items-center">
                    <span className="text-sm">{item.range}</span>
                    <div className="flex items-center space-x-2">
                      <div className="w-20 bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-blue-600 h-2 rounded-full" 
                          style={{ width: `${item.percentage}%` }}
                        ></div>
                      </div>
                      <span className="text-sm font-medium w-12 text-right">
                        {item.percentage}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            
            <div>
              <h4 className="font-medium mb-3">Recommendations</h4>
              <div className="space-y-2 text-sm text-gray-600">
                <p>• Focus on increasing LTV for customers in lower ranges</p>
                <p>• Implement retention strategies for high-value customers</p>
                <p>• Analyze patterns in top-performing customer segments</p>
                <p>• Consider upselling opportunities for mid-tier customers</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
