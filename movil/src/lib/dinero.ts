// Formato de plata igual al de la caja: $ 1 000 000,50 (espacio "duro" como separador de miles)
const SEPARADOR_MILES = ' '

export function formatearNumero(n: number): string {
  const [enteros, decimales] = Math.abs(n).toFixed(2).split('.')
  const conMiles = enteros.replace(/\B(?=(\d{3})+(?!\d))/g, SEPARADOR_MILES)
  return (n < 0 ? '-' : '') + conMiles + (decimales === '00' ? '' : ',' + decimales)
}

export function formatearPesos(n: number): string {
  return `${n < 0 ? '-' : ''}$${SEPARADOR_MILES}${formatearNumero(Math.abs(n))}`
}
