import { useId, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'

export function normalize(text: string): string | null {
  const value = text.trim()
  try {
    const url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`)
    return /\s/.test(value) || !url.hostname.includes('.') ? null : value
  } catch {
    return null
  }
}

export default function AddressForm({ home = false, initial = '' }: { home?: boolean; initial?: string }) {
  const id = useId()
  const navigate = useNavigate()
  const [value, setValue] = useState(initial)
  const [error, setError] = useState('')

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const url = normalize(value)
    if (!url) {
      setError(value.trim() ? 'Alamat ini belum lengkap. Contoh yang benar: kampus.ac.id' : 'Isi alamat halamannya dulu.')
      document.getElementById(id)?.focus()
      return
    }
    navigate(`/periksa?url=${encodeURIComponent(url)}`, { viewTransition: true })
  }

  return (
    <form className="address" onSubmit={submit} noValidate role="search" aria-label="Periksa halaman">
      <div className="address-field" data-ring-wrap data-ring {...(home && { 'data-ring-home': '' })}>
        <label className="sr-only" htmlFor={id}>
          Alamat halaman yang mau diperiksa
        </label>
        <svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
          <circle cx="10" cy="10" r="7.6" />
          <path d="M2.4 10h15.2M10 2.4c4.2 4.6 4.2 10.6 0 15.2-4.2-4.6-4.2-10.6 0-15.2Z" />
        </svg>
        <input
          id={id}
          type="text"
          inputMode="url"
          autoComplete="url"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="Alamat situs, misalnya kampus.ac.id"
          value={value}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-galat` : undefined}
          onChange={(e) => {
            setValue(e.target.value)
            setError('')
          }}
        />
      </div>
      <button type="submit" data-ring>
        Periksa
      </button>
      <p className="address-error" id={`${id}-galat`} role="alert">
        {error}
      </p>
    </form>
  )
}
