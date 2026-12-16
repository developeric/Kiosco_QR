// Lo que el Layout le pasa a cada pantalla: el período elegido y un contador que sube
// cuando hay que actualizar los datos (botón de actualizar o cada minuto).
import { useOutletContext } from 'react-router-dom'
import type { Rango } from '../../utils/fechas'

export interface ContextoPagina {
  rango: Rango
  version: number
}

export const useContextoPagina = () => useOutletContext<ContextoPagina>()
