SET client_encoding = 'UTF8';

-- =====================================================================
--  Acceso desde el CELULAR del dueño (solo lectura) - SUPABASE
--
--  Se ejecuta UNA vez en el "SQL Editor" de Supabase, DESPUÉS de db/supabase.sql.
--  Antes de ejecutarlo, cambiá el email de la línea "INSERT INTO movil_acceso".
--
--  Cómo se protege la información:
--   - Las tablas tienen RLS activado y NINGUNA política: desde internet nadie puede leerlas
--     directamente (ni con la "publishable key" ni logueado). Así los hashes de los PIN
--     y todo lo demás quedan inaccesibles.
--   - El celular solo puede llamar a las funciones de abajo (movil_*). Cada una verifica
--     que quien llama esté logueado con el email del dueño (tabla movil_acceso).
--   - Todas leen; ninguna modifica nada.
-- =====================================================================

-- Zona horaria de los días (corte de "hoy" a medianoche de Argentina)
-- Se repite como texto en cada función para que el archivo sea fácil de leer.

-- ---------------------------------------------------------------------
-- Quién puede entrar: lista de emails autorizados (el del dueño)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS movil_acceso (email TEXT PRIMARY KEY);
ALTER TABLE movil_acceso ENABLE ROW LEVEL SECURITY;

-- >>> CAMBIÁ ESTE EMAIL por el del dueño (el mismo que vas a crear en Authentication > Users) <<<
INSERT INTO movil_acceso (email) VALUES ('ericfarinandres@gmail.com') ON CONFLICT DO NOTHING;

-- ---------------------------------------------------------------------
-- Última vez que la PC copió datos a la nube (la escribe el servidor del kiosco)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS nube_estado (
  id           INTEGER PRIMARY KEY CHECK (id = 1),   -- una sola fila
  ultima_copia TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE nube_estado ENABLE ROW LEVEL SECURITY;

-- ---------------------------------------------------------------------
-- ¿El que llama es el dueño? SECURITY DEFINER = la función corre con los permisos de quien la
-- creó, así puede leer movil_acceso aunque quien llame no tenga acceso a esa tabla.
-- auth.jwt() trae los datos del usuario logueado (los pone Supabase, no se pueden falsificar).
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION es_dueno() RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM movil_acceso
    WHERE lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  )
$$;

CREATE OR REPLACE FUNCTION exigir_dueno() RETURNS VOID
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT es_dueno() THEN
    RAISE EXCEPTION 'No autorizado' USING ERRCODE = '42501';
  END IF;
END
$$;

-- ---------------------------------------------------------------------
-- Estado general: última copia de la PC y turno abierto
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION movil_estado() RETURNS JSONB
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM exigir_dueno();
  RETURN jsonb_build_object(
    'ultima_copia', (SELECT ultima_copia FROM nube_estado WHERE id = 1),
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

-- ---------------------------------------------------------------------
-- Resumen de un período (fechas inclusivas, hora de Argentina)
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION movil_resumen(p_desde DATE, p_hasta DATE) RETURNS JSONB
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  tz CONSTANT TEXT := 'America/Argentina/Buenos_Aires';
  r JSONB;
  ganancia NUMERIC;
  cobros NUMERIC;
  por_dia JSONB;
BEGIN
  PERFORM exigir_dueno();

  SELECT COALESCE(SUM((vi.precio_venta - vi.precio_compra) * vi.cantidad), 0) INTO ganancia
  FROM venta_items vi JOIN ventas v ON v.id = vi.venta_id
  WHERE NOT v.anulada AND (v.fecha AT TIME ZONE tz)::date BETWEEN p_desde AND p_hasta;

  -- Lo que los clientes pagaron de sus deudas en el período
  SELECT COALESCE(SUM(monto), 0) INTO cobros
  FROM pagos_cliente WHERE (fecha AT TIME ZONE tz)::date BETWEEN p_desde AND p_hasta;

  SELECT COALESCE(jsonb_agg(jsonb_build_object('dia', d.dia, 'ventas', d.n, 'total', d.total, 'ganancia', COALESCE(g.gan, 0))
                            ORDER BY d.dia), '[]'::jsonb)
  INTO por_dia
  FROM (
    SELECT (fecha AT TIME ZONE tz)::date AS dia, COUNT(*) AS n, SUM(total) AS total
    FROM ventas
    WHERE NOT anulada AND (fecha AT TIME ZONE tz)::date BETWEEN p_desde AND p_hasta
    GROUP BY 1
  ) d
  LEFT JOIN (
    SELECT (v.fecha AT TIME ZONE tz)::date AS dia, SUM((vi.precio_venta - vi.precio_compra) * vi.cantidad) AS gan
    FROM ventas v JOIN venta_items vi ON vi.venta_id = v.id
    WHERE NOT v.anulada AND (v.fecha AT TIME ZONE tz)::date BETWEEN p_desde AND p_hasta
    GROUP BY 1
  ) g ON g.dia = d.dia;

  SELECT jsonb_build_object(
    'ventas',         COUNT(*) FILTER (WHERE NOT anulada),
    'total',          COALESCE(SUM(total) FILTER (WHERE NOT anulada), 0),
    'efectivo',       COALESCE(SUM(monto_efectivo) FILTER (WHERE NOT anulada), 0),
    'transferencia',  COALESCE(SUM(monto_transferencia) FILTER (WHERE NOT anulada), 0),
    'fiado',          COALESCE(SUM(monto_fiado) FILTER (WHERE NOT anulada), 0),
    'anuladas',       COUNT(*) FILTER (WHERE anulada),
    'anuladas_monto', COALESCE(SUM(total) FILTER (WHERE anulada), 0)
  ) INTO r
  FROM ventas WHERE (fecha AT TIME ZONE tz)::date BETWEEN p_desde AND p_hasta;

  RETURN r || jsonb_build_object('ganancia', ganancia, 'cobros_fiado', cobros, 'por_dia', por_dia);
END
$$;

-- ---------------------------------------------------------------------
-- Ventas del período (más nuevas primero), con sus productos
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION movil_ventas(p_desde DATE, p_hasta DATE, p_limite INTEGER DEFAULT 100) RETURNS JSONB
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  tz CONSTANT TEXT := 'America/Argentina/Buenos_Aires';
BEGIN
  PERFORM exigir_dueno();
  RETURN COALESCE((
    SELECT jsonb_agg(r.j ORDER BY r.fecha DESC)
    FROM (
      SELECT v.fecha,
        jsonb_build_object(
          'id', v.id, 'fecha', v.fecha, 'total', v.total, 'medio_pago', v.medio_pago,
          'monto_efectivo', v.monto_efectivo, 'monto_transferencia', v.monto_transferencia,
          'monto_fiado', v.monto_fiado, 'cliente', c.nombre, 'vendedor', u.nombre,
          'anulada', v.anulada, 'anulada_por', ua.nombre, 'motivo_anulacion', v.motivo_anulacion,
          'ganancia', (SELECT SUM((vi.precio_venta - vi.precio_compra) * vi.cantidad) FROM venta_items vi WHERE vi.venta_id = v.id),
          'items', (SELECT jsonb_agg(jsonb_build_object('nombre', vi.nombre, 'cantidad', vi.cantidad,
                                                         'precio_venta', vi.precio_venta) ORDER BY vi.id)
                    FROM venta_items vi WHERE vi.venta_id = v.id)
        ) AS j
      FROM ventas v
      JOIN usuarios u       ON u.id = v.usuario_id
      LEFT JOIN usuarios ua ON ua.id = v.anulada_por
      LEFT JOIN clientes c  ON c.id = v.cliente_id
      WHERE (v.fecha AT TIME ZONE tz)::date BETWEEN p_desde AND p_hasta
      ORDER BY v.fecha DESC
      LIMIT LEAST(GREATEST(p_limite, 1), 500)
    ) r
  ), '[]'::jsonb);
END
$$;

-- ---------------------------------------------------------------------
-- Productos más vendidos del período
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION movil_mas_vendidos(p_desde DATE, p_hasta DATE, p_limite INTEGER DEFAULT 15) RETURNS JSONB
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  tz CONSTANT TEXT := 'America/Argentina/Buenos_Aires';
BEGIN
  PERFORM exigir_dueno();
  RETURN COALESCE((
    SELECT jsonb_agg(jsonb_build_object('nombre', r.nombre, 'unidades', r.unidades,
                                        'total', r.total, 'ganancia', r.ganancia)
                     ORDER BY r.unidades DESC, r.total DESC)
    FROM (
      SELECT MAX(vi.nombre) AS nombre,
             SUM(vi.cantidad) AS unidades,
             SUM(vi.precio_venta * vi.cantidad) AS total,
             SUM((vi.precio_venta - vi.precio_compra) * vi.cantidad) AS ganancia
      FROM venta_items vi JOIN ventas v ON v.id = vi.venta_id
      WHERE NOT v.anulada AND (v.fecha AT TIME ZONE tz)::date BETWEEN p_desde AND p_hasta
      GROUP BY vi.producto_id
      ORDER BY SUM(vi.cantidad) DESC, SUM(vi.precio_venta * vi.cantidad) DESC
      LIMIT LEAST(GREATEST(p_limite, 1), 100)
    ) r
  ), '[]'::jsonb);
END
$$;

-- ---------------------------------------------------------------------
-- Productos con poco stock
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION movil_stock_bajo() RETURNS JSONB
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM exigir_dueno();
  RETURN COALESCE((
    SELECT jsonb_agg(jsonb_build_object('nombre', nombre, 'stock', stock, 'stock_minimo', stock_minimo)
                     ORDER BY stock, nombre)
    FROM productos WHERE activo AND stock <= stock_minimo
  ), '[]'::jsonb);
END
$$;

-- ---------------------------------------------------------------------
-- Turnos recientes con el arqueo (misma cuenta que usa la caja de la PC):
-- debería haber = inicial + efectivo + transferencias + cobros de fiados - devoluciones
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION movil_turnos(p_limite INTEGER DEFAULT 30) RETURNS JSONB
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM exigir_dueno();
  RETURN COALESCE((
    SELECT jsonb_agg(x.j ORDER BY x.inicio DESC)
    FROM (
      SELECT t.inicio,
        jsonb_build_object(
          'id', t.id, 'empleado', u.nombre, 'cerrado_por', uc.nombre,
          'inicio', t.inicio, 'fin', t.fin,
          'efectivo_inicial', t.efectivo_inicial, 'efectivo_contado', t.efectivo_contado,
          'observaciones', t.observaciones,
          'ventas', s.cantidad, 'total_vendido', s.total, 'ganancia', COALESCE(g.ganancia, 0),
          'cobros_fiado', c.efectivo + c.transferencia, 'devoluciones', d.monto,
          'deberia_haber', round(t.efectivo_inicial + s.efectivo + s.transferencia + c.efectivo + c.transferencia - d.monto, 2),
          'diferencia', CASE WHEN t.efectivo_contado IS NULL THEN NULL
                        ELSE round(t.efectivo_contado - (t.efectivo_inicial + s.efectivo + s.transferencia + c.efectivo + c.transferencia - d.monto), 2) END
        ) AS j
      FROM turnos t
      JOIN usuarios u       ON u.id = t.usuario_id
      LEFT JOIN usuarios uc ON uc.id = t.cerrado_por
      CROSS JOIN LATERAL (
        SELECT COUNT(*) AS cantidad, COALESCE(SUM(total), 0) AS total,
               COALESCE(SUM(monto_efectivo), 0) AS efectivo, COALESCE(SUM(monto_transferencia), 0) AS transferencia
        FROM ventas WHERE turno_id = t.id AND NOT anulada
      ) s
      CROSS JOIN LATERAL (
        SELECT COALESCE(SUM(monto) FILTER (WHERE medio_pago = 'efectivo'), 0) AS efectivo,
               COALESCE(SUM(monto) FILTER (WHERE medio_pago = 'transferencia'), 0) AS transferencia
        FROM pagos_cliente WHERE turno_id = t.id
      ) c
      CROSS JOIN LATERAL (
        SELECT COALESCE(SUM(monto_efectivo + monto_transferencia), 0) AS monto
        FROM ventas WHERE anulada_turno_id = t.id AND turno_id <> t.id
      ) d
      CROSS JOIN LATERAL (
        SELECT SUM((vi.precio_venta - vi.precio_compra) * vi.cantidad) AS ganancia
        FROM venta_items vi JOIN ventas v ON v.id = vi.venta_id WHERE v.turno_id = t.id AND NOT v.anulada
      ) g
      ORDER BY t.inicio DESC
      LIMIT LEAST(GREATEST(p_limite, 1), 200)
    ) x
  ), '[]'::jsonb);
END
$$;

-- ---------------------------------------------------------------------
-- Clientes que deben plata
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION movil_fiados() RETURNS JSONB
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM exigir_dueno();
  RETURN jsonb_build_object(
    'total', COALESCE((SELECT SUM(saldo) FROM v_saldo_clientes WHERE activo AND saldo > 0), 0),
    'clientes', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('nombre', nombre, 'telefono', telefono, 'saldo', saldo,
                                          'ultimo_movimiento', ultimo_movimiento) ORDER BY saldo DESC)
      FROM v_saldo_clientes WHERE activo AND saldo > 0
    ), '[]'::jsonb)
  );
END
$$;

-- ---------------------------------------------------------------------
-- Permisos: por defecto Supabase deja ejecutar cualquier función a todo el mundo.
-- Se lo sacamos a "anon" (sin login) y a PUBLIC; solo pueden ejecutar los logueados,
-- y cada función igual verifica que sean el dueño.
-- ---------------------------------------------------------------------
REVOKE ALL ON FUNCTION es_dueno()                         FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION exigir_dueno()                     FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION movil_estado()                     FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION movil_resumen(DATE, DATE)          FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION movil_ventas(DATE, DATE, INTEGER)  FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION movil_mas_vendidos(DATE, DATE, INTEGER) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION movil_stock_bajo()                 FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION movil_turnos(INTEGER)              FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION movil_fiados()                     FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION movil_estado()                         TO authenticated;
GRANT EXECUTE ON FUNCTION movil_resumen(DATE, DATE)              TO authenticated;
GRANT EXECUTE ON FUNCTION movil_ventas(DATE, DATE, INTEGER)      TO authenticated;
GRANT EXECUTE ON FUNCTION movil_mas_vendidos(DATE, DATE, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION movil_stock_bajo()                     TO authenticated;
GRANT EXECUTE ON FUNCTION movil_turnos(INTEGER)                  TO authenticated;
GRANT EXECUTE ON FUNCTION movil_fiados()                         TO authenticated;
