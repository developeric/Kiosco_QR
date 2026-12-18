import { descargar } from './cliente'

import { pedir } from './cliente'

// Descarga todo lo que hay en la base en un archivo. El servidor anota cuándo se hizo.
export async function descargarBackup() {
  const fecha = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Argentina/Buenos_Aires' })
  await descargar('/backup', `kiosco-backup-${fecha}.json.gz`)
}

// Cuándo se descargó la última copia (desde cualquier dispositivo) o null
// "automaticas": en el kiosco que trabaja sin internet, las carpetas donde el sistema guarda copias solo (si no, null)
export const infoBackup = () => pedir<{ fecha: string | null; automaticas: string[] | null }>('/backup/ultimo')
export const ultimoBackup = () => infoBackup().then((r) => r.fecha)
