# API del kiosco

Node + Express + TypeScript + PostgreSQL (en la PC) + copia en Supabase (en la nube).

## Instalación

1. Creá la base y sus tablas (desde la carpeta `kiosco`):
   ```
   createdb -U postgres kiosco
   psql -U postgres -d kiosco -f db/schema.sql
   ```
   `db/schema.sql` **borra todo y lo crea de nuevo**: usalo solo para instalar.
   Si querés productos de ejemplo: `psql -U postgres -d kiosco -f db/seed.sql`.
2. En `server/`, copiá `.env.example` como `.env` y completalo (contraseña de Postgres, `JWT_SECRET` y, si querés, Supabase).
3. En `server/`:
   ```
   npm install
   npm run dev
   ```
4. Abrí la app: la primera vez aparece **"Crear dueño"** (se hace una sola vez).

## Copia en la nube (Supabase)

La base principal está en la PC: se vende aunque se corte internet. Cada `SYNC_MINUTOS`
(5 por defecto) se copian a Supabase las filas que cambiaron.

1. Creá un proyecto en [supabase.com](https://supabase.com) (guardá la contraseña de la base).
2. En el proyecto: **SQL Editor** → pegá el contenido de `db/supabase.sql` → **Run**. Se hace una sola vez.
3. Arriba, botón **Connect** → **Session pooler** → copiá la URI y reemplazá `[YOUR-PASSWORD]`.
4. Pegala en el `.env` como `SUPABASE_DB_URL=...` y reiniciá el servidor.
5. En la app: Inventario → Administración → Backup y nube → **Copiar ahora** para probar.

`db/supabase.sql` activa RLS en todas las tablas: nadie puede leer los datos por la API pública
de Supabase. La copia entra con el usuario `postgres`, que no está limitado por RLS.

## Backups en la PC

- Se hace uno automático por día con `pg_dump` (si la PC estuvo apagada, apenas se prende).
- Desde Administración se puede hacer uno al instante.
- Carpeta: `BACKUP_DIR` del `.env` o, si no hay, `KioscoBackups` en la carpeta del usuario.
- Se guardan los últimos 30 (`BACKUPS_A_GUARDAR`).

### Restaurar un backup

```
createdb -U postgres kiosco_restaurada
pg_restore -U postgres --no-owner -d kiosco_restaurada "C:\Users\...\KioscoBackups\kiosco-2026-12-15_14-30.dump"
```
Después, en el `.env`, apuntá `DATABASE_URL` a `kiosco_restaurada` (o renombrá las bases).

También se puede recuperar todo desde Supabase con `pg_dump` usando la URI de la nube.

## Si el dueño se olvida el PIN

Desde la PC (en `server/`):
```
npm run resetear-pin-dueno -- 1234
```
Pone el PIN nuevo, desbloquea al dueño y cierra sus sesiones abiertas. Queda en la auditoría.

## Estructura

```
src/
├── index.ts            # prende el servidor y las tareas automáticas (backup y nube)
├── app.ts              # arma Express: middlewares, rutas y manejo de errores
├── config/db.ts        # conexión a Postgres + helper de transacciones
├── routes/             # qué URL va a qué controller (y con qué permisos)
├── controllers/        # leen la petición, validan y responden
├── services/           # lógica de negocio y consultas SQL
├── middlewares/        # login (JWT + versión de sesión), solo dueño, errores
├── scripts/            # herramientas de la PC (resetear PIN del dueño)
└── utils/              # ErrorHttp y validaciones (montos, cantidades, PIN)
```

El camino de una petición: **route → middlewares → controller → service → base de datos**.
Los services no saben nada de Express: si algo está mal tiran un `ErrorHttp(400, "mensaje")`
y el middleware de errores lo convierte en la respuesta JSON.

## Reglas importantes

- **Un solo dueño** y **un solo turno abierto** (una caja): lo garantizan índices únicos en la base.
- **Sesión permanente**: no vence sola. Se corta al tocar "Salir", al cambiar el PIN o al dar de baja al usuario (`version_sesion`).
- **Bloqueo de PIN**: cada 5 fallos se bloquea 30 s, después 1 min, 5 min y 10 min. El dueño puede desbloquear.
- **Pagos**: efectivo + transferencia + fiado tienen que sumar el total (lo controla la base con un CHECK).
- **Anular**: el dueño, cualquier venta; los empleados, solo las del turno abierto. Siempre con motivo.

## Endpoints

Todos menos `/api/auth/estado`, `/crear-dueno`, `/usuarios` y `/login` necesitan `Authorization: Bearer <token>`.

| Método | Ruta | Quién | Qué hace |
|---|---|---|---|
| GET | /api/auth/estado | todos | `{ necesitaDueno }` |
| POST | /api/auth/crear-dueno | todos | Solo funciona una vez |
| GET | /api/auth/usuarios | todos | Lista para el login |
| POST | /api/auth/login | todos | `{ usuarioId, pin }` → token (con bloqueo por intentos) |
| PATCH | /api/auth/mi-pin | logueado | `{ pinActual, pinNuevo }` |
| GET / POST | /api/usuarios | dueño | Lista / crear empleado |
| PATCH | /api/usuarios/:id/pin | dueño | Resetear PIN de un empleado |
| POST | /api/usuarios/:id/desbloquear | dueño | Saca el bloqueo |
| POST | /api/usuarios/:id/entrar | dueño | "Entrar como" el empleado |
| DELETE | /api/usuarios/:id | dueño | Dar de baja |
| GET | /api/turnos/actual | logueado | El turno abierto (de quien sea) |
| GET | /api/turnos/actual/resumen | logueado | Totales del turno y "deberías tener" |
| POST | /api/turnos/abrir | logueado | `{ efectivoInicial }` |
| POST | /api/turnos/cerrar | logueado | `{ efectivoContado }` → arqueo |
| POST | /api/ventas | logueado (su turno) | `{ items, pago: { efectivo, transferencia, clienteId, pagaCon } }` |
| GET | /api/ventas?limite=20 | logueado | Últimas ventas |
| POST | /api/ventas/:id/anular | logueado | `{ motivo }` |
| GET / POST | /api/clientes | logueado | Fiados: lista con saldo / crear |
| GET | /api/clientes/:id/movimientos | logueado | Historial |
| POST | /api/clientes/:id/pagos | logueado (su turno) | `{ monto, medioPago }` |
| GET | /api/productos | logueado | Productos activos |
| POST / PUT / DELETE | /api/productos(/:id) | dueño | Inventario |
| POST | /api/productos/:id/stock | dueño | Ingreso o baja de stock |
| POST | /api/productos/aumento?simular=true | dueño | Aumento masivo con vista previa |
| GET | /api/productos/exportar | dueño | Excel del inventario |
| POST | /api/productos/importar?simular=true | dueño | Importar Excel |
| GET / POST | /api/categorias | logueado / dueño | Categorías |
| GET | /api/sistema/estado | dueño | Último backup y última copia a la nube |
| POST | /api/sistema/backup | dueño | Backup ahora |
| POST | /api/sistema/sincronizar | dueño | Copia a la nube ahora |
| GET | /api/reportes/... | dueño | ventas-por-dia, mas-vendidos, stock-bajo, auditoria, turnos |
