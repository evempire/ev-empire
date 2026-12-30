export function mapHref(link: string, mobile: boolean) {
  if (mobile) return link
  const url = new URL(link)
  if (url.hostname === 'maps.app.goo.gl' && /^\/[a-zA-Z0-9_-]{1,128}$/.test(url.pathname)) {
    return '/api/maps' + url.pathname
  }
  return link
}

export function normalizeMapInput(value: string) {
  const pair = value.match(/^(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)$/)
  if (!pair || Math.abs(Number(pair[1])) > 90 || Math.abs(Number(pair[2])) > 180) {
    return value
  }
  return `https://www.google.com/maps/search/?api=1&query=${pair[1]}%2C${pair[2]}`
}
