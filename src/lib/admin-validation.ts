import { z } from 'zod'
import { productDefaults } from './product-defaults'
import { familyId } from '@/data/products'

export const productSchema = z.object({
  id: z.string().min(1, 'ID is required').regex(/^[a-z0-9-]+$/, 'ID must be lowercase letters, numbers, and hyphens only'),
  slug: z.string().min(1, 'Slug is required').regex(/^[a-z0-9-]+$/, 'Slug must be lowercase letters, numbers, and hyphens only'),
  model: z.string().trim().min(1, 'Model name is required').max(100),
  family: z.string(),
  familyName: z.string().trim().max(100),
  series: z.string().trim().max(100),
  seriesLabel: z.string().max(100),
  price: z.number().nonnegative().max(10_000_000, 'Price seems too high'),
  shortDescription: z.string().max(300),
  description: z.string().max(2000),
  controller: z.string().max(50),
  battery: z.string().max(100),
  range: z.string().trim().max(50),
  maxSpeed: z.string().max(50),
  image: z.string(),
  brake: z.string().max(100),
  chargerType: z.string().max(100),
  chargingTime: z.string().max(100),
  dimension: z.string().max(200),
  loadingCapacity: z.string().max(50),
  bodyType: z.string().max(100),
  badge: z.string().max(50).nullable().optional(),
  features: z.array(z.string().min(1).max(100)).max(20).optional(),
  active: z.boolean(),
  featured: z.boolean(),
})

export type ProductSchema = z.infer<typeof productSchema>

export const createProductSchema = productSchema.partial().required({ model: true, slug: true })
  .transform(product => ({
    ...productDefaults,
    id: product.slug,
    ...product,
    family: product.family || familyId(product.familyName ?? ''),
  }))

export const updateProductSchema = productSchema.partial().extend({
  id: z.string().min(1),
})

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
})

export type LoginSchema = z.infer<typeof loginSchema>
