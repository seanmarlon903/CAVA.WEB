import { ArrowDownRight, ArrowRight } from 'lucide-react'
import type { AnchorHTMLAttributes, ReactNode } from 'react'

type Props = AnchorHTMLAttributes<HTMLAnchorElement> & { children: ReactNode; arrow?: 'right' | 'down'; light?: boolean }
export function ButtonLink({ children, arrow = 'right', light = false, className = '', ...props }: Props) {
  const Icon = arrow === 'down' ? ArrowDownRight : ArrowRight
  return <a className={`text-link ${light ? 'text-link-light' : ''} ${className}`} {...props}><span>{children}</span><Icon size={15} strokeWidth={1.3} aria-hidden="true" /></a>
}
