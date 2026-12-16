// Cliente HTTP: TODAS las llamadas al servidor pasan por "pedir".
// Si cambia la dirección del servidor o la forma de mandar el token, se cambia acá solo.
import { borrarSesion, leerToken } from './sesion'

// import.meta.env lee variables de entorno en Vite (tienen que empezar con VITE_).
// Por defecto la API está en el mismo dominio (/api): en Vercel, y en desarrollo gracias al proxy de vite.config.ts.
const URL_API = import.meta.env.VITE_API_URL ?? '/api'

interface Opciones {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE'
  body?: unknown
  archivo?: File // para subir un archivo (Excel) tal cual, sin convertirlo a JSON
}

// Error de la API con su código HTTP y los datos extra que mande el servidor
// (por ejemplo { segundos: 30 } cuando un usuario queda bloqueado).
export class ErrorApi extends Error {
  status: number
  datos: Record<string, unknown>

  constructor(mensaje: string, status: number, datos: Record<string, unknown> = {}) {
    super(mensaje) // llama al constructor de Error con el mensaje
    this.status = status
    this.datos = datos
  }
}

const TIPO_EXCEL = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

// Arma los headers con el token (si hay sesión)
function headersConToken(extra: Record<string, string> = {}) {
  const token = leerToken()
  // Si hay token, lo mandamos; "..." con un objeto vacío no agrega nada.
  return { ...extra, ...(token ? { Authorization: `Bearer ${token}` } : {}) }
}

// Función genérica: <T> es el tipo de dato que esperamos recibir.
// "async" = hace algo que tarda (ir al servidor) y devuelve una Promise.
export async function pedir<T>(ruta: string, opciones: Opciones = {}): Promise<T> {
  const token = leerToken()

  // fetch hace la petición HTTP. "await" espera la respuesta antes de seguir.
  const respuesta = await fetch(URL_API + ruta, {
    method: opciones.method ?? 'GET',
    headers: headersConToken({ 'Content-Type': opciones.archivo ? TIPO_EXCEL : 'application/json' }),
    // Un File se puede mandar directo como body: fetch envía sus bytes.
    body: opciones.archivo ?? (opciones.body ? JSON.stringify(opciones.body) : undefined),
  })

  // Si el servidor está caído o no devuelve JSON, usamos un objeto vacío
  const datos = await respuesta.json().catch(() => ({}))

  // respuesta.ok es true si el código es 200-299.
  if (!respuesta.ok) {
    // 401 con token = la sesión se cerró (cambio de PIN o baja): la borramos y volvemos al login.
    if (respuesta.status === 401 && token) {
      borrarSesion()
      window.location.reload()
    }
    // "throw" corta la función y manda el error a quien la llamó (lo atrapa un try/catch).
    throw new ErrorApi(datos.error ?? 'Error de conexión con el servidor', respuesta.status, datos)
  }
  return datos as T
}

// Descarga un archivo del servidor (por ejemplo, el Excel del inventario) y lo guarda en la compu.
export async function descargar(ruta: string, nombreArchivo: string) {
  const respuesta = await fetch(URL_API + ruta, { headers: headersConToken() })
  if (!respuesta.ok) {
    const datos = await respuesta.json().catch(() => ({})) // si no es JSON, un objeto vacío
    throw new Error(datos.error ?? 'No se pudo descargar el archivo')
  }

  // blob() = el archivo en memoria. URL.createObjectURL le da una dirección temporal...
  const url = URL.createObjectURL(await respuesta.blob())
  // ...y "clickeamos" un link invisible a esa dirección para que el navegador lo descargue.
  const link = document.createElement('a')
  link.href = url
  link.download = nombreArchivo
  link.click()
  URL.revokeObjectURL(url) // liberamos la memoria
}
