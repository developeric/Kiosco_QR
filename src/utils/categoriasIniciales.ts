// Categorías de ejemplo que propone el asistente de primer uso (el dueño elige cuáles crear y después las puede
// editar, borrar o sumar otras). Dos tienen un significado especial en el sistema:
//   - "Bebidas": sus productos pueden ser retornables (se cobra el envase si el cliente no trae el suyo).
//     El servidor reconoce esta categoría por el nombre exacto "Bebidas".
//   - "A granel (por peso)": pensada para lo que se vende por kilo. Al crear un producto en ella, "Precio por kilo"
//     ya viene tildado. (Cualquier categoría que no sea Bebidas puede tener productos por kilo.)
export interface CategoriaInicial {
  nombre: string
  detalle: string
  especial?: 'retornable' | 'peso'
}

export const CATEGORIAS_INICIALES: CategoriaInicial[] = [
  { nombre: 'Bebidas', detalle: 'Gaseosas, aguas, jugos', especial: 'retornable' },
  { nombre: 'Golosinas', detalle: 'Caramelos, chicles, chocolates' },
  { nombre: 'Cigarrillos', detalle: 'Cigarrillos y tabaco' },
  { nombre: 'Galletitas', detalle: 'Galletitas y alfajores' },
  { nombre: 'Snacks', detalle: 'Papas fritas, maníes, palitos' },
  { nombre: 'Almacén', detalle: 'Yerba, azúcar, fideos, aceite' },
  { nombre: 'Lácteos', detalle: 'Leche, yogur, queso' },
  { nombre: 'A granel (por peso)', detalle: 'Lo que se vende por kilo', especial: 'peso' },
]

export const NOMBRES_INICIALES = CATEGORIAS_INICIALES.map((c) => c.nombre)

// ¿Es una categoría pensada para vender por peso? (para tildar "Precio por kilo" al elegirla)
export const esCategoriaPorPeso = (nombre: string | undefined) => /^a granel/i.test(nombre?.trim() ?? '')
