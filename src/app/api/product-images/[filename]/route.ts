import { fetchUploadedImage } from '@/lib/github'

export async function GET(_request: Request, { params }: { params: Promise<{ filename: string }> }) {
  const { filename } = await params
  if (!/^[a-f0-9]{64}\.webp$/.test(filename) || !process.env.GITHUB_TOKEN) {
    return new Response(null, { status: 404 })
  }
  const image = await fetchUploadedImage(filename)
  if (!image.ok) return new Response(null, { status: image.status === 404 ? 404 : 502 })
  return new Response(image.body, {
    headers: {
      'Content-Type': 'image/webp',
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  })
}
