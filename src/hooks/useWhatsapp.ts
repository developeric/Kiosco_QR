// El número de WhatsApp al que se manda el resumen (se configura en Ajustes). Se pide una vez y se recuerda mientras la app está abierta.
import { useEffect, useState } from 'react'
import * as configApi from '../api/config.api'

let guardado: string | null | undefined // undefined = todavía no se pidió

export function recordarWhatsapp(numero: string | null) {
  guardado = numero
}

export function useWhatsapp() {
  const [numero, setNumero] = useState<string | null | undefined>(guardado)
  useEffect(() => {
    if (guardado !== undefined) return
    configApi.obtenerWhatsapp().then((r) => {
      guardado = r.whatsapp
      setNumero(r.whatsapp)
    }).catch(() => setNumero(null))
  }, [])
  return numero // undefined = cargando | null = no hay número configurado
}
