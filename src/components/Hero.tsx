import { motion, useReducedMotion } from 'motion/react'
import { assets } from '../data/assets'
import { ArrowRight } from 'lucide-react'
export function Hero() {
  const reduced = useReducedMotion()
  return <section className="hero" id="home"><motion.div className="hero-photo" style={assets.hero ? { backgroundImage: `url("${assets.hero}")` } : undefined} initial={reduced ? false : { scale: 1.06, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 1.7 }} /><div className="hero-shade" />{!assets.hero && <span className="hero-placeholder-label">YOUR CAVA HERO PHOTOGRAPH</span>}<div className="hero-content">{[<p className="eyebrow" key="label">AN INTIMATE EXPRESSION OF SCENT</p>, <h1 className="hero-title" key="title"><span>Wear the</span><span>scents,</span><span>Own the</span><span>Moment</span></h1>, <p className="hero-copy" key="copy">A fragrance for your most intimate moments.<br />Let the world drift away, and discover<br />a scent that feels entirely your own.</p>, <a key="link" className="text-link light" href="#collection">Discover the Collection <ArrowRight size={15} /></a>].map((child, i) => <motion.div key={i} initial={reduced ? false : { y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: .7, delay: .15 + i * .14 }}>{child}</motion.div>)}</div></section>
}

