import { BrandMark } from './BrandMark'
import { ArrowUpRight, Facebook, Instagram, Mail, MapPin, Phone } from 'lucide-react'
import { brand } from '../data/brand'
import '../styles/footer.css'

const socials = [
  { label: 'Facebook', href: brand.facebook, Icon: Facebook },
  { label: 'Instagram', href: brand.instagram, Icon: Instagram },
  { label: 'Email', href: brand.email ? 'mailto:' + brand.email : '', Icon: Mail },
  { label: 'Phone', href: brand.phoneHref, Icon: Phone },
]

export function Footer() {
  return <footer className="site-footer">
    <div className="footer-main page-width">
      <div className="footer-brand">
        <a href="#home" className="logo" aria-label="CAVA Eau de Parfum, back to home"><BrandMark /></a>
        <p>An intimate expression of scent.<br />Wear the scents, Own the Moment</p>
        <div className="footer-socials" aria-label="Social and contact links">
          {socials.map(({ label, href, Icon }) => href
            ? <a key={label} href={href} aria-label={label === 'Email' ? 'Email CAVA at ' + brand.email : label === 'Phone' ? 'Call CAVA at ' + brand.phone : label} title={label === 'Email' ? brand.email : label === 'Phone' ? brand.phone : label} target={label === 'Email' || label === 'Phone' ? undefined : '_blank'} rel={label === 'Email' || label === 'Phone' ? undefined : 'noreferrer'}><Icon size={16} strokeWidth={1.4} /></a>
            : <span key={label} className="social-pending" role="img" aria-label={label + ' contact coming soon'} title={label + ' contact coming soon'}><Icon size={16} strokeWidth={1.4} /></span>)}
        </div>
      </div>
      <nav className="footer-column" aria-label="Footer collection">
        <h3>COLLECTION</h3>
        <a href="#catalog">All scents</a>
        <a href="#catalog?category=For%20His">For His</a>
        <a href="#catalog?category=For%20Her">For Her</a>
      </nav>
      <nav className="footer-column" aria-label="Footer about">
        <h3>ABOUT</h3>
        <a href="#about">Our story</a>
        <a href="#fragrance">The fragrance</a>
      </nav>
      <nav className="footer-column" aria-label="Footer customer care">
        <h3>CUSTOMER CARE</h3>
        <a href="#contact">Product inquiries</a>
        <a href="#collection">Explore the collection</a>
      </nav>
      <div className="footer-contact">
        <h3>GET IN TOUCH</h3>
        <p>For fragrance inquiries or simply to say hello, we would love to hear from you.</p>
        <a href="#contact" className="footer-contact-link">Contact CAVA <ArrowUpRight size={13} /></a>
        {(brand.phone || brand.email || brand.address) && <ul className="footer-contact-details">
          {brand.phone && <li><Phone size={12} /><a href={brand.phoneHref}>{brand.phone}</a></li>}
          {brand.email && <li><Mail size={12} /><a href={'mailto:' + brand.email}>{brand.email}</a></li>}
          {brand.address && <li><MapPin size={12} /><span>{brand.address}</span></li>}
        </ul>}
      </div>
    </div>
    <div className="footer-bottom page-width">
      <span>&copy; {new Date().getFullYear()} CAVA Eau de Parfum. All rights reserved.</span>
      <a href="#home">Back to top &uarr;</a>
    </div>
  </footer>
}

