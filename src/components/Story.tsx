import { Reveal } from './Reveal'
import { BackgroundVideo } from './BackgroundVideo'
import '../styles/about.css'
export function Story() { return <section className="about-section" id="about"><BackgroundVideo src="/videos/cava-about.mp4" /><div className="about-inner page-width"><Reveal className="about-copy"><span className="eyebrow">OUR STORY</span><h2>Crafted with<br />Intention</h2><p>CAVA is an invitation to make fragrance a personal part of the everyday. Every fragrance is an opportunity to explore your own expression of scent, beauty, and individuality.</p><p>From the first impression to the quiet memory it leaves behind, discover a scent that feels like an extension of yourself.</p></Reveal></div></section> }


