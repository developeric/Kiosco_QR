#!/usr/bin/env bash
# Arma el paquete para Windows 7 / 8 / 8.1 (32 y 64 bits): trae Node 18 adaptado y un navegador moderno (Supermium).
# No toca nada del paquete normal (scripts/empaquetar-windows.sh). Resultado: paquete-windows-viejo/Kiosco-Windows-Viejo.zip
# Uso:  bash legacy/empaquetar-windows-viejo.sh
# Node: por defecto el Node 18.17.1 OFICIAL de nodejs.org (32 y 64 bits), que en Windows 7 arranca con la variable
# NODE_SKIP_PLATFORM_CHECK=1 (la pone iniciar-servidor.bat). Con NODE_PROPIO=1 usa en cambio el Node compilado por este
# repositorio con el parche de Windows 7 (versión "node18-win7", workflow "Construir Node 18 para Windows 7").
# Todo lo que se descarga se verifica con las huellas fijas de legacy/huellas.txt.
set -euo pipefail
cd "$(dirname "$0")/.."

REPO=${REPO:-developeric/Kiosco_QR}
SUPERMIUM=v150-r350
NODE_VERSION=18.17.1
SALIDA=paquete-windows-viejo
CARPETA="$SALIDA/Kiosco"
CACHE="$SALIDA/.cache"
HUELLAS=legacy/huellas.txt

huella_de() { grep -E "^$1 " "$HUELLAS" | awk '{print $2}'; }
traer() {  # traer <url> <archivo> : descarga (si no está en caché) y verifica la huella fija
  local url=$1 archivo=$2 esperada
  esperada=$(huella_de "$archivo")
  [ -n "$esperada" ] || { echo "Falta la huella de $archivo en $HUELLAS"; exit 1; }
  [ -f "$CACHE/$archivo" ] || curl -fL --retry 3 -o "$CACHE/$archivo" "$url"
  echo "$esperada  $CACHE/$archivo" | sha256sum -c - >/dev/null || { echo "ERROR: $archivo no coincide con la huella fija"; rm -f "$CACHE/$archivo"; exit 1; }
}

mkdir -p "$CACHE"
echo "1/7 Compilando la web y el servidor..."
npm run build >/dev/null
npm run build:api >/dev/null

echo "2/7 Preparando la carpeta..."
rm -rf "$CARPETA" && mkdir -p "$CARPETA/app"
cp -r dist "$CARPETA/app/dist"
mkdir -p "$CARPETA/app/server" && cp -r server/dist "$CARPETA/app/server/dist"
mkdir -p "$CARPETA/app/db" && cp db/supabase.sql "$CARPETA/app/db/"
cp package.json package-lock.json "$CARPETA/app/"
cp legacy/windows-viejo/* "$CARPETA/"
cp windows/PASAR-A-INTERNET.txt "$CARPETA/"   # la misma guía que el paquete normal
cp manuales/09-Pasar-a-internet.pdf "$CARPETA/Pasar a internet.pdf"
date +%F > "$CARPETA/fecha-paquete.txt"

echo "3/7 Instalando solo las dependencias que usa el servidor..."
(cd "$CARPETA/app" && npm ci --omit=dev --ignore-scripts --silent)

# La base de datos viene YA CREADA: crearla desde cero necesita más memoria de una vez de la que tiene un Node de 32 bits
# (en Windows de 32 bits el kiosco no arrancaba). Abrir una ya hecha sí entra. Se crea acá con el Node de esta compu.
echo "3b/7 Creando la base de datos vacía (plantilla)..."
PLANTILLA_TMP="$CACHE/plantilla-tmp"; rm -rf "$PLANTILLA_TMP"
(cd "$CARPETA/app" && env -u DATABASE_URL DATOS_DIR="$PWD/../../.cache/plantilla-tmp" node server/dist/scripts/crear-plantilla.js)
mkdir -p "$CARPETA/plantilla" && cp -r "$PLANTILLA_TMP/base" "$CARPETA/plantilla/base"
[ -f "$CARPETA/plantilla/base/PG_VERSION" ] || { echo "ERROR: la plantilla de la base no se creó bien"; exit 1; }

if [ "${NODE_PROPIO:-0}" = "1" ]; then
  echo "4/7 Node 18 compilado por este repositorio, con parche de Windows 7 (32 y 64 bits)..."
  for a in x64 x86; do
    traer "https://github.com/$REPO/releases/download/node18-win7/node-win7-$a.exe" "node-win7-$a.exe"
    mkdir -p "$CARPETA/node/$a" && cp "$CACHE/node-win7-$a.exe" "$CARPETA/node/$a/node.exe"
  done
else
  echo "4/7 Node $NODE_VERSION oficial (32 y 64 bits)..."
  for a in x64 x86; do
    archivo="node-v$NODE_VERSION-win-$a.zip"
    traer "https://nodejs.org/dist/v$NODE_VERSION/$archivo" "$archivo"
    rm -rf "$CACHE/node-$a" && unzip -q -o "$CACHE/$archivo" -d "$CACHE/node-$a"
    mkdir -p "$CARPETA/node/$a" && cp "$CACHE/node-$a/node-v$NODE_VERSION-win-$a/node.exe" "$CARPETA/node/$a/node.exe"
  done
fi

echo "5/7 Navegador Supermium $SUPERMIUM (32 y 64 bits)..."
for b in 64:x64 32:x86; do
  bits=${b%%:*}; a=${b##*:}
  archivo="supermium_150_${bits}_nonsetup.zip"
  traer "https://github.com/win32ss/supermium/releases/download/$SUPERMIUM/$archivo" "$archivo"
  mkdir -p "$CARPETA/navegador/$a" && unzip -q -o "$CACHE/$archivo" -d "$CARPETA/navegador/$a"
  rm -f "$CARPETA/navegador/$a/setup.exe"
done

echo "6/7 Comprimiendo..."
rm -f "$SALIDA/Kiosco-Windows-Viejo.zip"
python3 - <<PY
import os, zipfile
base = "$SALIDA"
with zipfile.ZipFile(base + "/Kiosco-Windows-Viejo.zip", "w", zipfile.ZIP_DEFLATED, compresslevel=6) as z:
    for raiz, carpetas, archivos in os.walk(base + "/Kiosco"):
        # Las carpetas también se guardan (aunque estén vacías): la base de datos de plantilla necesita varias vacías
        for c in carpetas:
            ruta = os.path.join(raiz, c)
            z.write(ruta, os.path.relpath(ruta, base))
        for a in archivos:
            ruta = os.path.join(raiz, a)
            z.write(ruta, os.path.relpath(ruta, base))
PY

# Control: las carpetas vacías de la plantilla tienen que estar en el zip (sin ellas la base no abre)
LISTADO=$(unzip -l "$SALIDA/Kiosco-Windows-Viejo.zip")
for d in pg_wal/archive_status pg_twophase pg_tblspc; do
  grep -q "Kiosco/plantilla/base/$d/\$" <<<"$LISTADO" || { echo "ERROR: el zip no trae la carpeta vacía $d"; exit 1; }
done
echo "7/7 Listo: $SALIDA/Kiosco-Windows-Viejo.zip ($(du -h "$SALIDA/Kiosco-Windows-Viejo.zip" | cut -f1))"
