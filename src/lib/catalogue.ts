import { cache } from 'react'
import { connection } from 'next/server'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { activeProducts } from '@/data/products'
import { fetchProductsFromGitHub } from './github'
import type { Product } from '@/types/product'

export const getActiveProducts = cache(async (): Promise<Product[]> => {
  await connection()
  try {
    const configured = process.env.GITHUB_TOKEN && process.env.GITHUB_OWNER && process.env.GITHUB_REPO
    const products: Product[] = configured
      ? (await fetchProductsFromGitHub()).products
      : JSON.parse(await readFile(path.join(process.cwd(), 'data', 'products.json'), 'utf8'))
    return products.filter(product => product.active)
  } catch (error) {
    console.error('Could not refresh catalogue', error)
    return activeProducts
  }
})

export function catalogueStats(products: Product[]) {
  const families = new Set(products.map(product => product.family).filter(Boolean))
  const prices = products.map(product => product.price).filter(price => price > 0)
  const ranges = products.flatMap(({ range }) => {
    // Use the upper end of ranges such as "50–60 KM", ignoring unrelated figures.
    const kilometres = [...range.matchAll(/(\d+(?:\.\d+)?)\s*\+?\s*km(?:s|\b)/gi)]
    if (kilometres.length) return kilometres.map(match => Number(match[1]))
    const plain = range.trim().match(/^(?:\d+(?:\.\d+)?\s*(?:-|–|—|to)\s*)?(\d+(?:\.\d+)?)$/i)
    return plain ? [Number(plain[1])] : []
  })
  return {
    families: families.size,
    models: products.length,
    maxRange: Math.max(0, ...ranges),
    startingPrice: prices.length ? Math.min(...prices) : 0,
  }
}
