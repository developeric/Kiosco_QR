// App decide qué pantalla mostrar según la URL y el estado de la sesión:
//   sin sesión  -> /crear-dueno (una sola vez, si no existe el dueño) o /login
//   con sesión  -> /            el dueño va al panel y el empleado a la caja
//                  /caja        la caja:
//                                  sin turno abierto      -> AbrirTurno
//                                  turno abierto de otro  -> TurnoDeOtro (contar caja y cerrarlo)
//                                  turno abierto propio   -> PantallaVenta
//                  /panel/...   resumen, ventas, productos, turnos y fiados del dueño (solo dueño)
//                  /inventario, /administracion (solo dueño), /fiados
import { useEffect, useState } from 'react'
import { LuLoader } from 'react-icons/lu'
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import * as authApi from './api/auth.api'
import { borrarSesion, guardarSesion, leerSesion } from './api/sesion'
import * as turnosApi from './api/turnos.api'
import EstadoConexion from './components/EstadoConexion'
import BarraLateral from './components/BarraLateral'
import NavegacionInferior from './components/NavegacionInferior'
import { alTerminarSincronizacion } from './offline/sincronizar'
import PantallaAdministracion from './features/administracion/PantallaAdministracion'
import CrearDueno from './features/auth/CrearDueno'
import Login from './features/auth/Login'
import PantallaFiados from './features/fiados/PantallaFiados'
import PantallaInventario from './features/inventario/PantallaInventario'
import LayoutPanel from './features/panel/LayoutPanel'
import PanelFiados from './features/panel/PanelFiados'
import PanelProductos from './features/panel/PanelProductos'
import PanelResumen from './features/panel/PanelResumen'
import PanelPrecios from './features/panel/PanelPrecios'
import PanelTurnos from './features/panel/PanelTurnos'
import PanelVentas from './features/panel/PanelVentas'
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
  const { pathname } = useLocation()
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

  // Cuando termina de subirse lo hecho sin conexión, se actualiza el turno SIN mostrar "Cargando":
  // así no se pierde el carrito de quien está atendiendo en ese momento.
  useEffect(() => {
    if (!usuario) return
    return alTerminarSincronizacion(() => {
      turnosApi.actual().then(setTurno).catch(() => {})
    })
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
  const irAlPanel = esDueno ? () => navigate('/panel') : undefined
  const miTurnoAbierto = turno?.usuarioId === usuario.id
  // El dueño sin turno propio puede volver a la pantalla de ingreso (con turno propio abierto, sale cerrándolo)
  const volver = esDueno && !miTurnoAbierto ? salir : undefined
  const conMenu =
    pathname.startsWith('/panel') || pathname === '/inventario' || pathname === '/fiados' || pathname === '/administracion' || (pathname === '/caja' && miTurnoAbierto)
  // No hay "cerrar sesión" suelto: la sesión termina al cerrar el turno propio (después de ver cuánto había en caja)
  const alCerrarTurno = salir

  // La caja (la pantalla de inicio "/") depende del estado del turno
  const caja = () => {
    if (turno === undefined) return <Cargando />
    if (turno === null) {
      return <AbrirTurno usuario={usuario} onTurnoAbierto={setTurno} onInventario={irAInventario} onPanel={irAlPanel} onVolver={volver} onRecargar={cargarTurno} />
    }
    if (turno.usuarioId !== usuario.id) {
      return <TurnoDeOtro turno={turno} onTurnoCerrado={cargarTurno} onInventario={irAInventario} onPanel={irAlPanel} onVolver={volver} />
    }
    return (
      <PantallaVenta
        usuario={usuario}
        turnoId={turno.id}
        onTurnoCerrado={alCerrarTurno}
        onFiados={() => navigate('/fiados')}
        onInventario={irAInventario}
        onPanel={irAlPanel}
      />
    )
  }

  // ----- Con sesión -----
  // La API igual controla los permisos: acá solo evitamos mostrar pantallas que no corresponden.
  return (
    <>
    <EstadoConexion />
    {/* Menús: abajo en el celular, a la izquierda en la PC. En la caja solo si hay turno propio (si no, se está abriendo o relevando un turno) */}
    {conMenu && (
      <BarraLateral esDueno={esDueno} tieneTurno={miTurnoAbierto} onTurnoCerrado={alCerrarTurno} onVolver={salir} />
    )}
    {conMenu && !pathname.startsWith('/panel') && <NavegacionInferior esDueno={esDueno} tieneTurno={miTurnoAbierto} onTurnoCerrado={alCerrarTurno} />}
    <Routes>
      {/* La pantalla de inicio: el dueño ve el panel; el empleado, la caja */}
      <Route path="/" element={<Navigate to={esDueno ? '/panel' : '/caja'} replace />} />
      <Route path="/caja" element={caja()} />
      {/* Pantallas del dueño: comparten el menú (lateral en la PC, de abajo en el celular) */}
      {esDueno && (
        <Route element={<LayoutPanel onVolver={volver} />}>
          <Route path="/panel" element={<PanelResumen />} />
          <Route path="/panel/ventas" element={<PanelVentas />} />
          <Route path="/panel/productos" element={<PanelProductos />} />
          <Route path="/panel/turnos" element={<PanelTurnos />} />
          <Route path="/panel/precios" element={<PanelPrecios />} />
          <Route path="/panel/fiados" element={<PanelFiados />} />
          <Route
            path="/inventario"
            element={
              <PantallaInventario
                onVolver={() => navigate(miTurnoAbierto ? '/caja' : '/panel')}
                onAdministracion={() => navigate('/administracion')}
                textoVolver={miTurnoAbierto ? 'Volver a la venta' : 'Volver al panel'}
              />
            }
          />
          <Route path="/administracion" element={<PantallaAdministracion onVolver={() => navigate('/inventario')} onEntrarComo={entrarComo} />} />
        </Route>
      )}
      <Route path="/fiados" element={<PantallaFiados onVolver={() => navigate('/caja')} />} />
      {/* /login, /crear-dueno o una URL inexistente: de vuelta al inicio */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </>
  )
}
