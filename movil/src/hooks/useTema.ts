// Un "custom hook" es una función que empieza con "use" y usa otros hooks adentro.
// Sirve para reutilizar lógica con estado en varios componentes.
// Este maneja el modo claro/oscuro y lo recuerda en el navegador.
import { useEffect, useState } from 'react'

export type Tema = 'claro' | 'oscuro'
const CLAVE = 'kiosco_tema' // la misma que usa el script de index.html

function temaInicial(): Tema {
  const guardado = localStorage.getItem(CLAVE)
  if (guardado === 'claro' || guardado === 'oscuro') return guardado
  // Si nunca eligió, usamos la preferencia del sistema operativo.
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'oscuro' : 'claro'
}

export function useTema() {
  const [tema, setTema] = useState<Tema>(temaInicial)

  useEffect(() => {
    // classList.toggle(clase, condición): agrega la clase si es true, la saca si es false.
    // document.documentElement es la etiqueta <html>.
    document.documentElement.classList.toggle('dark', tema === 'oscuro')
    localStorage.setItem(CLAVE, tema)
  }, [tema])

  const alternar = () => setTema((t) => (t === 'oscuro' ? 'claro' : 'oscuro'))

  return { tema, alternar }
}
