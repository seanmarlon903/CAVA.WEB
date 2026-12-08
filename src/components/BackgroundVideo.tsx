import { useEffect, useRef, useState, useSyncExternalStore } from 'react'

function subscribeToMotionPreference(onChange: () => void) {
  const query = window.matchMedia('(prefers-reduced-motion: reduce)')
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function BackgroundVideo({ src }: { src: string }) {
  const ref = useRef<HTMLVideoElement>(null)
  const reducedMotion = useSyncExternalStore(subscribeToMotionPreference, prefersReducedMotion, () => true)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const video = ref.current
    if (!video || failed) return
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !reducedMotion) {
        void video.play().catch(() => undefined)
      } else video.pause()
    }, { threshold: .1 })
    observer.observe(video)
    return () => { observer.disconnect(); video.pause() }
  }, [reducedMotion, failed])

  return <video ref={ref} className="about-background-video" src={src} autoPlay={!reducedMotion} muted loop playsInline preload="auto" aria-hidden="true" onError={() => setFailed(true)} />
}
