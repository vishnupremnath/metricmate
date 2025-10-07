'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { AlertTriangle, CheckCircle, RefreshCw } from 'lucide-react'

interface Alert {
  id: string
  type: string
  message: string
  data: Record<string, unknown>
  read: boolean
  createdAt: string
}

export function AlertsPanel() {
  const [alerts, setAlerts] = useState<Alert[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchAlerts()
  }, [])

  const fetchAlerts = async () => {
    try {
      const response = await fetch('/api/alerts')
      const result = await response.json()
      setAlerts(result.alerts || [])
    } catch (error) {
      console.error('Failed to fetch alerts:', error)
    } finally {
      setLoading(false)
    }
  }

  const markAsRead = async (alertId: string) => {
    try {
      await fetch(`/api/alerts/${alertId}/read`, {
        method: 'PATCH'
      })
      setAlerts(alerts.map(alert => 
        alert.id === alertId ? { ...alert, read: true } : alert
      ))
    } catch (error) {
      console.error('Failed to mark alert as read:', error)
    }
  }

  const checkAlerts = async () => {
    setLoading(true)
    try {
      await fetch('/api/alerts/check', {
        method: 'POST'
      })
      await fetchAlerts()
    } catch (error) {
      console.error('Failed to check alerts:', error)
    } finally {
      setLoading(false)
    }
  }

  const getAlertIcon = (type: string) => {
    switch (type) {
      case 'churn_spike':
        return <AlertTriangle className="h-5 w-5 text-red-500" />
      case 'revenue_drop':
        return <AlertTriangle className="h-5 w-5 text-orange-500" />
      case 'unusual_activity':
        return <AlertTriangle className="h-5 w-5 text-yellow-500" />
      default:
        return <AlertTriangle className="h-5 w-5 text-gray-500" />
    }
  }

  const getAlertColor = (type: string) => {
    switch (type) {
      case 'churn_spike':
        return 'border-red-200 bg-red-50'
      case 'revenue_drop':
        return 'border-orange-200 bg-orange-50'
      case 'unusual_activity':
        return 'border-yellow-200 bg-yellow-50'
      default:
        return 'border-gray-200 bg-gray-50'
    }
  }

  if (loading && alerts.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Alerts</CardTitle>
          <CardDescription>System alerts and notifications</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-64 flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Alerts</CardTitle>
              <CardDescription>System alerts and notifications</CardDescription>
            </div>
            <Button 
              onClick={checkAlerts} 
              disabled={loading}
              variant="outline"
              size="sm"
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
              Check Alerts
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {alerts.length === 0 ? (
            <div className="text-center py-8">
              <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No Alerts</h3>
              <p className="text-gray-500">
                Your metrics are looking good! No unusual activity detected.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {alerts.map((alert) => (
                <div
                  key={alert.id}
                  className={`p-4 rounded-lg border ${getAlertColor(alert.type)} ${
                    !alert.read ? 'ring-2 ring-blue-200' : ''
                  }`}
                >
                  <div className="flex items-start space-x-3">
                    {getAlertIcon(alert.type)}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-medium text-gray-900 capitalize">
                          {alert.type.replace('_', ' ')}
                        </h4>
                        <div className="flex items-center space-x-2">
                          <span className="text-xs text-gray-500">
                            {new Date(alert.createdAt).toLocaleDateString()}
                          </span>
                          {!alert.read && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => markAsRead(alert.id)}
                              className="text-xs"
                            >
                              Mark as Read
                            </Button>
                          )}
                        </div>
                      </div>
                      <p className="mt-1 text-sm text-gray-700">
                        {alert.message}
                      </p>
                      {alert.data && (
                        <div className="mt-2 p-2 bg-white rounded border text-xs">
                          <pre className="whitespace-pre-wrap">
                            {JSON.stringify(alert.data, null, 2)}
                          </pre>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Alert Settings</CardTitle>
          <CardDescription>Configure alert thresholds and notifications</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div>
                <h4 className="font-medium">Churn Spike Alerts</h4>
                <p className="text-sm text-gray-600">
                  Alert when churn rate increases by more than 50%
                </p>
              </div>
              <div className="w-12 h-6 bg-blue-600 rounded-full relative">
                <div className="w-5 h-5 bg-white rounded-full absolute right-0.5 top-0.5"></div>
              </div>
            </div>
            
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div>
                <h4 className="font-medium">Revenue Drop Alerts</h4>
                <p className="text-sm text-gray-600">
                  Alert when revenue drops by more than 20%
                </p>
              </div>
              <div className="w-12 h-6 bg-blue-600 rounded-full relative">
                <div className="w-5 h-5 bg-white rounded-full absolute right-0.5 top-0.5"></div>
              </div>
            </div>
            
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div>
                <h4 className="font-medium">Unusual Activity Alerts</h4>
                <p className="text-sm text-gray-600">
                  Alert on unusual subscription patterns
                </p>
              </div>
              <div className="w-12 h-6 bg-blue-600 rounded-full relative">
                <div className="w-5 h-5 bg-white rounded-full absolute right-0.5 top-0.5"></div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
