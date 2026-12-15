-- Le avisa a psql que este archivo está en UTF-8 (en Windows, si no, las tildes se rompen).
SET client_encoding = 'UTF8';

-- =====================================================================
--  Datos de prueba. Ejecutar DESPUÉS de schema.sql:
--  psql -U postgres -d kiosco -f db/seed.sql
-- =====================================================================

-- Los PIN de prueba son 1234 (dueño) y 0000 (empleado).
-- Estos hashes los generó bcrypt; cuando hagamos el backend, los va a crear la API.
INSERT INTO usuarios (nombre, rol, pin_hash) VALUES
  ('Eric',  'dueno',    '$2b$10$FTjXGUr8EdCQoizHA0h4.eNr0AyX4e0nOuS1y5hbYTtU5E4Qi4mjO'),
  ('Lucía', 'empleado', '$2b$10$XvpJxJkm1zY4Hz1VesN44.L3mBfuqxar8gcCpCLO9HJG5jkRA.yHS');

INSERT INTO categorias (nombre) VALUES
  ('Bebidas'), ('Golosinas'), ('Snacks'), ('Almacén');

INSERT INTO productos (codigo, nombre, categoria_id, precio_compra, precio_venta, stock, stock_minimo, venta_rapida) VALUES
  ('7790001000011', 'Gaseosa cola 500ml',       1,  900, 1400, 24, 6,  FALSE),
  ('7790001000028', 'Agua mineral 500ml',       1,  500,  900, 30, 6,  FALSE),
  ('7790001000035', 'Alfajor triple chocolate', 2,  600, 1000, 40, 10, FALSE),
  ('7790001000042', 'Galletitas dulces 150g',   4,  800, 1300, 15, 5,  FALSE),
  ('7790001000059', 'Papas fritas 80g',         3, 1100, 1800,  3, 5,  FALSE),
  ('7790001000066', 'Jugo en polvo',            1,  250,  450, 50, 10, FALSE),
  (NULL,            'Caramelo suelto',          2,   20,   50, 500, 50, TRUE),
  (NULL,            'Chicle suelto',            2,   40,  100, 300, 50, TRUE);

-- Un turno de Lucía (abierto) con dos ventas de ejemplo
INSERT INTO turnos (usuario_id, efectivo_inicial) VALUES (2, 5000);

INSERT INTO ventas (turno_id, usuario_id, total, medio_pago) VALUES
  (1, 2, 3400, 'efectivo'),
  (1, 2, 1800, 'transferencia');

INSERT INTO venta_items (venta_id, producto_id, nombre, cantidad, precio_compra, precio_venta) VALUES
  (1, 1, 'Gaseosa cola 500ml',       1,  900, 1400),
  (1, 3, 'Alfajor triple chocolate', 2,  600, 1000),
  (2, 5, 'Papas fritas 80g',         1, 1100, 1800);

INSERT INTO movimientos_stock (producto_id, usuario_id, tipo, cantidad, venta_id) VALUES
  (1, 2, 'venta', -1, 1),
  (3, 2, 'venta', -2, 1),
  (5, 2, 'venta', -1, 2);

INSERT INTO auditoria (usuario_id, accion, entidad, entidad_id, detalle) VALUES
  (2, 'turno_abierto', 'turnos', 1, '{"efectivoInicial": 5000}');
