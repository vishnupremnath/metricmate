'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { RefreshCw, CheckCircle } from 'lucide-react'

interface SyncButtonProps {
  onSync: () => void
}

export function SyncButton({ onSync }: SyncButtonProps) {
  const [syncing, setSyncing] = useState(false)
  const [lastSync, setLastSync] = useState<Date | null>(null)

  const handleSync = async () => {
    setSyncing(true)
    try {
      const response = await fetch('/api/stripe/sync', {
        method: 'POST'
      })
      
      if (response.ok) {
        setLastSync(new Date())
        onSync()
      } else {
        console.error('Sync failed')
      }
    } catch (error) {
      console.error('Sync error:', error)
    } finally {
      setSyncing(false)
    }
  }

  return (
    <div className="flex items-center space-x-4">
      <Button 
        onClick={handleSync} 
        disabled={syncing}
        variant="outline"
        className="flex items-center space-x-2"
      >
        <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} />
        <span>{syncing ? 'Syncing...' : 'Sync Data'}</span>
      </Button>
      
      {lastSync && (
        <div className="flex items-center space-x-2 text-sm text-gray-600">
          <CheckCircle className="h-4 w-4 text-green-600" />
          <span>Last synced: {lastSync.toLocaleTimeString()}</span>
        </div>
      )}
    </div>
  )
}
