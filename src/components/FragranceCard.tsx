import { useState } from 'react'
import type { ReactNode } from 'react'
import { ArrowRight, Heart } from 'lucide-react'
import type { Fragrance } from '../data/fragrances'
import { formatPrice } from '../data/fragrances'
import { categoryLabel } from '../data/catalog'
import { AssetImage } from './AssetImage'
import { ReviewRating } from './StarRating'
import { reviewsConfigured } from '../data/reviews'

export function FragranceCard({ item, onSelect, actions, titleId }: { item: Fragrance; onSelect: (item: Fragrance) => void; actions?: ReactNode; titleId?: string }) {
  const savedKey = 'cava-saved-fragrance:' + item.id
  const [saved, setSaved] = useState(() => {
    try { return localStorage.getItem(savedKey) === 'true' } catch { return false }
  })

  function toggleSaved() {
    setSaved(!saved)
    try {
      if (saved) localStorage.removeItem(savedKey)
      else localStorage.setItem(savedKey, 'true')
    } catch { /* Keep the current card interactive when browser storage is unavailable. */ }
  }

  return <article className="product-card perfume-card">
    <div className="perfume-photo">
      <button type="button" className="product-image perfume-image" onClick={() => onSelect(item)} aria-label={'View ' + item.name}>
        <AssetImage src={item.image} alt={'CAVA ' + item.name} label="Product photograph" />
      </button>
      {item.bestSeller && <span className="best-seller-badge perfume-badge">Best seller</span>}
      <span className="product-price perfume-price">{formatPrice(item.price)}</span>
      <button type="button" className="perfume-save" aria-label={'Save ' + item.name} aria-pressed={saved} onClick={toggleSaved}>
        <Heart size={15} aria-hidden="true" />
      </button>
    </div>
    <div className="perfume-copy">
      <span className="perfume-brand">{categoryLabel(item.category)} · CAVA</span>
      <h3 id={titleId}><button type="button" className="product-name" onClick={() => onSelect(item)}>{item.name}</button></h3>
      <p className="perfume-subline">{item.concentration}{item.bottleSize && ' · ' + item.bottleSize}</p>
      {actions ? <ReviewRating fragranceId={item.id} compact /> : <div className="perfume-footer">
        {reviewsConfigured
          ? <button type="button" className="perfume-reviews" onClick={() => onSelect(item)} aria-label={'Rate and review ' + item.name}><ReviewRating fragranceId={item.id} compact /></button>
          : <ReviewRating fragranceId={item.id} compact />}
        <button type="button" className="perfume-open" onClick={() => onSelect(item)} aria-label="View Fragrance"><ArrowRight size={16} aria-hidden="true" /></button>
      </div>}
    </div>
    {actions}
  </article>
}
