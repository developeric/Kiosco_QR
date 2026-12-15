-- =====================================================================
--  Cuando el sistema corre en la nube (MODO_NUBE=true), Supabase es la base PRINCIPAL.
--  Ejecutar UNA vez en el SQL Editor de Supabase (después de supabase.sql y supabase_movil.sql).
--  No toca tus datos ni el email del dueño: solo agrega una marca y actualiza movil_estado().
-- =====================================================================
ALTER TABLE nube_estado ADD COLUMN IF NOT EXISTS principal BOOLEAN NOT NULL DEFAULT FALSE;

CREATE OR REPLACE FUNCTION movil_estado() RETURNS JSONB
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM exigir_dueno();
  RETURN jsonb_build_object(
    'ultima_copia', (SELECT ultima_copia FROM nube_estado WHERE id = 1),
    'principal', COALESCE((SELECT principal FROM nube_estado WHERE id = 1), FALSE),
    'hoy', (now() AT TIME ZONE 'America/Argentina/Buenos_Aires')::date,
    'turno_abierto', (
      SELECT jsonb_build_object('id', t.id, 'empleado', u.nombre, 'inicio', t.inicio,
                                'efectivo_inicial', t.efectivo_inicial)
      FROM turnos t JOIN usuarios u ON u.id = t.usuario_id
      WHERE t.fin IS NULL
    )
  );
END
$$;

REVOKE ALL ON FUNCTION movil_estado() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION movil_estado() TO authenticated;
