// Ventana de cierre de turno: muestra cuánto debería haber, pide lo contado y muestra el arqueo.
import { useState } from 'react'
import { LuCircleAlert, LuCircleCheck, LuLockKeyhole, LuLogOut, LuRotateCcw, LuSend, LuX } from 'react-icons/lu'
import * as turnosApi from '../../api/turnos.api'
import Fila from '../../components/Fila'
import InputDinero from '../../components/InputDinero'
import Mensaje from '../../components/Mensaje'
import Modal from '../../components/Modal'
import { boton } from '../../components/botones'
import { useConfigKiosco } from '../../hooks/useConfigKiosco'
import { useWhatsapp } from '../../hooks/useWhatsapp'
import { formatearPesos } from '../../utils/dinero'
import { enlaceWhatsapp, textoCierreTurno } from '../../utils/whatsapp'
import type { CierreTurno, ResumenTurno } from '../../types'

interface Props {
  resumen: ResumenTurno | null
  onCancelar: () => void
  onTerminar: () => void // después de ver el resultado
  textoTerminar?: string // texto del botón final ("Listo", "Abrir mi turno"...)
}

// Colores del resultado del arqueo
const COLOR_RESULTADO = {
  justa: 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300',
  falta: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300',
  sobra: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
}

export default function CerrarTurnoModal({ resumen, onCancelar, onTerminar, textoTerminar = 'Listo' }: Props) {
  const [contado, setContado] = useState<number | null>(null)
  const [cierre, setCierre] = useState<CierreTurno | null>(null)
  const [error, setError] = useState('')
  const [revisando, setRevisando] = useState(false) // paso intermedio: la cuenta no da, ¿contar de nuevo o confirmar?
  const { nombre: nombreKiosco } = useConfigKiosco()
  const whatsapp = useWhatsapp()

  // Cuánto falta (negativo) o sobra (positivo) según lo que se ve en pantalla; el servidor hace la cuenta definitiva.
  const diferenciaPrevia = resumen && contado !== null ? contado - resumen.deberiaHaberEfectivo : 0

  const cerrar = async () => {
    try {
      setCierre(await turnosApi.cerrar(contado ?? 0))
    } catch (err) {
      setError((err as Error).message)
      setRevisando(false)
    }
  }

  const continuar = (e: React.FormEvent) => {
    e.preventDefault()
    if (contado === null) {
      setError('Ingresá lo que contaste (si no hay nada, poné 0)')
      return
    }
    if (diferenciaPrevia !== 0) setRevisando(true)
    else cerrar()
  }

  // ----- Paso 2: resultado del arqueo -----
  if (cierre) {
    const estado = cierre.diferencia === 0 ? 'justa' : cierre.diferencia < 0 ? 'falta' : 'sobra'
    return (
      <Modal titulo="Turno cerrado" icono={<LuCircleCheck className="text-green-600" />}>
        <p className="mb-2 text-sm text-texto-suave">Turno de {cierre.de}</p>
        <Fila texto="Empezó el turno con" monto={cierre.efectivoInicial} />
        <Fila texto="Efectivo que debía haber" monto={cierre.esperado} fuerte />
        <Fila texto="Contaste" monto={cierre.contado} fuerte />
        <p className={`mt-2 flex justify-between rounded p-2 font-bold ${COLOR_RESULTADO[estado]}`}>
          <span className="flex items-center gap-2">
            {estado === 'justa' ? <LuCircleCheck /> : <LuCircleAlert />}
            {estado === 'justa' ? 'Caja justa' : estado === 'falta' ? 'Falta' : 'Sobra'}
          </span>
          {/* Math.abs saca el signo: -100 -> 100 */}
          <span>{formatearPesos(Math.abs(cierre.diferencia))}</span>
        </p>
        {cierre.esperadoTransferencia > 0 && (
          <p className="mt-3 rounded-lg bg-superficie-alt p-2 text-sm">
            Además tendrían que haber llegado <strong>{formatearPesos(cierre.esperadoTransferencia)}</strong> por transferencia: miralo en tu cuenta o billetera.
          </p>
        )}
        {/* Abre WhatsApp con el resumen ya escrito (si en Ajustes hay un número cargado) */}
        {whatsapp && resumen && (
          <a
            href={enlaceWhatsapp(whatsapp, textoCierreTurno(nombreKiosco, resumen, cierre))}
            target="_blank"
            rel="noopener noreferrer"
            className={`${boton.exito} mt-4 w-full`}
          >
            <LuSend /> Enviar resumen por WhatsApp
          </a>
        )}
        <button onClick={onTerminar} className={`${boton.primario} mt-3 w-full`}>
          <LuLogOut /> {textoTerminar}
        </button>
      </Modal>
    )
  }

  // ----- Paso intermedio: no coincide, avisar cuánto y dejar elegir -----
  if (revisando && resumen && contado !== null) {
    const falta = diferenciaPrevia < 0
    return (
      <Modal titulo="La caja no coincide" icono={<LuCircleAlert className={falta ? 'text-red-600' : 'text-amber-600'} />}>
        <Fila texto="Efectivo que deberías tener" monto={resumen.deberiaHaberEfectivo} />
        <Fila texto="Contaste" monto={contado} />
        <p className={`mt-2 flex justify-between rounded p-2 text-lg font-bold ${falta ? COLOR_RESULTADO.falta : COLOR_RESULTADO.sobra}`}>
          <span>{falta ? 'Falta' : 'Sobra'}</span>
          <span>{formatearPesos(Math.abs(diferenciaPrevia))}</span>
        </p>
        <p className="mt-3 text-sm text-texto-suave">Volvé a contar el efectivo del cajón. Si el número es correcto, confirmá y el turno se cierra con esa diferencia.</p>
        {error && <Mensaje tipo="error" texto={error} className="mt-2" />}
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button type="button" onClick={() => setRevisando(false)} className={`${boton.secundario} whitespace-nowrap`}>
            <LuRotateCcw /> Contar otra vez
          </button>
          <button type="button" onClick={cerrar} className={boton.oscuro}>
            <LuLockKeyhole /> Confirmar
          </button>
        </div>
      </Modal>
    )
  }

  // ----- Paso 1: contar la caja -----
  return (
    <Modal titulo={resumen ? `Cerrar turno de ${resumen.usuarioNombre}` : 'Cerrar turno'} icono={<LuLockKeyhole />} onCerrar={onCancelar}>
      <form onSubmit={continuar}>
        {resumen && (
          <div className="mb-4 rounded-lg bg-superficie-alt p-3">
            <Fila texto="Empezaste el turno con:" monto={resumen.efectivoInicial} />
            <Fila texto="+ Ventas en efectivo:" monto={resumen.ventasEfectivo} />
            {resumen.cobrosFiadoEfectivo > 0 && <Fila texto="+ Cobros de fiados en efectivo:" monto={resumen.cobrosFiadoEfectivo} />}
            {resumen.devolucionesEfectivo > 0 && <Fila texto="− Devoluciones en efectivo:" monto={-resumen.devolucionesEfectivo} />}
            {resumen.gastos > 0 && <Fila texto="− Gastos:" monto={-resumen.gastos} />}
            {resumen.retiros > 0 && <Fila texto="− Retiros:" monto={-resumen.retiros} />}
            <div className="my-1 border-t border-borde" />
            <Fila texto="Efectivo que deberías tener:" monto={resumen.deberiaHaberEfectivo} fuerte />
            <Fila texto="Transferencias que deberían llegar:" monto={resumen.deberiaHaberTransferencia} />
            {resumen.ventasFiado > 0 && (
              <p className="mt-1 text-xs text-texto-tenue">Lo fiado ({formatearPesos(resumen.ventasFiado)}) no se cuenta: todavía no se cobró.</p>
            )}
          </div>
        )}
        <p className="mb-2 text-sm text-texto-suave">
          Contá solo el efectivo del cajón y escribí el total. Las transferencias se miran aparte, en tu cuenta.
        </p>
        <InputDinero
          valor={contado}
          onChange={(v) => {
            setContado(v)
            setError('')
          }}
          className="text-2xl"
        />
        {error && <Mensaje tipo="error" texto={error} className="mt-2" />}
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button type="button" onClick={onCancelar} className={boton.secundario}>
            <LuX /> Cancelar
          </button>
          <button type="submit" className={boton.oscuro}>
            <LuLockKeyhole /> Cerrar
          </button>
        </div>
      </form>
    </Modal>
  )
}
