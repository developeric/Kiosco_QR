# Sistema para kioscos

App de punto de venta para kioscos: escaneo con lector de código de barras, una caja con turnos y arqueo,
cobro en efectivo/transferencia/mixto con vuelto, fiados con cuenta corriente, inventario con Excel,
empleados con PIN y bloqueo, auditoría, backups diarios y copia en la nube (Supabase). Modo oscuro.

**Stack:** React + TypeScript + Tailwind (frontend) · Node + Express + TypeScript (API) · PostgreSQL

## Estructura

```
kiosco/
├── db/                     # schema.sql (tablas, índices, vistas) y seed.sql (datos de prueba)
├── server/                 # API (ver server/README.md)
└── src/                    # frontend
    ├── api/                # llamadas al servidor, una por tema (auth, productos, turnos, ventas)
    ├── components/         # piezas reutilizables: Modal, Mensaje, InputDinero, BotonTema...
    ├── features/           # pantallas agrupadas por funcionalidad
    │   ├── auth/           #   crear dueño, login con PIN, cambiar PIN
    │   ├── turnos/         #   abrir turno, relevo de caja, resumen, cierre
    │   ├── ventas/         #   pantalla de venta (escáner, carrito, cobro, anular...)
    │   ├── fiados/         #   clientes, deudas y pagos
    │   ├── inventario/     #   productos, stock, Excel
    │   └── administracion/ #   empleados, aumento de precios, backup y nube, mi PIN
    ├── hooks/              # useTema (modo claro/oscuro)
    ├── types/              # tipos de TypeScript compartidos
    └── utils/              # formato y lectura de montos ($ 1 000 000,50)
```

## Cómo correrlo

1. Base de datos: `psql -U postgres -d kiosco -f db/schema.sql` (y opcional `db/seed.sql` con productos de ejemplo)
2. API: en `server/`, copiar `.env.example` a `.env`, y `npm install` + `npm run dev`
3. Frontend: en la raíz, `npm install` + `npm run dev` → http://localhost:5173

La primera vez la app pide **Crear dueño**. Los empleados se crean desde Inventario → Administración.


## App del celular del dueño

En la carpeta `movil/` hay una web instalable (PWA) de solo lectura que lee de Supabase. Ver `movil/README.md` y `db/supabase_movil.sql`.


## Usar el sistema desde el celular, sin PC (caja en la nube)

Hay dos formas de trabajar y se pueden combinar:

| Modo | Dónde está la base | Sirve para |
|---|---|---|
| **PC** (como hasta ahora) | PostgreSQL en la PC del kiosco, copia a Supabase cada 5 min | Kioscos con PC; anda aunque se corte internet |
| **Nube** | Supabase es la base principal; el servidor corre en Vercel | Kioscos sin PC: se vende y se gestiona todo desde el celular |

### Pasos para el modo nube

1. **Base:** si ya ejecutaste `db/supabase.sql` y `db/supabase_movil.sql` en Supabase, ejecutá también `db/nube_principal.sql`
   (SQL Editor → pegar → Run). No borra nada.
2. **Servidor (Vercel):** New Project → este repo, con **Root Directory = `server`**. Vercel detecta Express solo
   (usa `server/server.js` y `server/vercel.json`, que compila con `npm run build`). Cargá las variables de entorno:
   - `MODO_NUBE` = `true`
   - `DATABASE_URL`: Supabase → Connect → **Transaction pooler** (puerto 6543; es el recomendado para Vercel) con tu contraseña.
     Si no lo ves, el Session pooler también anda.
   - `JWT_SECRET`: una frase larga y secreta (más de 32 caracteres).
   - `CORS_ORIGIN`: la dirección de la caja (paso 3). Se puede cargar después y volver a hacer el deploy.
   Cuando termine, `https://TU-SERVIDOR.vercel.app/api/salud` tiene que responder `{"ok":true}`.
3. **Caja (Vercel):** New Project → este repo, con **Root Directory vacío** (la raíz). Variable `VITE_API_URL` =
   `https://TU-SERVIDOR.vercel.app/api`. Después volvé al proyecto del servidor y poné la dirección de la caja en `CORS_ORIGIN`.
4. **Primer uso:** abrí la caja en el celular. Si la base está vacía te pide **crear el Dueño**; después cargás productos y
   empleados desde Inventario y Administración. Para instalarla como app: menú del navegador → "Agregar a la pantalla de inicio".
5. **Cámara:** el botón de la cámara en Venta e Inventario lee códigos de barras. Pide permiso la primera vez y solo funciona con HTTPS (Vercel ya lo trae).

El panel del dueño (`movil/`, solo lectura) sigue funcionando igual: lee las mismas tablas de Supabase.

> Alternativa: `render.yaml` publica el mismo servidor en Render (el plan gratis se duerme a los 15 minutos sin uso).
> En el login de la caja aparece el botón **Instalar app** (en iPhone explica el camino: Compartir → Agregar a inicio).
