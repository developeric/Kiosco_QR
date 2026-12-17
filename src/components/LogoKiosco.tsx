// El logo de ESTE kiosco: su foto (redonda) si subió una, o la marca de la app si no.
import { useConfigKiosco } from '../hooks/useConfigKiosco'
import Logo from './Logo'

export default function LogoKiosco({ className = 'size-9' }: { className?: string }) {
  const { logo, nombre } = useConfigKiosco()
  if (!logo) return <Logo className={className} />
  return <img src={logo} alt={`Logo de ${nombre}`} className={`${className} shrink-0 rounded-full object-cover`} />
}
