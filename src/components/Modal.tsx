// Ventana que aparece encima de todo (cierre de turno, editar precio...).
// "children" es lo que se escribe ENTRE <Modal> y </Modal>: React lo pasa como prop.
import { useEffect, type ReactNode } from 'react'

interface Props {
  titulo: string
  icono?: ReactNode // ReactNode = cualquier cosa que React puede dibujar (un ícono, texto, etc.)
  children: ReactNode
  ancho?: 'normal' | 'grande' // "grande" para formularios con muchos campos
}

// Mientras hay alguna ventana abierta, la pantalla de atrás no se puede mover. Se cuenta cuántas hay
// por si se abre una encima de otra: el scroll vuelve recién cuando se cierra la última.
let abiertas = 0
let estiloAnterior = { overflow: '', paddingRight: '' }

function bloquearFondo() {
  if (abiertas++ === 0) {
    const { body, documentElement } = document
    estiloAnterior = { overflow: body.style.overflow, paddingRight: body.style.paddingRight }
    // Al esconder la barra de scroll (PC) la página se ensancharía y "saltaría": se compensa con el mismo ancho
    const barra = window.innerWidth - documentElement.clientWidth
    if (barra > 0) body.style.paddingRight = `${barra}px`
    body.style.overflow = 'hidden'
  }
  return () => {
    if (--abiertas === 0) {
      document.body.style.overflow = estiloAnterior.overflow
      document.body.style.paddingRight = estiloAnterior.paddingRight
    }
  }
}

export default function Modal({ titulo, icono, children, ancho = 'normal' }: Props) {
  useEffect(bloquearFondo, [])

  return (
    // "fixed inset-0" la pone encima de todo, ocupando toda la pantalla, con fondo semitransparente.
    <div role="dialog" aria-modal="true" aria-label={titulo} className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
      {/* max-h + overflow-y-auto: si el contenido es más alto que la pantalla, se puede scrollear */}
      <div
        className={`max-h-[90dvh] w-full overflow-y-auto overscroll-contain rounded-xl bg-superficie p-6 shadow-lg ${ancho === 'grande' ? 'max-w-lg' : 'max-w-sm'}`}
      >
        <h2 className="mb-4 flex items-center gap-2 text-xl font-bold">
          {icono} {titulo}
        </h2>
        {children}
      </div>
    </div>
  )
}
