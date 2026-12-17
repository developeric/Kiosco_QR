// Clases de Tailwind para los botones, en un solo lugar.
// Así todos los botones de la app se ven iguales y se cambian desde acá.
const BASE = 'flex items-center justify-center gap-2 rounded-lg p-3 transition active:scale-[0.98] disabled:opacity-40'

export const boton = {
  primario: `${BASE} bg-blue-600 font-bold text-white hover:bg-blue-700`,
  exito: `${BASE} bg-green-700 font-bold text-white hover:bg-green-800`,
  oscuro: `${BASE} bg-slate-800 font-bold text-white hover:bg-slate-900 dark:bg-slate-600 dark:hover:bg-slate-500`,
  peligro: `${BASE} bg-red-600 font-bold text-white hover:bg-red-700`,
  secundario: `${BASE} bg-superficie-alt hover:bg-superficie-hover`,
}
