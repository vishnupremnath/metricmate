#!/usr/bin/env node

import '../lib/jobs'

console.log('Background jobs started...')
console.log('Press Ctrl+C to stop')

// Keep the process running
process.on('SIGINT', () => {
  console.log('\nShutting down background jobs...')
  process.exit(0)
})

process.on('SIGTERM', () => {
  console.log('\nShutting down background jobs...')
  process.exit(0)
})
