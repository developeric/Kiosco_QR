import type { ReactNode } from 'react'

export default function Tarjeta({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl bg-superficie p-4 shadow-sm ring-1 ring-borde/60 ${className}`}>{children}</div>
}
