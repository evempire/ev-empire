import { NextResponse } from 'next/server'
import { getActiveProducts } from '@/lib/catalogue'
import { groupProducts } from '@/data/products'

export async function GET() {
  const families = groupProducts(await getActiveProducts())
  return NextResponse.json(
    { families },
    {
      headers: {
        'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=10',
      },
    }
  )
}
