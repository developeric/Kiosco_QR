# Kiosco – Panel del dueño (celular)

Web instalable (PWA) para que el dueño vea desde el celular, **solo lectura**: resumen del día, ventas
(con lo que se vendió y las anuladas), más vendidos, stock bajo, turnos con su arqueo y fiados.

Lee de **Supabase** (la copia que la PC del kiosco sube cada pocos minutos). No toca la PC ni la base local.

## Cómo está protegido

- Las tablas de Supabase no se pueden leer desde internet (RLS sin políticas): ni siquiera con la *publishable key*.
- El celular solo llama funciones `movil_*` (`db/supabase_movil.sql`). Cada una exige estar logueado con el **email del dueño** (tabla `movil_acceso`) y solo **lee**.
- Los PIN (hash) nunca salen: ninguna función los devuelve.

## Puesta en marcha (una sola vez)

1. **Supabase → SQL Editor:** abrí `db/supabase_movil.sql`, cambiá el email de la línea `INSERT INTO movil_acceso` por el del dueño y ejecutalo (después de `db/supabase.sql`).
2. **Supabase → Authentication → Users → Add user → Create new user:** el mismo email, una contraseña, y marcá *Auto Confirm User*.
3. **Supabase → Authentication → Sign In / Providers:** desactivá *Allow new users to sign up* (así nadie más puede crearse una cuenta).
4. Reiniciá el servidor del kiosco: cada copia a la nube anota la hora de la última sincronización.
5. En esta carpeta (`movil`):
   ```
   npm install
   copy .env.example .env      (completá VITE_SUPABASE_URL y VITE_SUPABASE_PUBLISHABLE_KEY)
   npm run dev
   ```
   Abrí `http://localhost:5173` (en la compu) para probar.

## Publicarla para usarla desde el celular

Hace falta que esté en internet con **HTTPS** (así se puede instalar). Lo más simple y gratis: Vercel, Netlify o Cloudflare Pages.

- Carpeta del proyecto: `movil` · Comando: `npm run build` · Carpeta de salida: `dist`
- Variables de entorno del hosting: `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY`
- `vercel.json` y `public/_redirects` ya resuelven las rutas (`/ventas`, `/fiados`…).

Después, en el celular: abrir la dirección → menú del navegador → **Agregar a la pantalla de inicio / Instalar app**.

## Estructura

```
src/
  api/        consultas a Supabase (una función por pantalla)
  components/ piezas reutilizables (tarjeta, selector de período, cargando/error…)
  features/   una carpeta por pantalla: auth, resumen, ventas, productos, turnos, fiados
  hooks/      useSesion (login) y useDatos (pedir datos)
  layout/     encabezado, franja de estado y menú de abajo
  lib/        supabase, fechas (hora de Argentina) y formato de plata
public/       íconos, manifest y service worker (para poder instalarla)
```

## Notas

- Los datos se actualizan solos cada minuto y al volver a abrir la app. Si la PC del kiosco lleva más de 30 min sin enviar datos, se muestra un aviso.
- Los días se cortan a medianoche de Argentina.
- El tema claro/oscuro se recuerda en el celular.
