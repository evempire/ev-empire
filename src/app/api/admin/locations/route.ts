import type { NextRequest } from 'next/server'
import { getSessionFromRequest } from '@/lib/admin-auth'
import { GitHubConflict } from '@/lib/github'
import { directorySchema, saveLocations } from '@/lib/locations'

export async function PUT(request: NextRequest) {
  if (!await getSessionFromRequest(request)) {
    return Response.json({ error: 'Please sign in again.' }, { status: 401 })
  }

  const result = directorySchema.safeParse(await request.json().catch(() => null))
  if (!result.success) {
    const invalidLink = result.error.issues.some(issue => issue.path.includes('mapsUrl'))
    const error = invalidLink
      ? 'Enter a Google Maps link or coordinates as latitude, longitude.'
      : 'Fill in all required location fields.'
    return Response.json({ error }, { status: 400 })
  }

  try {
    return Response.json(await saveLocations(result.data))
  } catch (error) {
    if (error instanceof GitHubConflict) {
      return Response.json({ error: 'Locations changed elsewhere. Reload before editing.' }, { status: 409 })
    }
    console.error('Could not save locations', error)
    return Response.json({ error: 'Could not save locations. Try again.' }, { status: 500 })
  }
}
