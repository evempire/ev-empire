import { NextResponse } from 'next/server'
import { getActiveProducts } from '@/lib/catalogue'

// Public endpoint — no auth required. Returns only active products.
export async function GET() {
  const products = await getActiveProducts()
  return NextResponse.json(
    { products },
    {
      headers: {
        // Cache for 60s on CDN, allow stale for 10s while revalidating
        'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=10',
      },
    }
  )
}
