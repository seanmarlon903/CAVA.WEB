import { useEffect, useRef, useState } from 'react'
import { Pencil, SlidersHorizontal, Star, ThumbsUp, X } from 'lucide-react'
import { getMyReview, getReviews, reviewPageSize, saveReview } from '../data/reviews'
import type { Review } from '../data/reviews'
import { useReviews } from '../utils/reviewContext'
import { useAuth } from '../utils/authContext'
import { useModal } from '../utils/useModal'
import { publicReviewerName } from '../utils/reviewerName'
import { GoogleAccount } from './GoogleAccount'
import { RatingStars } from './StarRating'

type Sort = 'top' | 'new' | 'highest' | 'lowest'
const stars = [1, 2, 3, 4, 5]

export function FragranceReviews({ fragranceId, name, focusForm }: { fragranceId: string; name: string; focusForm: boolean }) {
  const [reviews, setReviews] = useState<Review[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [retry, setRetry] = useState(0)
  const [sort, setSort] = useState<Sort>('top')
  const [filter, setFilter] = useState(0)
  const [writing, setWriting] = useState(false)
  const [posted, setPosted] = useState(false)
  const helpfulKey = 'cava-helpful:' + fragranceId
  const [helpful, setHelpful] = useState<string[]>(() => {
    try {
      const value: unknown = JSON.parse(localStorage.getItem(helpfulKey) ?? '[]')
      return Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : []
    } catch { return [] }
  })
  const list = useRef<HTMLDivElement>(null)
  const { summaries, refresh } = useReviews()

  useEffect(() => {
    if (!focusForm) return
    let active = true
    queueMicrotask(() => { if (active) setWriting(true) })
    return () => { active = false }
  }, [focusForm])

  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      const byId = new Map<string, Review>()
      for (let offset = 0; ; offset += reviewPageSize) {
        const rows = await getReviews(fragranceId, offset, controller.signal)
        if (controller.signal.aborted) return
        rows.forEach(row => byId.set(row.id, row))
        if (rows.length < reviewPageSize) break
      }
      setReviews(current => {
        current?.forEach(review => byId.set(review.id, review))
        return Array.from(byId.values())
      })
    }
    void load().catch(() => { if (!controller.signal.aborted) setFailed(true) })
    return () => controller.abort()
  }, [fragranceId, retry])

  const counts = [0, 0, 0, 0, 0, 0]
  reviews?.forEach(review => { counts[review.rating]++ })
  const count = reviews?.length ?? summaries[fragranceId]?.review_count ?? 0
  const average = reviews ? (count ? reviews.reduce((sum, review) => sum + review.rating, 0) / count : 0) : Number(summaries[fragranceId]?.average_rating ?? 0)
  const visible = (reviews ?? []).filter(review => !filter || review.rating === filter).sort((a, b) => {
    const recent = Date.parse(b.created_at) - Date.parse(a.created_at)
    if (sort === 'new') return recent
    if (sort === 'lowest') return a.rating - b.rating || recent
    if (sort === 'top') {
      const marked = Number(helpful.includes(b.id)) - Number(helpful.includes(a.id))
      if (marked) return marked
    }
    return b.rating - a.rating || recent
  })

  function markHelpful(id: string) {
    const next = helpful.includes(id) ? helpful.filter(value => value !== id) : [...helpful, id]
    setHelpful(next)
    try { localStorage.setItem(helpfulKey, JSON.stringify(next)) } catch { /* The toggle still works for this visit. */ }
  }

  function publish(saved: Review) {
    setReviews(current => [saved, ...(current ?? []).filter(review => review.id !== saved.id)])
    setFilter(0); setSort('new'); setWriting(false); setPosted(true)
    list.current?.scrollTo({ top: 0 })
    void refresh()
  }

  return <section className="fragrance-reviews review-panel" aria-label={'Ratings and reviews for ' + name}>
    <div className="review-overview">
      <div className="review-score">
        <strong>{count ? average.toFixed(1) : '—'}</strong>
        <div><RatingStars rating={average} /><p>{count} {count === 1 ? 'review' : 'reviews'}</p></div>
      </div>
      <div className="review-distribution" aria-label="Rating distribution">
        {[...stars].reverse().map(value => <button type="button" key={value} aria-label={`Filter ${value} star reviews, ${counts[value]} reviews`} aria-pressed={filter === value} disabled={!reviews?.length} onClick={() => { setFilter(filter === value ? 0 : value); list.current?.scrollTo({ top: 0 }) }}>
          <span>{value} ★</span><span className="distribution-track"><span style={{ width: count ? counts[value] / count * 100 + '%' : '0%' }} /></span>
        </button>)}
      </div>
    </div>
    <div className="review-toolbar">
      {filter > 0 && <button type="button" className="review-filter" onClick={() => setFilter(0)} aria-label="Clear rating filter">{filter} ★ <X size={12} /></button>}
      <label className="review-sort"><SlidersHorizontal size={13} aria-hidden="true" /><span className="sr-only">Sort reviews</span><select value={sort} onChange={event => { setSort(event.target.value as Sort); list.current?.scrollTo({ top: 0 }) }}>
        <option value="top">Top</option><option value="new">New</option><option value="highest">Highest</option><option value="lowest">Lowest</option>
      </select></label>
      <button type="button" className="review-write" onClick={() => setWriting(true)}><Pencil size={13} aria-hidden="true" /> Write</button>
    </div>
    {posted && <p className="review-posted" role="status">Your review was published.</p>}
    <div className="review-list review-scroller" ref={list} tabIndex={0} aria-label="Customer reviews" aria-busy={!reviews && !failed}>
      {failed ? <p role="alert">Reviews could not be loaded. <button type="button" className="text-link" onClick={() => { setFailed(false); setRetry(value => value + 1) }}>Try again</button></p>
        : !reviews ? <p role="status">Loading reviews…</p>
        : !visible.length && <div className="review-empty"><p>{filter ? 'No reviews for this rating.' : 'Be the first to review this scent.'}</p>{!filter && <button type="button" className="review-write" onClick={() => setWriting(true)}>Be the first</button>}</div>}
      {visible.map(review => {
        const displayName = publicReviewerName(review.display_name)
        return <article className="review-entry review-tile" key={review.id}>
        <span className="review-avatar" style={{ '--avatar-color': ['#486d59', '#565da5', '#855168'][displayName.length % 3] } as React.CSSProperties} aria-hidden="true">{Array.from(displayName)[0].toUpperCase()}</span>
        <div className="review-tile-content">
          <header><strong>{displayName}</strong><time dateTime={review.created_at}>{new Date(review.created_at).toLocaleDateString('en-PH', { month: 'short', day: 'numeric' })}</time></header>
          <span className="review-tile-stars" aria-label={review.rating + ' out of 5 stars'}><RatingStars rating={review.rating} /></span>
          {review.comment && <p>{review.comment}</p>}
          <button type="button" className="review-helpful" aria-pressed={helpful.includes(review.id)} onClick={() => markHelpful(review.id)}><ThumbsUp size={13} aria-hidden="true" /> Helpful{helpful.includes(review.id) && ' · 1'}</button>
        </div>
        </article>
      })}
    </div>
    {writing && <ReviewSheet fragranceId={fragranceId} name={name} onClose={() => setWriting(false)} onPublish={publish} />}
  </section>
}

function ReviewSheet({ fragranceId, name, onClose, onPublish }: {
  fragranceId: string; name: string; onClose: () => void; onPublish: (review: Review) => void
}) {
  const ref = useModal()
  const { session, loading: authLoading } = useAuth()
  const userId = session?.user.id
  const [ownStatus, setOwnStatus] = useState<'checking' | 'ready' | 'exists' | 'error'>('checking')
  const [rating, setRating] = useState(0)
  const [hover, setHover] = useState(0)
  const [comment, setComment] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const active = useRef(true)

  useEffect(() => {
    active.current = true
    return () => { active.current = false }
  }, [])
  useEffect(() => {
    if (!userId) return
    const controller = new AbortController()
    void getMyReview(fragranceId, controller.signal).then(rows => {
      if (!controller.signal.aborted) setOwnStatus(rows.length ? 'exists' : 'ready')
    }).catch(() => { if (!controller.signal.aborted) setOwnStatus('error') })
    return () => controller.abort()
  }, [fragranceId, userId])

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!session || ownStatus !== 'ready' || !rating || !comment.trim() || sending) return
    setSending(true); setError('')
    try {
      const [saved] = await saveReview({ fragrance_id: fragranceId, rating, comment })
      if (!saved) throw new Error('Your review could not be confirmed. Please try again.')
      if (active.current) onPublish(saved)
    } catch (failure) {
      if (active.current) setError(failure instanceof Error ? failure.message : 'Your review could not be saved.')
    } finally { if (active.current) setSending(false) }
  }

  function close() { if (!sending) onClose() }

  return <dialog ref={ref} className="review-sheet" aria-labelledby="review-sheet-title" onClick={event => { if (event.currentTarget === event.target) close() }} onCancel={event => { event.preventDefault(); event.stopPropagation(); close() }}>
    <div className="review-sheet-inner">
      <header><h2 id="review-sheet-title">Review {name}</h2><button autoFocus type="button" aria-label="Close review sheet" disabled={sending} onClick={close}><X size={20} /></button></header>
      {(!session || authLoading) ? <GoogleAccount purpose="review" fragranceId={fragranceId} />
        : ownStatus === 'checking' ? <p role="status">Checking your reviews…</p>
        : ownStatus === 'exists' ? <p>You’ve already reviewed this scent.</p>
        : ownStatus === 'error' ? <p role="alert">Your review status could not be checked. Reopen this form to try again.</p>
        : <form className="review-form" onSubmit={submit}>
          <fieldset disabled={sending}><legend>Your rating</legend><div className="rating-input" onMouseLeave={() => setHover(0)}>
            {stars.map(value => <label key={value} className="star-choice" onMouseEnter={() => setHover(value)}>
              <input type="radio" name="review-rating" value={value} checked={rating === value} onChange={() => setRating(value)} aria-label={value + (value === 1 ? ' star' : ' stars')} />
              <Star aria-hidden="true" size={25} fill={value <= (hover || rating) ? 'currentColor' : 'none'} />
            </label>)}
          </div></fieldset>
          <p className="review-privacy">Your public name will be masked, for example Maria R****. Your email stays private.</p>
          <label htmlFor="review-sheet-comment">Your review</label>
          <div className="review-comment">
            <span aria-hidden="true">{comment}{' '}</span>
            <textarea id="review-sheet-comment" maxLength={1000} rows={3} value={comment} onChange={event => setComment(event.target.value)} disabled={sending} required />
          </div>
          <button className="review-write" type="submit" disabled={!rating || !comment.trim() || sending}>{sending ? 'Posting…' : 'Post'}</button>
          {error && <p role="alert">{error}</p>}
        </form>}
    </div>
  </dialog>
}
