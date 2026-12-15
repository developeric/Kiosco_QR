-- Le avisa a psql que este archivo está en UTF-8 (en Windows, si no, las tildes se rompen).
SET client_encoding = 'UTF8';

-- =====================================================================
--  Datos de EJEMPLO (opcional). Ejecutar DESPUÉS de schema.sql:
--  psql -U postgres -d kiosco -f db/seed.sql
--
--  No crea usuarios: la primera vez que se abre la app pide "Crear dueño".
--  Para un kiosco real podés saltear este archivo y cargar el inventario
--  desde la app o importando un Excel.
-- =====================================================================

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
