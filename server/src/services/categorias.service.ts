import { pool } from '../config/db.js'

export async function listarCategorias() {
  const { rows } = await pool.query('SELECT id, nombre FROM categorias ORDER BY nombre')
  return rows
}

// Crea la categoría. Si ya existe una con ese nombre, devuelve la existente.
// ON CONFLICT ... DO UPDATE es un truco para que RETURNING devuelva la fila en los dos casos.
export async function crearCategoria(nombre: string) {
  const { rows } = await pool.query(
    `INSERT INTO categorias (nombre) VALUES ($1)
     ON CONFLICT (nombre) DO UPDATE SET nombre = EXCLUDED.nombre
     RETURNING id, nombre`,
    [nombre],
  )
  return rows[0]
}
