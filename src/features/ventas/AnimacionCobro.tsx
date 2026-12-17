// Animación corta (1 segundo) que se ve al cobrar. No tapa ni frena nada: se puede seguir escaneando mientras pasa.
//   Efectivo:      billetes verdes que caen y un tilde al final.
//   Transferencia: un celular azul con ondas que salen y un tilde verde en la esquina.
//   Mixto:         billetes de un lado y celular con ondas del otro, y un tilde al final.
//   Fiado:         un lápiz que escribe renglones en una libreta (se anota la deuda; todavía no entró plata).
// Si el aparato tiene activado "reducir movimiento", no se muestra.
import { useEffect, useMemo, useRef } from 'react'
import { LuCheck, LuPencil, LuSmartphone } from 'react-icons/lu'
import type { MedioPago } from '../../types'

export type TipoCobro = Extract<MedioPago, 'efectivo' | 'transferencia' | 'mixto' | 'fiado'>

const DURACION_MS = 1100

function Billetes({ desde, hasta }: { desde: number; hasta: number }) {
  // Posiciones al azar, pero fijas mientras dura la animación
  const billetes = useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) => ({
        izq: desde + ((hasta - desde) * (i + Math.random() * 0.8)) / 12,
        retraso: Math.random() * 0.25,
        giro: (Math.random() - 0.5) * 80,
      })),
    [desde, hasta],
  )
  return (
    <>
      {billetes.map((b, i) => (
        <span
          key={i}
          className="billete-cobro"
          style={{ left: `${b.izq}%`, animationDelay: `${b.retraso}s`, ['--giro' as string]: `${b.giro}deg` }}
        >
          <span />
        </span>
      ))}
    </>
  )
}

function Celular({ izq, conTilde = false }: { izq: number; conTilde?: boolean }) {
  return (
    <span className="celular-cobro" style={{ left: `${izq}%` }}>
      {[0, 0.18, 0.36].map((retraso) => (
        <span key={retraso} className="onda-cobro" style={{ animationDelay: `${retraso}s` }} />
      ))}
      <span className="icono-cobro">
        <LuSmartphone />
      </span>
      {conTilde && (
        <span className="insignia-cobro">
          <LuCheck />
        </span>
      )}
    </span>
  )
}

// Una libreta con renglones que se van escribiendo y un lápiz que los recorre
function Libreta() {
  return (
    <span className="libreta-cobro rounded-xl border border-borde bg-superficie shadow-2xl">
      {[0, 1, 2, 3].map((i) => (
        <span key={i} className={`renglon-libreta bg-slate-500 dark:bg-slate-300 ${i === 3 ? 'w-[55%]' : i === 2 ? 'w-[72%]' : 'w-[78%]'}`} style={{ top: `${28 + i * 18}%`, animationDelay: `${i * 0.208}s` }} />
      ))}
      <span className="lapiz-cobro text-amber-500">
        <LuPencil />
      </span>
    </span>
  )
}

export default function AnimacionCobro({ tipo, onFin }: { tipo: TipoCobro; onFin: () => void }) {
  const sinMovimiento = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

  // onFin se guarda aparte: si la pantalla se vuelve a dibujar, el reloj de 1 segundo no se reinicia
  const fin = useRef(onFin)
  fin.current = onFin
  useEffect(() => {
    const t = window.setTimeout(() => fin.current(), sinMovimiento ? 0 : DURACION_MS)
    return () => window.clearTimeout(t)
  }, [sinMovimiento])

  if (sinMovimiento) return null
  return (
    <div aria-hidden="true" className="animacion-cobro">
      {tipo === 'efectivo' && (
        <>
          <Billetes desde={0} hasta={96} />
          <span className="tilde-cobro">
            <LuCheck />
          </span>
        </>
      )}
      {tipo === 'fiado' && <Libreta />}
      {tipo === 'transferencia' && <Celular izq={50} conTilde />}
      {tipo === 'mixto' && (
        <>
          <Billetes desde={0} hasta={48} />
          <Celular izq={74} />
          <span className="tilde-cobro">
            <LuCheck />
          </span>
        </>
      )}
    </div>
  )
}
