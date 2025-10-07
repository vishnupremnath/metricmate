import { NextResponse } from 'next/server'

export async function GET() {
  // Return null session for now to prevent errors
  return NextResponse.json(null)
}

