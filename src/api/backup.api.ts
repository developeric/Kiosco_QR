import { descargar } from './cliente'

import { pedir } from './cliente'

// Descarga todo lo que hay en la base en un archivo. El servidor anota cuándo se hizo.
export async function descargarBackup() {
  const fecha = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Argentina/Buenos_Aires' })
  await descargar('/backup', `kiosco-backup-${fecha}.json.gz`)
}

// Cuándo se descargó la última copia (desde cualquier dispositivo) o null
// "automaticas": en el kiosco que trabaja sin internet, las carpetas donde el sistema guarda copias solo (si no, null)
export interface UbicacionCopias {
  carpeta: string
  ultima: string | null
  anteultima: string | null
}
export interface InfoBackup {
  fecha: string | null
  automaticas: UbicacionCopias[] | null
}
export const infoBackup = () => pedir<InfoBackup>('/backup/ultimo')

// Kiosco local: guarda una copia ahora mismo en las carpetas de copias
export const copiaAhora = () => pedir<InfoBackup & { ok: boolean }>('/backup/ahora', { method: 'POST' })
export const ultimoBackup = () => infoBackup().then((r) => r.fecha)
