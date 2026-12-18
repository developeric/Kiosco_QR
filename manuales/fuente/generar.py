#!/usr/bin/env python3
"""Arma los PDF de los manuales.

Uso:  python3 generar.py <carpeta con las capturas .png>
Pasos: 1) convierte las capturas a JPG liviano en img/, 2) escribe un .html por manual, 3) los imprime a PDF
(con imprimir.mjs, que necesita playwright-core: PW_PATH=/ruta/a/playwright-core/index.mjs).
"""
import os, re, subprocess, sys
from base import documento, portada, esc
import contenido_a as A
import contenido_b as B
import contenido_c as C

AQUI = os.path.dirname(os.path.abspath(__file__))
SALIDA = os.path.dirname(AQUI)  # carpeta manuales/

# (archivo, título, subtítulo, para quién, [secciones])
MANUALES = [
    ("00-Instalacion-y-primer-uso", "Instalación y primer uso", "Cómo instalar el Kiosco en Windows, el asistente de bienvenida, las copias de seguridad y qué hacer si algo falla", "El dueño, o quien instala el sistema en la PC.", [A.instalacion, A.primer_uso, A.uso_diario_instalacion]),
    ("01-Guia-rapida-mostrador", "Guía rápida del mostrador", "Una hoja para tener al lado de la caja: abrir, vender, cobrar y cerrar", "Empleados y dueño.", [B.guia_rapida]),
    ("02-Ingreso-y-caja", "Entrar, turnos y caja", "Cómo entrar con el PIN, abrir y cerrar el turno, cargar gastos y retiros, y qué hacer si la caja no coincide", "Empleados y dueño.", [A.quien_hace_que, A.ingreso, A.turnos, A.gastos_y_cierre]),
    ("03-Ventas", "Ventas", "Buscar y escanear productos, retornables y productos por kilo, cobrar de las cuatro formas y anular una venta", "Empleados y dueño.", [A.ventas, A.cobrar, A.anular]),
    ("04-Inventario", "Inventario", "Productos, precios, stock y Excel", "El dueño.", [B.inventario, B.stock, B.excel]),
    ("05-Fiados", "Fiados", "Clientes que pagan después: anotar, cobrar y consultar deudas", "Empleados y dueño.", [B.fiados]),
    ("06-Panel-del-dueno", "Panel del dueño", "Resumen, ventas, productos, caja y precios, semana por semana", "El dueño.", [B.panel]),
    ("07-Ajustes", "Ajustes", "Datos del kiosco, empleados, aumento de precios, copias de seguridad y PIN", "El dueño.", [B.ajustes]),
    ("10-Instalar-en-Windows-7", "Instalar el Kiosco en Windows 7", "Paso a paso para Windows 7, 8, 8.1 y PCs de 32 bits: revisar la PC, descomprimir, instalar y qué hacer si algo falla", "Quien instala el sistema en la PC.", [C.instalacion_windows7]),
    ("08-Preguntas-frecuentes", "Preguntas frecuentes y glosario", "Respuestas rápidas a las dudas más comunes y qué significa cada palabra", "Empleados y dueño.", [B.preguntas, B.glosario]),
    ("09-Pasar-a-internet", "Pasar el Kiosco a internet", "Cómo subir el sistema a Supabase y Vercel, sin perder datos, para verlo también en el celular", "El dueño, o quien se ocupe de la parte técnica.", [C.pasar_a_internet]),
]
COMPLETO = ("Manual-completo", "Manual completo del Kiosco", "Todo el sistema en un solo documento: instalación, caja, ventas, inventario, fiados, panel y ajustes", "Dueño y empleados.",
            [A.instalacion, A.primer_uso, A.uso_diario_instalacion, A.quien_hace_que, A.ingreso, A.turnos, A.gastos_y_cierre, A.ventas, A.cobrar, A.anular,
             B.inventario, B.stock, B.excel, B.fiados, B.panel, B.ajustes, C.pasar_a_internet, C.instalacion_windows7, B.preguntas, B.glosario])


def caja_blanca(png):
    """Rectángulo (x, y, ancho, alto) que ocupan las zonas blancas puras: la tarjeta o la ventana de la captura."""
    r = subprocess.run(["magick", png, "-fill", "black", "+opaque", "white", "-trim", "-format", "%w %h %X %Y", "info:"], capture_output=True, text=True, check=True)
    w, h, x, y = (int(v) for v in r.stdout.split())
    return x, y, w, h


def convertir_imagenes(carpeta_png):
    """Recorta cada captura alrededor de su contenido (con margen) y la guarda como JPG liviano en img/."""
    import base
    destino = os.path.join(AQUI, "img")
    os.makedirs(destino, exist_ok=True)
    n = 0
    for f in sorted(os.listdir(carpeta_png)):
        if not f.endswith(".png"):
            continue
        origen = os.path.join(carpeta_png, f)
        ancho, alto = (int(v) for v in subprocess.run(["magick", "identify", "-format", "%w %h", origen], capture_output=True, text=True, check=True).stdout.split())
        x, y, w, h = caja_blanca(origen)
        M = 70  # margen (px de la captura, que está al doble de resolución)
        x0, y0 = max(0, x - M), max(0, y - M)
        x1, y1 = min(ancho, x + w + M), min(alto, y + h + M)
        out = os.path.join(destino, f[:-4] + ".jpg")
        subprocess.run(["magick", origen, "-crop", f"{x1 - x0}x{y1 - y0}+{x0}+{y0}", "+repage", "-background", "white", "-alpha", "remove", "-resize", "1700x>", "-strip", "-quality", "86", out], check=True)
        # ancho en la página: las capturas chicas se agrandan un poco, las de pantalla completa ocupan todo el ancho
        base.PCT[f[:-4]] = int(max(38, min(100, (x1 - x0) / 2048 * 150)))
        n += 1
    print(f"{n} imágenes convertidas")


def titulos(html):
    return re.findall(r'<section class="[^"]*" id="([^"]+)"><h1>(.*?)</h1>', html)


def armar(archivo, titulo, sub, para, secciones, indice=False, con_portada=True):
    cuerpo = ""
    if con_portada:
        cuerpo += portada(titulo, sub, para)
    html_sec = []
    for i, fn in enumerate(secciones):
        h = fn()
        if not con_portada and i == 0:
            pass
        html_sec.append(h)
    if indice:
        items = ""
        for h in html_sec:
            for id_, t in titulos(h):
                items += f'<li><a href="#{id_}">{t}</a></li>'
        cuerpo += f'<section class="seccion primera"><h1>Índice</h1><ol class="indice">{items}</ol></section>'
    cuerpo += "".join(html_sec)
    ruta = os.path.join(AQUI, f"_{archivo}.html")
    open(ruta, "w", encoding="utf-8").write(documento(titulo, cuerpo))
    return ruta


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    convertir_imagenes(sys.argv[1])
    trabajos = []
    for archivo, t, s, para, secs in MANUALES:
        trabajos.append((armar(archivo, t, s, para, secs, con_portada=(archivo != "01-Guia-rapida-mostrador")), os.path.join(SALIDA, archivo + ".pdf"), t))
    archivo, t, s, para, secs = COMPLETO
    trabajos.append((armar(archivo, t, s, para, secs, indice=True), os.path.join(SALIDA, archivo + ".pdf"), t))
    # imágenes faltantes = error (así no sale un cuadro roto en el PDF)
    faltan = set()
    for ruta, _, _ in trabajos:
        for img in re.findall(r'src="img/([^"]+)"', open(ruta, encoding="utf-8").read()):
            if not os.path.exists(os.path.join(AQUI, "img", img)):
                faltan.add(img)
    if faltan:
        sys.exit("Faltan imágenes: " + ", ".join(sorted(faltan)))
    args = ["node", os.path.join(AQUI, "imprimir.mjs")]
    for ruta, pdf, t in trabajos:
        args += [ruta, pdf, t]
    subprocess.run(args, check=True)


main()
