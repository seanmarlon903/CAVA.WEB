import { Reveal } from './Reveal'
import { assets } from '../data/assets'
import { AssetImage } from './AssetImage'
import { ArrowRight } from 'lucide-react'
export function Introduction() {
  return <section id="fragrance" className="fragrance-section page-width"><Reveal className="editorial-photo"><AssetImage src={assets.fragrance} alt="CAVA Santal eau de parfum bottle with fragrance ingredients" label="CAVA Santal fragrance image" /></Reveal><Reveal className="fragrance-copy"><span className="eyebrow">THE FRAGRANCE / 01</span><h2>A Symphony of Notes</h2><p>A personal expression of scent, composed for the moments that become your own.</p><dl className="notes"><div><dt>Top Notes</dt><dd>Details to be confirmed</dd></div><div><dt>Heart Notes</dt><dd>Details to be confirmed</dd></div><div><dt>Base Notes</dt><dd>Details to be confirmed</dd></div></dl><a className="text-link" href="#collection">Discover More <ArrowRight size={14} /></a></Reveal></section>
}

