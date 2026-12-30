import { readLocations } from '@/lib/locations'
import LocationManager from '@/components/admin/LocationManager'

export default async function LocationsPage() {
  const directory = await readLocations().catch(error => {
    console.error('Could not load locations', error)
    return null
  })
  if (!directory) return <p role="alert">Could not load locations. Reload to try again.</p>
  return <LocationManager initial={directory} />
}
