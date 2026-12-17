// Abrir la ventana de cierre de turno desde cualquier lado (barra del celular, menú lateral de la PC).
import { useState } from 'react'
import * as turnosApi from '../../api/turnos.api'
import type { ResumenTurno } from '../../types'
import CerrarTurnoModal from './CerrarTurnoModal'

export function useCierreTurno(onTurnoCerrado: () => void) {
  const [abierto, setAbierto] = useState(false)
  const [resumen, setResumen] = useState<ResumenTurno | null>(null)

  const abrir = async () => {
    setAbierto(true)
    setResumen(await turnosApi.resumen().catch(() => null))
  }

  const ventana = abierto ? (
    <CerrarTurnoModal
      resumen={resumen}
      onCancelar={() => setAbierto(false)}
      onTerminar={() => {
        setAbierto(false)
        onTurnoCerrado()
      }}
    />
  ) : null

  return { abrir, ventana }
}
