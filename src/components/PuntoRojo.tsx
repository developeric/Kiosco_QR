// Puntito rojo en una esquina del icono del menú: hay algo pendiente en esa pantalla.
export default function PuntoRojo({ titulo = 'Hay algo por completar' }: { titulo?: string }) {
  return <span title={titulo} role="img" aria-label={titulo} className="absolute -top-0.5 -right-1 size-2.5 rounded-full bg-red-600 ring-2 ring-superficie" />
}
