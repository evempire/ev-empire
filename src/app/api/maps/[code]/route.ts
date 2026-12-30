import { isMapsLink } from '@/lib/locations'

export async function GET(_request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(code)) {
    return new Response('Invalid map code', { status: 400 })
  }

  // The visitor's network may be unable to reach Google's short-link domain.
  const shortLink = `https://maps.app.goo.gl/${code}`
  try {
    const response = await fetch(shortLink, {
      redirect: 'manual',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        Accept: 'text/html',
      },
      signal: AbortSignal.timeout(8000),
    })
    const destination = response.headers.get('location')
    if (destination && isMapsLink(destination) && new URL(destination).hostname !== 'maps.app.goo.gl') {
      return new Response(null, {
        status: 302,
        headers: { Location: destination, 'Cache-Control': 'public, max-age=3600, s-maxage=86400' },
      })
    }
  } catch {
    // Let the visitor try Google directly if the server cannot reach it.
  }
  return Response.redirect(shortLink, 302)
}
