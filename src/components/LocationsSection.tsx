import { connection } from 'next/server'
import { ArrowUpRight, MapPin } from 'lucide-react'
import { readLocations } from '@/lib/locations'
import MapLink from './MapLink'

export default async function LocationsSection() {
  await connection()
  const directory = await readLocations().catch(error => {
    console.error('Could not load locations', error)
    return null
  })

  const locations = directory?.locations ?? []
  const isOutlet = (type: string) => /^company\s+outlet$/i.test(type.trim())
  const ordered = [...locations].sort((a, b) => Number(isOutlet(b.type)) - Number(isOutlet(a.type)))

  return (
    <section id="locations" aria-labelledby="locations-heading" className="section-pad scroll-mt-16 bg-[#070d1a]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 id="locations-heading" className="text-center text-3xl sm:text-4xl md:text-5xl font-black mb-10">
          Visit <span className="gradient-text">EV Empire</span>
        </h2>
        {ordered.length ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {ordered.map(({ id, city, type, name, address, mapsUrl }) => {
              return (
                <article key={id} className="card-premium flex flex-col min-w-0 break-words rounded-2xl border border-sky-500/15 p-6 sm:p-7 hover:border-sky-400/40 transition-colors">
                  <div className="flex items-center gap-3 mb-5">
                    <div className="rounded-xl bg-sky-500/10 border border-sky-500/20 p-2.5 text-sky-400">
                      <MapPin size={22} aria-hidden />
                    </div>
                    <div className="min-w-0">
                      <p className="uppercase tracking-widest text-xs font-bold text-sky-400">{type}</p>
                      <h3 className="text-2xl font-extrabold">{city}</h3>
                    </div>
                  </div>
                  <p className="font-semibold">{name}</p>
                  <address className="text-sm leading-relaxed text-slate-400 not-italic mt-1 mb-6">
                    {address}, {city}
                  </address>
                  {mapsUrl && (
                    <MapLink href={mapsUrl}
                      aria-label={`View ${name} in ${city} on Google Maps`}
                      className="mt-auto flex items-center gap-1.5 border-t border-white/10 pt-4 text-sm font-bold text-sky-400 hover:text-sky-200">
                      View on Google Maps <ArrowUpRight size={16} aria-hidden />
                    </MapLink>
                  )}
                </article>
              )
            })}
          </div>
        ) : (
          <p className="text-center text-slate-300">
            <a href="#contact" className="text-sky-400 underline">Contact us</a> for current location details.
          </p>
        )}
      </div>
    </section>
  )
}
