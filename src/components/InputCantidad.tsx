// Campo para cantidades enteras (stock, unidades): separador de miles y sin decimales.
import InputNumero, { type PropsInputNumero } from './InputNumero'
import { formatearNumero, MAX_DIGITOS_CANTIDAD } from '../utils/dinero'

export default function InputCantidad(props: PropsInputNumero) {
  return (
    <InputNumero
      {...props}
      decimales={0}
      digitosEnteros={MAX_DIGITOS_CANTIDAD}
      textoMaximo={formatearNumero(999_999_999)}
    />
  )
}
