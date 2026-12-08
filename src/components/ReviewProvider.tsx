import { useCallback, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { getReviewSummaries, reviewsConfigured } from '../data/reviews'
import type { ReviewSummary } from '../data/reviews'
import { ReviewContext } from '../utils/reviewContext'
import type { ReviewState } from '../utils/reviewContext'

export function ReviewProvider({ children }: { children: ReactNode }) {
  const [summaries, setSummaries] = useState<Record<string, ReviewSummary>>({})
  const [status, setStatus] = useState<ReviewState['status']>(reviewsConfigured ? 'loading' : 'unavailable')
  const refresh = useCallback(async (signal?: AbortSignal) => {
    if (!reviewsConfigured) return
    try {
      const rows = await getReviewSummaries(signal)
      if (signal?.aborted) return
      setSummaries(Object.fromEntries(rows.map(row => [row.fragrance_id, row])))
      setStatus('ready')
    } catch {
      if (!signal?.aborted) setStatus('error')
    }
  }, [])
  useEffect(() => {
    const controller = new AbortController()
    queueMicrotask(() => { if (!controller.signal.aborted) void refresh(controller.signal) })
    return () => controller.abort()
  }, [refresh])
  return <ReviewContext.Provider value={{ summaries, status, refresh }}>{children}</ReviewContext.Provider>
}
