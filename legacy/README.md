# Paquete para Windows viejos (7, 8 y 8.1; 32 y 64 bits)

Carpeta **independiente** del resto del proyecto: el paquete normal (`windows/`, `scripts/empaquetar-windows.sh`, Windows 10/11 de 64 bits)
no depende de nada de acá y no se modificó.

**Descarga:** https://github.com/developeric/Kiosco_QR/releases/download/windows-viejo/Kiosco-Windows-Viejo.zip

## Qué cambia respecto al paquete normal

| | Paquete normal | Paquete viejo |
|---|---|---|
| Windows | 10 / 11, 64 bits | 7 SP1, 8, 8.1, 10, 11; **32 y 64 bits** |
| Node | 22 oficial | 18.20.2 oficial **+ parche de 3 archivos** (`parches/node18-win7.patch`), compilado en GitHub Actions en 32 y 64 bits |
| Navegador | el de la PC (Edge/Chrome) | [Supermium](https://github.com/win32ss/supermium) 150 (Chromium moderno para Windows viejos), portable dentro del zip |
| Revisión previa | `revisar.ps1` (PowerShell) | `revisar.vbs` (Windows 7 no trae PowerShell moderno) |
| Tamaño | ~120 MB | ~400 MB (lleva dos navegadores y dos Node, para 32 y 64 bits) |

La app (web y servidor) es **exactamente la misma**: no se reescribió para navegadores viejos. Chrome 109, el último que corre en Windows 7,
no puede dibujarla (usa CSS moderno), por eso el paquete trae su propio navegador y abre el kiosco en su propia ventana.

## Cómo se arma

1. **Node para Windows 7** (una sola vez, o al cambiar el parche): Actions → *Construir Node 18 para Windows 7*.
   Descarga Node 18.20.2 oficial, aplica `parches/node18-win7.patch`, compila en 32 y 64 bits, comprueba que corra la app completa
   (ventas, cierre de turno, corte brusco) y lo publica en la versión `node18-win7`. Hay que copiar las huellas SHA-256 que muestra
   a `huellas.txt`.
2. **Probar:** Actions → *Probar paquete de Windows viejo* (en Windows moderno, 32 y 64 bits; GitHub no ofrece Windows 7).
3. **Publicar:** Actions → *Publicar paquete de Windows viejo* (reemplaza el archivo de la versión `windows-viejo`; el enlace no cambia).

En una compu con Linux: `bash legacy/empaquetar-windows-viejo.sh` (con `node18-win7` ya publicada) deja el zip en `paquete-windows-viejo/`.

## Qué NO se pudo probar
- Windows 7 / 8 reales (no hay forma gratuita de correrlos en GitHub Actions). Se prueba el Node 32/64 bits y el navegador en Windows moderno.
- PCs con procesador sin SSE3 (anteriores a 2005) o con Windows 7 sin Service Pack 1.
