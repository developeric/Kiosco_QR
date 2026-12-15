// App decide qué pantalla mostrar según la URL y el estado de la sesión:
//   sin sesión  -> /crear-dueno (una sola vez, si no existe el dueño) o /login
//   con sesión  -> /            la caja:
//                                  sin turno abierto      -> AbrirTurno
//                                  turno abierto de otro  -> TurnoDeOtro (contar caja y cerrarlo)
//                                  turno abierto propio   -> PantallaVenta
//                  /inventario, /administracion (solo dueño), /fiados
import { useEffect, useState } from 'react'
import { LuLoader } from 'react-icons/lu'
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import * as authApi from './api/auth.api'
import { borrarSesion, guardarSesion, leerSesion } from './api/sesion'
import * as turnosApi from './api/turnos.api'
import PantallaAdministracion from './features/administracion/PantallaAdministracion'
import CrearDueno from './features/auth/CrearDueno'
import Login from './features/auth/Login'
import PantallaFiados from './features/fiados/PantallaFiados'
import PantallaInventario from './features/inventario/PantallaInventario'
import AbrirTurno from './features/turnos/AbrirTurno'
import TurnoDeOtro from './features/turnos/TurnoDeOtro'
import PantallaVenta from './features/ventas/PantallaVenta'
import type { Turno, Usuario } from './types'

function Cargando() {
  return (
    <div className="flex min-h-screen items-center justify-center gap-2 text-texto-tenue">
      {/* animate-spin (Tailwind) hace girar el ícono */}
      <LuLoader className="animate-spin" /> Cargando…
    </div>
  )
}

export default function App() {
  const navigate = useNavigate() // sirve para cambiar de URL desde el código
  // La sesión queda guardada en el navegador: no se cierra sola (solo con "Salir").
  const [usuario, setUsuario] = useState<Usuario | null>(() => leerSesion())
  const [necesitaDueno, setNecesitaDueno] = useState<boolean | undefined>(undefined)
  // undefined = todavía no sabemos (cargando) | null = no hay turno abierto
  const [turno, setTurno] = useState<Turno | null | undefined>(undefined)

  // Sin sesión: preguntamos si ya existe el dueño (si no, hay que crearlo)
  useEffect(() => {
    if (usuario) return
    authApi
      .estado()
      .then((e) => setNecesitaDueno(e.necesitaDueno))
      .catch(() => setNecesitaDueno(false)) // si la API no responde, el Login muestra el error
  }, [usuario])

  const cargarTurno = () => {
    setTurno(undefined)
    turnosApi
      .actual()
      .then(setTurno)
      .catch(() => setTurno(null))
  }

  // [usuario] al final: se vuelve a ejecutar cada vez que cambia quién está logueado.
  useEffect(() => {
    if (usuario) cargarTurno()
  }, [usuario])

  const salir = () => {
    borrarSesion()
    setUsuario(null)
    setTurno(undefined)
  }

  // El dueño entró como un empleado: se reemplaza la sesión y se vuelve a la caja
  const entrarComo = (token: string, empleado: Usuario) => {
    guardarSesion(token, empleado)
    setUsuario(empleado)
    navigate('/')
  }

  // ----- Sin sesión -----
  if (!usuario) {
    if (necesitaDueno === undefined) return <Cargando />
    return (
      <Routes>
        <Route
          path="/crear-dueno"
          element={necesitaDueno ? <CrearDueno onCreado={(dueno) => { setNecesitaDueno(false); setUsuario(dueno); navigate('/') }} /> : <Navigate to="/login" replace />}
        />
        <Route
          path="/login"
          element={necesitaDueno ? <Navigate to="/crear-dueno" replace /> : <Login onLogin={(u) => { setUsuario(u); navigate('/') }} />}
        />
        {/* Cualquier otra URL sin sesión lleva a donde corresponda */}
        <Route path="*" element={<Navigate to={necesitaDueno ? '/crear-dueno' : '/login'} replace />} />
      </Routes>
    )
  }

  const esDueno = usuario.rol === 'dueno'
  // Solo se pasa la función si es dueño: para el empleado queda "undefined" y el botón no aparece.
  const irAInventario = esDueno ? () => navigate('/inventario') : undefined

  // La caja (la pantalla de inicio "/") depende del estado del turno
  const caja = () => {
    if (turno === undefined) return <Cargando />
    if (turno === null) {
      return <AbrirTurno usuario={usuario} onTurnoAbierto={setTurno} onSalir={salir} onInventario={irAInventario} onRecargar={cargarTurno} />
    }
    if (turno.usuarioId !== usuario.id) {
      return <TurnoDeOtro turno={turno} onTurnoCerrado={cargarTurno} onSalir={salir} onInventario={irAInventario} />
    }
    return (
      <PantallaVenta
        usuario={usuario}
        turnoId={turno.id}
        onTurnoCerrado={cargarTurno}
        onFiados={() => navigate('/fiados')}
        onInventario={irAInventario}
      />
    )
  }

  // ----- Con sesión -----
  // La API igual controla los permisos: acá solo evitamos mostrar pantallas que no corresponden.
  return (
    <Routes>
      <Route path="/" element={caja()} />
      <Route
        path="/inventario"
        element={
          esDueno ? (
            <PantallaInventario
              onVolver={() => navigate('/')}
              onAdministracion={() => navigate('/administracion')}
              textoVolver={turno?.usuarioId === usuario.id ? 'Volver a la venta' : 'Volver'}
            />
          ) : (
            <Navigate to="/" replace />
          )
        }
      />
      <Route
        path="/administracion"
        element={esDueno ? <PantallaAdministracion onVolver={() => navigate('/inventario')} onEntrarComo={entrarComo} /> : <Navigate to="/" replace />}
      />
      <Route path="/fiados" element={<PantallaFiados onVolver={() => navigate('/')} />} />
      {/* /login, /crear-dueno o una URL inexistente: de vuelta al inicio */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
