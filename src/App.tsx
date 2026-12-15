// App decide qué pantalla mostrar según el estado:
// sin sesión -> Login | inventario (solo dueño) -> PantallaInventario
// sin turno -> AbrirTurno | con turno -> PantallaVenta
import { useEffect, useState } from 'react'
import { LuLoader } from 'react-icons/lu'
import { borrarSesion, leerSesion } from './api/sesion'
import * as turnosApi from './api/turnos.api'
import Login from './features/auth/Login'
import PantallaInventario from './features/inventario/PantallaInventario'
import AbrirTurno from './features/turnos/AbrirTurno'
import PantallaVenta from './features/ventas/PantallaVenta'
import type { Turno, Usuario } from './types'

export default function App() {
  // useState puede recibir una función: se ejecuta una sola vez para el valor inicial.
  // Así, si recargás la página, la sesión guardada se recupera.
  const [usuario, setUsuario] = useState<Usuario | null>(() => leerSesion())
  // undefined = todavía no sabemos (cargando) | null = no tiene turno abierto
  const [turno, setTurno] = useState<Turno | null | undefined>(undefined)
  const [enInventario, setEnInventario] = useState(false)

  // [usuario] al final: este efecto se vuelve a ejecutar cada vez que cambia "usuario".
  useEffect(() => {
    if (!usuario) return
    setTurno(undefined)
    turnosApi
      .actual()
      .then(setTurno)
      .catch(() => setTurno(null))
  }, [usuario])

  const salir = () => {
    borrarSesion()
    setUsuario(null)
    setTurno(undefined)
    setEnInventario(false)
  }

  const esDueno = usuario?.rol === 'dueno'
  // Solo se pasa la función si es dueño: para el empleado queda "undefined" y el botón no aparece.
  const irAInventario = esDueno ? () => setEnInventario(true) : undefined

  if (!usuario) return <Login onLogin={setUsuario} />

  // Doble control: el botón solo lo ve el dueño, y la API igual rechaza a los empleados.
  if (enInventario && esDueno) {
    return <PantallaInventario onVolver={() => setEnInventario(false)} textoVolver={turno ? 'Volver a la venta' : 'Volver'} />
  }

  if (turno === undefined) {
    return (
      <div className="flex min-h-screen items-center justify-center gap-2 text-texto-tenue">
        {/* animate-spin (Tailwind) hace girar el ícono */}
        <LuLoader className="animate-spin" /> Cargando…
      </div>
    )
  }

  if (turno === null) {
    return <AbrirTurno usuario={usuario} onTurnoAbierto={setTurno} onSalir={salir} onInventario={irAInventario} />
  }

  return <PantallaVenta usuario={usuario} onSalir={salir} onInventario={irAInventario} />
}
