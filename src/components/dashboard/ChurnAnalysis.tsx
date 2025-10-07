'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'

interface ChurnData {
  month: string
  totalSubscriptions: number
  churnedSubscriptions: number
  voluntaryChurn: number
  involuntaryChurn: number
  churnRate: number
  voluntaryChurnRate: number
  involuntaryChurnRate: number
}

const COLORS = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#3b82f6']

export function ChurnAnalysis() {
  const [data, setData] = useState<ChurnData[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchChurnData()
  }, [])

  const fetchChurnData = async () => {
    try {
      const response = await fetch('/api/analytics/churn?period=12')
      const result = await response.json()
      setData(result.data || [])
    } catch (error) {
      console.error('Failed to fetch churn data:', error)
    } finally {
      setLoading(false)
    }
  }

  const pieData = data.length > 0 ? [
    { name: 'Voluntary Churn', value: data[data.length - 1]?.voluntaryChurn || 0 },
    { name: 'Involuntary Churn', value: data[data.length - 1]?.involuntaryChurn || 0 },
    { name: 'Active', value: (data[data.length - 1]?.totalSubscriptions || 0) - (data[data.length - 1]?.churnedSubscriptions || 0) }
  ] : []

  if (loading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Churn Rate Trends</CardTitle>
            <CardDescription>Monthly churn analysis</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-80 flex items-center justify-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Churn Breakdown</CardTitle>
            <CardDescription>Voluntary vs involuntary churn</CardDescription>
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
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Churn Rate Trends</CardTitle>
            <CardDescription>Monthly churn analysis</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis 
                    dataKey="month" 
                    tick={{ fontSize: 12 }}
                    tickFormatter={(value) => {
                      const [year, month] = value.split('-')
                      return `${month}/${year.slice(2)}`
                    }}
                  />
                  <YAxis 
                    tick={{ fontSize: 12 }}
                    tickFormatter={(value) => `${value}%`}
                  />
                  <Tooltip 
                    formatter={(value: number, name: string) => [
                      `${value.toFixed(1)}%`, 
                      name === 'churnRate' ? 'Total Churn' : 
                      name === 'voluntaryChurnRate' ? 'Voluntary Churn' : 'Involuntary Churn'
                    ]}
                    labelFormatter={(label) => `Month: ${label}`}
                  />
                  <Bar dataKey="churnRate" fill="#ef4444" name="churnRate" />
                  <Bar dataKey="voluntaryChurnRate" fill="#f97316" name="voluntaryChurnRate" />
                  <Bar dataKey="involuntaryChurnRate" fill="#dc2626" name="involuntaryChurnRate" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Churn Breakdown</CardTitle>
            <CardDescription>Voluntary vs involuntary churn</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    label={(props: any) => `${props.name} ${(props.percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Churn Summary</CardTitle>
          <CardDescription>Key churn metrics and insights</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center p-4 bg-red-50 rounded-lg">
              <div className="text-2xl font-bold text-red-600">
                {data.length > 0 ? data[data.length - 1]?.churnRate.toFixed(1) : 0}%
              </div>
              <div className="text-sm text-red-700">Current Churn Rate</div>
            </div>
            <div className="text-center p-4 bg-orange-50 rounded-lg">
              <div className="text-2xl font-bold text-orange-600">
                {data.length > 0 ? data[data.length - 1]?.voluntaryChurnRate.toFixed(1) : 0}%
              </div>
              <div className="text-sm text-orange-700">Voluntary Churn</div>
            </div>
            <div className="text-center p-4 bg-yellow-50 rounded-lg">
              <div className="text-2xl font-bold text-yellow-600">
                {data.length > 0 ? data[data.length - 1]?.involuntaryChurnRate.toFixed(1) : 0}%
              </div>
              <div className="text-sm text-yellow-700">Involuntary Churn</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
