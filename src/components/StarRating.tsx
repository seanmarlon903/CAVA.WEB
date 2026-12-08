import { Star } from 'lucide-react'
import { useReviews } from '../utils/reviewContext'

export function RatingStars({ rating }: { rating: number }) {
  return <span className="rating-stars" aria-hidden="true">{[1, 2, 3, 4, 5].map(value => <Star key={value} size={15} fill={value <= Math.round(rating) ? 'currentColor' : 'none'} strokeWidth={1.4} />)}</span>
}

export function ReviewRating({ fragranceId, compact = false }: { fragranceId: string; compact?: boolean }) {
  const { summaries, status } = useReviews()
  const summary = summaries[fragranceId]
  const label = status === 'loading' ? 'Loading reviews…' : status === 'unavailable' ? 'Reviews coming soon' : status === 'error' ? 'Reviews unavailable' : summary?.review_count
    ? `${Number(summary.average_rating).toFixed(1)} / 5 · ${summary.review_count} ${summary.review_count === 1 ? 'review' : 'reviews'}` : 'No reviews yet'
  return <span className={compact ? 'review-rating perfume-rating' : 'review-rating'}>
    {compact ? <Star size={13} aria-hidden="true" /> : <RatingStars rating={summary?.average_rating ?? 0} />}
    <span>{label}</span>
  </span>
}
