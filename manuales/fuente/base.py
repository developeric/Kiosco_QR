# Base para armar los manuales en PDF: estilos y pequeñas funciones que devuelven HTML.
# El texto de los manuales está en contenido.py; el armado de cada PDF, en generar.py.
from html import escape

CSS = """
@page { size: A4; margin: 16mm 16mm 20mm 16mm; }
* { box-sizing: border-box; }
html { font-family: 'Noto Sans', 'DejaVu Sans', sans-serif; font-size: 10.4pt; color: #1e293b; line-height: 1.5; }
body { margin: 0; }
h1 { font-size: 21pt; line-height: 1.2; margin: 0 0 4mm; padding-bottom: 2.5mm; border-bottom: 3px solid #1d4ed8; color: #0f172a; break-after: avoid; }
h2 { font-size: 14pt; margin: 7mm 0 2.5mm; color: #1d4ed8; break-after: avoid; }
h3 { font-size: 11.2pt; margin: 5mm 0 1.5mm; color: #0f172a; break-after: avoid; }
p { margin: 0 0 2.6mm; }
ul, ol { margin: 0 0 3mm; padding-left: 6mm; }
li { margin-bottom: 1.2mm; }
.seccion { break-before: page; }
.seccion.primera { break-before: auto; }
b.btn { display: inline-block; padding: 0 2mm; border: 1px solid #94a3b8; border-radius: 1.6mm; background: #f1f5f9; font-weight: 600; white-space: nowrap; line-height: 1.35; }
b.menu { color: #1d4ed8; }
code, .ruta { font-family: 'DejaVu Sans Mono', monospace; font-size: 9.2pt; background: #f1f5f9; padding: 0 1.2mm; border-radius: 1mm; }
ol.pasos { list-style: none; counter-reset: p; padding-left: 0; }
ol.pasos > li { counter-increment: p; position: relative; padding-left: 9mm; margin-bottom: 2.4mm; break-inside: avoid; }
ol.pasos > li::before { content: counter(p); position: absolute; left: 0; top: 0.3mm; width: 6.2mm; height: 6.2mm; border-radius: 50%; background: #1d4ed8; color: #fff; font-weight: 700; font-size: 9pt; text-align: center; line-height: 6.2mm; }
figure { margin: 3mm 0 4mm; break-inside: avoid; }
figure img { width: 100%; display: block; margin-left: auto; margin-right: auto; border: 1px solid #cbd5e1; border-radius: 2mm; }
figure.chica img { width: 55%; }
figure.media img { width: 80%; }
figcaption { font-size: 9pt; color: #475569; margin-top: 1.4mm; }
ol.leyenda { list-style: none; counter-reset: l; padding-left: 0; margin: 2mm 0 0; font-size: 9.6pt; columns: 2; column-gap: 8mm; }
ol.leyenda > li { counter-increment: l; position: relative; padding-left: 7mm; margin-bottom: 1.2mm; break-inside: avoid; }
ol.leyenda > li::before { content: counter(l); position: absolute; left: 0; top: 0.2mm; width: 5mm; height: 5mm; border-radius: 50%; background: #dc2626; color: #fff; font-weight: 700; font-size: 8pt; text-align: center; line-height: 5mm; }
.aviso { border-left: 4px solid; border-radius: 1.5mm; padding: 2.4mm 3.5mm; margin: 3mm 0; break-inside: avoid; font-size: 10pt; }
.aviso p:last-child { margin-bottom: 0; }
.aviso .t { font-weight: 700; display: block; margin-bottom: 0.6mm; }
.tip { background: #eff6ff; border-color: #2563eb; } .tip .t { color: #1d4ed8; }
.ojo { background: #fffbeb; border-color: #d97706; } .ojo .t { color: #b45309; }
.no { background: #fef2f2; border-color: #dc2626; } .no .t { color: #b91c1c; }
.ok { background: #f0fdf4; border-color: #16a34a; } .ok .t { color: #15803d; }
table { border-collapse: collapse; width: 100%; margin: 2.5mm 0 4mm; font-size: 9.6pt; }
th, td { border: 1px solid #cbd5e1; padding: 1.6mm 2.4mm; text-align: left; vertical-align: top; }
th { background: #e2e8f0; }
tr { break-inside: avoid; }
.portada { height: 245mm; display: flex; flex-direction: column; justify-content: center; break-after: page; }
.portada .banda { background: #1d4ed8; color: #fff; padding: 14mm 12mm; border-radius: 4mm; }
.portada .banda .sup { font-size: 11pt; letter-spacing: 1.5pt; text-transform: uppercase; opacity: .85; }
.portada .banda h1 { color: #fff; border: 0; font-size: 30pt; margin: 3mm 0 3mm; padding: 0; }
.portada .banda .sub { font-size: 13pt; opacity: .95; }
.portada .pie { margin-top: 12mm; font-size: 10.5pt; color: #475569; }
.portada .pie p { margin-bottom: 2mm; }
.indice { columns: 2; column-gap: 10mm; font-size: 10.4pt; }
.indice a { color: #1e293b; text-decoration: none; }
.indice li { margin-bottom: 1mm; }
.indice .doc { font-weight: 700; color: #1d4ed8; margin-top: 3mm; break-after: avoid; list-style: none; margin-left: -6mm; }
.dos { display: grid; grid-template-columns: 1fr 1fr; gap: 6mm; }
.consola { font-family: 'DejaVu Sans Mono', monospace; font-size: 8.6pt; background: #111827; color: #e5e7eb; border-radius: 2mm; padding: 3mm 4.5mm; white-space: pre; margin: 2.5mm 0 4mm; line-height: 1.5; break-inside: avoid; }
.arbol { font-family: 'DejaVu Sans Mono', monospace; font-size: 9pt; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 2mm; padding: 2.5mm 4mm; white-space: pre; margin: 2.5mm 0 4mm; line-height: 1.45; break-inside: avoid; }
.hoja p { margin-bottom: 1.6mm; }
"""


PCT = {}  # ancho (en %) de cada captura en la página; lo completa generar.py


def esc(t):
    return escape(t, quote=False)


def btn(texto):
    """Nombre de un botón tal como se lee en la pantalla."""
    return f'<b class="btn">{esc(texto)}</b>'


def menu(texto):
    """Nombre de una opción de menú."""
    return f'<b class="menu">{esc(texto)}</b>'


def p(html):
    return f"<p>{html}</p>"


def lista(items):
    return "<ul>" + "".join(f"<li>{i}</li>" for i in items) + "</ul>"


def pasos(items):
    return '<ol class="pasos">' + "".join(f"<li>{i}</li>" for i in items) + "</ol>"


def aviso(tipo, titulo, html):
    return f'<div class="aviso {tipo}"><span class="t">{esc(titulo)}</span>{html}</div>'


def tip(html, titulo="Tip"):
    return aviso("tip", titulo, p(html))


def ojo(html, titulo="Ojo"):
    return aviso("ojo", titulo, p(html))


def no(html, titulo="Importante"):
    return aviso("no", titulo, p(html))


def tabla(cabeza, filas, anchos=None):
    anchos = anchos or [None] * len(cabeza)
    c = "".join(f'<th style="width:{w}%">{h}</th>' if w else f"<th>{h}</th>" for h, w in zip(cabeza, anchos))
    f = "".join("<tr>" + "".join(f"<td>{x}</td>" for x in fila) + "</tr>" for fila in filas)
    return f"<table><tr>{c}</tr>{f}</table>"


def fig(img, leyenda_pie, marcas=None, tam=""):
    """Captura de pantalla con pie y, si tiene números rojos, la lista de lo que significa cada uno."""
    ley = ""
    if marcas:
        ley = '<ol class="leyenda">' + "".join(f"<li>{m}</li>" for m in marcas) + "</ol>"
    clase = f' class="{tam}"' if tam else ""
    estilo = f' style="width:{PCT[img]}%"' if img in PCT and not tam else ""
    centro = ' style="margin-left:auto;margin-right:auto"'
    return f'<figure{clase}><img src="img/{img}.jpg"{estilo or ""} alt="{esc(leyenda_pie)}"><figcaption>{esc(leyenda_pie)}</figcaption>{ley}</figure>'


def seccion(id_, titulo, cuerpo, primera=False):
    clase = "seccion primera" if primera else "seccion"
    return f'<section class="{clase}" id="{id_}"><h1>{esc(titulo)}</h1>{cuerpo}</section>'


def portada(titulo, subtitulo, para):
    return (
        '<div class="portada"><div class="banda"><div class="sup">Kiosco · Guía del usuario</div>'
        f'<h1>{esc(titulo)}</h1><div class="sub">{esc(subtitulo)}</div></div>'
        f'<div class="pie"><p><b>Para quién es:</b> {esc(para)}</p>'
        "<p>Lo que se explica del sistema se probó funcionando. Los nombres de botones y pantallas están escritos "
        "tal cual aparecen. Los datos de las capturas (productos, clientes, nombres) son de ejemplo.</p>"
        "<p>Diciembre de 2026</p></div></div>"
    )


def documento(titulo, cuerpo):
    return f'<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>{esc(titulo)}</title><style>{CSS}</style></head><body>{cuerpo}</body></html>'
