// Campo genérico para escribir números con separador de miles (1000000 -> 1 000 000).
// No se usa directo: se usan sus dos "versiones" con la configuración ya puesta:
//   - InputDinero: con "$" y hasta 2 decimales (precios, caja)
//   - InputCantidad: solo enteros (stock)
// Así la lógica (que es la parte difícil) está escrita una sola vez.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { formatearEntrada, normalizarMonto, numeroAEntrada, textoANumero } from '../utils/dinero'

export interface PropsInputNumero {
  valor: number | null // null = vacío
  onChange: (valor: number | null) => void
  placeholder?: string
  className?: string
  id?: string // para conectarlo con un <label htmlFor="...">
}

interface Props extends PropsInputNumero {
  // "extends" = tiene todo lo de PropsInputNumero, más estas propiedades:
  decimales: number // 2 para plata, 0 para cantidades
  digitosEnteros: number // tope de dígitos antes de la coma
  textoMaximo: string // para el aviso: "El máximo es ..."
  prefijo?: string // "$" o nada
}

// Cuenta los caracteres "importantes" (dígitos y separador decimal) antes de una posición.
// Sirve para dejar el cursor en el lugar correcto después de reformatear.
const contarSignificativos = (texto: string, hasta: number) =>
  texto.slice(0, hasta).replace(/[^\d.,]/g, '').length

export default function InputNumero({
  valor,
  onChange,
  placeholder = '0',
  className = '',
  id,
  decimales,
  digitosEnteros,
  textoMaximo,
  prefijo,
}: Props) {
  const opciones = { decimales, digitosEnteros }
  const [texto, setTexto] = useState(() => numeroAEntrada(valor, decimales))
  const [aviso, setAviso] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const cursorPendiente = useRef<number | null>(null)
  const enfocadoAhora = useRef(false)

  // Si el valor cambia desde afuera (por ejemplo, el padre lo vacía), actualizamos el texto.
  useEffect(() => {
    if (textoANumero(normalizarMonto(texto, opciones) ?? '') !== valor) {
      setTexto(numeroAEntrada(valor, decimales))
    }
  }, [valor])

  // useLayoutEffect es como useEffect, pero corre ANTES de que el navegador pinte la pantalla.
  // Así reubicamos el cursor sin que se note un salto.
  useLayoutEffect(() => {
    const input = inputRef.current
    if (input && cursorPendiente.current !== null && document.activeElement === input) {
      input.setSelectionRange(cursorPendiente.current, cursorPendiente.current)
      cursorPendiente.current = null
    }
  })

  const mostrarAviso = (mensaje: string) => {
    setAviso(mensaje)
    setTimeout(() => setAviso(''), 2000)
  }

  const manejarCambio = (e: React.ChangeEvent<HTMLInputElement>) => {
    const escrito = e.target.value
    // selectionStart = posición del cursor dentro del input
    const cursor = e.target.selectionStart ?? escrito.length
    const limpio = normalizarMonto(escrito, opciones)

    if (limpio === null) {
      // Cambio inválido: dejamos el texto anterior y el cursor donde estaba.
      const sinPartes = escrito.replace(/[\s$]/g, '')
      const enteros = sinPartes.split(/[.,]/)[0].replace(/\D/g, '')
      if (/[^\d.,\s$]/.test(escrito)) mostrarAviso('Solo números')
      else if (enteros.replace(/^0+/, '').length > digitosEnteros) mostrarAviso(`El máximo es ${textoMaximo}`)
      else if (decimales === 0) mostrarAviso('Solo números enteros, sin coma')
      else mostrarAviso(`Hasta ${decimales} decimales`)

      const posicion = Math.max(cursor - (escrito.length - texto.length), 0)
      // requestAnimationFrame espera al próximo "cuadro" del navegador,
      // cuando React ya volvió a poner el texto anterior en el input.
      requestAnimationFrame(() => inputRef.current?.setSelectionRange(posicion, posicion))
      setTexto(texto)
      return
    }

    const formateado = formatearEntrada(limpio)

    // Buscamos en el texto nuevo la posición que tiene la misma cantidad
    // de caracteres importantes a su izquierda que tenía el cursor.
    const objetivo = contarSignificativos(escrito, cursor)
    let nuevaPosicion = formateado.length
    for (let i = 0; i <= formateado.length; i++) {
      if (contarSignificativos(formateado, i) >= objetivo) {
        nuevaPosicion = i
        break
      }
    }
    cursorPendiente.current = nuevaPosicion

    setTexto(formateado)
    onChange(textoANumero(limpio))
  }

  return (
    <div>
      <div className="relative">
        {/* El "$" va dibujado aparte, así no se mezcla con lo que escribe el usuario. */}
        {prefijo && (
          <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-texto-tenue">{prefijo}</span>
        )}
        <input
          ref={inputRef}
          id={id}
          type="text" // "number" no permite mostrar separadores, por eso usamos "text"
          inputMode={decimales > 0 ? 'decimal' : 'numeric'} // en celulares abre el teclado numérico
          autoComplete="off"
          value={texto}
          onChange={manejarCambio}
          // Al entrar al campo se selecciona todo: si ya tiene un número (ej. la deuda completa),
          // lo que se escribe lo reemplaza en vez de pegarse al final.
          onFocus={(e) => e.currentTarget.select()}
          onMouseUp={(e) => { if (e.currentTarget.selectionStart !== e.currentTarget.selectionEnd && enfocadoAhora.current) e.preventDefault(); enfocadoAhora.current = false }}
          onMouseDown={() => { enfocadoAhora.current = document.activeElement !== inputRef.current }}
          placeholder={placeholder}
          className={`w-full rounded-lg border-2 border-blue-400 bg-superficie p-3 text-right tabular-nums outline-none placeholder:text-texto-tenue focus:border-blue-600 ${prefijo ? 'pl-8' : ''} ${className}`}
        />
      </div>
      {aviso && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{aviso}</p>}
    </div>
  )
}
