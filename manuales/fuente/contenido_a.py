# Contenido de los manuales (parte 1): instalación, primer uso, ingreso, caja y turnos, ventas.
from base import btn, menu, p, lista, pasos, tip, ojo, no, aviso, tabla, fig, seccion

LINK_NORMAL = "https://github.com/developeric/Kiosco_QR/releases/latest/download/Kiosco-Windows.zip"
LINK_VIEJO = "https://github.com/developeric/Kiosco_QR/releases/download/windows-viejo/Kiosco-Windows-Viejo.zip"


def quien_hace_que():
    return seccion(
        "roles",
        "Quién puede hacer qué",
        p("El sistema tiene dos tipos de usuario. Cada uno entra con su nombre y su PIN, y ve solamente lo que le corresponde.")
        + tabla(
            ["", "Dueño", "Empleado"],
            [
                ["Pantalla al entrar", "El Panel (resumen del negocio)", "La caja: abrir turno o vender"],
                ["Menú que ve", "Vender · Inventario · Fiados · Ajustes · Panel (Resumen, Ventas, Productos, Caja, Precios)", "Vender · Fiados · Cerrar turno"],
                ["Abrir y cerrar turno, vender, cobrar", "Sí", "Sí"],
                ["Anular una venta", "Cualquiera, de cualquier día", "Solo las del turno que está abierto"],
                ["Cargar gastos de caja", "Sí", "Sí (en su turno)"],
                ["Cargar retiros de caja", "Sí", "No"],
                ["Cambiar el precio de un producto", "Sí", "No"],
                ["Inventario, stock, Excel", "Sí", "No"],
                ["Panel, Ajustes, empleados, copias de seguridad", "Sí", "No"],
                ["Anotar fiados y cobrar deudas", "Sí", "Sí"],
            ],
        )
        + tip("Es recomendable que cada persona tenga su propio usuario: todo lo que se hace (ventas, anulaciones, cierres de caja) queda registrado a nombre de quien lo hizo."),
        primera=True,
    )


def instalacion():
    cuerpo = (
        p("El Kiosco se instala en <b>una sola PC con Windows</b> (la del mostrador). No necesita internet para funcionar: todo se guarda en esa PC, en una carpeta llamada <code>datos</code>.")
        + "<h2>1. Elegir qué archivo descargar</h2>"
        + tabla(
            ["Si la PC tiene…", "Descargá", "Tamaño"],
            [
                ["Windows 10 u 11 (64 bits)", f"<b>Kiosco-Windows.zip</b><br><span class='ruta'>{LINK_NORMAL}</span>", "unos 117 MB"],
                ["Windows 7 (con Service Pack 1), 8 u 8.1, o cualquier Windows de 32 bits", f"<b>Kiosco-Windows-Viejo.zip</b><br><span class='ruta'>{LINK_VIEJO}</span>", "unos 500 MB"],
            ],
            [30, 56, 14],
        )
        + p("<b>¿Cómo sé qué Windows tengo?</b> Hacé clic derecho en <b>Equipo</b> (o <b>Este equipo</b>) y elegí <b>Propiedades</b>: ahí aparece la versión de Windows y si es de 32 o de 64 bits.")
        + ojo(
            "El archivo para Windows viejos es grande porque trae adentro todo lo necesario (incluso su propio navegador). Si la PC tiene Windows 10 u 11 de 64 bits, usá siempre el normal.",
            "Dos archivos distintos",
        )
        + "<h2>2. Instalar (se hace una sola vez)</h2>"
        + pasos(
            [
                "Descargá el archivo <b>.zip</b> que corresponda. Queda en la carpeta <b>Descargas</b>.",
                "Hacé clic derecho sobre el .zip y elegí <b>Extraer todo…</b>. Se crea una carpeta llamada <b>Kiosco</b>.",
                "Copiá (o movés) esa carpeta <b>Kiosco</b> al disco <b>C:</b>, de modo que quede <code>C:\\Kiosco</code>. <b>No la dejes dentro de Descargas ni del Escritorio</b>: ahí se borra o se mueve por accidente.",
                "Entrá a <code>C:\\Kiosco</code> y hacé doble clic en <b>Instalar.bat</b>. El programa revisa que la PC esté lista; si algo falta, te lo dice en palabras y hay que resolverlo y volver a abrir <b>Instalar.bat</b>.",
                "Cuando termina, crea el icono <b>Kiosco</b> en el Escritorio y <b>abre el sistema</b>. Además deja configurado que el sistema se prenda y se abra solo cada vez que se inicia Windows, para no tener que abrirlo a mano.",
            ]
        )
        + ojo(
            "Si Windows muestra un cartel azul de “Windows protegió su PC”, tocá <b>Más información</b> y después <b>Ejecutar de todas formas</b>. Pasa porque el programa no tiene firma digital de una empresa. Si tiene antivirus que lo bloquea, agregá la carpeta <code>C:\\Kiosco</code> a las excepciones.",
            "Avisos de Windows o del antivirus",
        )
        + "<h3>Qué hay dentro de la carpeta</h3>"
        + '<div class="arbol">C:\\Kiosco\\\n'
        "  app\\                  el programa (no se toca)\n"
        "  node\\                 el motor del programa (no se toca)\n"
        "  datos\\                TODO tu negocio: se crea solo al abrir por primera vez\n"
        "     copias\\ultima\\        la última copia de seguridad automática\n"
        "     copias\\anteultima\\    la anterior\n"
        "     kiosco.log          si algo falla, acá queda escrito el motivo\n"
        "  Instalar.bat          instala los iconos (se usa una vez)\n"
        "  Abrir Kiosco.vbs      abre el sistema (lo que hace el icono del escritorio)\n"
        "  Cerrar Kiosco.bat     apaga el sistema\n"
        "  Restaurar copia.bat   recupera los datos desde una copia de seguridad\n"
        "  LEEME.txt             instrucciones cortas</div>"
        + no("La carpeta <code>datos</code> es el negocio entero (productos, ventas, clientes, empleados). Nunca la borres ni la reemplaces cuando actualices el sistema.")
        + "<h3>Sólo en el paquete normal (Windows 10 u 11)</h3>"
        + p("Se abre en el navegador (Chrome o Edge). Para que parezca un programa más, en el navegador tocá el menú de los tres puntos y elegí <b>Instalar Kiosco</b> (o <b>Guardar y compartir → Instalar como aplicación</b>). A partir de ahí se abre desde su propio icono, sin barra de direcciones.")
        + "<h3>Sólo en el paquete para Windows viejos</h3>"
        + p("No hay que instalar nada más: el Kiosco se abre en su propia ventana, con un navegador moderno que viene en el paquete (no usa el Internet Explorer ni el Chrome viejo de la PC). <b>El primer arranque puede tardar hasta un minuto</b> en una PC lenta. Al ejecutar <b>Instalar.bat</b> el programa también revisa la fecha de la PC, la memoria, el espacio libre y que el puerto esté disponible, y avisa si algo no está bien.")
        + tip("La <b>fecha y la hora de la PC tienen que ser las correctas</b>: las ventas se guardan con esa hora y los resúmenes del Panel dependen de ella. Las PC viejas pierden la hora cuando se gasta la pila: revisala de vez en cuando.", "Fecha y hora")
    )
    return seccion("instalacion", "Instalación en Windows", cuerpo)


def primer_uso():
    cuerpo = (
        p("La primera vez que se abre el sistema aparece un <b>asistente de 6 pasos</b>. Sirve para dejar el negocio listo. Alcanza con completar el nombre del dueño y el PIN: <b>todo lo demás se puede omitir</b> con el botón <b>Omitir</b> (arriba a la derecha) y completar más adelante.")
        + fig(
            "wiz-1-local",
            "Paso 1 de 6: el nombre del local",
            ["Nombre de tu local (aparece al entrar y en el menú). Si lo omitís, se llama “Mi kiosco” hasta que lo cambies.", "<b>Omitir</b>: salta este paso.", "<b>Siguiente</b>: pasa al paso 2."],
            tam="",
        )
        + tabla(
            ["Paso", "Qué se pide", "¿Se puede omitir?"],
            [
                ["1 · Tu local", "Nombre del kiosco", "Sí"],
                ["2 · Dueño", "Cómo te llamás (vas a ser el dueño)", "<b>No</b>"],
                ["3 · PIN", "Un PIN de 4 a 6 números, y repetirlo", "<b>No</b>"],
                ["4 · WhatsApp", "Tu número, con código de área, sin 0 ni 15 (ejemplo: 11 2345 6789). Sirve para mandarte el resumen del día.", "Sí"],
                ["5 · Logo", "Una imagen PNG o JPG para el logo (se recorta al centro y se ve redonda)", "Sí"],
                ["6 · Categorías", "Cuáles de las categorías de ejemplo querés crear", "Sí"],
            ],
            [22, 58, 20],
        )
        + fig(
            "wiz-3-pin",
            "Paso 3 de 6: el PIN del dueño",
            ["Elegí un PIN de 4 a 6 números.", "Repetilo igual.", "<b>Siguiente</b>."],
            tam="",
        )
        + no("Anotá el PIN en un lugar seguro. Se guarda cifrado y <b>no se puede volver a ver</b>: solo se puede cambiar.", "El PIN")
        + "<h2>Las categorías de ejemplo</h2>"
        + p("En el último paso aparecen 8 categorías ya tildadas. Destildá las que no quieras. Se pueden cambiar, borrar o sumar otras después desde Inventario.")
        + tabla(
            ["Categoría", "Para qué sirve"],
            [
                ["Bebidas", "Gaseosas, aguas, jugos. <b>Es la única categoría cuyos productos pueden ser retornables</b> (se cobra el envase si el cliente no trae el suyo). Las bebidas no se pueden vender por kilo."],
                ["Golosinas · Cigarrillos · Galletitas · Snacks · Almacén · Lácteos", "Categorías comunes para ordenar el inventario. Sirven también para subir precios de una categoría entera."],
                ["A granel (por peso)", "Para lo que se vende por kilo (gomitas, maníes…). Al crear un producto en esta categoría, la opción <b>Precio por kilo</b> se tilda sola."],
            ],
        )
        + fig(
            "wiz-6-categorias",
            "Paso 6 de 6: categorías. La lista sigue hacia abajo (se desplaza con la rueda del mouse).",
            ["<b>Bebidas</b> con su explicación; las demás se tildan igual.", "<b>Omitir</b>: no crea ninguna categoría por ahora.", "Resumen de lo que va a quedar pendiente.", "<b>Terminar y entrar</b>."],
            tam="",
        )
        + "<h2>Lo que omitiste queda marcado en rojo</h2>"
        + p("Si saltaste algún paso, al entrar al Panel aparece un aviso <b>“Te falta completar…”</b> con un tilde rojo por cada cosa pendiente, y un punto rojo sobre <b>Ajustes</b> en el menú. Cuando lo completás, la marca desaparece sola. También podés descartarla con la cruz (×) del aviso.")
        + fig("panel-inicial-pendiente", "El Panel recién después del asistente, con el logo pendiente (tilde rojo)", None, tam="")
    )
    return seccion("primeruso", "Primer uso: el asistente de bienvenida", cuerpo)


def uso_diario_instalacion():
    cuerpo = (
        "<h2>Cada día</h2>"
        + lista(
            [
                "Abrí el icono <b>Kiosco</b> del Escritorio. Si el sistema no estaba prendido, lo prende solo. Si ya se abrió con Windows, solo hay que mirar la ventana.",
                "Si cerrás la ventana por error, no se pierde nada: se vuelve a abrir con el icono.",
                "No hace falta hacer nada especial para apagar la PC. Si querés estar bien tranquilo, antes podés ejecutar <b>Cerrar Kiosco.bat</b>, que apaga el sistema ordenadamente.",
            ]
        )
        + "<h2>Copias de seguridad</h2>"
        + p("El sistema <b>guarda una copia de todo solo, cada hora</b> y también al cerrar cada turno. Quedan en <code>C:\\Kiosco\\datos\\copias</code>, en dos carpetas: <b>ultima</b> y <b>anteultima</b>. Si no cambió nada desde la copia anterior, no hace otra. La pantalla <b>Ajustes → Copia de seguridad</b> muestra cuándo se hizo cada una.")
        + ojo(
            "Si el disco de la PC se rompe, se pierde todo, también las copias que están en ese mismo disco. Por eso se recomienda <b>guardar copias en un pendrive</b> (ver el siguiente apartado).",
            "Las copias en el mismo disco no alcanzan",
        )
        + "<h3>Copias también en un pendrive (muy recomendado)</h3>"
        + pasos(
            [
                "En <code>C:\\Kiosco</code> creá un archivo de texto llamado <b>copias-extra.txt</b>.",
                "Escribí adentro una sola línea con la carpeta del pendrive. Ejemplo: <code>E:\\CopiasKiosco</code> (la letra puede ser otra: fijate cuál le toca a tu pendrive).",
                "Ejecutá <b>Cerrar Kiosco.bat</b> y volvé a abrir el icono <b>Kiosco</b>.",
            ]
        )
        + p("Desde ese momento las copias van a las dos carpetas. Si el pendrive no está enchufado, el sistema sigue funcionando normalmente y guarda en la otra.")
        + no("Los archivos de copia incluyen los PIN (cifrados). No los compartas ni los subas a lugares públicos.", "Cuidado con los archivos de copia")
        + "<h2>Si la PC se rompe o se cambia</h2>"
        + pasos(
            [
                "Instalá el Kiosco en la PC nueva con los pasos de arriba, <b>sin abrirlo todavía por primera vez</b>. Si ya se abrió, borrá antes la carpeta <code>datos</code>.",
                "Tomá el archivo de copia más nuevo (se llama <code>kiosco-copia-…json.gz</code> y está en la carpeta <b>ultima</b> del pendrive o de <code>datos\\copias</code>) y <b>arrastralo encima de <b>Restaurar copia.bat</b></b>.",
                "Abrí el Kiosco: vas a encontrar todos los productos, ventas, clientes y empleados.",
            ]
        )
        + "<h2>Actualizar a una versión nueva</h2>"
        + pasos(
            [
                "Ejecutá <b>Cerrar Kiosco.bat</b>.",
                "Reemplazá <b>solamente</b> las carpetas <b>app</b> y <b>node</b> por las de la versión nueva (en el paquete para Windows viejos, también la carpeta <b>navegador</b>). <b>No toques la carpeta datos.</b>",
                "Abrí el Kiosco.",
            ]
        )
        + "<h2>Problemas frecuentes</h2>"
        + tabla(
            ["Qué pasa", "Qué hacer"],
            [
                ["Dice “El kiosco ya está abierto”", "Ya hay uno funcionando: abrí el icono <b>Kiosco</b> o usá <b>Cerrar Kiosco.bat</b> y volvé a abrir."],
                ["No abre, o la ventana queda en blanco", "Esperá un minuto (en PC lentas el primer arranque tarda). Si sigue igual, abrí el archivo <code>datos\\kiosco.log</code>: ahí queda escrito el motivo."],
                ["En la pantalla de entrada dice que no se pudo conectar con el sistema", "El sistema está apagado: cerrá esa ventana y abrí de nuevo el icono <b>Kiosco</b> del Escritorio."],
                ["Las ventas o el Panel muestran horas o días raros", "Revisá la fecha y la hora de la PC."],
                ["El antivirus bloquea archivos", "Agregá la carpeta <code>C:\\Kiosco</code> a las excepciones."],
                ["Va lento", "Cerrá otros programas. Con 2 GB de memoria funciona pero justo."],
                ["Olvidé el PIN del dueño", "Pedí ayuda a quien te instaló el sistema. El PIN de un empleado, en cambio, lo cambia el dueño desde Ajustes."],
            ],
        )
    )
    return seccion("diario", "Uso diario, copias de seguridad y mantenimiento", cuerpo)


def ingreso():
    cuerpo = (
        p("Al abrir el sistema aparece la lista de usuarios. Tocá tu nombre, escribí tu PIN y entrá.")
        + fig("login-1-quien", "Pantalla de entrada: ¿Quién sos? Cada usuario muestra si es Dueño o Empleado.", None, tam="")
        + pasos(
            [
                "Tocá tu <b>nombre</b>.",
                "Escribí el <b>PIN</b>: con el teclado de la pantalla (tocando los números) o con el teclado de la PC.",
                "Tocá la flecha azul <b>Entrar</b> (o apretá Enter). Con el botón de borrar corregís; con <b>Elegir otro usuario</b> volvés a la lista.",
            ]
        )
        + fig(
            "login-2-pin",
            "Escribiendo el PIN (los números se ven como puntos)",
            None,
            tam="",
        )
        + "<h2>Si te equivocás de PIN</h2>"
        + p("El sistema avisa <i>“PIN incorrecto. Te quedan N intento(s) antes del bloqueo”</i>. Con <b>5 errores seguidos el usuario se bloquea</b> por un rato y muestra una cuenta regresiva:")
        + tabla(
            ["Bloqueo", "Tiempo de espera"],
            [["Primero", "30 segundos"], ["Segundo", "1 minuto"], ["Tercero", "5 minutos"], ["Cuarto y siguientes", "10 minutos"]],
        )
        + lista(
            [
                "El bloqueo es <b>solo de ese usuario</b>: los demás pueden seguir entrando.",
                "El dueño puede <b>desbloquear</b> a un empleado antes de que pase el tiempo, desde <b>Ajustes → Empleados</b>.",
                "Al escribir el PIN correcto, el contador de errores vuelve a cero.",
            ]
        )
        + tip("El PIN de un empleado lo cambia el dueño (Ajustes → Empleados). Los empleados no tienen pantalla propia para cambiarlo.")
    )
    return seccion("ingreso", "Entrar al sistema", cuerpo)


def turnos():
    cuerpo = (
        p("El Kiosco trabaja con <b>turnos de caja</b>. Un turno empieza cuando alguien cuenta la plata que hay en el cajón y termina cuando se vuelve a contar. Entre un momento y el otro, el sistema suma las ventas, los gastos y los retiros, y calcula cuánto efectivo <b>debería</b> haber. Así se detectan diferencias.")
        + ojo("Hay <b>una sola caja</b>: solo puede haber un turno abierto a la vez. Sin turno abierto no se puede vender ni cobrar deudas de fiados.", "Una caja, un turno")
        + "<h2>Abrir el turno</h2>"
        + p("Después de entrar, si no hay turno abierto, aparece <b>Abrir turno</b>.")
        + fig(
            "turno-6-abrir-monto",
            "Abrir turno (vista del empleado)",
            ["<b>Efectivo inicial</b>: contá los billetes y monedas del cajón y escribí el total. Si la caja está vacía, poné 0.", btn("Empezar a vender") + " abre el turno y lleva a la pantalla de venta."],
            tam="",
        )
        + p("El dueño, en esta misma pantalla, tiene además los botones <b>Panel del dueño</b>, <b>Gestionar inventario</b> y <b>Volver</b> (sale al ingreso sin abrir turno ni tocar la caja).")
        + fig("turno-7-abrir-dueno", "Abrir turno (vista del dueño)", None, tam="")
        + "<h2>Si el turno anterior quedó abierto</h2>"
        + p("Si otra persona se fue sin cerrar su turno, al entrar aparece <b>Caja en uso</b>: indica de quién es el turno y desde cuándo. Para empezar el tuyo hay que contar la plata y cerrar ese turno; <b>queda registrado que lo cerraste vos</b>.")
        + fig(
            "turno-1-caja-en-uso",
            "Caja en uso: hay un turno abierto de otra persona",
            None,
            tam="",
        )
        + pasos(
            [
                "Tocá <b>Contar la caja y cerrar ese turno</b>.",
                "Aparece el cierre de ese turno (se explica más abajo). Contá el efectivo del cajón, escribilo y tocá <b>Cerrar</b>.",
                "Al terminar, tocá <b>Abrir mi turno</b> y seguí con el efectivo inicial de tu turno.",
            ]
        )
        + fig("turno-4-despues-cierre", "Resumen del turno ajeno recién cerrado; el botón Abrir mi turno sigue con el tuyo", None, tam="")
    )
    return seccion("turnos", "Turnos de caja: abrir y reemplazar un turno", cuerpo)


def gastos_y_cierre():
    cuerpo = (
        "<h2>Gastos y retiros de caja</h2>"
        + p("Cuando sacás plata del cajón para pagar algo (el pan, un repartidor, el hielo), tenés que anotarlo: así la caja cierra justa. En la pantalla de venta, en la tarjeta <b>Este turno</b>, tocá <b>Gastos y retiros</b>.")
        + fig(
            "gastos-1-modal",
            "Cargar un gasto",
            [
                "<b>¿Cuánto sacaste?</b>",
                "<b>¿En qué se gastó?</b>: escribí al menos 3 letras.",
                "Atajos para los motivos más comunes (<b>Proveedor</b>, <b>Repartidor</b>, <b>Pan / facturas</b>, <b>Hielo</b>, <b>Limpieza</b>).",
                "El efectivo que tiene que haber en la caja ahora.",
                btn("Registrar gasto"),
            ],
        )
        + lista(
            [
                "<b>No se puede sacar más de lo que hay en la caja</b>: el sistema avisa cuánto tendría que haber.",
                "Un empleado solo puede cargar gastos en <b>su</b> turno. El dueño puede cargarlos en el turno abierto de cualquiera.",
                "Los <b>retiros</b> (plata que saca el dueño) <b>los carga solamente el dueño</b>: en el mismo cuadro aparece la opción <b>Retiro</b>, con motivos como <b>Retiro del dueño</b>, <b>Pago de sueldo</b> y <b>Llevo a depositar</b>. Muestra cuánto quedaría en la caja.",
            ]
        )
        + fig(
            "gastos-3-retiro",
            "Cargar un retiro (solo el dueño)",
            ["<b>Gasto</b>: plata del cajón que se usó para pagar algo.", "<b>Retiro</b>: plata que saca el dueño.", "Monto.", "Motivos rápidos.", btn("Registrar retiro")],
        )
        + p("Después de registrar, el cuadro muestra la lista <b>En este turno</b> con cada gasto o retiro. Si te equivocaste, el botón de anular (la papelera) lo deshace: solo puede anularlo quien lo cargó o el dueño.")
        + fig(
            "gastos-2-registrado",
            "Gasto registrado y la lista del turno",
            ["La lista de lo cargado en este turno.", "Anular un gasto cargado por error.", btn("Cerrar") + " el cuadro."],
            tam="",
        )
        + "<h2>Cerrar el turno</h2>"
        + p("Al terminar tu turno, tocá <b>Cerrar turno</b> (en el menú de la izquierda, o arriba en pantallas más angostas). El sistema muestra la cuenta:")
        + tabla(
            ["Línea", "Qué significa"],
            [
                ["Empezaste el turno con", "El efectivo inicial que contaste al abrir"],
                ["+ Ventas en efectivo", "Lo cobrado en efectivo (incluye la parte en efectivo de los cobros mixtos y la entrega de los fiados)"],
                ["+ Cobros de fiados en efectivo", "Deudas cobradas en efectivo durante el turno"],
                ["− Devoluciones en efectivo", "Plata devuelta por ventas anuladas de otros turnos"],
                ["− Gastos / − Retiros", "Lo que sacaste del cajón"],
                ["<b>Efectivo que deberías tener</b>", "El resultado de la cuenta"],
                ["Transferencias que deberían llegar", "Lo cobrado por transferencia: se controla en tu cuenta o billetera, no en el cajón"],
            ],
        )
        + p("Lo que quedó <b>fiado</b> no se cuenta, porque todavía no se cobró. Debajo de la cuenta aparece el cuadro para escribir lo que <b>contaste</b> en el cajón.")
        + fig(
            "cierre-1-contar",
            "Cerrar turno",
            ["Con cuánto empezaste.", "Cuánto efectivo debería haber.", "Cuántas transferencias deberían haber llegado.", "<b>Escribí el efectivo que contaste</b> (si no hay nada, poné 0).", btn("Cerrar")],
        )
        + "<h3>Si la caja no coincide</h3>"
        + p("Si lo que contaste es distinto de lo esperado, el sistema te avisa cuánto <b>falta</b> o <b>sobra</b> y te da dos opciones:")
        + fig(
            "cierre-2-diferencia",
            "La caja no coincide",
            ["La diferencia: <b>Falta</b> o <b>Sobra</b>.", btn("Contar otra vez") + ": volvés a contar y a escribir el número.", btn("Confirmar") + ": el turno se cierra y queda guardada esa diferencia."],
            tam="",
        )
        + tip("Antes de confirmar una diferencia, contá de nuevo: la mayoría de las veces es un error al contar o un gasto que quedó sin anotar. Todas las diferencias quedan registradas y las ve el dueño en <b>Panel → Caja</b>.")
        + "<h3>El resumen final</h3>"
        + p("Al cerrar aparece el resumen del turno (<b>Caja justa</b>, o la diferencia). Si el dueño cargó su número de WhatsApp en Ajustes, hay un botón <b>Enviar resumen por WhatsApp</b>, que abre WhatsApp con el resumen ya escrito: solo falta apretar enviar (esto sí necesita internet). Tocá <b>Listo</b> para terminar. Cada cierre de turno también guarda una copia de seguridad automática.")
        + fig(
            "cierre-4-resumen-whatsapp",
            "Turno cerrado",
            ["El estado de la caja (<b>Caja justa</b> si coincide).", "<b>Enviar resumen por WhatsApp</b>.", btn("Listo")],
            tam="",
        )
    )
    return seccion("gastos-cierre", "Gastos, retiros y cierre de turno", cuerpo)


def ventas():
    cuerpo = (
        p("Esta es la pantalla donde se trabaja todo el día. Para vender hace falta tener un turno abierto.")
        + fig(
            "venta-1-vacia",
            "La pantalla de venta (vista del empleado)",
            [
                "Buscador y lector de código de barras.",
                "Escanear con la cámara de la PC.",
                "Total y formas de cobrar.",
                "Venta rápida: los productos más comunes, a un toque.",
                "Resumen de lo vendido en el turno y el botón de gastos y retiros.",
                "Últimas ventas (las 8 más recientes).",
                "Cerrar turno.",
            ],
        )
        + "<h2>Agregar productos a la venta</h2>"
        + "<h3>Buscando por nombre</h3>"
        + p("Escribí parte del nombre en <b>Escaneá o buscá</b>. Aparece una lista (hasta 8 productos) con el nombre, el stock y el precio. <b>Tocá el producto</b> para sumarlo, o apretá <b>Enter</b> para sumar el primero de la lista. Con las flechas ↑ ↓ elegís otro. Si escribís varias palabras (por ejemplo “gaseosa col”), aparecen los productos que las tienen a todas.")
        + fig("venta-2-buscar", "Buscando “coca”", ["El texto que escribiste.", "El producto con su stock."], tam="")
        + "<h3>Con el lector de código de barras (pistola)</h3>"
        + p("La pistola funciona como un teclado: escribe el código y manda Enter. Con el cursor en el buscador, apuntás, disparás y el producto se suma. Si el código no existe, avisa <i>“No existe un producto con el código …”</i>. También podés tocar el botón de la cámara para leer el código con la cámara de la PC (el navegador te pide permiso).")
        + "<h3>Con los botones de venta rápida</h3>"
        + p("Son los productos que el dueño marcó como <b>venta rápida</b> (golosinas sueltas, cosas que se venden todo el día, productos sin código). Un toque suma una unidad. Ahorran tiempo porque no hay que buscar.")
        + "<h2>Armar la cuenta</h2>"
        + fig(
            "venta-3-carrito",
            "Una venta con tres productos",
            [
                "<b>+</b> y <b>−</b> cambian la cantidad. Si bajás a 0, el producto se saca (y aparece un aviso con <b>Deshacer</b>).",
                "<b>Trae envase</b> (solo en productos retornables).",
                "Peso, en productos que se venden por kilo: tocalo para cambiarlo.",
                "La papelera saca el producto de la venta.",
                "El total.",
            ],
        )
        + lista(
            [
                "Al sacar un producto aparece <i>“Sacaste …”</i> con el botón <b>Deshacer</b> por unos segundos: si fue sin querer, lo recuperás.",
                "Si un producto figura sin stock, el sistema avisa <i>“Ojo: … figura sin stock”</i> pero <b>te deja venderlo igual</b> (por si el stock cargado no estaba actualizado).",
            ]
        )
        + "<h3>Productos retornables (con envase)</h3>"
        + p("Algunas bebidas (por ejemplo las gaseosas en botella) se venden con un <b>envase retornable</b>. En la venta aparece la columna <b>Trae envase</b>, tildada por defecto: el cliente trajo su envase vacío y no se cobra nada extra. <b>Si el cliente no trae envase, destildá la casilla</b> y el precio del envase se suma al producto.")
        + fig(
            "venta-8-sin-envase",
            "Coca-Cola sin envase: el precio pasa de $2.200 a $2.800 (se suman $600 de envase)",
            ["Casilla <b>Trae envase</b> destildada.", "El precio con el envase incluido.", "Total."],
        )
        + "<h3>Productos que se venden por kilo</h3>"
        + p("En lugar de la cantidad aparece el peso en kilos (por defecto <b>1 kg</b>). Los botones <b>−</b> y <b>+</b> restan o suman <b>100 gramos</b>. Para poner un peso exacto, <b>tocá el peso</b> y elegí una de las dos formas:")
        + lista(
            [
                "Escribir los <b>kilos</b> (con coma: <code>0,25</code>), o",
                "Escribir <b>cuánta plata</b> quiere gastar el cliente en el cuadro <b>o en $</b> (por ejemplo <code>3500</code>) y el sistema calcula los kilos.",
            ]
        )
        + p("Apretá Enter (o tocá fuera) para confirmar.")
        + fig("venta-4-peso-editar", "Cambiando el peso: con $3.500 en el cuadro “o en $” el sistema calcula 0,25 kg (el kilo cuesta $14.000)", None)
    )
    return seccion("ventas", "Vender: armar la venta", cuerpo)


def cobrar():
    cuerpo = (
        p("Cuando la cuenta está lista, se cobra con uno de los cuatro botones del panel de la derecha.")
        + fig(
            "venta-5-vuelto",
            "Cobrando en efectivo con vuelto",
            [
                "<b>Paga con</b> (opcional): con cuánto paga el cliente.",
                "El vuelto que hay que dar (o <i>“Faltan $…”</i> si el billete no alcanza).",
                btn("Efectivo"),
                btn("Transferencia"),
                btn("Fiado"),
                btn("Mixto"),
            ],
        )
        + "<h2>Efectivo</h2>"
        + p("Si querés que el sistema calcule el vuelto, escribí en <b>Paga con</b> el billete del cliente: aparece <b>Vuelto: $…</b>. Después tocá <b>Efectivo</b> (o apretá Enter). Si el billete es menor al total, el sistema muestra <i>“Faltan $…”</i> y no deja cobrar hasta que alcance.")
        + "<h2>Transferencia</h2>"
        + p("Un toque en <b>Transferencia</b> cobra el total. El sistema no verifica que el dinero haya llegado: <b>mirá tu cuenta o billetera</b> antes de entregar la mercadería. Al cerrar el turno te recuerda cuánto tendría que haber llegado por transferencia.")
        + "<h2>Mixto (una parte en efectivo y el resto por transferencia)</h2>"
        + pasos(
            [
                "Tocá <b>Mixto</b>.",
                "Escribí <b>¿Cuánto paga en efectivo?</b>. El sistema calcula solo <b>Por transferencia: $…</b>. El efectivo tiene que ser menor que el total.",
                "Tocá <b>Cobrar</b>. (<b>Volver</b> cancela y vuelve a las formas de pago.)",
            ]
        )
        + fig(
            "venta-9-mixto",
            "Cobro mixto: $500 en efectivo y $700 por transferencia",
            ["El total de la venta.", "Cuánto paga en efectivo.", "Lo que falta, por transferencia (se calcula solo).", btn("Cobrar"), btn("Volver")],
        )
        + "<h2>Fiado (se anota a un cliente y se cobra después)</h2>"
        + p("Cuando el cliente se lleva la mercadería y paga más adelante. Se explica en detalle en la guía de <b>Fiados</b>; en resumen:")
        + pasos(
            [
                "Tocá <b>Fiado</b>.",
                "Buscá al cliente por nombre o teléfono y tocalo. Si no está, <b>Cliente nuevo</b>.",
                "Si el cliente deja algo ahora, escribilo en <b>Entrega ahora en efectivo (opcional)</b>.",
                "Tocá <b>Anotar fiado · debe $…</b>.",
            ]
        )
        + fig(
            "fiado-2-cliente-entrega",
            "Fiado a un cliente existente, con una entrega de $1.000",
            ["El cliente elegido y lo que ya debe.", "La entrega en efectivo (opcional).", btn("Anotar fiado · debe $5 000"), btn("Volver")],
        )
        + "<h2>Después de cobrar</h2>"
        + p("Aparece una animación breve y un aviso <b>“Venta cobrada: $… (efectivo)”</b> con el botón <b>Deshacer</b>. Si cobraste en efectivo, el <b>vuelto</b> queda en grande a la derecha mientras no empieces otra venta.")
        + fig(
            "venta-7-cobrada",
            "Venta cobrada",
            [
                "Aviso de la venta cobrada.",
                "<b>Deshacer</b>: durante unos 8 segundos anula la venta al instante y devuelve los productos a la cuenta (para cuando se cobró por error).",
                "El vuelto, en grande.",
                "El resumen del turno ya incluye esta venta.",
                "Aparece en <b>Últimas ventas</b>.",
            ],
        )
        + ojo("Si cobrás dos veces seguidas muy rápido, el sistema cobra una sola: mientras se está registrando la venta, los botones esperan. Aun así mirá siempre el aviso verde antes de pasar al próximo cliente.")
    )
    return seccion("cobrar", "Cobrar: efectivo, transferencia, mixto y fiado", cuerpo)


def anular():
    cuerpo = (
        p("Si una venta se cobró mal, se puede <b>anular</b> desde la tarjeta <b>Últimas ventas</b> (las 8 más recientes del turno): tocá el icono rojo de anular que está en esa venta.")
        + fig(
            "anular-0-lista",
            "Últimas ventas, con el botón de anular en cada una",
            ["El botón de anular (<i>Anular venta de $…</i>).", "La tarjeta de últimas ventas."],
        )
        + fig(
            "anular-1-modal",
            "Anular una venta",
            ["Atajos de motivo: <b>Reembolsado</b>, <b>Error de cobro</b>, <b>Producto equivocado</b>, <b>Se arrepintió</b>.", "O escribí el motivo con tus palabras (es obligatorio).", btn("Anular")],
        )
        + lista(
            [
                "<b>Siempre hay que escribir o elegir un motivo.</b>",
                "<b>El stock se devuelve</b> solo.",
                "Si hay que devolverle plata al cliente, sale de la caja del turno actual y se descuenta en el cierre.",
                "Si era un fiado, <b>la deuda del cliente baja sola</b>.",
                "Un empleado puede anular las ventas <b>del turno abierto</b>. Para ventas de turnos anteriores tiene que pedírselo al dueño (que puede anular cualquiera).",
                "Una venta anulada no se borra: queda a la vista con quién la anuló y el motivo (en <b>Últimas ventas</b> y en el Panel), y no suma en los totales.",
            ]
        )
        + fig(
            "anular-2-resultado",
            "Resultado: la venta figura anulada y el resumen del turno ya no la cuenta",
            ["Aviso <b>Venta anulada</b>.", "El resumen del turno ya no suma la venta anulada.", "La venta queda en la lista con “Anulada por … : motivo”."],
        )
    )
    return seccion("anular", "Anular una venta", cuerpo)
