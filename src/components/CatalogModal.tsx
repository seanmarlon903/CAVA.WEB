import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Search, X } from 'lucide-react'
import { fragrances } from '../data/fragrances'
import type { Fragrance } from '../data/fragrances'
import { useModal } from '../utils/useModal'
import { FragranceCard } from './FragranceCard'
import { catalogCategories, categoryCount, categoryLabel } from '../data/catalog'
import type { CatalogCategory } from '../data/catalog'
import '../styles/perfume-cards.css'

export function CatalogModal({ initialCategory, initialSearch, onClose, onSelect }: {
  initialCategory: CatalogCategory; initialSearch: string; onClose: () => void; onSelect: (item: Fragrance) => void
}) {
  const ref = useModal()
  const searchInput = useRef<HTMLInputElement>(null)
  const [filter, setFilter] = useState(initialCategory)
  const [search, setSearch] = useState(initialSearch)
  const [bestOnly, setBestOnly] = useState(false)
  useEffect(() => {
    if (initialSearch) searchInput.current?.focus({ preventScroll: true })
  }, [initialSearch])
  const visible = fragrances.filter(item => (filter === 'All Scents' || item.category === filter) && (!bestOnly || item.bestSeller) && item.name.toLowerCase().includes(search.trim().toLowerCase()))
  return <dialog ref={ref} id="catalog" className="catalog-dialog perfume-surface" aria-labelledby="catalog-title" onCancel={event => { event.preventDefault(); onClose() }} onClick={event => { if (event.target === event.currentTarget) onClose() }}>
    <div className="catalog-shell">
      <header className="catalog-modal-header">
        <div><span className="eyebrow">CAVA EAU DE PARFUM</span><h2 id="catalog-title">The scent library.</h2></div>
        <button autoFocus={!initialSearch} className="modal-close" aria-label="Close catalog" onClick={() => onClose()}><X size={22} /></button>
      </header>
      <div className="catalog-toolbar">
        <div className="catalog-filters" role="group" aria-label="Filter fragrances">{catalogCategories.map(label => <button key={label} aria-pressed={filter === label} onClick={() => setFilter(label)}>{categoryLabel(label)} <span>{categoryCount(label)}</span>{filter === label && <motion.span className="filter-line" layoutId="active-filter" />}</button>)}</div>
        <label className="catalog-search">
          <Search size={14} aria-hidden="true" />
          <span className="sr-only">Search fragrances</span>
          <input
            ref={searchInput}
            type="search"
            placeholder="Search fragrances"
            value={search}
            onChange={event => setSearch(event.target.value)}
            onKeyDown={event => {
              if (event.key === 'Escape') {
                event.preventDefault()
                onClose()
              }
            }}
          />
        </label>
      </div>
      <div className="catalog-scroll">
        <div className="catalog-extra-filters">
          <button type="button" className="best-seller-filter" aria-pressed={bestOnly} onClick={() => setBestOnly(!bestOnly)}>
            Best sellers <span>{fragrances.filter(item => item.bestSeller && (filter === 'All Scents' || item.category === filter)).length}</span>
          </button>
          <p className="catalog-count" role="status">{visible.length} {visible.length === 1 ? 'scent' : 'scents'}{search && ' matching "' + search + '"'}</p>
        </div>
        <motion.div layout className="catalog-grid"><AnimatePresence mode="popLayout">{visible.map(item => <motion.div layout className="perfume-card-slot" key={item.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: .22 }}><FragranceCard item={item} onSelect={onSelect} /></motion.div>)}</AnimatePresence></motion.div>
        {!visible.length && <div className="empty-state"><h3>No scents found.</h3><p>Try another name or explore the full collection.</p><button className="outline-button" onClick={() => { setSearch(''); setFilter('All Scents'); setBestOnly(false) }}>Show all scents</button></div>}
        <p className="catalog-disclaimer">CAVA Eau de Parfum. Catalog names do not indicate original designer products or affiliation. Inspiration details await brand confirmation.</p>
      </div>
    </div>
  </dialog>
}
