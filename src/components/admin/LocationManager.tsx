'use client'

import { useState, type FormEvent } from 'react'
import { MapPin, Plus } from 'lucide-react'
import type { Directory, StoreLocation } from '@/lib/locations'
import MapLink from '@/components/MapLink'
import ConfirmDialog from './ConfirmDialog'
import { ToastContainer, useToast } from './Toast'

const fields = [
  { key: 'type', label: 'Location type', max: 80 },
  { key: 'name', label: 'Business name', max: 120 },
  { key: 'city', label: 'City', max: 100 },
  { key: 'address', label: 'Street address and landmarks', max: 400 },
] as const

const primary = 'flex items-center gap-2 rounded-xl bg-sky-600 hover:bg-sky-500 px-4 py-2.5 text-sm font-bold'
const empty = { id: '', name: '', type: '', address: '', city: '' }

export default function LocationManager({ initial }: { initial: Directory }) {
  const [directory, setDirectory] = useState(initial)
  const [draft, setDraft] = useState<StoreLocation | null>(null)
  const [deleting, setDeleting] = useState<StoreLocation | null>(null)
  const [saving, setSaving] = useState(false)
  const { toasts, addToast, dismiss } = useToast()
  const { locations, version } = directory

  async function save(next: StoreLocation[]) {
    setSaving(true)
    setDeleting(null)
    try {
      const response = await fetch('/api/admin/locations', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ locations: next, version }),
      })
      const result = await response.json()
      if (!response.ok) {
        addToast(result.error, 'error')
        return
      }
      setDirectory(result)
      setDraft(null)
      addToast('Locations updated.', 'success')
    } catch {
      addToast('Could not confirm the update. Reload to check your locations.', 'error')
    } finally {
      setSaving(false)
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!draft || saving) return
    if (draft.id) {
      save(locations.map(item => item.id === draft.id ? draft : item))
    } else {
      save([...locations, { ...draft, id: crypto.randomUUID() }])
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-5 p-4 sm:p-6 lg:p-8">
      <ToastContainer toasts={toasts} onDismiss={dismiss} />
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-black">Locations</h1>
        {!draft && (
          <button disabled={saving} className={primary} onClick={() => setDraft(empty)}>
            <Plus size={16} /> Add location
          </button>
        )}
      </div>
      {draft && (
        <form onSubmit={submit} className="bg-[#0d1629] border border-sky-500/20 rounded-2xl p-5">
          <h2 className="text-lg font-bold mb-4">{draft.id ? 'Edit location' : 'New location'}</h2>
          <fieldset disabled={saving} className="grid sm:grid-cols-2 gap-4">
            {fields.map(({ key, label, max }) => (
              <label key={key} className={`text-sm text-slate-300 ${key === 'address' ? 'sm:col-span-2' : ''}`}>
                {label}
                <input required autoFocus={key === 'type'} maxLength={max} value={draft[key]}
                  list={key === 'type' ? 'location-types' : undefined}
                  onChange={event => setDraft({ ...draft, [key]: event.target.value })}
                  className="block mt-1.5 w-full bg-[#070d1a] text-white border border-white/10 rounded-xl px-3 py-2.5 focus:border-sky-400" />
              </label>
            ))}
            <label className="text-sm text-slate-300 sm:col-span-2">
              Google Maps link or coordinates (optional)
              <input type="text" maxLength={8192} value={draft.mapsUrl ?? ''}
                placeholder="https://maps.app.goo.gl/…"
                onChange={event => setDraft({ ...draft, mapsUrl: event.target.value })}
                className="block mt-1.5 w-full bg-[#070d1a] text-white border border-white/10 rounded-xl px-3 py-2.5 focus:border-sky-400" />
              <span className="block mt-2 text-xs text-slate-400">
                Select the pin in Google Maps, choose Share → Copy link, and paste the short link here.
              </span>
            </label>
            <datalist id="location-types">
              <option value="Authorised Retailer" />
              <option value="Company Outlet" />
              <option value="Authorised Distributor" />
            </datalist>
            <div className="flex gap-5 sm:col-span-2">
              <button className={primary}>{saving ? 'Saving…' : 'Save location'}</button>
              <button type="button" onClick={() => setDraft(null)} className="text-sm text-slate-300">Cancel</button>
            </div>
          </fieldset>
        </form>
      )}
      {!locations.length && !draft && <p className="text-slate-400">No locations added yet.</p>}
      {locations.map(item => (
        <article key={item.id} className="flex flex-wrap items-center gap-4 rounded-2xl border border-white/10 p-5 bg-[#0a1422]">
          <MapPin className="text-sky-400" />
          <div className="flex-1 min-w-0 basis-52 break-words">
            <p className="text-sky-400 text-xs font-bold uppercase tracking-wider">{item.type}</p>
            <h2 className="font-bold my-1">{item.name} · {item.city}</h2>
            <p className="text-sm text-slate-400">{item.address}</p>
            {item.mapsUrl && (
              <MapLink href={item.mapsUrl}
                className="inline-block mt-2 text-sm text-sky-400 hover:underline">
                Check map link ↗
              </MapLink>
            )}
          </div>
          <fieldset disabled={saving || !!draft} className="flex gap-5 text-sm font-semibold disabled:opacity-40">
            <button className="text-sky-400" onClick={() => setDraft(item)}>Edit</button>
            <button className="text-red-400" onClick={() => setDeleting(item)}>Delete</button>
          </fieldset>
        </article>
      ))}
      <ConfirmDialog open={!!deleting} title="Delete location?" destructive confirmLabel="Delete"
        message={`Remove ${deleting?.name} in ${deleting?.city} from the website?`}
        onCancel={() => setDeleting(null)}
        onConfirm={() => save(locations.filter(item => item.id !== deleting?.id))} />
    </div>
  )
}
