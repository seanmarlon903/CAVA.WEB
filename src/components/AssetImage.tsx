import { useState } from 'react'

export function AssetImage({ src, alt, label, eager = false }: { src: string; alt: string; label: string; eager?: boolean }) {
  const [failed, setFailed] = useState(false)
  if (!src || failed) return <div className="asset-placeholder" role="img" aria-label={label}><span>{label}</span></div>
  return <img src={src} alt={alt} loading={eager ? 'eager' : 'lazy'} onError={() => setFailed(true)} />
}
