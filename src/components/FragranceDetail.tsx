import { useState } from 'react'
import { ArrowRight, BottleWine, ChevronLeft, Heart, Info, Layers, Leaf, ShoppingBag, Sparkles, X } from 'lucide-react'
import type { Fragrance } from '../data/fragrances'
import { formatPrice } from '../data/fragrances'
import { categoryLabel } from '../data/catalog'
import { AssetImage } from './AssetImage'
import { useModal } from '../utils/useModal'
import { FragranceReviews } from './FragranceReviews'
import { FragranceCard } from './FragranceCard'
import { reviewsConfigured } from '../data/reviews'
import '../styles/review-panel.css'
import '../styles/fragrance-detail.css'
import { BlobEffect } from './BlobEffect'

export function FragranceDetail({ item, resumeReview = false, onClose, onInquire }: {
  item: Fragrance; resumeReview?: boolean; onClose: () => void; onInquire: () => void
}) {
  const ref = useModal()
  const [photoIndex, setPhotoIndex] = useState(0)
  const [tab, setTab] = useState<'fragrance' | 'reviews'>(reviewsConfigured ? 'reviews' : 'fragrance')
  const [resumeWriting, setResumeWriting] = useState(resumeReview)
  const reviewMode = tab === 'reviews'
  const details = [
    { label: 'Family', value: item.family, Icon: Leaf },
    { label: 'Top notes', value: item.topNotes.join(', '), Icon: Sparkles },
    { label: 'Heart notes', value: item.heartNotes.join(', '), Icon: Heart },
    { label: 'Base notes', value: item.baseNotes.join(', '), Icon: Layers },
    { label: 'Size', value: item.bottleSize, Icon: BottleWine },
    { label: 'Availability', value: item.availability, Icon: ShoppingBag },
  ]
  function showFragrance() {
    setResumeWriting(false)
    setTab('fragrance')
  }
  function goBack() {
    if (reviewsConfigured) setTab('reviews')
    else onClose()
  }
  const inquire = () => {
    onInquire(); window.location.hash = 'contact'
    window.setTimeout(() => {
      const message = document.querySelector<HTMLTextAreaElement>('[name="message"]')
      if (message) { message.value = 'I would like to inquire about CAVA ' + item.name + '.'; message.focus({ preventScroll: true }) }
    }, 150)
  }
  return <dialog ref={ref} className={reviewMode ? 'fragrance-dialog review-experience' : 'fragrance-dialog scent-detail-dialog'} aria-labelledby="detail-title" onCancel={e => { e.preventDefault(); onClose() }} onClick={e => { if (e.target === e.currentTarget) onClose() }}>
    {reviewMode ? <div className="review-layout">
      <button autoFocus type="button" className="detail-close" onClick={onClose} aria-label="Close fragrance details"><X size={19} /></button>
      <div className="perfume-surface review-product">
        <div className="perfume-card-slot">
          <FragranceCard item={item} titleId="detail-title" onSelect={showFragrance} actions={<div className="review-product-actions">
            <button type="button" className="review-inquire blob-button" onClick={inquire}>Inquire about this scent <ArrowRight size={13} aria-hidden="true" /><BlobEffect /></button>
            <button type="button" onClick={showFragrance}>View fragrance</button>
          </div>} />
        </div>
      </div>
      <FragranceReviews key={item.id} fragranceId={item.id} name={item.name} focusForm={resumeWriting} />
    </div> :
    <div className="scent-detail-surface">
      <div className="scent-detail-card">
        <div className="scent-detail-copy">
          <button autoFocus type="button" className="scent-detail-back" onClick={goBack}><ChevronLeft size={15} aria-hidden="true" />Back</button>
          <div className="scent-detail-heading">
            <p>CAVA · {categoryLabel(item.category)}</p>
            <h2 id="detail-title">{item.name}</h2>
            <p>{item.concentration}{item.bottleSize && ' · ' + item.bottleSize}</p>
          </div>
          <dl className="scent-detail-specs">
            {details.map(({ label, value, Icon }) => <div key={label}>
              <span className="scent-detail-icon"><Icon size={14} strokeWidth={1.6} aria-hidden="true" /></span>
              <div><dt>{label}</dt><dd>{value || '—'}</dd></div>
            </div>)}
          </dl>
          <p className="scent-detail-note"><Info size={13} aria-hidden="true" /><span>{details.some(detail => !detail.value) && 'Details to be confirmed. '}CAVA catalog name; original designer bottles are not offered.</span></p>
          <button type="button" className="scent-detail-inquire blob-button" onClick={inquire}>Inquire about this scent <ArrowRight size={15} aria-hidden="true" /><BlobEffect /></button>
        </div>
        <div className="scent-detail-photo">
          <AssetImage key={item.images[photoIndex] ?? item.image} src={item.images[photoIndex] ?? item.image} alt={'CAVA ' + item.name} label="Product photograph" eager />
          {item.bestSeller && <span className="scent-detail-badge">Best seller</span>}
          <span className="scent-detail-price">{formatPrice(item.price)}</span>
          {item.images.length > 1 && <div className="scent-detail-thumbs" role="group" aria-label={'Photos of ' + item.name}>
            {item.images.map((src, index) => <button type="button" key={src} aria-label={'View ' + item.name + ' photo ' + (index + 1)} aria-pressed={photoIndex === index} onClick={() => setPhotoIndex(index)}>
              <img src={src} alt="" />
            </button>)}
          </div>}
        </div>
      </div>
    </div>}
  </dialog>
}
