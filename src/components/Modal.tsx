// Ventana que aparece encima de todo (cierre de turno, editar precio...).
// "children" es lo que se escribe ENTRE <Modal> y </Modal>: React lo pasa como prop.
//   - Al abrirse: el fondo se aclara y la ventana sube un poco y crece.
//   - Al cerrarse: como el padre la saca de la pantalla de golpe, se deja una copia que se desvanece (0,16 s).
//   - onCerrar (opcional): se llama al tocar afuera de la ventana o con Escape. Sin esto, la ventana solo se cierra con sus botones
//     (se usa en las que tienen un paso importante que no se puede saltear, como el resultado del cierre de turno).
//   - sacudir: cada vez que sube este número, la ventana se sacude (para avisar de un error).
import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react'

interface Props {
  titulo: string
  icono?: ReactNode // ReactNode = cualquier cosa que React puede dibujar (un ícono, texto, etc.)
  children: ReactNode
  ancho?: 'normal' | 'grande' // "grande" para formularios con muchos campos
  sacudir?: number
  onCerrar?: () => void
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

const sinMovimiento = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// Deja en pantalla una copia de la ventana que se desvanece, para que el cierre no sea un corte seco
function despedir(raiz: HTMLElement) {
  // Lo que se escribió en los campos vive en la propiedad "value", no en el HTML: se pasa al atributo para que la copia lo muestre
  raiz.querySelectorAll('input, textarea').forEach((el) => {
    const campo = el as HTMLInputElement
    if (campo.type === 'checkbox' || campo.type === 'radio') campo.toggleAttribute('checked', campo.checked)
    else campo.setAttribute('value', campo.value)
  })
  const copia = raiz.cloneNode(true) as HTMLElement
  copia.classList.remove('modal-fondo')
  copia.classList.add('modal-sale')
  copia.removeAttribute('role')
  copia.setAttribute('aria-hidden', 'true')
  copia.style.pointerEvents = 'none'
  document.body.appendChild(copia)
  window.setTimeout(() => copia.remove(), 200)
}

export default function Modal({ titulo, icono, children, ancho = 'normal', sacudir = 0, onCerrar }: Props) {
  const raizRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(bloquearFondo, [])

  useLayoutEffect(() => {
    const raiz = raizRef.current
    const desde = performance.now()
    return () => {
      // (en desarrollo React monta y desmonta una vez de prueba: se ignora si pasó muy poco tiempo)
      if (raiz && performance.now() - desde > 150 && !sinMovimiento()) despedir(raiz)
    }
  }, [])

  // Escape cierra (solo la ventana de más arriba tiene el foco, pero si hay dos apiladas cierra la última que se abrió)
  const cerrarRef = useRef(onCerrar)
  cerrarRef.current = onCerrar
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && cerrarRef.current) cerrarRef.current()
    }
    document.addEventListener('keydown', tecla)
    return () => document.removeEventListener('keydown', tecla)
  }, [])

  // Solo cuenta si el toque EMPEZÓ y TERMINÓ afuera: seleccionar texto y soltar el mouse afuera no cierra nada
  const empezoAfuera = useRef(false)

  useEffect(() => {
    const panel = panelRef.current
    if (!sacudir || !panel) return
    panel.classList.remove('modal-sacude')
    void panel.offsetWidth // fuerza a reiniciar la animación si ya estaba corriendo
    panel.classList.add('modal-sacude')
  }, [sacudir])

  return (
    // "fixed inset-0" la pone encima de todo, ocupando toda la pantalla, con fondo semitransparente y borroso.
    <div ref={raizRef} role="dialog" aria-modal="true" aria-label={titulo} onMouseDown={(e) => (empezoAfuera.current = e.target === e.currentTarget)}
      onClick={(e) => {
        if (onCerrar && empezoAfuera.current && e.target === e.currentTarget) onCerrar()
      }}
      className="modal-fondo fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
      {/* max-h + overflow-y-auto: si el contenido es más alto que la pantalla, se puede scrollear */}
      <div
        ref={panelRef}
        className={`modal-panel max-h-[90dvh] w-full overflow-y-auto overscroll-contain rounded-xl bg-superficie p-6 shadow-lg ${ancho === 'grande' ? 'max-w-lg' : 'max-w-sm'}`}
      >
        <h2 className="mb-4 flex items-center gap-2 text-xl font-bold">
          {icono} {titulo}
        </h2>
        {children}
      </div>
    </div>
  )
}
