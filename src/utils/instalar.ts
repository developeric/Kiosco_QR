// Instalar la app en el celular ("Agregar a la pantalla de inicio").
//
// Chrome/Edge en Android avisan con el evento "beforeinstallprompt" que la app se puede instalar, y dejan
// mostrar el cuadro de instalación cuando nosotros queramos. Ese evento llega MUY temprano (antes de que
// React dibuje el login), por eso se escucha acá, a nivel de módulo, y se guarda para usarlo después.
// El iPhone (Safari) no tiene ese evento: ahí solo se puede explicar a mano cómo instalarla.
import { useEffect, useState } from 'react'

// El evento no está en los tipos de TypeScript, lo describimos nosotros
interface EventoInstalacion extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

let guardado: EventoInstalacion | null = null
const avisar = new Set<() => void>() // componentes que quieren enterarse de cambios

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault() // evita el mini-aviso automático: lo mostramos nosotros con un botón
  guardado = e as EventoInstalacion
  avisar.forEach((f) => f())
})
window.addEventListener('appinstalled', () => {
  guardado = null
  avisar.forEach((f) => f())
})

// ¿Ya se abrió desde el ícono instalado? (sin barra del navegador)
const yaInstalada = () =>
  window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true

// iPhone y iPad (los iPad nuevos se presentan como "Mac" pero tienen pantalla táctil)
const esIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

export type EstadoInstalacion = 'instalada' | 'disponible' | 'ios' | 'no'

export function useInstalacion() {
  const [, redibujar] = useState(0)
  useEffect(() => {
    const f = () => redibujar((n) => n + 1)
    avisar.add(f)
    return () => void avisar.delete(f)
  }, [])

  const estado: EstadoInstalacion = yaInstalada() ? 'instalada' : guardado ? 'disponible' : esIos() ? 'ios' : 'no'

  const instalar = async () => {
    if (!guardado) return
    await guardado.prompt() // abre el cuadro "¿Instalar app?" del navegador
    await guardado.userChoice
    guardado = null // el evento solo se puede usar una vez
    avisar.forEach((f) => f())
  }

  return { estado, instalar }
}
