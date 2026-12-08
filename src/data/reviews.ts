import { requireAccessToken } from '../lib/supabase'

export interface Review {
  id: string
  fragrance_id: string
  display_name: string
  rating: number
  comment: string
  created_at: string
  identity_verified: boolean
}
export interface ReviewSummary { fragrance_id: string; review_count: number; average_rating: number }
export type ReviewDraft = Pick<Review, 'fragrance_id' | 'rating' | 'comment'>

const url = import.meta.env.VITE_SUPABASE_URL?.replace(/\/$/, '')
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
export const reviewsConfigured = Boolean(url && key)

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  if (!reviewsConfigured) throw new Error('Reviews are not available yet. Please try again later.')
  const response = await fetch(`${url}/rest/v1/${path}`, {
    ...options,
    headers: { apikey: key, 'Content-Type': 'application/json', ...options.headers },
    signal: options.signal ? AbortSignal.any([options.signal, AbortSignal.timeout(15000)]) : AbortSignal.timeout(15000),
  })
  if (!response.ok) {
    const details = await response.json().catch(() => ({}))
    if (details.code === '23505') throw new Error('You have already reviewed this fragrance. Each account can review a scent once.')
    if (details.code === 'P0429') throw new Error('Please wait 30 seconds before posting another review.')
    if (response.status === 401 || response.status === 403) throw new Error('Please sign in with your verified Google account to continue.')
    throw new Error(options.method === 'POST' ? 'Your review could not be saved. Please try again.' : 'Reviews could not be loaded. Please try again.')
  }
  return response.json() as Promise<T>
}
export function getReviewSummaries(signal?: AbortSignal) {
  return request<ReviewSummary[]>('cava_review_summaries?select=fragrance_id,review_count,average_rating', { signal })
}
export const reviewPageSize = 10
export function getReviews(fragranceId: string, offset = 0, signal?: AbortSignal) {
  const params = new URLSearchParams({
    select: 'id,fragrance_id,display_name,rating,comment,created_at,identity_verified',
    fragrance_id: `eq.${fragranceId}`, order: 'created_at.desc,id.desc', limit: String(reviewPageSize), offset: String(offset),
  })
  return request<Review[]>(`cava_reviews?${params}`, { signal })
}
export async function getMyReview(fragranceId: string, signal?: AbortSignal) {
  const token = await requireAccessToken()
  return request<Review[]>('rpc/get_my_cava_review', { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify({ p_fragrance_id: fragranceId }), signal })
}
export async function saveReview(review: ReviewDraft) {
  if (!Number.isInteger(review.rating) || review.rating < 1 || review.rating > 5) throw new Error('Choose a rating from 1 to 5 stars.')
  const comment = review.comment.trim()
  if (comment.length > 1000) throw new Error('Keep your review within 1,000 characters.')
  const token = await requireAccessToken()
  return request<Review[]>('rpc/submit_cava_review', {
    method: 'POST', headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ p_fragrance_id: review.fragrance_id, p_rating: review.rating, p_comment: comment }),
  })
}
