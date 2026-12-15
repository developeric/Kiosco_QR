# API del kiosco

Node + Express + TypeScript + PostgreSQL.

## Cómo correrla

1. Cargá la base (desde la carpeta `kiosco`):
   ```
   createdb -U postgres kiosco
   psql -U postgres -d kiosco -f db/schema.sql
   psql -U postgres -d kiosco -f db/seed.sql
   ```
2. En `server/`, copiá `.env.example` como `.env` y poné tu contraseña de Postgres.
3. En `server/`:
   ```
   npm install
   npm run dev
   ```
4. Probá `http://localhost:3000/api/salud` en el navegador. Tiene que responder `{"ok":true}`.

Usuarios de prueba: Eric (dueño, PIN 1234) y Lucía (empleada, PIN 0000).

## Estructura

```
src/
├── index.ts            # prende el servidor (carga .env y escucha el puerto)
├── app.ts              # arma Express: middlewares, rutas y manejo de errores
├── config/db.ts        # conexión a Postgres + helper de transacciones
├── routes/             # qué URL va a qué controller (y con qué permisos)
├── controllers/        # leen la petición, validan y responden
├── services/           # lógica de negocio y consultas SQL
├── middlewares/        # login (JWT), solo dueño y manejo de errores
└── utils/              # ErrorHttp y validación de montos
```

El camino de una petición: **route → middlewares → controller → service → base de datos**.
Los services no saben nada de Express: si algo está mal tiran un `ErrorHttp(400, "mensaje")`
y el middleware de errores lo convierte en la respuesta JSON.

## Endpoints

Todos menos los de `/api/auth` necesitan el header `Authorization: Bearer <token>`.

| Método | Ruta | Quién | Qué hace |
|---|---|---|---|
| GET | /api/auth/usuarios | todos | Lista para elegir usuario en el login |
| POST | /api/auth/login | todos | `{ usuarioId, pin }` → token |
| GET | /api/productos | logueado | Todos los productos activos |
| GET | /api/productos/codigo/:codigo | logueado | Busca por código de barras |
| POST | /api/productos | dueño | Crea un producto (con stock inicial) |
| PUT | /api/productos/:id | dueño | Edita un producto (queda en auditoría qué cambió) |
| POST | /api/productos/:id/stock | dueño | `{ tipo: 'ingreso' \| 'baja', cantidad, motivo }` |
| DELETE | /api/productos/:id | dueño | Da de baja el producto (no se borra: deja de aparecer) |
| GET | /api/productos/exportar | dueño | Descarga el inventario como Excel (.xlsx) |
| POST | /api/productos/importar?simular=true | dueño | Body = archivo .xlsx. Con `simular=true` devuelve la vista previa sin guardar |
| GET | /api/categorias | logueado | Lista de categorías |
| POST | /api/categorias | dueño | Crea una categoría (si ya existe, devuelve la existente) |
| PATCH | /api/productos/:id/precios | dueño | Cambia precios (queda en auditoría) |
| GET | /api/turnos/actual | logueado | Turno abierto del usuario |
| POST | /api/turnos/abrir | logueado | `{ efectivoInicial }` |
| POST | /api/turnos/cerrar | logueado | `{ efectivoContado }` → arqueo con diferencia |
| POST | /api/ventas | logueado | `{ medioPago, items: [{ productoId, cantidad }] }` |
| GET | /api/ventas?limite=20 | logueado | Últimas ventas con detalle |
| POST | /api/ventas/:id/anular | dueño | Anula y devuelve el stock |
| GET | /api/reportes/ventas-por-dia | dueño | Total y ganancia por día |
| GET | /api/reportes/mas-vendidos | dueño | Ranking de productos |
| GET | /api/reportes/stock-bajo | dueño | Productos por debajo del mínimo |
| GET | /api/reportes/auditoria | dueño | Log de todo lo que pasó |
| GET | /api/reportes/turnos | dueño | Presentismo y cierres de caja |
