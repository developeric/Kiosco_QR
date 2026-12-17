// Campo para pesos (kilos): hasta 3 decimales. Se usa en productos que se venden por kilo.
import InputNumero, { type PropsInputNumero } from './InputNumero'

export default function InputKilos(props: PropsInputNumero) {
  return <InputNumero {...props} decimales={3} digitosEnteros={5} textoMaximo="99 999" />
}
