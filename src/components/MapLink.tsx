'use client'

import { useSyncExternalStore, type ComponentProps } from 'react'
import { mapHref } from '@/lib/map-link'

// Keep the original app link on touch devices so the OS can open Maps directly.
function isMobile() {
  return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
}

const subscribe = () => () => {}

export default function MapLink({ href, ...props }: ComponentProps<'a'> & { href: string }) {
  const mobile = useSyncExternalStore(subscribe, isMobile, () => false)
  return <a {...props} href={mapHref(href, mobile)} target="_blank" rel="noopener noreferrer" />
}
