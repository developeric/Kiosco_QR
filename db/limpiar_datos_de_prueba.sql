-- =====================================================================
-- LIMPIEZA DE DATOS DE PRUEBA
--
-- Borra SOLO lo que se creó probando la app el 16-17/12/2026:
--   * las ventas anuladas con motivo "Prueba automática..." o "Deshecha al instante..."
--     (con sus renglones, sus movimientos de stock y sus filas de auditoría),
--   * el cliente "ClientePrueba" (si ya no tiene ventas ni pagos),
--   * el empleado "PruebaClaude" (si está dado de baja y no tiene nada a su nombre).
--
-- NO toca: tus turnos, tu venta anulada del 15/12 (la #1, motivo "Reembolsado"),
--          productos, categorías, tu usuario ni el resto de la auditoría.
--
-- CÓMO USARLO (Supabase -> SQL Editor):
--   1. Pegá TODO el archivo y ejecutalo tal cual. Termina en ROLLBACK: no cambia nada,
--      solo muestra qué borraría y cuántas filas quedarían.
--   2. Mirá los resultados. Si está bien, cambiá la última línea "ROLLBACK;" por "COMMIT;" y ejecutalo de nuevo.
--   3. Si algo no te cierra, dejalo en ROLLBACK. No hay forma de "deshacer" después de COMMIT:
--      hacé un backup (Supabase -> Database -> Backups) antes si querés estar tranquilo.
--
-- El stock NO cambia: cada venta de prueba descontó stock y su anulación lo devolvió,
-- y el script borra las dos cosas juntas. Igual lo comprueba y, si cambiara, frena.
-- =====================================================================

BEGIN;

-- ---------- 1. Qué se va a borrar ----------
CREATE TEMP TABLE _ventas ON COMMIT DROP AS
  SELECT id FROM ventas
  WHERE anulada
    AND (motivo_anulacion LIKE 'Prueba automática%' OR motivo_anulacion LIKE 'Deshecha al instante%');

CREATE TEMP TABLE _clientes ON COMMIT DROP AS
  SELECT c.id FROM clientes c
  WHERE c.nombre = 'ClientePrueba'
    AND NOT EXISTS (SELECT 1 FROM ventas v WHERE v.cliente_id = c.id AND v.id NOT IN (SELECT id FROM _ventas))
    AND NOT EXISTS (SELECT 1 FROM pagos_cliente p WHERE p.cliente_id = c.id);

CREATE TEMP TABLE _usuarios ON COMMIT DROP AS
  SELECT u.id FROM usuarios u
  WHERE u.nombre = 'PruebaClaude' AND u.rol = 'empleado' AND NOT u.activo
    AND NOT EXISTS (SELECT 1 FROM turnos t WHERE t.usuario_id = u.id OR t.cerrado_por = u.id)
    AND NOT EXISTS (SELECT 1 FROM ventas v WHERE (v.usuario_id = u.id OR v.anulada_por = u.id) AND v.id NOT IN (SELECT id FROM _ventas))
    AND NOT EXISTS (SELECT 1 FROM pagos_cliente p WHERE p.usuario_id = u.id)
    AND NOT EXISTS (SELECT 1 FROM movimientos_stock m WHERE m.usuario_id = u.id AND (m.venta_id IS NULL OR m.venta_id NOT IN (SELECT id FROM _ventas)));

CREATE TEMP TABLE _stock_antes ON COMMIT DROP AS SELECT id, stock FROM productos;

-- Freno de seguridad: si hay más de lo esperado, algo no es lo que creíamos.
DO $$
BEGIN
  IF (SELECT count(*) FROM _ventas) > 20 THEN RAISE EXCEPTION 'Demasiadas ventas para borrar (%). Revisá antes de seguir.', (SELECT count(*) FROM _ventas); END IF;
  IF (SELECT count(*) FROM _clientes) > 1 OR (SELECT count(*) FROM _usuarios) > 1 THEN RAISE EXCEPTION 'Más clientes o usuarios de los esperados. Revisá antes de seguir.'; END IF;
END $$;

SELECT 'VA A BORRAR' AS paso, 'ventas' AS que, v.id::text AS detalle,
       v.total::text || ' · ' || v.medio_pago || ' · ' || v.motivo_anulacion AS info
FROM ventas v WHERE v.id IN (SELECT id FROM _ventas)
UNION ALL SELECT 'VA A BORRAR', 'cliente', c.id::text, c.nombre FROM clientes c WHERE c.id IN (SELECT id FROM _clientes)
UNION ALL SELECT 'VA A BORRAR', 'empleado', u.id::text, u.nombre FROM usuarios u WHERE u.id IN (SELECT id FROM _usuarios)
ORDER BY 2, 3;

SELECT 'SE CONSERVA' AS paso, 'venta anulada (tuya, no es de prueba)' AS que, v.id::text AS detalle, v.motivo_anulacion AS info
FROM ventas v WHERE v.anulada AND v.id NOT IN (SELECT id FROM _ventas);

-- ---------- 2. Borrar (en este orden, por las relaciones entre tablas) ----------
DELETE FROM movimientos_stock WHERE venta_id IN (SELECT id FROM _ventas);
DELETE FROM auditoria
 WHERE (entidad = 'ventas'   AND entidad_id IN (SELECT id FROM _ventas))
    OR (entidad = 'clientes' AND entidad_id IN (SELECT id FROM _clientes))
    OR (entidad = 'usuarios' AND entidad_id IN (SELECT id FROM _usuarios) AND usuario_id IS NOT NULL AND accion IN ('empleado_creado', 'empleado_dado_de_baja'))
    OR usuario_id IN (SELECT id FROM _usuarios);
DELETE FROM ventas   WHERE id IN (SELECT id FROM _ventas);   -- los renglones (venta_items) se borran solos
DELETE FROM clientes WHERE id IN (SELECT id FROM _clientes);
DELETE FROM usuarios WHERE id IN (SELECT id FROM _usuarios);

-- ---------- 3. Comprobaciones ----------
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM productos p JOIN _stock_antes s USING (id) WHERE p.stock <> s.stock) THEN
    RAISE EXCEPTION 'El stock de algún producto cambió: no debería. Se cancela todo.';
  END IF;
END $$;

SELECT 'QUEDA' AS paso, t.tabla, t.cantidad FROM (
  SELECT 'ventas' AS tabla, count(*) AS cantidad FROM ventas
  UNION ALL SELECT 'venta_items', count(*) FROM venta_items
  UNION ALL SELECT 'movimientos_stock', count(*) FROM movimientos_stock
  UNION ALL SELECT 'clientes', count(*) FROM clientes
  UNION ALL SELECT 'usuarios', count(*) FROM usuarios
  UNION ALL SELECT 'auditoria', count(*) FROM auditoria
  UNION ALL SELECT 'turnos', count(*) FROM turnos
) t;

-- ---------- 4. Cambiá esta línea a COMMIT; para que los cambios queden de verdad ----------
ROLLBACK;
