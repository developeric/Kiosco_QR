// El tilde rojo que marca algo que falta hacer (pasos del asistente de primer uso que se omitieron).
import { LuCheck } from 'react-icons/lu'

export default function TildeRojo({ titulo = 'Falta completarlo' }: { titulo?: string }) {
  return (
    <span title={titulo} role="img" aria-label={titulo} className="inline-grid size-5 shrink-0 place-items-center rounded-full bg-red-600 text-white">
      <LuCheck className="size-3.5" strokeWidth={3} />
    </span>
  )
}
