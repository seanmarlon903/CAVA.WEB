import { BrandMark } from './BrandMark'
import { useEffect, useState } from 'react'
import { Menu, X } from 'lucide-react'
import '../styles/hero-navigation.css'
const links = [['Home', 'home'], ['The Fragrance', 'fragrance'], ['The Collection', 'collection'], ['About', 'about'], ['Contact', 'contact']]
export function Navigation() {
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState('home')
  useEffect(() => {
    const update = () => { setScrolled(window.scrollY > 40); const match = [...links].reverse().find(([, id]) => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) < 160); if (match) setActive(match[1]) }
    update(); window.addEventListener('scroll', update, { passive: true }); return () => window.removeEventListener('scroll', update)
  }, [])
  useEffect(() => { if (!open) return; const close = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }; window.addEventListener('keydown', close); return () => window.removeEventListener('keydown', close) }, [open])
  return <header className={`site-header ${scrolled ? 'is-scrolled' : ''} ${open ? 'menu-open' : ''}`}><a href="#home" className="logo" onClick={() => setOpen(false)}><BrandMark /></a><nav id="main-nav" aria-label="Main navigation" className={open ? 'nav-open' : ''}>{links.map(([label, id]) => <a key={id} href={'#' + id} aria-current={active === id ? 'location' : undefined} onClick={() => setOpen(false)}>{label}</a>)}</nav><button className="menu-toggle" aria-label={open ? 'Close navigation' : 'Open navigation'} aria-controls="main-nav" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button></header>
}

