// Fechas en hora de Argentina. Los "días" se manejan como texto "AAAA-MM-DD", igual que en la base.
const ZONA = 'America/Argentina/Buenos_Aires'

// Hoy en Argentina (aunque el celular tenga otra zona horaria). "en-CA" da el formato AAAA-MM-DD.
export const hoy = () => new Date().toLocaleDateString('en-CA', { timeZone: ZONA })

// Suma (o resta) días a un "AAAA-MM-DD". Se hace en UTC para evitar líos con el horario de verano.
export function sumarDias(dia: string, dias: number): string {
  const [a, m, d] = dia.split('-').map(Number)
  return new Date(Date.UTC(a, m - 1, d + dias)).toISOString().slice(0, 10)
}

// El período que se está mirando en el Panel: una semana (lunes a domingo) y, si se quiere, un solo día de esa semana.
export interface Rango {
  lunes: string // el lunes de la semana elegida
  dia: string | null // null = toda la semana
  desde: string
  hasta: string
}

// Lunes de la semana a la que pertenece un día ("AAAA-MM-DD")
export function lunesDe(dia: string): string {
  const [a, m, d] = dia.split('-').map(Number)
  const diaSemana = new Date(Date.UTC(a, m - 1, d)).getUTCDay() // 0 = domingo
  return sumarDias(dia, -((diaSemana + 6) % 7))
}

export const rangoSemana = (lunes: string): Rango => ({ lunes, dia: null, desde: lunes, hasta: sumarDias(lunes, 6) })
export const rangoDia = (lunes: string, dia: string): Rango => ({ lunes, dia, desde: dia, hasta: dia })

// Al entrar: hoy
export function rangoInicial(): Rango {
  const h = hoy()
  return rangoDia(lunesDe(h), h)
}

// "14/12"
export const diaMes = (dia: string) => dia.slice(8, 10) + '/' + dia.slice(5, 7)

// Cómo se dice el período en una frase: "de hoy", "de ayer", "del lun 15/12", "de la semana del 14/12 al 20/12"
export function frasePeriodo(r: Rango): string {
  if (r.dia === null) return `de la semana del ${diaMes(r.desde)} al ${diaMes(r.hasta)}`
  const h = hoy()
  if (r.dia === h) return 'de hoy'
  if (r.dia === sumarDias(h, -1)) return 'de ayer'
  return `del ${diaDeTexto(r.dia)}`
}

export const hora = (iso: string) =>
  new Date(iso).toLocaleTimeString('es-AR', { timeZone: ZONA, hour: '2-digit', minute: '2-digit', hour12: false })

// "mar 15/12"
export const diaCorto = (iso: string) =>
  new Date(iso).toLocaleDateString('es-AR', { timeZone: ZONA, weekday: 'short', day: '2-digit', month: '2-digit' })

// De un "AAAA-MM-DD" a "mar 15/12" (sin pasar por zonas horarias)
export function diaDeTexto(dia: string): string {
  const [a, m, d] = dia.split('-').map(Number)
  return new Date(Date.UTC(a, m - 1, d, 12)).toLocaleDateString('es-AR', {
    timeZone: 'UTC',
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
  })
}

// "hace 5 min", "hace 2 h", "hace 3 días"
export function hace(iso: string): string {
  const min = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60_000))
  if (min < 1) return 'hace instantes'
  if (min < 60) return `hace ${min} min`
  if (min < 60 * 24) return `hace ${Math.round(min / 60)} h`
  return `hace ${Math.round(min / 1440)} días`
}

export const minutosDesde = (iso: string) => (Date.now() - new Date(iso).getTime()) / 60_000
