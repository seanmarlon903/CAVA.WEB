import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { ArrowLeft, ArrowRight, Compass, Search } from 'lucide-react'
import type { Fragrance } from '../data/fragrances'
import { collectionImages } from '../data/assets'
import { AssetImage } from './AssetImage'
import { Reveal } from './Reveal'
import { CatalogModal } from './CatalogModal'
import { catalogCategories, categoryCount, categoryLabel } from '../data/catalog'
import type { CatalogCategory } from '../data/catalog'
import { FragranceDetail } from './FragranceDetail'
import { ReviewProvider } from './ReviewProvider'
import { useAuth } from '../utils/authContext'
import { readDraft, saveDraft } from '../lib/supabase'
import { fragrances } from '../data/fragrances'
import '../styles/collection.css'
import '../styles/reviews.css'

function categoryFromHash(): CatalogCategory | null {
  if (!window.location.hash.startsWith('#catalog')) return null
  const category = new URLSearchParams(window.location.hash.split('?')[1]).get('category')
  return category === 'For His' || category === 'For Her' ? category : 'All Scents'
}

export function Collection() {
  const { session } = useAuth()
  const userId = session?.user.id
  const carousel = useRef<HTMLDivElement>(null)
  const collectionSearchInput = useRef<HTMLInputElement>(null)
  const [category, setCategory] = useState<CatalogCategory | null>(categoryFromHash)
  const [catalogQuery, setCatalogQuery] = useState<string | null>(null)
  const [selected, setSelected] = useState<Fragrance | null>(null)
  const [resumeReview, setResumeReview] = useState(false)
  const [slide, setSlide] = useState(0)
  const [atEnd, setAtEnd] = useState(false)

  useEffect(() => {
    if (!userId) return
    const pending = readDraft('cava-auth-review')
    const item = fragrances.find(fragrance => fragrance.id === pending)
    if (!item) return
    let active = true
    queueMicrotask(() => {
      if (!active) return
      saveDraft('cava-auth-review', '')
      setCategory(categoryFromHash() ?? 'All Scents'); setResumeReview(true); setSelected(item)
    })
    return () => { active = false }
  }, [userId])

  useEffect(() => {
    const sync = () => { setCategory(categoryFromHash()); setCatalogQuery(null); setSelected(null) }
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])

  const openCatalog = (next: CatalogCategory, query: string | null = null) => {
    setCategory(next)
    setCatalogQuery(query)
    const hash = next === 'All Scents' ? '#catalog' : '#catalog?category=' + encodeURIComponent(next)
    window.history.replaceState(null, '', hash)
  }
  const searchCatalog = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    openCatalog('All Scents', collectionSearchInput.current?.value.trim() ?? '')
  }
  const closeCatalog = (restoreSearchFocus = true) => {
    setCategory(null)
    if (window.location.hash.startsWith('#catalog')) window.history.replaceState(null, '', '#collection')
    if (restoreSearchFocus && catalogQuery !== null) {
      requestAnimationFrame(() => collectionSearchInput.current?.focus({ preventScroll: true }))
    }
  }
  const scrollCarousel = (direction: number) => {
    const track = carousel.current
    if (!track) return
    const width = (track.firstElementChild as HTMLElement | null)?.offsetWidth ?? track.clientWidth
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    track.scrollBy({ left: direction * (width + 20), behavior: reduced ? 'instant' : 'smooth' })
  }

  const selectFragrance = (item: Fragrance) => { setResumeReview(false); setSelected(item) }

  return <ReviewProvider>
    <section className="collection-section" id="collection" aria-labelledby="collection-title">
      <div className="collection-layout page-width">
        <Reveal className="collection-heading">
          <h2 id="collection-title">The Collection</h2>
        </Reveal>
        <Reveal className="collection-intro">
          <p className="collection-subtitle">Find a fragrance that feels like you. Explore fresh, floral, and woody scents for everyday wear and special occasions.</p>
          <button type="button" className="collection-explore" onClick={() => openCatalog('All Scents')}>
            <Compass size={14} strokeWidth={1.6} aria-hidden="true" />
            Explore More
          </button>
        </Reveal>
        <div className="collection-browse">
          <form className="collection-search" role="search" aria-label="Collection search" onSubmit={searchCatalog}>
            <button type="submit" aria-label="Search the catalog"><Search size={15} strokeWidth={1.6} aria-hidden="true" /></button>
            <input ref={collectionSearchInput} type="search" name="query" aria-label="Search fragrances" placeholder="Search fragrances" enterKeyHint="search" />
          </form>
          <div className="category-carousel" role="region" aria-roledescription="carousel" aria-label="Fragrance collections">
            <div className="carousel-controls">
              <button type="button" onClick={() => scrollCarousel(-1)} aria-label="Previous collection" disabled={slide === 0}><ArrowLeft size={17} /></button>
              <span aria-live="polite">{String(slide + 1).padStart(2, '0')} / 03</span>
              <button type="button" onClick={() => scrollCarousel(1)} aria-label="Next collection" disabled={atEnd}><ArrowRight size={17} /></button>
            </div>
            <div ref={carousel} className="category-track" tabIndex={0} aria-label="Swipe or use arrow keys to browse collections" onKeyDown={event => {
              if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
                event.preventDefault()
                scrollCarousel(event.key === 'ArrowRight' ? 1 : -1)
              }
            }} onScroll={event => {
              const track = event.currentTarget
              const firstSlide = track.firstElementChild as HTMLElement | null
              setSlide(Math.min(2, Math.round(track.scrollLeft / ((firstSlide?.offsetWidth ?? 1) + 20))))
              setAtEnd(track.scrollLeft + track.clientWidth >= track.scrollWidth - 2)
            }}>
              {catalogCategories.map((label, index) => (
                <div className="category-slide" key={label} role="group" aria-roledescription="slide" aria-label={(index + 1) + ' of 3: ' + categoryLabel(label)}>
                  <button type="button" className={'category-card category-' + index} onClick={() => openCatalog(label)} aria-label={'Browse ' + categoryLabel(label)}>
                    <div className="category-image"><AssetImage src={collectionImages[label]} alt={'CAVA ' + categoryLabel(label) + ' collection'} label={categoryLabel(label) + ' collection photograph'} /></div>
                    <div className="category-copy">
                      <div><h3>{label}</h3><p>{categoryCount(label)} scents</p></div>
                      <span className="category-open" aria-hidden="true"><ArrowRight size={16} strokeWidth={1.5} /></span>
                    </div>
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
    {category && <CatalogModal key={category} initialCategory={category} initialSearch={catalogQuery ?? ''} onClose={closeCatalog} onSelect={selectFragrance} />}
    {selected && <FragranceDetail key={selected.id} item={selected} resumeReview={resumeReview} onClose={() => setSelected(null)} onInquire={() => { setSelected(null); closeCatalog(false) }} />}
  </ReviewProvider>
}

