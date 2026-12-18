// Crea una base local VACÍA pero con todas sus tablas, para entregarla ya hecha dentro del paquete de Windows viejos.
// (Crear la base desde cero necesita mucha memoria de una vez: en un programa de 32 bits no entra; abrir una ya hecha, sí.)
// Uso (lo hace legacy/empaquetar-windows-viejo.sh):   DATOS_DIR=carpeta-temporal node server/dist/scripts/crear-plantilla.js
// Deja la base en  <DATOS_DIR>/base
import { pool } from '../config/db.js'
import { asegurarEsquema } from '../config/esquema.js'

await pool.query('SELECT 1') // espera a que se creen las tablas (db/supabase.sql)
await asegurarEsquema() // y las columnas más nuevas que agrega la propia app
await pool.end() // termina de escribir todo
console.log('Plantilla de la base lista')
