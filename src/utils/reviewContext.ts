import { createContext, useContext } from 'react'
import type { ReviewSummary } from '../data/reviews'

export interface ReviewState {
  summaries: Record<string, ReviewSummary>
  status: 'unavailable' | 'loading' | 'ready' | 'error'
  refresh: () => Promise<void>
}
export const ReviewContext = createContext<ReviewState>({ summaries: {}, status: 'unavailable', refresh: async () => {} })
export const useReviews = () => useContext(ReviewContext)
