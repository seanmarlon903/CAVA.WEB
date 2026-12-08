import { useId } from 'react'
import '../styles/blob-button.css'

export function BlobEffect() {
  const filterId = `button-goo-${useId().replace(/:/g, '')}`
  return <span className="blob-effect" aria-hidden="true">
    <svg className="blob-effect-filter" width="0" height="0" focusable="false">
      <defs><filter id={filterId} x="-50%" y="-50%" width="200%" height="200%" colorInterpolationFilters="sRGB">
        <feGaussianBlur in="SourceGraphic" result="blur" stdDeviation="6" />
        <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 21 -7" result="goo" />
        <feBlend in="SourceGraphic" in2="goo" />
      </filter></defs>
    </svg>
    <span className="blob-effect-blobs" style={{ filter: `url(#${filterId})` }}>
      <span /><span /><span /><span />
    </span>
  </span>
}
