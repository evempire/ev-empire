import { NextRequest, NextResponse } from 'next/server'
import { getSessionFromRequest } from '@/lib/admin-auth'
import { getProducts, saveProducts, readProductRequest, productSaveError } from '@/lib/admin-products'
import { createProductSchema } from '@/lib/admin-validation'
import type { Product } from '@/types/product'

// GET /api/admin/products — list all products
export async function GET(request: NextRequest) {
  const session = await getSessionFromRequest(request)
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const { products } = await getProducts()
    return NextResponse.json({ products })
  } catch (error) {
    console.error('[Admin Products GET] Error:', error)
    return NextResponse.json({ error: 'Failed to load products' }, { status: 500 })
  }
}

// POST /api/admin/products — create new product
export async function POST(request: NextRequest) {
  const session = await getSessionFromRequest(request)
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const { body, upload } = await readProductRequest(request)

    const parsed = createProductSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      )
    }

    const { products, sha } = await getProducts()

    // Check uniqueness of id and slug
    if (products.some(p => p.id === parsed.data.id)) {
      return NextResponse.json({ error: 'A product with this ID already exists' }, { status: 409 })
    }
    if (products.some(p => p.slug === parsed.data.slug)) {
      return NextResponse.json({ error: 'A product with this slug already exists' }, { status: 409 })
    }

    const now = new Date().toISOString()
    const newProduct: Product = {
      ...parsed.data,
      createdAt: now,
      updatedAt: now,
    }

    const updated = [...products, newProduct]
    await saveProducts(updated, sha, `Admin: Added EV model ${newProduct.model}`, upload)

    return NextResponse.json({ product: newProduct }, { status: 201 })
  } catch (error) {
    const response = productSaveError(error)
    if (response) return response
    console.error('[Admin Products POST] Error:', error)
    return NextResponse.json({ error: 'Failed to create product' }, { status: 500 })
  }
}
