// Ventana que aparece encima de todo (cierre de turno, editar precio...).
// "children" es lo que se escribe ENTRE <Modal> y </Modal>: React lo pasa como prop.
import type { ReactNode } from 'react'

interface Props {
  titulo: string
  icono?: ReactNode // ReactNode = cualquier cosa que React puede dibujar (un ícono, texto, etc.)
  children: ReactNode
  ancho?: 'normal' | 'grande' // "grande" para formularios con muchos campos
}

export default function Modal({ titulo, icono, children, ancho = 'normal' }: Props) {
  return (
    // "fixed inset-0" la pone encima de todo, ocupando toda la pantalla, con fondo semitransparente.
    <div role="dialog" aria-modal="true" aria-label={titulo} className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      {/* max-h + overflow-y-auto: si el contenido es más alto que la pantalla, se puede scrollear */}
      <div
        className={`max-h-[90dvh] w-full overflow-y-auto rounded-xl bg-superficie p-6 shadow-lg ${ancho === 'grande' ? 'max-w-lg' : 'max-w-sm'}`}
      >
        <h2 className="mb-4 flex items-center gap-2 text-xl font-bold">
          {icono} {titulo}
        </h2>
        {children}
      </div>
    </div>
  )
}
