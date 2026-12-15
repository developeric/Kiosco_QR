// Decide qué se ve: aviso de configuración, login, o la app con sus pantallas.
import { Route, Routes } from 'react-router-dom'
import { LuLoader } from 'react-icons/lu'
import FaltaConfigurar from './features/auth/FaltaConfigurar'
import Login from './features/auth/Login'
import PantallaFiados from './features/fiados/PantallaFiados'
import PantallaProductos from './features/productos/PantallaProductos'
import PantallaResumen from './features/resumen/PantallaResumen'
import PantallaTurnos from './features/turnos/PantallaTurnos'
import PantallaVentas from './features/ventas/PantallaVentas'
import { useSesion } from './hooks/useSesion'
import Layout from './layout/Layout'
import { configurado } from './lib/supabase'

export default function App() {
  const { sesion, cargando, salir } = useSesion()

  if (!configurado) return <FaltaConfigurar />
  if (cargando) {
    return (
      <div className="flex min-h-screen items-center justify-center gap-2 text-texto-tenue">
        <LuLoader className="animate-spin" /> Cargando…
      </div>
    )
  }
  if (!sesion) return <Login />

  return (
    <Routes>
      <Route element={<Layout email={sesion.user.email} onSalir={salir} />}>
        <Route index element={<PantallaResumen />} />
        <Route path="ventas" element={<PantallaVentas />} />
        <Route path="productos" element={<PantallaProductos />} />
        <Route path="turnos" element={<PantallaTurnos />} />
        <Route path="fiados" element={<PantallaFiados />} />
        <Route path="*" element={<PantallaResumen />} />
      </Route>
    </Routes>
  )
}
