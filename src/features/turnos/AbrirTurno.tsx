import { useState } from 'react'
import { LuBoxes, LuChartColumn, LuLogOut, LuPlay, LuWallet } from 'react-icons/lu'
import { ErrorApi } from '../../api/cliente'
import * as turnosApi from '../../api/turnos.api'
import BotonTema from '../../components/BotonTema'
import InputDinero from '../../components/InputDinero'
import Mensaje from '../../components/Mensaje'
import { boton } from '../../components/botones'
import type { Turno, Usuario } from '../../types'

interface Props {
  usuario: Usuario
  onTurnoAbierto: (turno: Turno) => void
  onSalir: () => void
  onInventario?: () => void // solo llega si es el dueño
  onPanel?: () => void // solo llega si es el dueño
  onRecargar: () => void // si alguien abrió un turno mientras tanto, se vuelve a consultar
}

export default function AbrirTurno({ usuario, onTurnoAbierto, onSalir, onInventario, onPanel, onRecargar }: Props) {
  const [efectivo, setEfectivo] = useState<number | null>(null)
  const [error, setError] = useState('')

  const abrir = async (e: React.FormEvent) => {
    e.preventDefault()
    // Tiene que escribir algo, aunque sea 0, para confirmar que contó la caja.
    if (efectivo === null) {
      setError('Ingresá el efectivo inicial (si la caja está vacía, poné 0)')
      return
    }
    try {
      onTurnoAbierto(await turnosApi.abrir(efectivo))
    } catch (err) {
      // 409 = ya hay un turno abierto (lo abrió otro desde otra PC): volvemos a consultar
      if (err instanceof ErrorApi && err.status === 409) return onRecargar()
      setError((err as Error).message)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <form onSubmit={abrir} className="relative w-full max-w-sm rounded-xl bg-superficie p-6 shadow">
        <BotonTema className="absolute top-3 right-3" />

        <h1 className="mb-1 flex items-center gap-2 text-2xl font-bold">
          <LuWallet className="text-green-600" /> Abrir turno
        </h1>
        <p className="mb-4 text-texto-suave">{usuario.nombre}, contá el efectivo que hay en la caja antes de empezar.</p>

        {error && <Mensaje tipo="error" texto={error} className="mb-3" />}

        <label className="mb-1 block text-sm text-texto-suave">Efectivo inicial</label>
        <InputDinero
          valor={efectivo}
          onChange={(v) => {
            setEfectivo(v)
            setError('')
          }}
          autoFocus
          className="text-2xl"
        />
        <button type="submit" className={`${boton.exito} mt-4 w-full`}>
          <LuPlay /> Empezar a vender
        </button>
        {onPanel && (
          <button type="button" onClick={onPanel} className={`${boton.secundario} mt-2 w-full`}>
            <LuChartColumn /> Panel del dueño
          </button>
        )}
        {onInventario && (
          <button type="button" onClick={onInventario} className={`${boton.secundario} mt-2 w-full`}>
            <LuBoxes /> Gestionar inventario
          </button>
        )}
        <button
          type="button"
          onClick={onSalir}
          className="mt-3 flex w-full items-center justify-center gap-1 text-sm text-texto-suave hover:underline"
        >
          <LuLogOut /> Salir
        </button>
      </form>
    </div>
  )
}
