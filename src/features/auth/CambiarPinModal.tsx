// Cambiar el PIN propio (pide el actual). Lo usan el dueño (en Administración) y los empleados (en Ajustes).
import { useState } from 'react'
import { LuKeyRound, LuSave, LuX } from 'react-icons/lu'
import * as authApi from '../../api/auth.api'
import { guardarToken } from '../../api/sesion'
import InputPin from '../../components/InputPin'
import Mensaje from '../../components/Mensaje'
import Modal from '../../components/Modal'
import { boton } from '../../components/botones'

const CAMPO = 'w-full rounded-lg border-2 border-blue-400 bg-superficie p-3 text-center tracking-widest outline-none focus:border-blue-600'

// Formulario reutilizable (también se usa dentro de Administración, sin ventana)
export function FormCambiarPin({ onListo, onCancelar }: { onListo: () => void; onCancelar?: () => void }) {
  const [actual, setActual] = useState('')
  const [nuevo, setNuevo] = useState('')
  const [nuevo2, setNuevo2] = useState('')
  const [error, setError] = useState('')
  const [ok, setOk] = useState(false)

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setOk(false)
    if (nuevo.length < 4) return setError('El PIN nuevo tiene que tener de 4 a 6 números')
    if (nuevo !== nuevo2) return setError('Los dos PIN nuevos no coinciden')
    try {
      const { token } = await authApi.cambiarMiPin(actual, nuevo)
      guardarToken(token) // el token viejo dejó de valer: guardamos el nuevo
      setActual('')
      setNuevo('')
      setNuevo2('')
      setOk(true)
      onListo()
    } catch (err) {
      setError((err as Error).message)
    }
  }

  return (
    <form onSubmit={guardar} className="grid gap-3">
      <div>
        <label htmlFor="pin-actual" className="mb-1 block text-sm text-texto-suave">
          PIN actual
        </label>
        <InputPin id="pin-actual" valor={actual} onChange={setActual} className={CAMPO} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="pin-nuevo" className="mb-1 block text-sm text-texto-suave">
            PIN nuevo
          </label>
          <InputPin id="pin-nuevo" valor={nuevo} onChange={setNuevo} className={CAMPO} />
        </div>
        <div>
          <label htmlFor="pin-nuevo2" className="mb-1 block text-sm text-texto-suave">
            Repetí el nuevo
          </label>
          <InputPin id="pin-nuevo2" valor={nuevo2} onChange={setNuevo2} className={CAMPO} />
        </div>
      </div>
      <p className="text-xs text-texto-tenue">Al cambiarlo, se cierran tus sesiones abiertas en otras computadoras.</p>
      {error && <Mensaje tipo="error" texto={error} />}
      {ok && <Mensaje tipo="ok" texto="PIN cambiado" />}
      <div className={`grid gap-2 ${onCancelar ? 'grid-cols-2' : ''}`}>
        {onCancelar && (
          <button type="button" onClick={onCancelar} className={boton.secundario}>
            <LuX /> Cerrar
          </button>
        )}
        <button type="submit" disabled={!actual || !nuevo || !nuevo2} className={boton.primario}>
          <LuSave /> Cambiar PIN
        </button>
      </div>
    </form>
  )
}

export default function CambiarPinModal({ onCerrar }: { onCerrar: () => void }) {
  return (
    <Modal titulo="Cambiar mi PIN" icono={<LuKeyRound className="text-blue-600" />} onCerrar={onCerrar}>
      <FormCambiarPin onListo={() => {}} onCancelar={onCerrar} />
    </Modal>
  )
}
