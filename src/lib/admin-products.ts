import { createHash, randomUUID } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import type { Product } from '@/types/product'
import {
  commitProductsToGitHub, commitProductUpload, fetchProductsFromGitHub,
  GitHubConflict, type ProductUpload,
} from './github'

const catalogue = path.join(process.cwd(), 'data', 'products.json')
const useGitHub = Boolean(process.env.GITHUB_TOKEN && process.env.GITHUB_OWNER && process.env.GITHUB_REPO)

class InvalidImage extends Error {}

export function productSaveError(error: unknown) {
  if (error instanceof InvalidImage) {
    return Response.json({ error: error.message, details: { image: [error.message] } }, { status: 400 })
  }
  if (error instanceof GitHubConflict) {
    return Response.json({ error: 'The catalogue changed. Reload and try again.' }, { status: 409 })
  }
}

export async function readProductRequest(request: Request) {
  if (!request.headers.get('content-type')?.startsWith('multipart/form-data')) {
    return { body: await request.json(), upload: undefined }
  }
  const fields = await request.formData()
  const file = fields.get('image')
  const product = fields.get('product')
  if (typeof product !== 'string' || !(file instanceof File) || !file.size || file.size > 4_000_000) {
    throw new InvalidImage('Choose a valid image under 4 MB after compression.')
  }
  const body = JSON.parse(product)
  let bytes: Buffer
  try {
    const image = sharp(await file.arrayBuffer(), { limitInputPixels: 60_000_000 })
    const { format } = await image.metadata()
    if (!['jpeg', 'png', 'webp'].includes(format)) throw new Error('Unsupported format')
    bytes = await image.rotate().resize(1800, 1800, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 88 }).toBuffer()
  } catch {
    throw new InvalidImage('Choose a readable JPG, PNG or WebP image up to 60 megapixels.')
  }
  const filename = createHash('sha256').update(bytes).digest('hex') + '.webp'
  const upload = { path: '/images/uploads/' + filename, bytes }
  return { body: { ...body, image: upload.path }, upload }
}

function localVersion(contents: string) {
  return createHash('sha256').update(contents).digest('hex')
}

export async function getProducts(): Promise<{ products: Product[]; sha: string }> {
  if (useGitHub) return fetchProductsFromGitHub()
  const contents = fs.readFileSync(catalogue, 'utf8')
  return { products: JSON.parse(contents), sha: localVersion(contents) }
}

function saveLocal(products: Product[], upload?: ProductUpload) {
  const temp = catalogue + '.' + randomUUID() + '.tmp'
  let created: string | undefined
  try {
    fs.writeFileSync(temp, JSON.stringify(products, null, 2) + '\n')
    if (upload) {
      const image = path.join(process.cwd(), 'public', upload.path)
      fs.mkdirSync(path.dirname(image), { recursive: true })
      if (!fs.existsSync(image)) {
        created = image
        fs.writeFileSync(image, upload.bytes)
      }
    }
    fs.renameSync(temp, catalogue)
  } catch (error) {
    fs.rmSync(temp, { force: true })
    if (created) fs.rmSync(created, { force: true })
    throw error
  }
}

export async function saveProducts(products: Product[], sha: string, message: string, upload?: ProductUpload) {
  if (!useGitHub) {
    if (sha !== localVersion(fs.readFileSync(catalogue, 'utf8'))) throw new GitHubConflict()
    return saveLocal(products, upload)
  }
  if (upload) await commitProductUpload(products, sha, message, upload)
  else await commitProductsToGitHub(products, sha, message)

  if (process.env.NODE_ENV !== 'production') {
    try {
      saveLocal(products, upload)
    } catch (error) {
      console.error('GitHub saved the product, but the local copy could not be updated.', error)
    }
  }
}
