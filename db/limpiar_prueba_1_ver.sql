-- =====================================================================
-- LIMPIEZA DE DATOS DE PRUEBA  ·  PASO 1 de 2: SOLO MIRAR (no borra nada)
--
-- Pegalo en Supabase -> SQL Editor y ejecutalo. Muestra una sola tabla con:
--   VA A BORRAR   -> lo que borraría el paso 2
--   SE CONSERVA   -> ventas anuladas que NO son de prueba (por ejemplo la tuya del 15/12)
--   TOTALES       -> cuántas filas de stock y auditoría se irían con eso
--
-- Es una sola consulta de lectura (SELECT): no crea tablas, así que no hace falta tocar nada de RLS.
-- =====================================================================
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
)
SELECT 1 AS orden, 'VA A BORRAR' AS paso, 'venta #' || x.id AS que, x.total::text || ' · ' || x.medio_pago || ' · ' || x.motivo_anulacion AS detalle
  FROM ventas x WHERE x.id IN (SELECT id FROM v)
UNION ALL SELECT 2, 'VA A BORRAR', 'cliente', cl.nombre FROM clientes cl WHERE cl.id IN (SELECT id FROM c)
UNION ALL SELECT 3, 'VA A BORRAR', 'empleado', us.nombre FROM usuarios us WHERE us.id IN (SELECT id FROM u)
UNION ALL SELECT 4, 'SE CONSERVA', 'venta #' || x.id || ' (anulada, no es de prueba)', x.motivo_anulacion
  FROM ventas x WHERE x.anulada AND x.id NOT IN (SELECT id FROM v)
UNION ALL SELECT 5, 'TOTALES', 'movimientos de stock a borrar', count(*)::text FROM movimientos_stock WHERE venta_id IN (SELECT id FROM v)
UNION ALL SELECT 6, 'TOTALES', 'filas de auditoría a borrar', count(*)::text FROM auditoria
  WHERE (entidad = 'ventas' AND entidad_id IN (SELECT id FROM v))
     OR (entidad = 'clientes' AND entidad_id IN (SELECT id FROM c))
     OR (entidad = 'usuarios' AND entidad_id IN (SELECT id FROM u) AND accion IN ('empleado_creado', 'empleado_dado_de_baja'))
     OR usuario_id IN (SELECT id FROM u)
ORDER BY 1, 3;
