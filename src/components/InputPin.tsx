// Campo para escribir un PIN que muestra puntitos, pero que el navegador NO toma por una contraseña:
// así no ofrece guardarlo ni lo rellena solo (con un PIN guardado, cualquiera podría entrar como el dueño).
// Por dentro es un campo de texto común: lo que se ve son puntos y el PIN real vive en el estado.
import type { InputHTMLAttributes } from 'react'

interface Props extends Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type'> {
  valor: string
  onChange: (valor: string) => void
}

const PUNTO = '•'

export default function InputPin({ valor, onChange, maxLength = 6, ...resto }: Props) {
  const cambiar = (e: React.ChangeEvent<HTMLInputElement>) => {
    const visto = e.target.value
    if (visto.length <= valor.length) onChange(valor.slice(0, visto.length)) // borró
    else onChange((valor + visto.replaceAll(PUNTO, '').replace(/\D/g, '')).slice(0, maxLength)) // escribió o pegó números
  }
  return (
    <input
      {...resto}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      autoCorrect="off"
      autoCapitalize="off"
      spellCheck={false}
      // Avisos para los administradores de contraseñas más comunes
      data-lpignore="true"
      data-1p-ignore="true"
      data-bwignore="true"
      data-form-type="other"
      value={PUNTO.repeat(valor.length)}
      onChange={cambiar}
    />
  )
}
