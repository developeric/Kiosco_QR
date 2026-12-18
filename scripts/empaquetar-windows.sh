#!/usr/bin/env bash
# Arma la carpeta lista para copiar a la PC con Windows (con Node.js incluido: no hay que instalar nada) y la comprime.
# Uso (en la raíz del proyecto, con internet):   bash scripts/empaquetar-windows.sh
# Resultado: paquete-windows/Kiosco-Windows.zip
set -euo pipefail
cd "$(dirname "$0")/.."

NODE_MAYOR=22
SALIDA=paquete-windows
CARPETA="$SALIDA/Kiosco"

echo "1/6 Compilando la web y el servidor..."
npm run build >/dev/null
npm run build:api >/dev/null

echo "2/6 Preparando la carpeta..."
rm -rf "$CARPETA" && mkdir -p "$CARPETA/app"
cp -r dist "$CARPETA/app/dist"
mkdir -p "$CARPETA/app/server" && cp -r server/dist "$CARPETA/app/server/dist"
mkdir -p "$CARPETA/app/db" && cp db/supabase.sql "$CARPETA/app/db/"
cp package.json package-lock.json "$CARPETA/app/"
cp windows/* "$CARPETA/"
cp manuales/09-Pasar-a-internet.pdf "$CARPETA/Pasar a internet.pdf"   # la guía con formato (el .txt es la misma, para abrirla en cualquier PC)
date +%F > "$CARPETA/fecha-paquete.txt"   # la usa revisar.ps1 para avisar si la fecha de la PC está atrasada

echo "3/6 Instalando solo las dependencias que usa el servidor..."
(cd "$CARPETA/app" && npm ci --omit=dev --ignore-scripts --silent)

echo "4/6 Descargando Node.js $NODE_MAYOR para Windows (queda dentro del paquete)..."
CACHE="$SALIDA/.cache"; mkdir -p "$CACHE"
ARCHIVO=$(curl -fsSL "https://nodejs.org/dist/latest-v${NODE_MAYOR}.x/SHASUMS256.txt" | grep 'win-x64.zip' | awk '{print $2}')
if [ ! -f "$CACHE/$ARCHIVO" ]; then curl -fsSL "https://nodejs.org/dist/latest-v${NODE_MAYOR}.x/$ARCHIVO" -o "$CACHE/$ARCHIVO"; fi
curl -fsSL "https://nodejs.org/dist/latest-v${NODE_MAYOR}.x/SHASUMS256.txt" | grep " $ARCHIVO" | (cd "$CACHE" && sha256sum -c - >/dev/null) || { echo "El archivo de Node no coincide con su firma"; exit 1; }
unzip -q -o "$CACHE/$ARCHIVO" -d "$CACHE/extraido"
mkdir -p "$CARPETA/node" && cp "$CACHE/extraido/${ARCHIVO%.zip}/node.exe" "$CARPETA/node/"

echo "5/6 Comprimiendo..."
rm -f "$SALIDA/Kiosco-Windows.zip"
python3 - <<PY
import os, zipfile
base = "$SALIDA"
with zipfile.ZipFile(base + "/Kiosco-Windows.zip", "w", zipfile.ZIP_DEFLATED, compresslevel=6) as z:
    for raiz, _, archivos in os.walk(base + "/Kiosco"):
        for a in archivos:
            ruta = os.path.join(raiz, a)
            z.write(ruta, os.path.relpath(ruta, base))
PY

echo "6/6 Listo: $SALIDA/Kiosco-Windows.zip ($(du -h "$SALIDA/Kiosco-Windows.zip" | cut -f1))"
echo "Copiala a la PC (pendrive o descarga), descomprimila en C:\\ y seguí LEEME.txt"
