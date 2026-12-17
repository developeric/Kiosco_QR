-- Si los datos se copiaron desde otra base con sus "id" ya asignados, los contadores automáticos
-- (secuencias) quedan en 1 y al crear algo nuevo falla con "duplicate key value violates unique constraint".
-- Este script mueve cada contador al id más alto que ya existe. No borra ni cambia datos.
-- Se puede ejecutar las veces que haga falta en el SQL Editor de Supabase.
DO $$
DECLARE r RECORD;
BEGIN
  FOR r IN
    SELECT c.table_name AS tabla, c.column_name AS col, pg_get_serial_sequence(quote_ident(c.table_name), c.column_name) AS seq
    FROM information_schema.columns c
    JOIN information_schema.tables t ON t.table_schema = c.table_schema AND t.table_name = c.table_name AND t.table_type = 'BASE TABLE'
    WHERE c.table_schema = 'public' AND pg_get_serial_sequence(quote_ident(c.table_name), c.column_name) IS NOT NULL
  LOOP
    EXECUTE format('SELECT setval(%L, GREATEST(COALESCE((SELECT MAX(%I) FROM %I), 0), 1), (SELECT COALESCE(MAX(%I), 0) > 0 FROM %I))',
                   r.seq, r.col, r.tabla, r.col, r.tabla);
  END LOOP;
END $$;
