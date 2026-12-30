'use client'

import { useEffect, useRef, useState } from 'react'
import { Camera, Upload, Undo2 } from 'lucide-react'
import { productImageSrc } from '@/lib/product-image'

interface Props {
  current: string
  file: File | null
  disabled: boolean
  error?: string
  onChange: (file: File | null, error?: string) => void
}

// Downsize large camera photos before sending the multipart request.
export async function prepareUpload(file: File) {
  if (file.size <= 4_000_000) return file
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, 1800 / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Image processing unavailable')
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/webp', 0.94))
  if (!blob || blob.size > 4_000_000) throw new Error('Image too large')
  return blob
}

export default function ProductImageInput({ current, file, disabled, error, onChange }: Props) {
  const [dragging, setDragging] = useState(false)
  const preview = useRef<HTMLImageElement>(null)
  useEffect(() => {
    if (!file || !preview.current) return
    const url = URL.createObjectURL(file)
    preview.current.src = url
    return () => URL.revokeObjectURL(url)
  }, [file])

  function choose(files: FileList | null) {
    if (!files?.length || disabled) return
    const image = files[0]
    if (files.length !== 1 || !['image/jpeg', 'image/png', 'image/webp'].includes(image.type)) {
      onChange(null, 'Select one JPG, PNG or WebP image.')
    } else if (!image.size || image.size > 20_000_000) {
      onChange(null, 'Choose an image up to 20 MB.')
    } else {
      onChange(image)
    }
  }

  const inputProps = {
    type: 'file', accept: 'image/jpeg,image/png,image/webp', className: 'sr-only',
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
      choose(event.target.files)
      event.target.value = ''
    },
  }

  return (
    <fieldset disabled={disabled} className="min-w-0 space-y-3 disabled:opacity-60">
      <label
        onDragOver={event => { event.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={event => {
          event.preventDefault()
          setDragging(false)
          choose(event.dataTransfer.files)
        }}
        className={`flex cursor-pointer flex-col sm:flex-row items-center justify-center gap-5 p-5 rounded-xl border border-dashed transition-colors focus-within:ring-2 focus-within:ring-sky-400 hover:border-sky-400/70 ${dragging ? 'border-sky-400 bg-sky-500/10' : 'border-sky-500/30 bg-[#0a1422]'}`}
      >
        <input {...inputProps} aria-label="Choose product image" />
        {(file || current) && (
          // eslint-disable-next-line @next/next/no-img-element
          <img ref={preview} src={file ? undefined : productImageSrc(current)}
            alt="Product preview" className="w-44 h-36 object-contain rounded-lg" />
        )}
        <span className="text-center min-w-0">
          <span className="inline-flex gap-2 items-center rounded-xl bg-sky-500/10 border border-sky-500/25 px-4 py-2 text-sm font-semibold text-sky-400">
            <Upload size={16} /> {file || current ? 'Replace image' : 'Choose image'}
          </span>
          <span className="block mt-3 text-sm text-slate-300 truncate">{file?.name || 'or drag and drop here'}</span>
          <span className="block mt-1 text-xs text-slate-400">JPG, PNG or WebP · Up to 20 MB</span>
        </span>
      </label>
      <div className="flex flex-wrap items-center gap-4 text-sm text-sky-400">
        <label className="inline-flex items-center gap-2 cursor-pointer focus-within:underline sm:hidden">
          <Camera size={16} /> Take photo
          <input {...inputProps} capture="environment" />
        </label>
        {file && (
          <button type="button" onClick={() => onChange(null)} className="inline-flex items-center gap-2 hover:text-sky-200">
            <Undo2 size={15} /> {current ? 'Keep original image' : 'Remove selection'}
          </button>
        )}
      </div>
      {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
    </fieldset>
  )
}
