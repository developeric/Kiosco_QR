# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Dueños de kioscos y sus empleados, en el mostrador del local.
- **Empleados** (confirmado): poca experiencia con tecnología. Atienden clientes en fila, así que cada toque de más cuesta. Entran con nombre y PIN, venden, cobran, anulan ventas del turno y cierran la caja.
- **Dueño**: además mira cómo va el negocio (resumen, ventas, más vendidos, stock bajo, arqueo de turnos, deudas de fiados), carga inventario y administra empleados y precios. Lo hace tanto desde el celular como desde la PC.
- Se vende desde **celular y PC por igual** (confirmado): depende del kiosco y del momento.
- Uso con **poca luz o al aire libre** (confirmado): mostrador oscuro o sol sobre el celular.

## Product Purpose
Sistema de punto de venta y gestión para kioscos que funciona entero desde el celular, sin necesitar una PC en el local. Existe para que un kiosco pueda vender rápido, saber cuánta plata tiene en la caja y no perder el control de stock, fiados y empleados. Éxito: una venta en pocos toques, un arqueo que cierra, y un dueño que ve el estado del negocio sin estar presente.

## Positioning
Se va a **ofrecer a otros kioscos** (confirmado: es un producto, no solo para un local). Diferencia hoy, a confirmar con el dueño del producto: todo en la nube (sin PC ni servidor local), instalable como app, escáner de códigos con la cámara del celular, una sola caja con turnos y relevo, fiados con cuenta corriente y empleados con PIN. Decisión abierta: cómo se separan los datos entre kioscos (hoy hay un solo negocio por instalación).

## Operating Context
- Mostrador de un kiosco: ventas chicas y muy frecuentes, de pocos productos por venta, con cola.
- Se escanean códigos de barras con lector o con la cámara; también hay "venta rápida" para productos sueltos sin código (caramelos, chicles).
- Se cobra en efectivo, transferencia, mixto (parte y parte) o fiado (con o sin entrega); el efectivo calcula vuelto.
- **Una sola caja y un solo turno abierto a la vez.** Un empleado puede cerrar el turno del anterior contando la plata (relevo), y queda registrado quién lo cerró.
- Moneda: pesos argentinos con espacio como separador de miles (`$ 1 000 000,50`). Días y horas en hora de Argentina.
- Idioma: español rioplatense, con voseo ("Escaneá", "Ingresá", "Contá la caja").

## Capabilities and Constraints
- App web instalable (PWA), React + TypeScript + Tailwind; API Node/Express; PostgreSQL en Supabase; todo en un solo proyecto de Vercel (`/api`).
- **Funciona sin internet** (desde 17/12/2026), con límites. La app abre sin conexión (service worker) y la sesión ya iniciada sigue valiendo. Sin conexión se puede **abrir el turno, cobrar ventas (efectivo, transferencia, mixto y fiado a clientes ya cargados) y deshacer una venta recién hecha**; todo queda en una cola dentro del dispositivo (IndexedDB). Al volver internet la app **pregunta** si subir lo pendiente; se sube en orden, cada operación con un uuid (no se duplica) y firmada con la sesión de quien la hizo. Lo que el servidor rechaza no se descarta: queda a la vista con su motivo. **Necesita internet**: iniciar sesión por primera vez en un aparato, cerrar el turno (antes hay que subir lo pendiente), anular ventas ya subidas, cobrar fiados, crear clientes, inventario, panel y administración. La cámara solo funciona con HTTPS.
- Cada kiosco es **una instalación propia** (su Vercel y su Supabase, clonando este proyecto como plantilla). El nombre y el logo se cambian en Administración → Mi kiosco.
- Un solo dueño por instalación. Roles: dueño (todo) y empleado (caja y fiados).
- Inventario con importación y exportación por Excel y aumento masivo de precios con vista previa.
- Sesión permanente hasta tocar "Salir"; bloqueo progresivo del PIN tras 5 fallos.
- Anular ventas siempre pide motivo; las ventas no se borran.
- Decisión abierta: multi-kiosco (varios negocios en una misma base) todavía no existe.

## Brand Commitments
- Nombre de producto **sin definir**: hoy la app se muestra como "Kiosco" y "Mi kiosco" (provisorio).
- Voz: cercana y directa, voseo rioplatense, frases cortas. Se infiere del texto actual de la app, sin guía de marca escrita.
- Marca visual (17/12/2026): un local con toldo a rayas blanco y ámbar sobre azul `#1d4ed8` (`src/components/Logo.tsx`, `public/favicon.svg`, íconos de la app instalada). El **nombre** sigue provisorio ("Kiosco"): al elegir uno definitivo hay que cambiar textos, `manifest.webmanifest` y `index.html`.

## Evidence on Hand
- Datos de ejemplo en `db/seed.sql` y datos de prueba reales en la base de Supabase (productos, un dueño, turnos).
- No hay testimonios, métricas de uso ni clientes reales todavía: no inventarlos.

## Product Principles
1. **Vender es lo más rápido de la app.** Cobrar tiene que costar el menor número de toques posible; lo demás se aparta.
2. **Obvio sin explicación.** Un empleado nuevo con poca práctica debe entender cada pantalla sin manual ni capacitación.
3. **Legible en condiciones malas.** Contraste alto y zonas táctiles grandes, pensando en poca luz y sol directo.
4. **Mismo producto en celular y PC.** Cada tamaño tiene su propia disposición, pero ninguno es una versión recortada del otro.
5. **La plata tiene que cerrar.** Los montos, el vuelto, el arqueo y las anulaciones son claros y a prueba de errores; nada se cambia en silencio.

## Accessibility & Inclusion
- Usuarios con poca experiencia técnica: lenguaje simple, acciones destructivas con confirmación y motivo, mensajes de error que dicen qué hacer.
- Poca luz o luz solar fuerte: alto contraste y objetivos táctiles grandes (modo oscuro disponible).
- No hay un estándar formal exigido (por ejemplo WCAG) establecido todavía: decisión abierta.
