  -- =====================================================================
  -- LIMPIEZA DE DATOS DE PRUEBA  ·  PASO 2 de 2: BORRAR
  --
  -- Hacelo SOLO después de mirar el paso 1 y de que te cierre.
  --
  -- Viene con ROLLBACK al final = ensayo: hace todo, muestra cuántas filas borraría y lo DESHACE.
  -- Para borrar de verdad, cambiá la última línea "ROLLBACK;" por "COMMIT;" y ejecutalo de nuevo.
  -- Después de COMMIT no hay vuelta atrás (hacé un backup antes si querés: Database -> Backups).
  --
  -- Supabase avisa "incluye operaciones destructivas": es cierto, es el objetivo. No hace falta tocar RLS
  -- (este script no crea tablas).
  --
  -- Borra: las ventas anuladas de prueba (con sus renglones, movimientos de stock y auditoría),
  --        el cliente "ClientePrueba" y el empleado "PruebaClaude" (dado de baja).
  -- No toca: tus turnos, tu venta del 15/12, productos, tu usuario, ni el stock
  --          (el stock actual es una cifra guardada en productos; este script no la modifica).
  -- Freno: si hubiera más de 20 ventas de prueba, no borra nada.
  -- =====================================================================
  BEGIN;

  WITH v AS (
    SELECT id FROM ventas
    WHERE anulada AND (motivo_anulacion LIKE 'Prueba automática%' OR motivo_anulacion LIKE 'Deshecha al instante%')
  ),
  c AS (
    SELECT c.id FROM clientes c
    WHERE c.nombre = 'ClientePrueba'
      AND NOT EXISTS (SELECT 1 FROM ventas x WHERE x.cliente_id = c.id AND x.id NOT IN (SELECT id FROM v))
      AND NOT EXISTS (SELECT 1 FROM pagos_cliente p WHERE p.cliente_id = c.id)
  ),
  u AS (
    SELECT u.id FROM usuarios u
    WHERE u.nombre = 'PruebaClaude' AND u.rol = 'empleado' AND NOT u.activo
      AND NOT EXISTS (SELECT 1 FROM turnos t WHERE t.usuario_id = u.id OR t.cerrado_por = u.id)
      AND NOT EXISTS (SELECT 1 FROM ventas x WHERE (x.usuario_id = u.id OR x.anulada_por = u.id) AND x.id NOT IN (SELECT id FROM v))
      AND NOT EXISTS (SELECT 1 FROM pagos_cliente p WHERE p.usuario_id = u.id)
      AND NOT EXISTS (SELECT 1 FROM movimientos_stock m WHERE m.usuario_id = u.id AND (m.venta_id IS NULL OR m.venta_id NOT IN (SELECT id FROM v)))
  ),
  seguro AS (SELECT (SELECT count(*) FROM v) <= 20 AS ok),
  d_mov AS (
    DELETE FROM movimientos_stock WHERE venta_id IN (SELECT id FROM v) AND (SELECT ok FROM seguro) RETURNING 1
  ),
  d_aud AS (
    DELETE FROM auditoria
    WHERE (SELECT ok FROM seguro) AND (
          (entidad = 'ventas' AND entidad_id IN (SELECT id FROM v))
      OR (entidad = 'clientes' AND entidad_id IN (SELECT id FROM c))
      OR (entidad = 'usuarios' AND entidad_id IN (SELECT id FROM u) AND accion IN ('empleado_creado', 'empleado_dado_de_baja'))
      OR usuario_id IN (SELECT id FROM u))
    RETURNING 1
  ),
  d_ven AS (
    DELETE FROM ventas WHERE id IN (SELECT id FROM v) AND (SELECT ok FROM seguro) RETURNING 1  -- los renglones (venta_items) se borran solos
  ),
  d_cli AS (
    DELETE FROM clientes WHERE id IN (SELECT id FROM c) AND (SELECT ok FROM seguro) RETURNING 1
  ),
  d_usu AS (
    DELETE FROM usuarios WHERE id IN (SELECT id FROM u) AND (SELECT ok FROM seguro) RETURNING 1
  )
  SELECT (SELECT count(*) FROM d_ven) AS ventas_borradas,
        (SELECT count(*) FROM d_mov) AS movimientos_borrados,
        (SELECT count(*) FROM d_aud) AS auditoria_borrada,
        (SELECT count(*) FROM d_cli) AS clientes_borrados,
        (SELECT count(*) FROM d_usu) AS empleados_borrados,
        (SELECT ok FROM seguro)      AS dentro_del_limite;

  -- >>> Cambiá esta línea por COMMIT; para borrar de verdad <<<
  ROLLBACK;
