import { createHash, randomUUID } from 'node:crypto'
import { readFileSync, renameSync, writeFileSync, rmSync } from 'node:fs'
import path from 'node:path'
import { z } from 'zod'
import { commitDataFile, fetchDataFile, GitHubConflict } from './github'
import { normalizeMapInput } from './map-link'

export function isMapsLink(value: string) {
  if (!value) return true
  if (!URL.canParse(value)) return false
  const url = new URL(value)
  if (url.protocol !== 'https:' || url.username || url.password || url.port) return false

  switch (url.hostname) {
    case 'maps.app.goo.gl':
    case 'share.google':
      return url.pathname.length > 1
    case 'goo.gl':
      return url.pathname.startsWith('/maps/')
    case 'maps.google.com':
    case 'maps.google.co.in':
      return url.pathname.length > 1 || !!url.search
    case 'google.com':
    case 'www.google.com':
    case 'google.co.in':
    case 'www.google.co.in':
      return url.pathname === '/maps' || url.pathname.startsWith('/maps/')
    default:
      return false
  }
}

const locationSchema = z.object({
  id: z.string().trim().min(1).max(80),
  type: z.string().trim().min(1).max(80),
  name: z.string().trim().min(1).max(120),
  city: z.string().trim().min(1).max(100),
  address: z.string().trim().min(1).max(400),
  mapsUrl: z.string().trim().max(8192).transform(normalizeMapInput).refine(isMapsLink).optional(),
})

const locationsSchema = z.array(locationSchema).refine(
  items => new Set(items.map(item => item.id)).size === items.length
)

export const directorySchema = z.object({
  locations: locationsSchema,
  version: z.string().min(1),
})

export type Directory = z.infer<typeof directorySchema>
export type StoreLocation = z.infer<typeof locationSchema>

const file = path.join(process.cwd(), 'data', 'locations.json')
const useGitHub = Boolean(process.env.GITHUB_TOKEN && process.env.GITHUB_OWNER && process.env.GITHUB_REPO)

function directory(data: unknown): Directory {
  const locations = locationsSchema.parse(data)
  const version = createHash('sha256').update(JSON.stringify(locations)).digest('hex')
  return { locations, version }
}

function readLocal() {
  return directory(JSON.parse(readFileSync(file, 'utf8')))
}

export async function readLocations() {
  const remote = useGitHub ? await fetchDataFile('locations.json') : null
  return remote ? directory(remote.data) : readLocal()
}

export async function saveLocations(input: Directory) {
  const remote = useGitHub ? await fetchDataFile('locations.json') : null
  const current = remote ? directory(remote.data) : readLocal()
  if (input.version !== current.version) throw new GitHubConflict()

  if (useGitHub) {
    await commitDataFile('locations.json', input.locations, remote?.sha, 'Admin: Update EV Empire locations')
  } else {
    const temporary = file + '.' + randomUUID() + '.tmp'
    try {
      writeFileSync(temporary, JSON.stringify(input.locations, null, 2) + '\n')
      renameSync(temporary, file)
    } finally {
      rmSync(temporary, { force: true })
    }
  }
  return directory(input.locations)
}
