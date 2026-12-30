export function productImageSrc(path: string) {
  if (!path) return '/logo.png'
  // Legacy catalogue paths use .webp for files shipped as PNG.
  return path.startsWith('/images/uploads/') ? path : path.replace('.webp', '.png')
}
