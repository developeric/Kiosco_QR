// Modo de funcionamiento del servidor.
// - Modo PC (por defecto): la base está en la PC del kiosco; hace backups con pg_dump y copia a Supabase.
// - Modo nube (MODO_NUBE=true): el servidor corre en un hosting y la base YA ES Supabase.
//   No hay nada que copiar, y los backups los hace Supabase (pg_dump no existe en el hosting).
export const MODO_NUBE = process.env.MODO_NUBE === 'true'
