import { Navigation } from './components/Navigation'
import { Hero } from './components/Hero'
import { Introduction } from './components/Introduction'
import { Collection } from './components/Collection'
import { Story } from './components/Story'
import { Contact } from './components/Contact'
import { Footer } from './components/Footer'
import { MotionConfig } from 'motion/react'
import { AuthProvider } from './components/AuthProvider'
export function App() { return <MotionConfig reducedMotion="user"><AuthProvider><a className="skip-link" href="#main">Skip to content</a><Navigation /><main id="main"><Hero /><Introduction /><Collection /><Story /><Contact /><nav className="site-policy-links page-width" aria-label="Website policies"><a href="/privacy.html">Privacy Policy</a><a href="/terms.html">Website Terms</a></nav></main><Footer /></AuthProvider></MotionConfig> }

