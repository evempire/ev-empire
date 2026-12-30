import type { Product, ProductFamily_Data } from '@/types/product'
import productsData from '../../data/products.json'

// Cast JSON data to typed Product array
export const products: Product[] = productsData as Product[]

// Only active products for public-facing pages
export const activeProducts: Product[] = products.filter(p => p.active)

export const familyPresets = [
  {
    id: 'empire-prime',
    name: 'Empire Prime',
    series: 'Single Light Series',
    seriesLabel: 'SINGLE LIGHT SERIES',
    description: 'A clean, modern single-headlight design built for everyday city commuting. Available in 48V, 60V and 72V configurations.',
    image: '/images/ep60.webp',
    accentColor: 'from-blue-600 to-blue-800',
  },
  {
    id: 'empire-duo',
    name: 'Empire Duo',
    series: 'Double Light Series',
    seriesLabel: 'DOUBLE LIGHT SERIES',
    description: 'Distinguished dual-headlight aesthetics combined with the same reliable electric drivetrain. Stand out on every road.',
    image: '/images/ed60.webp',
    accentColor: 'from-indigo-600 to-purple-800',
  },
  {
    id: 'empire-family',
    name: 'Empire Family',
    series: 'Activa Type Series',
    seriesLabel: 'ACTIVA TYPE SERIES',
    description: 'The familiar scooter silhouette, reinvented for electric mobility. Designed for families with a comfortable, practical ride.',
    image: '/images/ef60.webp',
    accentColor: 'from-emerald-600 to-teal-800',
  },
  {
    id: 'empire-classic',
    name: 'Empire Classic',
    series: 'Chetak Type Series',
    seriesLabel: 'CHETAK TYPE SERIES',
    description: 'Timeless retro-inspired styling with a fully electric drivetrain. The premium expression of the EV Empire range.',
    image: '/images/ec60.webp',
    accentColor: 'from-amber-600 to-orange-800',
  },
]

export function familyId(name: string) {
  const key = name.trim().toLowerCase().replace(/\s+/g, '-')
  if (!key) return ''
  return familyPresets.find(family => family.id === key)?.id ?? 'custom-' + key
}

export function groupProducts(items: Product[]): ProductFamily_Data[] {
  const families = new Map<string, ProductFamily_Data>()
  for (const preset of familyPresets) {
    families.set(preset.id, { ...preset, models: [] })
  }
  for (const product of items) {
    const id = product.family || 'other-scooters'
    if (!families.has(id)) {
      families.set(id, {
        id, name: product.familyName || 'Other Scooters', models: [],
        series: '', seriesLabel: '', description: '', image: product.image,
        accentColor: 'from-sky-600 to-blue-800',
      })
    }
    families.get(id)!.models.push(product)
  }
  return [...families.values()].filter(family => family.models.length > 0)
}

export const productFamilies = groupProducts(activeProducts)

export function getProductBySlug(slug: string): Product | undefined {
  return activeProducts.find(p => p.slug === slug)
}

export function getAllProductBySlug(slug: string): Product | undefined {
  return products.find(p => p.slug === slug)
}

export function formatPrice(price: number): string {
  if (!price) return 'Price on request'
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(price)
}

export const ALL_SCOOTER_MODELS = activeProducts.map(p => p.model)
