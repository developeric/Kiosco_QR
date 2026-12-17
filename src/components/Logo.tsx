// Marca de la app: un local con toldo a rayas. Mismo dibujo que el ícono instalado (public/favicon.svg).
interface Props {
  className?: string
}

export default function Logo({ className = 'size-9' }: Props) {
  return (
    <svg viewBox="0 0 128 128" className={className} aria-hidden="true">
      <rect width="128" height="128" rx="28" fill="#1d4ed8" />
      <rect x="25" y="58" width="78" height="46" rx="4" fill="#172554" />
      <rect x="36" y="70" width="32" height="22" rx="3" fill="#dbeafe" />
      <rect x="36" y="86" width="32" height="6" fill="#fbbf24" />
      <rect x="76" y="70" width="17" height="34" rx="3" fill="#dbeafe" />
      <path d="M18 30 H36.6 V52 a9.3 9.3 0 0 1 -18.6 0 Z" fill="#fff" />
      <path d="M36.6 30 H55.2 V52 a9.3 9.3 0 0 1 -18.6 0 Z" fill="#fbbf24" />
      <path d="M55.2 30 H73.8 V52 a9.3 9.3 0 0 1 -18.6 0 Z" fill="#fff" />
      <path d="M73.8 30 H92.4 V52 a9.3 9.3 0 0 1 -18.6 0 Z" fill="#fbbf24" />
      <path d="M92.4 30 H111 V52 a9.3 9.3 0 0 1 -18.6 0 Z" fill="#fff" />
      <rect x="14" y="24" width="100" height="9" rx="4.5" fill="#fff" />
    </svg>
  )
}
