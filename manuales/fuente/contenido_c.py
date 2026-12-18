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


LINK_VIEJO = "https://github.com/developeric/Kiosco_QR/releases/download/windows-viejo/Kiosco-Windows-Viejo.zip"


def consola(texto):
    return f'<div class="consola">{texto}</div>'


def instalacion_windows7():
    cuerpo = (
        p("Esta guía sirve para <b>Windows 7</b> (con Service Pack 1), <b>8</b>, <b>8.1</b> y para cualquier PC de <b>32 bits</b>. El paquete trae todo adentro: no hace falta internet en esa PC, ni instalar nada más, ni usar el Internet Explorer.")
        + tip(
            "El paquete se probó en Windows de 64 y de 32 bits con las mismas herramientas que lleva. En una PC con Windows 7 de verdad, <b>la primera instalación es la prueba definitiva</b>. Si algo no anda, mandá el archivo <code>C:\\Kiosco\\datos\\kiosco.log</code> a quien te dio el sistema: ahí queda escrito el motivo.",
            "Antes de empezar",
        )
        + "<h2>1 · Lo que necesita la PC</h2>"
        + tabla(
            ["Qué", "Mínimo", "Cómo mirarlo"],
            [
                ["Windows", "7 con <b>Service Pack 1</b>, 8 u 8.1 (32 o 64 bits)", "Paso 2"],
                ["Memoria (RAM)", "2 GB recomendado. Con menos de 2 GB anda más lento; con menos de 1,5 GB, muy lento", "Paso 2"],
                ["Espacio en disco", "<b>3 GB libres</b> (el zip pesa unos 500 MB y descomprimido ocupa unos 1,2 GB)", "Equipo → clic derecho en el disco C: → Propiedades"],
                ["Procesador", "Cualquiera posterior a 2005 (con SSE3). El navegador del paquete lo necesita", "—"],
                ["Fecha y hora", "<b>Correctas.</b> Las PCs viejas las pierden cuando se gasta la pila de la placa", "Reloj de la barra de tareas"],
            ],
            [18, 54, 28],
        )
        + "<h2>2 · Ver qué Windows tiene la PC</h2>"
        + pasos(
            [
                "Tocá <b>Inicio</b>, hacé <b>clic derecho</b> en <b>Equipo</b> y elegí <b>Propiedades</b>.",
                "Mirá la línea <b>Edición de Windows</b>: tiene que decir <b>Windows 7</b> y, debajo, <b>Service Pack 1</b>.",
                "Mirá <b>Tipo de sistema</b>: dice <b>32 bits</b> o <b>64 bits</b>. Anotalo (el paquete elige solo la versión correcta, pero sirve saberlo). Ahí también aparece la <b>memoria instalada</b>.",
            ]
        )
        + no(
            "Si <b>no</b> dice Service Pack 1, el instalador se frena. Hay que instalarlo desde <b>Windows Update</b> (Panel de control). Si en esa PC Windows Update ya no funciona, no se puede instalar el Kiosco ahí: usá otra PC.",
            "Service Pack 1",
        )
        + "<h2>3 · Conseguir el archivo</h2>"
        + p(f"El archivo se llama <b>Kiosco-Windows-Viejo.zip</b> (unos 500 MB). Se baja de:")
        + f'<div class="arbol" style="white-space:normal;word-break:break-all">{LINK_VIEJO}</div>'
        + tip(
            "<b>Lo más seguro es bajarlo en otra computadora moderna y pasarlo con un pendrive.</b> Los navegadores viejos de Windows 7 suelen no poder abrir las páginas actuales y la descarga puede fallar. Si la PC con Windows 7 baja bien el archivo, también sirve."
        )
        + "<h2>4 · Descomprimir en C:\\</h2>"
        + pasos(
            [
                "Copiá el zip al escritorio de la PC (o dejalo en el pendrive).",
                "<b>Clic derecho</b> sobre <b>Kiosco-Windows-Viejo.zip</b> → <b>Extraer todo…</b>",
                "En <b>Seleccionar un destino</b>, <b>borrá lo que dice y escribí</b> <code>C:\\</code> (solo eso). Dejá tildado <i>Mostrar archivos extraídos al finalizar</i> y tocá <b>Extraer</b>.",
                "Esperá: son más de 11.000 archivos y en una PC lenta tarda varios minutos. No lo interrumpas.",
                "Al terminar tiene que existir la carpeta <code>C:\\Kiosco</code>, con adentro <code>app</code>, <code>node</code>, <code>navegador</code>, <code>Instalar.bat</code> y <code>LEEME.txt</code>.",
            ]
        )
        + ojo(
            "La carpeta tiene que quedar <b>exactamente</b> en <code>C:\\Kiosco</code>, no dentro de Descargas ni del Escritorio, ni como <code>C:\\Kiosco-Windows-Viejo\\Kiosco</code>. Si quedó mal, <b>movela</b> a <code>C:\\Kiosco</code> antes de instalar. Ahí se guardan después todos los datos del negocio.",
            "Dónde queda la carpeta",
        )
        + "<h2>5 · Instalar</h2>"
        + pasos(
            [
                "Abrí <code>C:\\Kiosco</code> y hacé <b>doble clic en Instalar.bat</b>.",
                "Se abre una ventana negra que <b>revisa la PC</b> y muestra una lista. Esperá a que termine.",
                "Si todo está bien, crea el icono <b>Kiosco</b> en el escritorio, hace que el sistema se prenda solo cada vez que arranca Windows, y <b>abre el Kiosco</b>.",
                "Cuando diga <i>Presione una tecla para continuar</i>, apretá una tecla: se cierra la ventana negra.",
            ]
        )
        + p("Así se ve la revisión cuando está todo en orden (los datos de tu PC van a ser otros):")
        + consola(
            "  === Kiosco: instalacion (Windows 7 / 8 / 8.1) ===\n\n"
            "  Revisando que esta PC pueda correr el Kiosco...\n\n"
            "  [ OK ] Microsoft Windows 7 Professional - 64 bits\n"
            "  [ OK ] Se puede guardar datos en C:\\Kiosco\\datos\n"
            "  [ OK ] Carpeta bien ubicada (C:\\Kiosco)\n"
            "  [ OK ] Puerto 3000 libre\n"
            "  [ OK ] Memoria: 4 GB\n"
            "  [ OK ] Espacio libre en disco: 120 GB\n"
            "  [ OK ] Fecha y hora de la PC: 18/12/2026 10:30:00 (verificala: tiene que ser la de hoy)\n\n"
            "  Todo en orden."
        )
        + tabla(
            ["Marca", "Qué significa"],
            [
                ["<b>[ OK ]</b>", "Esa parte está bien."],
                ["<b>[ !! ]</b>", "Aviso: <b>se puede instalar igual</b>, pero conviene mirarlo (por ejemplo poca memoria, o la carpeta fuera de C:\\Kiosco)."],
                ["<b>[ XX ]</b>", "Problema: <b>la instalación se frena</b>. Resolvé lo que dice y volvé a abrir <b>Instalar.bat</b>."],
            ],
            [16, 84],
        )
        + "<h3>Si aparece [ XX ]</h3>"
        + tabla(
            ["Mensaje", "Qué hacer"],
            [
                ["<i>Windows 7 sin el Service Pack 1</i>", "Instalá el Service Pack 1 desde Windows Update y volvé a abrir Instalar.bat."],
                ["<i>Falta el archivo node\\…\\node.exe</i> o <i>Falta la carpeta app</i>", "El zip se descomprimió mal o quedó incompleto. Borrá <code>C:\\Kiosco</code> y descomprimí de nuevo el zip entero."],
                ["<i>No se puede escribir en la carpeta…</i>", "Mové la carpeta a <code>C:\\Kiosco</code>, o hacé <b>clic derecho</b> en Instalar.bat → <b>Ejecutar como administrador</b>."],
                ["<i>Otro programa está usando el puerto 3000</i>", "Cerrá ese programa o reiniciá la PC y probá de nuevo."],
            ],
            [38, 62],
        )
        + "<h2>6 · El primer arranque</h2>"
        + pasos(
            [
                "Se abre el Kiosco <b>en su propia ventana</b> (trae su navegador adentro; no es Internet Explorer). <b>El primer arranque puede tardar hasta un minuto</b> en una PC lenta: esperá, no lo cierres.",
                "La primera vez aparece el <b>asistente de bienvenida</b> (nombre del local, dueño y PIN, WhatsApp, logo y categorías). Todo se puede omitir menos el dueño y el PIN. Está explicado en <b>00-Instalacion-y-primer-uso.pdf</b>.",
                "<b>Anotá el PIN del dueño</b> en un lugar seguro.",
            ]
        )
        + "<h2>7 · Uso de todos los días</h2>"
        + lista(
            [
                "Se abre con el icono <b>Kiosco</b> del escritorio. Si el sistema no estaba prendido, lo prende solo.",
                "También se prende y se abre solo cada vez que se inicia Windows.",
                "Si se cierra la ventana por error, se vuelve a abrir con el icono.",
                "Para apagar el sistema del todo (por ejemplo antes de copiar la carpeta): <code>C:\\Kiosco\\Cerrar Kiosco.bat</code>.",
                "El sistema guarda <b>una copia de seguridad por hora</b> y al cerrar cada turno, en <code>C:\\Kiosco\\datos\\copias</code>.",
            ]
        )
        + tip(
            "<b>Muy recomendado:</b> una copia en un pendrive. Creá un archivo de texto <code>copias-extra.txt</code> dentro de <code>C:\\Kiosco</code> con <b>una sola línea</b>: la carpeta del pendrive, por ejemplo <code>E:\\CopiasKiosco</code>. Después ejecutá <b>Cerrar Kiosco.bat</b> y abrí de nuevo el Kiosco. Si el pendrive no está enchufado, el sistema sigue funcionando.",
            "Copias en un pendrive",
        )
        + "<h2>Si algo no anda</h2>"
        + tabla(
            ["Qué pasa", "Qué hacer"],
            [
                ["Tarda mucho en abrir", "En una PC lenta el primer arranque puede tardar un minuto. Con menos de 2 GB de memoria, cerrá los otros programas."],
                ["La ventana queda en blanco o no abre", "Esperá un minuto. Si sigue igual, abrí <code>C:\\Kiosco\\datos\\kiosco.log</code> con el Bloc de notas: ahí queda escrito el motivo."],
                ["El antivirus lo bloquea o lo borra", "Agregá la carpeta <code>C:\\Kiosco</code> a las <b>excepciones</b> del antivirus y descomprimí de nuevo si faltan archivos."],
                ["Las ventas salen con fechas equivocadas", "La fecha y hora de la PC están mal. Corregilas en el reloj de Windows (y cambiá la pila de la placa si se vuelve a desajustar)."],
                ["Dice <i>El kiosco ya está abierto</i>", "Ya hay uno funcionando: abrí el icono <b>Kiosco</b>, o ejecutá <b>Cerrar Kiosco.bat</b> y abrilo de nuevo."],
                ["Se olvidó el PIN del dueño", "Pedí ayuda a quien instaló el sistema."],
                ["Hay que pasar el Kiosco a otra PC", "Descargá una copia en <b>Ajustes → Copia de seguridad</b>, instalá en la PC nueva <b>sin abrirlo</b> y arrastrá la copia encima de <b>Restaurar copia.bat</b>."],
            ],
            [34, 66],
        )
        + "<h2>Actualizar a una versión nueva</h2>"
        + pasos(
            [
                "Ejecutá <b>Cerrar Kiosco.bat</b>.",
                "Bajá el zip nuevo y descomprimilo <b>en otra carpeta</b> (por ejemplo, en el escritorio).",
                "Copiá las carpetas <code>app</code>, <code>node</code> y <code>navegador</code> del zip nuevo a <code>C:\\Kiosco</code>, reemplazando las que hay.",
                "<b>No toques la carpeta <code>datos</code></b>: ahí está todo el negocio. Abrí el Kiosco con el icono.",
            ]
        )
    )
    return seccion("instalacion-windows-7", "Instalar el Kiosco en Windows 7", cuerpo, primera=True)
