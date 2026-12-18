# Sistema para kioscos

App de punto de venta para kioscos, instalable en el celular (PWA) y usable también desde la PC.
Escaneo de códigos de barras (con lector o con la cámara), una caja con turnos y arqueo, cobro en
efectivo/transferencia/mixto con vuelto, fiados con cuenta corriente, inventario con Excel,
empleados con PIN y bloqueo, auditoría, panel del dueño con reportes y modo oscuro.

**Todo corre en la nube y en un solo proyecto de Vercel:** la web y la API (`/api`) comparten dirección,
y la base de datos es PostgreSQL en Supabase. No hace falta ninguna PC en el kiosco.

**Stack:** React + TypeScript + Tailwind (web) · Node + Express + TypeScript (API) · PostgreSQL (Supabase)

## Qué ve cada uno

| Rol | Pantallas |
|---|---|
| **Empleado** | Caja (abrir turno, vender, anular, cerrar turno) y Fiados |
| **Dueño** | Todo lo anterior + **Panel** (resumen, ventas, más vendidos y stock bajo, turnos con arqueo, deudas), Inventario y Administración |

La misma app se adapta al aparato: en el **celular** el panel tiene menú abajo y una columna;
en la **PC** tiene menú lateral y contenido ancho. El dueño entra directo al Panel; el empleado, a la Caja.

## Estructura

```
├── api/index.js            # función de Vercel: carga el servidor compilado (server/dist)
├── db/                     # supabase.sql (tablas, índices, vistas) y seed.sql (datos de prueba)
├── server/src/             # API
│   ├── app.ts              #   arma Express (middlewares, rutas, errores)
│   ├── index.ts            #   arranque local (npm run dev:api)
│   ├── vercel.ts           #   entrada en Vercel
│   ├── config/db.ts        #   conexión a Postgres + transacciones
│   ├── routes/             #   qué URL va a qué controller (y con qué permisos)
│   ├── controllers/        #   leen la petición, validan y responden
│   ├── services/           #   lógica de negocio y consultas SQL
│   ├── middlewares/        #   login (JWT + versión de sesión), solo dueño, errores
│   └── scripts/            #   resetear el PIN del dueño
└── src/                    # web (React)
    ├── api/                # llamadas a la API, una por tema
    ├── components/         # piezas reutilizables: Modal, Mensaje, InputDinero, Cargable...
    ├── features/           # pantallas por funcionalidad: auth, turnos, ventas, fiados,
    │                       #   inventario, administracion y panel (reportes del dueño)
    ├── hooks/ types/ utils/
```

El camino de una petición: **route → middlewares → controller → service → base de datos**.
Los services no saben nada de Express: si algo está mal tiran un `ErrorHttp(400, "mensaje")`.

## Descargar para Windows (sin instalar nada)

**[⬇ Descargar Kiosco-Windows.zip](https://github.com/developeric/Kiosco_QR/releases/latest/download/Kiosco-Windows.zip)**
· [Todas las versiones](https://github.com/developeric/Kiosco_QR/releases)

No hace falta Node, Git ni internet en la PC: el zip trae todo. Pasos:
1. Descargar el zip. Clic derecho sobre el archivo → **Propiedades → Desbloquear** → Aceptar (evita avisos de Windows).
2. Descomprimirlo en `C:\` (queda la carpeta `C:\Kiosco`).
3. Doble clic en `Instalar.bat`. Después se abre desde el icono **Kiosco** del escritorio.
4. La primera vez aparece un asistente para cargar el nombre del local, el dueño, el PIN, el WhatsApp, el logo y las categorías (con unas de ejemplo). Todo se puede omitir menos el dueño y el PIN; lo omitido queda marcado con un tilde rojo hasta completarlo.

Requiere Windows 10 u 11 de 64 bits. Más detalles en el `LEEME.txt` que viene dentro del zip.

### ¿La PC tiene Windows 7, 8 u 8.1 (o es de 32 bits)?

**[⬇ Descargar Kiosco-Windows-Viejo.zip](https://github.com/developeric/Kiosco_QR/releases/download/windows-viejo/Kiosco-Windows-Viejo.zip)**
(unos 400 MB: trae su propio navegador moderno, porque el de esas PCs es demasiado viejo para la app)

Funciona en Windows 7 con Service Pack 1, 8 y 8.1, de 32 o de 64 bits, y también en Windows 10/11. Los pasos son los mismos de arriba
(descomprimir en `C:\`, ejecutar `Instalar.bat`). Todo su código y su explicación están en la carpeta [`legacy/`](legacy/): es independiente
del paquete normal, que no se toca. Para armarlo hay que compilar antes Node 18 con el parche de Windows 7
(workflow *Construir Node 18 para Windows 7*) y luego publicarlo con *Publicar paquete de Windows viejo*.

## Dos formas de usarlo

1. **En la nube** (Vercel + Supabase): la que describe "Puesta en marcha" más abajo. Hace falta internet.
2. **Local, en una PC con Windows, sin internet** (el kiosco de este repo): el servidor y la base corren dentro de la propia PC.
   - Si el servidor **no tiene** `DATABASE_URL`, usa una base local (PGlite = PostgreSQL real guardado en la carpeta `datos/`),
     sirve también la web en `http://localhost:3000` y solo acepta conexiones de la misma PC. Crea sola su clave de sesiones.
   - Armar el paquete (en tu compu, con internet): `npm run empaquetar-windows` → `paquete-windows/Kiosco-Windows.zip`
     (incluye Node.js: en la PC no hay que instalar nada). Adentro está `LEEME.txt` con la instalación paso a paso.
   - **Copias de seguridad automáticas**: una por hora (y otra al cerrar cada turno), en `datos/copias` y, si se configura
     `copias-extra.txt`, también en un pendrive. En cada lugar quedan dos carpetas: `ultima` y `anteultima`. Si no cambió nada,
     no se hace otra. Botón "Hacer copia ahora" en Ajustes. Restaurar: `Restaurar copia.bat` (solo con datos vacíos).
   - Probarlo en cualquier PC (también Linux): `npm run local` (arma la web y prende el servidor sin `DATABASE_URL`) y abrir
     `http://localhost:3000`. Los datos quedan en `./datos` (con `DATOS_DIR=/otra/carpeta npm run local` se cambia).
     Para ver las copias sin esperar una hora: `COPIAS_CADA_MINUTOS=1 npm run local`.
   - Probarlo en un Windows real sin tener Windows: GitHub → Actions → "Probar paquete de Windows" → Run workflow.
   - Los datos solo están en esa PC: sin copias en un pendrive, si el disco se rompe se pierde todo.

## Puesta en marcha en la nube (una sola vez)

1. **Supabase:** creá un proyecto. En **SQL Editor** pegá `db/supabase.sql` → Run
   (opcional: `db/seed.sql` con productos de ejemplo).
   Si cargaste datos copiados de otra base y al vender o crear algo aparece "duplicate key", ejecutá también
   `db/arreglar_secuencias.sql` (no borra nada). Activa RLS en todas las tablas: nadie puede leer
   los datos por la API pública de Supabase; solo el servidor, que entra con el usuario `postgres`.
2. **Vercel:** New Project → este repo (Root Directory = la raíz). Ya trae `vercel.json`
   (compila la API y la web). Cargá las variables de entorno:
   - `DATABASE_URL`: Supabase → Connect → **Transaction pooler** (puerto 6543) con tu contraseña.
     Si no lo ves, el Session pooler también anda.
   - `JWT_SECRET`: una frase larga y secreta (más de 32 caracteres).
3. Cuando termine, `https://TU-PROYECTO.vercel.app/api/salud` tiene que responder `{"ok":true}`.
4. **Primer uso:** abrí la dirección en el celular. Si la base está vacía aparece un **asistente de 5 pasos**: nombre del
   local, nombre del dueño, PIN, WhatsApp para el resumen del día (opcional) y logo (opcional). Al terminar entra como dueño;
   lo que saltees se carga después en Ajustes. Aparece una sola vez. Después cargás productos y empleados desde Inventario
   y Administración. Para instalarla: botón **Instalar app** del login (en iPhone: Compartir → Agregar a inicio).
5. **Cámara:** el botón de la cámara en Venta e Inventario lee códigos de barras. Pide permiso la primera vez
   y solo funciona con HTTPS (Vercel ya lo trae).

## Desarrollo en tu compu

```
npm install
cp .env.example .env     # completá DATABASE_URL (Supabase) y JWT_SECRET
npm run dev:api          # API en http://localhost:3000
npm run dev              # web en http://localhost:5173 (le pasa /api a la API)
```

## Reglas importantes

- **Un solo dueño** y **un solo turno abierto** (una caja): lo garantizan índices únicos en la base.
- **Sesión permanente**: no vence sola. Se corta al tocar "Salir", al cambiar el PIN o al dar de baja al usuario (`version_sesion`).
- **Bloqueo de PIN**: cada 5 fallos se bloquea 30 s, después 1 min, 5 min y 10 min. El dueño puede desbloquear.
- **Pagos**: efectivo + transferencia + fiado tienen que sumar el total (lo controla la base con un CHECK).
- **Anular**: el dueño, cualquier venta; los empleados, solo las del turno abierto. Siempre con motivo.
- **Backups**: Supabase hace los suyos (Database → Backups) y además el dueño puede descargar una copia propia en
  **Ajustes → Copia de seguridad** (un `.json.gz` con todas las tablas; incluye los PIN encriptados, no compartirlo).
  Para **restaurarla**: crear una base nueva y vacía, ejecutar `db/supabase.sql`, poner su `DATABASE_URL` en el `.env` y correr
  `npm run restaurar-backup -- archivo.json.gz`. Se niega si la base ya tiene datos y carga todo en una sola transacción.
- **Resumen por WhatsApp**: el número se carga en **Ajustes → Mi kiosco**. Al cerrar el turno y en el Panel aparece un botón
  que abre WhatsApp con el resumen ya escrito (hay que tocar "Enviar"; mandarlo solo requeriría la API de pago de WhatsApp Business).
- **Si el dueño se olvida el PIN**, desde tu compu con el `.env` completo: `npm run resetear-pin-dueno -- 1234`.
  Pone el PIN nuevo, desbloquea al dueño y cierra sus sesiones. Queda en la auditoría.

## Endpoints

Todos menos `/api/salud`, `/api/auth/estado`, `/crear-dueno`, `/usuarios` y `/login` necesitan `Authorization: Bearer <token>`.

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
| GET / POST | /api/caja/movimientos | logueado | Gastos y retiros de efectivo del turno / cargar uno (`{ tipo: 'gasto'\|'retiro', monto, motivo }`; los retiros solo el dueño) |
| POST | /api/caja/movimientos/:id/anular | logueado | Quien lo cargó o el dueño, con el turno abierto |
| GET | /api/panel/precios | dueño | Historial de cambios de precio de un período (`?desde&hasta`) |
| GET | /api/backup | dueño | Descarga la copia de seguridad (`.json.gz`) |
| GET | /api/backup/ultimo | dueño | Cuándo se descargó la última |
| GET | /api/config/whatsapp | logueado | Número para el resumen (no es público) |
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
| GET | /api/panel/estado, resumen, ventas, mas-vendidos, stock-bajo, turnos, fiados | dueño | Datos del Panel (`resumen`, `ventas` y `mas-vendidos` llevan `?desde=AAAA-MM-DD&hasta=AAAA-MM-DD`) |
| GET | /api/reportes/... | dueño | ventas-por-dia, mas-vendidos, stock-bajo, auditoria, turnos |
