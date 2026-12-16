// Fechas en hora de Argentina. Los "días" se manejan como texto "AAAA-MM-DD", igual que en la base.
const ZONA = 'America/Argentina/Buenos_Aires'

// Hoy en Argentina (aunque el celular tenga otra zona horaria). "en-CA" da el formato AAAA-MM-DD.
export const hoy = () => new Date().toLocaleDateString('en-CA', { timeZone: ZONA })

// Suma (o resta) días a un "AAAA-MM-DD". Se hace en UTC para evitar líos con el horario de verano.
export function sumarDias(dia: string, dias: number): string {
  const [a, m, d] = dia.split('-').map(Number)
  return new Date(Date.UTC(a, m - 1, d + dias)).toISOString().slice(0, 10)
}

export type Periodo = 'hoy' | 'ayer' | 'semana' | 'mes'

export interface Rango {
  periodo: Periodo
  desde: string
  hasta: string
}

export function rangoDe(periodo: Periodo): Rango {
  const h = hoy()
  switch (periodo) {
    case 'hoy':
      return { periodo, desde: h, hasta: h }
    case 'ayer': {
      const ayer = sumarDias(h, -1)
      return { periodo, desde: ayer, hasta: ayer }
    }
    case 'semana':
      return { periodo, desde: sumarDias(h, -6), hasta: h } // hoy y los 6 días anteriores
    case 'mes':
      return { periodo, desde: h.slice(0, 8) + '01', hasta: h } // desde el día 1 de este mes
  }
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
