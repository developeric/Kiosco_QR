// Campo para escribir plata: "$", separador de miles y hasta 2 decimales.
// Se usa en todos lados donde haya montos: efectivo inicial, cierre de caja, precios...
import InputNumero, { type PropsInputNumero } from './InputNumero'
import { formatearPesos, MAX_DIGITOS_ENTEROS, MONTO_MAXIMO } from '../utils/dinero'

export default function InputDinero(props: PropsInputNumero) {
  return (
    <InputNumero
      {...props} // "...props" pasa todas las props que recibimos (valor, onChange, etc.)
      prefijo="$"
      decimales={2}
      digitosEnteros={MAX_DIGITOS_ENTEROS}
      textoMaximo={formatearPesos(MONTO_MAXIMO)}
    />
  )
}
