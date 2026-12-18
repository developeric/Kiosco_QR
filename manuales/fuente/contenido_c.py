# -*- coding: utf-8 -*-
"""Guía para pasar el Kiosco de la PC (sin internet) a internet (Supabase + Vercel). Es la misma guía que PASAR-A-INTERNET.txt."""
from base import btn, fig, lista, no, ojo, p, pasos, seccion, tabla, tip

LINK_REPO = "https://github.com/developeric/Kiosco_QR"


def pasar_a_internet():
    cuerpo = (
        p("Hoy el sistema funciona <b>solo en la PC del kiosco, sin internet</b>. Si más adelante la PC tiene internet y se quiere ver el Kiosco también desde el celular, se puede <b>subir a la nube</b>: pasa a vivir en <b>Supabase</b> (la base de datos) y <b>Vercel</b> (la página), dos servicios con plan gratuito. Todos los datos (productos, ventas, clientes, empleados y PIN) se copian y siguen iguales.")
        + tip(
            "Lo que se probó de punta a punta en una base PostgreSQL real: crear las tablas con <code>supabase.sql</code>, pasar los datos con <code>Pasar a internet.bat</code> y arrancar el sistema sobre esa base (mismos productos, ventas, deudas y PIN). "
            "Las pantallas de Supabase, GitHub y Vercel las manejan ellos y pueden cambiar de aspecto o de nombres de botones: si algo no coincide, buscá la opción parecida.",
            "Qué está probado",
        )
        + "<h2>Antes de empezar</h2>"
        + lista(
            [
                "Hace falta <b>internet estable</b> en el local, una cuenta de correo y unas 2 horas la primera vez.",
                "Hacerlo con el negocio <b>cerrado y sin turno abierto</b> (por ejemplo, al cerrar el día). Mientras se hace, no vender.",
                "Cuando termina, se usa <b>solo el sistema de internet</b>. El de la PC queda apagado y guardado como respaldo. <b>Los dos no se sincronizan</b>: lo que se venda en uno no aparece en el otro.",
                "Anotá en un cuaderno (y no compartas): la contraseña de Supabase y los datos de las cuentas de GitHub, Supabase y Vercel.",
            ]
        )
        + ojo(
            "<b>Vercel:</b> su plan gratuito (<i>Hobby</i>) es para uso <b>no comercial</b>. Un kiosco es un negocio, así que Vercel puede pedir un plan pago (<i>Pro</i>). Es una decisión de quien paga el sistema.<br>"
            "<b>Supabase:</b> el plan gratuito <b>pausa</b> el proyecto si pasa una semana casi sin uso (se reactiva desde su panel y no se pierden datos). Si el kiosco se usa todos los días, no pasa.<br>"
            "Las condiciones pueden cambiar: revisalas antes en <i>supabase.com/pricing</i> y <i>vercel.com/pricing</i>.",
            "Costos y condiciones",
        )
        + "<h2>Resumen de los pasos</h2>"
        + tabla(
            ["#", "Dónde", "Qué se hace"],
            [
                ["1", "El Kiosco de la PC", "Descargar la copia de seguridad"],
                ["2", "Supabase", "Crear el proyecto y la contraseña de la base"],
                ["3", "Supabase", "Crear las tablas (pegar <code>supabase.sql</code>)"],
                ["4", "Supabase", "Copiar la dirección de conexión (<i>Transaction pooler</i>)"],
                ["5", "La PC", "Pasar los datos con <code>Pasar a internet.bat</code>"],
                ["6", "GitHub", "Hacer una copia propia del sistema (<i>Fork</i>)"],
                ["7", "Vercel", "Publicar con dos variables: <code>DATABASE_URL</code> y <code>JWT_SECRET</code>"],
                ["8", "Navegador", "Comprobar que anda y que están los datos"],
                ["9", "Celular y PC", "Usarlo, y apagar el sistema viejo de la PC"],
            ],
            [8, 22, 70],
        )
        + seccion_pasos()
    )
    return seccion("pasar-a-internet", "Pasar el Kiosco a internet", cuerpo, primera=True)


def seccion_pasos():
    return (
        "<h2>Paso 1 · Copia de seguridad del sistema actual</h2>"
        + p("Abrí el Kiosco, entrá como <b>dueño</b> y andá a <b>Ajustes → Copia de seguridad</b>.")
        + fig(
            "bk-1-copias",
            "Ajustes → Copia de seguridad",
            [
                "Cuándo fue la última copia.",
                "El sistema guarda una copia solo, cada hora, en la PC.",
                btn("Hacer copia ahora") + ": guarda una copia en la PC al instante.",
                btn("Descargar copia de seguridad") + ": baja el archivo para usar en el traspaso.",
            ],
        )
        + p("Tocá " + btn("Descargar copia de seguridad") + ": baja un archivo <code>kiosco-backup-AAAA-MM-DD.json.gz</code> (queda en Descargas).")
        + lista(
            [
                "Guardalo también en un pendrive.",
                "Esa copia tiene los <b>PIN encriptados</b>: no la compartas con nadie.",
                "Si la PC no puede abrir el Kiosco, sirve la última copia automática: <code>C:\\Kiosco\\datos\\copias\\ultima</code>.",
            ]
        )
        + "<h2>Paso 2 · Crear la base de datos en Supabase</h2>"
        + pasos(
            [
                "Entrá a <b>supabase.com</b> y creá una cuenta (se puede entrar con Google o con GitHub).",
                "Tocá <b>New project</b>. Poné un nombre (por ejemplo <i>kiosco</i>), elegí la región más cercana (<i>South America – São Paulo</i>) y una <b>contraseña de la base de datos</b>.",
                "Esperá unos minutos a que el proyecto termine de crearse.",
            ]
        )
        + no("La contraseña tiene que ser de <b>solo letras y números</b> (sin símbolos como @ # % /), de 12 caracteres o más. Si lleva símbolos, la dirección de conexión se rompe. Anotala: se usa en el paso 4.", "Contraseña")
        + "<h2>Paso 3 · Crear las tablas</h2>"
        + pasos(
            [
                "En Supabase, en el menú de la izquierda: <b>SQL Editor</b> → <b>New query</b>.",
                "Abrí con el Bloc de notas el archivo <code>C:\\Kiosco\\app\\db\\supabase.sql</code>, seleccioná todo (<b>Ctrl+A</b>), copiá (<b>Ctrl+C</b>), pegalo en Supabase (<b>Ctrl+V</b>) y tocá <b>Run</b>.",
                "Tiene que decir <i>Success. No rows returned</i>.",
            ]
        )
        + tip("No cargues datos de ejemplo: no hace falta, y el paso 5 solo funciona si las tablas están vacías.")
        + "<h2>Paso 4 · Copiar la dirección de conexión</h2>"
        + pasos(
            [
                "En Supabase, tocá el botón <b>Connect</b> (arriba) y elegí <b>Transaction pooler</b> (puerto <b>6543</b>).",
                "Copiá la dirección. Se ve así: <code>postgresql://postgres.XXXXXXXX:[YOUR-PASSWORD]@aws-0-xxxx.pooler.supabase.com:6543/postgres</code>",
                "Reemplazá <code>[YOUR-PASSWORD]</code> por la contraseña del paso 2 (<b>sin los corchetes</b>) y guardá el resultado en un Bloc de notas. Esa es la <code>DATABASE_URL</code>. <b>Es secreta.</b>",
            ]
        )
        + "<h2>Paso 5 · Pasar los datos</h2>"
        + pasos(
            [
                "Arrastrá el archivo de la copia (paso 1) encima de <b>Pasar a internet.bat</b> (está en <code>C:\\Kiosco</code>).",
                "Pegá la dirección del paso 4 (en la ventana negra se pega con <b>clic derecho</b>) y apretá Enter.",
                "Tiene que terminar con <i>Listo: se restauraron … filas</i>.",
                "La misma ventana muestra una <b>clave de sesiones</b> larga (<code>JWT_SECRET</code>). Copiala y guardala: se usa en el paso 7.",
            ]
        )
        + tip("Esto <b>no borra ni cambia</b> nada de la PC: solo copia los datos a internet. Si algo sale mal, se puede repetir creando otro proyecto en Supabase.")
        + "<h2>Paso 6 · Una copia propia del sistema en GitHub</h2>"
        + pasos(
            [
                "Creá una cuenta en <b>github.com</b> (gratis).",
                f"Abrí <b>{LINK_REPO.replace('https://', '')}</b> y tocá <b>Fork</b> → <b>Create fork</b>. Eso crea <i>tu</i> copia del sistema. Más adelante sirve también para recibir mejoras (<b>Sync fork</b>).",
            ]
        )
        + "<h2>Paso 7 · Publicar en Vercel</h2>"
        + pasos(
            [
                "Entrá a <b>vercel.com</b> con <b>Continue with GitHub</b>.",
                "<b>Add New…</b> → <b>Project</b> → elegí tu copia <b>Kiosco_QR</b> → <b>Import</b>. No cambies nada de la configuración: ya viene lista.",
                "Abrí <b>Environment Variables</b> y cargá <b>dos variables</b>.",
                "Tocá <b>Deploy</b> y esperá unos minutos. Al terminar te da una dirección como <code>https://kiosco-xxxx.vercel.app</code>.",
            ]
        )
        + tabla(
            ["Nombre", "Valor"],
            [
                ["<code>DATABASE_URL</code>", "La dirección del paso 4, con tu contraseña puesta"],
                ["<code>JWT_SECRET</code>", "La clave larga que mostró el paso 5"],
            ],
            [30, 70],
        )
        + "<h2>Paso 8 · Comprobar</h2>"
        + pasos(
            [
                "Abrí <code>https://TU-DIRECCION.vercel.app/api/salud</code>: tiene que mostrar <code>{\"ok\":true}</code>.",
                "Abrí <code>https://TU-DIRECCION.vercel.app</code> y entrá con los <b>mismos usuarios y PIN</b> de siempre. Tienen que estar todos los productos, ventas, clientes y empleados.",
                "Hacé una prueba chica: abrir turno, vender algo, anularlo y cerrar el turno.",
            ]
        )
        + "<h2>Paso 9 · Usarlo en el celular y en la PC</h2>"
        + lista(
            [
                "<b>Celular:</b> abrí la dirección. Android (Chrome): menú → <b>Instalar app</b>. iPhone (Safari): Compartir → <b>Agregar a inicio</b>. La cámara para leer códigos de barras funciona porque la dirección es https.",
                "<b>PC del kiosco:</b> usá esa misma dirección en el navegador (con un acceso directo, o instalándola como aplicación).",
            ]
        )
        + p("Para <b>apagar el sistema viejo</b> de la PC y no abrirlo por error:")
        + pasos(
            [
                "Ejecutá <b>Cerrar Kiosco.bat</b>.",
                "Borrá el icono <b>Kiosco</b> del escritorio.",
                "Apretá <b>Windows + R</b>, escribí <code>shell:startup</code>, Enter, y borrá <b>Kiosco (servidor)</b>.",
                "<b>No borres</b> la carpeta <code>C:\\Kiosco\\datos</code>: es el respaldo de todo lo que había hasta hoy.",
            ]
        )
        + "<h2>Después de pasar</h2>"
        + no(
            "Las copias automáticas (una por hora, y en el pendrive) eran del sistema de la PC: <b>en internet no se hacen solas</b>. Hacé una copia a mano <b>cada semana</b>: Ajustes → Copia de seguridad → <b>Descargar copia de seguridad</b>, y guardala en un pendrive. También conviene revisar qué copias ofrece el plan de Supabase elegido.",
            "Copias de seguridad",
        )
        + lista(
            [
                "Los empleados no necesitan nada nuevo: entran con su nombre y PIN desde su celular.",
                "Los empleados se siguen creando y los PIN se cambian desde Ajustes, como siempre.",
            ]
        )
        + "<h2>Si algo falla</h2>"
        + tabla(
            ["Qué pasa", "Qué hacer"],
            [
                ["Paso 5: <i>password authentication failed</i> o no conecta", "La contraseña está mal, quedó el texto <code>[YOUR-PASSWORD]</code>, o se copió <i>Direct connection</i> en vez de <i>Transaction pooler</i>. Revisá la dirección del paso 4. Si la contraseña tiene símbolos raros, cambiala en Supabase (<i>Project Settings → Database</i>) por una de letras y números."],
                ["Paso 5: <i>A la base le faltan tablas</i>", "Falta el paso 3 (pegar y ejecutar <code>supabase.sql</code>)."],
                ["Paso 5: <i>La base ya tiene datos</i>", "Ya se pasó una vez (o se cargaron datos de ejemplo). Para repetir, creá <b>otro</b> proyecto en Supabase y empezá del paso 2."],
                ["Paso 8: <code>/api/salud</code> no responde", "En Vercel → <i>Settings → Environment Variables</i> revisá <code>DATABASE_URL</code> y <code>JWT_SECRET</code>, y después <i>Deployments → Redeploy</i>."],
                ["Se perdió la clave <code>JWT_SECRET</code>", "Se puede inventar otra (una frase de más de 32 caracteres) y volver a publicar. Lo único que pasa es que todos tienen que volver a entrar con su PIN."],
                ["Algo falla ya en internet", "La carpeta <code>C:\\Kiosco\\datos</code> sigue teniendo todo hasta el día del traspaso."],
            ],
            [34, 66],
        )
    )
