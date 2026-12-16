// Las pantallas de gestión a las que el dueño salta desde el panel (se usan en el menú lateral y en el encabezado del celular).
import { LuBoxes, LuSettings, LuShoppingCart } from 'react-icons/lu'

export const ACCESOS = [
  { a: '/caja', texto: 'Vender', icono: <LuShoppingCart /> },
  { a: '/inventario', texto: 'Inventario', icono: <LuBoxes /> },
  { a: '/administracion', texto: 'Administración', icono: <LuSettings /> },
]
