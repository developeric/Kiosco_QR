# Contenido de los manuales (parte 2): inventario, Excel, fiados, panel, ajustes, preguntas frecuentes.
from base import btn, menu, p, lista, pasos, tip, ojo, no, aviso, tabla, fig, seccion


def inventario():
    cuerpo = (
        p("El inventario es la lista de todos los productos del kiosco, con sus precios y su stock. <b>Solo el dueño</b> entra a esta pantalla: en el menú, <b>Inventario</b>.")
        + fig(
            "inv-1-lista",
            "La lista de productos",
            [
                "Buscar por nombre o escanear un código.",
                "Filtrar por categoría.",
                "<b>Stock bajo</b>: muestra solo los productos que llegaron al mínimo (el número entre paréntesis indica cuántos son).",
                btn("Nuevo producto"),
                "<b>Cargar stock</b>: registra entradas y bajas de mercadería.",
                "<b>Editar</b> el producto.",
                "<b>Dar de baja</b>: el producto deja de aparecer en la venta.",
                "<b>Exportar</b>: baja todo el inventario a un Excel.",
                "<b>Importar</b>: carga o actualiza productos desde un Excel.",
            ],
        )
        + p("Arriba de la lista hay cuatro números: la cantidad de <b>Productos</b>, las <b>Unidades en stock</b>, el <b>Valor al costo</b> (lo que te costó la mercadería que tenés) y el <b>Valor a la venta</b> (lo que valdría si la vendés toda). La columna <b>Ganancia</b> es el precio de venta menos el de compra.")
        + "<h2>Crear un producto</h2>"
        + p("Tocá <b>Nuevo producto</b>. Solo son obligatorios el <b>nombre</b> y los dos precios.")
        + fig(
            "inv-2-nuevo-retornable",
            "Nuevo producto: una bebida retornable",
            [
                "<b>Código de barras</b>: escanealo con la pistola, o dejalo vacío si no tiene (no puede repetirse: dos productos no pueden tener el mismo código).",
                "<b>Nombre</b> (obligatorio).",
                "<b>Categoría</b>. Con <b>+ Nueva categoría…</b> creás una al momento.",
                "<b>Retornable</b>: solo aparece en la categoría <b>Bebidas</b>.",
                "<b>Precio del envase</b>: lo que se cobra cuando el cliente no trae el envase vacío.",
                "<b>Precio de compra</b>: lo que te cuesta a vos.",
                "<b>Precio de venta</b>: lo que cobrás.",
                "<b>Stock inicial</b>: cuántas unidades hay hoy.",
                "<b>Avisar si baja de</b>: el stock mínimo; al llegar a ese número el producto aparece como “para reponer”.",
                btn("Crear producto"),
            ],
        )
        + lista(
            [
                "Al fondo del formulario está la casilla <b>Mostrar como botón de venta rápida</b>: para productos sueltos o sin código que se venden todo el día. Aparecen como botones grandes en la pantalla de venta.",
                "Si ponés un precio de venta <b>menor</b> al de compra, el sistema pregunta <i>“se vendería a pérdida. ¿Guardar igual?”</i>.",
                "Las <b>bebidas no se pueden vender por kilo</b>; podés marcarlas como retornables.",
                "<b>Solo los productos de la categoría Bebidas pueden ser retornables.</b>",
            ]
        )
        + "<h3>Productos que se venden por kilo</h3>"
        + p("Elegí la categoría <b>A granel (por peso)</b> (o tildá <b>Precio por kilo</b> en cualquier categoría que no sea Bebidas). El formulario cambia: los precios pasan a ser <b>por kilo</b>, el stock se cuenta en <b>kilos</b> (con coma: <code>2,5</code>) y al vender se escribe cuántos kilos lleva el cliente.")
        + fig(
            "inv-3-por-kilo",
            "Producto por kilo: los precios y el stock son por kg",
            ["Categoría <b>A granel (por peso)</b>: la casilla se tilda sola.", "<b>Precio por kilo</b> tildado.", "Precio de compra por kg.", "Precio de venta por kg.", "Stock inicial en kg."],
        )
        + "<h2>Editar un producto</h2>"
        + p("Con el botón <b>Editar</b> cambiás nombre, categoría, precios, mínimo y venta rápida. <b>El stock no se cambia acá</b>: para eso está <b>Cargar stock</b> (así queda registrado el motivo de cada movimiento).")
        + tip("Para cambiar el precio de un solo producto desde la pantalla de venta, el dueño puede tocar el lápiz (<b>Editar precio</b>) que hay en cada botón de venta rápida: se abre una ventana con el precio de venta y el de compra, y muestra la ganancia por unidad.")
        + "<h2>Dar de baja un producto</h2>"
        + p("El botón <b>Dar de baja</b> pide confirmación. El producto <b>deja de aparecer en la venta</b>, pero <b>las ventas viejas se conservan</b> (no se borra la historia). Si más adelante se vuelve a importar por Excel, se reactiva.")
    )
    return seccion("inventario", "Inventario: productos y precios", cuerpo)


def stock():
    cuerpo = (
        p("El stock de cada producto baja solo con cada venta y vuelve a subir si se anula. Cuando llega mercadería, o cuando hay que dar de baja algo (vencido, roto…), se registra con <b>Cargar stock</b>.")
        + fig(
            "inv-5-stock",
            "Cargar stock",
            [
                "<b>Ingreso</b>: entró mercadería.",
                "<b>Baja</b>: salió por un motivo que no es una venta.",
                "Cuántas unidades (o kilos). Debajo muestra cómo queda: <i>Stock: 3 → 23</i>.",
                "<b>Motivo</b> (opcional). Atajos para <b>Ingreso</b>: Llegó el proveedor, Compra en mayorista, Corrección de conteo. Para <b>Baja</b>: Vencido, Roto, Faltante, Consumo propio.",
                btn("Guardar"),
            ],
        )
        + lista(
            [
                "<b>El stock no puede quedar negativo</b>: si la baja es mayor que lo que hay, el sistema avisa <i>“El stock quedaría negativo. Revisá la cantidad.”</i>.",
                "Cada movimiento queda registrado con quién lo hizo y el motivo.",
                "Si el conteo real no coincide con el sistema, usá <b>Ingreso</b> o <b>Baja</b> con el motivo <i>Corrección de conteo</i>.",
            ]
        )
        + "<h2>Saber qué hay que reponer</h2>"
        + p("Cada producto tiene un <b>stock mínimo</b> (el campo <b>Avisar si baja de</b>). Cuando el stock llega a ese número o menos:")
        + lista(
            [
                "En el Inventario, el botón <b>Stock bajo (N)</b> filtra solo esos productos.",
                "En el <b>Panel</b> (Resumen y Productos) aparece la lista <b>Para reponer</b>.",
            ]
        )
        + fig(
            "inv-4-stock-bajo",
            "Filtro Stock bajo: Azúcar tiene 3 unidades y su mínimo es 5",
            ["El filtro activado.", "Los productos que están por debajo o en su mínimo."],
        )
    )
    return seccion("stock", "Stock: cargar mercadería y bajas", cuerpo)


def excel():
    cuerpo = (
        p("Para cargar muchos productos de una vez, o para cambiar muchos precios, se usa Excel. El flujo recomendado es: <b>exportar</b>, editar el archivo y <b>importar</b>.")
        + "<h2>Exportar</h2>"
        + p("En Inventario tocá <b>Exportar</b>. Se descarga un archivo llamado <code>inventario-AAAA-MM-DD.xlsx</code> (con la fecha de hoy) con dos hojas:")
        + lista(
            [
                "<b>Inventario</b>: un producto por fila, con estas columnas: <b>Código, Nombre, Categoría, Precio compra, Precio venta, Stock, Stock mínimo, Venta rápida, Por kilo</b>.",
                "<b>Instrucciones</b>: las reglas de importación (están resumidas más abajo).",
            ]
        )
        + "<h2>Importar</h2>"
        + pasos(
            [
                "Editá la hoja <b>Inventario</b> (podés cambiar precios, agregar filas con productos nuevos…) y guardala como <b>.xlsx</b>.",
                "En Inventario tocá <b>Importar</b> y elegí el archivo.",
                "El sistema muestra una <b>vista previa</b>: cuántos productos son nuevos, cuántos se actualizan, cuántos no cambian y cuántos tienen errores, y el detalle de cada fila.",
                "Si está todo bien, tocá <b>Confirmar importación</b>. Recién ahí se guarda.",
            ]
        )
        + fig(
            "excel-2-vista-previa",
            "Vista previa de una importación: 1 nuevo, 1 actualizado, 15 sin cambios",
            [
                "<b>Nuevos</b>: productos que se van a crear.",
                "<b>Actualizados</b>: productos que se van a modificar.",
                "<b>Sin cambios</b>: los que ya están igual (se ocultan; hay una casilla para verlos).",
                "El detalle de lo que va a pasar con cada fila (acá: <i>precio de venta actualizado</i> y <i>stock 30 nuevo</i>).",
                btn("Confirmar importación"),
            ],
        )
        + "<h3>Si hay errores, no se guarda nada</h3>"
        + p("Si aunque sea una fila tiene un error (por ejemplo, falta el precio de venta), <b>no se guarda ninguna</b>: el sistema indica el número de fila y el motivo, y el botón de confirmar queda deshabilitado. Corregí el Excel y volvé a importarlo.")
        + fig(
            "excel-1-con-error",
            "Importación detenida por un error en la fila 19",
            ["La cantidad de errores.", "Mensaje: hasta que se corrija no se guarda nada.", "La fila y el motivo (<i>precio de venta inválido o vacío</i>).", "El botón de confirmar está deshabilitado."],
        )
        + "<h2>Reglas del Excel</h2>"
        + lista(
            [
                "<b>Obligatorios:</b> Nombre, Precio compra y Precio venta.",
                "Si la fila tiene <b>Código</b> y ya existe un producto con ese código, se <b>actualiza</b>; si no existe, se <b>crea</b>. Si no tiene código, se busca por <b>Nombre</b>.",
                "<b>Stock</b> es la cantidad que hay <b>hoy</b>. Si cambia, queda registrado como movimiento “Importación desde Excel”. Si lo dejás vacío, en productos que ya existen no se toca.",
                "<b>Venta rápida</b>: escribí Sí o No.",
                "<b>Por kilo</b>: Sí si se vende por peso (el precio es el de 1 kg y el stock está en kilos, con coma: 2,5). Las bebidas no pueden ser por kilo. Solo los productos por kilo aceptan decimales en Stock y Stock mínimo.",
                "Si la <b>categoría</b> no existe, se crea sola.",
                "<b>Borrar una fila del Excel NO borra el producto</b>: para eso se usa <b>Dar de baja</b> en la app.",
                "Máximo <b>5.000 filas</b> por archivo.",
            ]
        )
        + fig("excel-3-listo", "Al confirmar: “Importación lista: 1 nuevos, 1 actualizados”", None, tam="")
        + ojo("Cuando importás, los cambios de precio quedan en el historial de <b>Panel → Precios</b> (figuran como “Importación de Excel”).")
    )
    return seccion("excel", "Excel: exportar e importar inventario", cuerpo)


def fiados():
    cuerpo = (
        p("Un <b>fiado</b> es una venta que el cliente va a pagar más adelante. El sistema anota quién debe, cuánto y qué se llevó, y permite cobrar la deuda por partes. <b>Pueden usarlo el dueño y los empleados.</b>")
        + "<h2>Anotar un fiado desde la venta</h2>"
        + pasos(
            [
                "Armá la venta normalmente y tocá <b>Fiado</b>.",
                "Buscá al cliente escribiendo su nombre o teléfono y tocalo.",
                "Si el cliente deja una parte ahora, escribila en <b>Entrega ahora en efectivo (opcional)</b>. Esa entrega entra a la caja del turno.",
                "Tocá <b>Anotar fiado · debe $…</b>. El botón dice cuánto queda a deber.",
            ]
        )
        + fig(
            "fiado-1-elegir",
            "Elegir el cliente del fiado",
            ["El panel de fiado.", "Buscador de clientes (por nombre o teléfono).", btn("Cliente nuevo") + " si todavía no está cargado."],
        )
        + lista(
            [
                "Si el cliente paga todo ahora, no es un fiado: el sistema avisa <i>“Si paga todo, no es fiado: tocá Volver y cobrá normal”</i>.",
                "Lo fiado <b>no entra a la caja</b> hasta que se cobra.",
                "Al elegir un cliente se ve <b>cuánto debe</b> y <b>qué pidió fiado</b> las últimas veces. Sirve para no equivocarse de persona.",
            ]
        )
        + "<h3>Cliente nuevo</h3>"
        + p("Escribí el <b>nombre</b> (obligatorio, mínimo 2 letras) y el <b>teléfono</b> (opcional) y tocá <b>Crear cliente y fiar</b>. Si el nombre o el teléfono coinciden con un cliente que ya existe, el sistema muestra <i>“Ya existe …”</i> con lo que debe y un botón <b>Es esta persona</b>, para no duplicarlo.")
        + fig(
            "fiado-3-duplicado",
            "Aviso de cliente repetido",
            ["El nombre escrito.", "<b>Ya existe</b>: el cliente, lo que debe y lo que pidió.", btn("Es esta persona")],
        )
        + "<h2>La pantalla de Fiados</h2>"
        + p("En el menú, <b>Fiados</b>: todos los clientes con su saldo.")
        + fig(
            "fi-1-lista",
            "Lista de clientes con fiado",
            ["El total que te deben entre todos.", "Buscador.", "<b>Solo los que deben</b>: oculta a los que están al día.", btn("Nuevo cliente") + " (nombre y teléfono opcional).", "Tocá un cliente para ver su detalle y cobrarle."],
        )
        + "<h2>Cobrar una deuda</h2>"
        + p("Tocá al cliente: se abre su ficha con lo que <b>debe</b>, el cuadro <b>Registrar pago</b> y el <b>Historial</b>.")
        + fig(
            "fi-2-cobrar",
            "Cobrando $2.000 de una deuda de $5.000",
            [
                "Lo que debe.",
                btn("Efectivo") + " (entra al cajón).",
                btn("Transferencia") + ".",
                "El monto. <b>Ya viene cargado con toda la deuda</b>; si paga solo una parte, escribí esa parte.",
                btn("Cobrar $…"),
                "El historial: cada fiado (<b>+</b>) con lo que se llevó, y cada pago (<b>−</b>).",
            ],
        )
        + lista(
            [
                "<b>Hace falta un turno abierto</b>: el pago se anota en la caja de ese turno. Sin turno, el sistema avisa <i>“No hay un turno abierto: abrí el turno para vender”</i>.",
                "No se puede cobrar más de lo que el cliente debe.",
                "Después de cobrar avisa <i>“Pago registrado. Todavía debe $…”</i> o <i>“Quedó al día.”</i>.",
                "Si se anula una venta fiada, la deuda baja sola.",
            ]
        )
    )
    return seccion("fiados", "Fiados: clientes que pagan después", cuerpo)


def panel():
    cuerpo = (
        p("El Panel es el tablero del dueño: muestra cómo viene el negocio. <b>Solo lo ve el dueño</b>, y es la pantalla a la que entra apenas ingresa. En el menú de la izquierda, la sección <b>Panel</b> tiene cinco partes: <b>Resumen, Ventas, Productos, Caja y Precios</b>.")
        + "<h2>Elegir el período: semanas de lunes a domingo</h2>"
        + p("Todas las pantallas del Panel usan el mismo selector. Se trabaja por <b>semana (de lunes a domingo)</b> y, dentro de ella, por día:")
        + lista(
            [
                "Las flechas <b>‹ ›</b> pasan a la semana anterior o siguiente. La semana actual se marca <b>EN CURSO</b>.",
                "<b>Semana</b> muestra la semana entera; <b>Lunes … Domingo</b>, un día. El día de hoy se llama <b>Hoy</b>. Los días que todavía no llegaron aparecen deshabilitados.",
                "Arriba también dice si la <b>caja está abierta</b> (y de quién) o cerrada.",
            ]
        )
        + "<h2>Resumen</h2>"
        + fig(
            "panel-1-resumen",
            "Panel: Resumen",
            [
                "Estado de la caja.",
                "Pasar a otra semana.",
                "Elegir el día (o la semana entera).",
                "<b>Vendido</b> en el período, cantidad de ventas y <b>Ganancia</b>.",
                "Cuánto se vendió en <b>Efectivo</b> y por <b>Transferencias</b>; el <b>Fiado (a cobrar)</b> y lo <b>Cobrado de fiados</b>.",
                "Filtro por <b>categoría</b>.",
                "<b>Más vendidos</b>, con lo vendido y la ganancia de cada uno.",
                "<b>Para reponer</b>: productos que llegaron al stock mínimo.",
            ],
        )
        + lista(
            [
                "Las ventas anuladas se avisan aparte (<i>“1 venta anulada por $… (no suman arriba)”</i>) y no suman en los totales.",
                "Al final de la pantalla, <b>Enviar resumen de hoy por WhatsApp</b> abre WhatsApp con el resumen escrito (necesita el número cargado en Ajustes y conexión a internet).",
                "La <b>ganancia</b> es lo vendido menos el costo (precio de compra) de lo vendido.",
            ]
        )
        + "<h2>Ventas</h2>"
        + p("La lista de todas las ventas del período, de la más nueva a la más vieja. De cada una se ve la hora, <b>quién la hizo</b>, el cliente (si fue fiado), el total, la ganancia, los productos, cómo se pagó y, si quedó fiada, cuánto. Las pestañas <b>Todas</b> y <b>Anuladas</b> filtran.")
        + fig(
            "panel-2-ventas",
            "Panel: Ventas",
            ["<b>Todas</b> (con la cantidad).", "<b>Anuladas</b>.", "Una venta: hora, quién vendió, total, ganancia, productos y cómo se pagó.", "Elegir un día."],
        )
        + "<h2>Productos</h2>"
        + p("Los productos <b>más vendidos</b> del período (con el botón <b>Ver más</b>) y los que hay que <b>reponer</b>. Se puede filtrar por categoría.")
        + fig("panel-3-productos", "Panel: Productos", ["Filtro de categoría.", "Más vendidos.", "Para reponer."])
        + "<h2>Caja</h2>"
        + p("El historial de <b>turnos</b>: quién abrió, cuándo, con cuánto, cuánto vendió, los gastos y retiros, el efectivo que debía haber, lo que <b>contó</b> y si la caja quedó <b>justa</b>, con <b>falta</b> o con <b>sobra</b>. Si un turno lo cerró otra persona, figura como <i>“cerró Ana”</i>. Las transferencias no se controlan acá, sino en tu cuenta.")
        + fig(
            "panel-4-caja",
            "Panel: Caja y turnos",
            ["El resultado del arqueo: <b>Caja justa</b> (o la diferencia).", "Efectivo que debía haber, y lo que se contó.", "Transferencias que debían llegar (se controlan en tu cuenta o billetera).", "La ganancia del turno."],
        )
        + "<h2>Precios</h2>"
        + p("El <b>historial de cambios de precio</b> por día: qué producto cambió, de cuánto a cuánto (con el porcentaje), a qué hora, <b>quién lo hizo</b> y de dónde vino el cambio (por ejemplo <i>Aumento masivo</i> o <i>Importación de Excel</i>). Los cambios hechos antes de que existiera este historial no tienen el detalle de cada producto.")
        + fig("panel-5-precios", "Panel: Precios", ["El cambio: de $1.800 a $2.000 (+11,1%), hecho por Pepe en un aumento masivo."], tam="")
    )
    return seccion("panel", "Panel del dueño", cuerpo)


def ajustes():
    cuerpo = (
        p("En el menú, <b>Ajustes</b> (solo el dueño). Tiene cinco pestañas:")
        + fig(
            "aj-0-pestanas",
            "Ajustes",
            ["<b>Mi kiosco</b>", "<b>Empleados</b>", "<b>Aumento de precios</b>", "<b>Copia de seguridad</b>", "<b>Mi PIN</b>"],
        )
        + "<h2>Mi kiosco</h2>"
        + fig(
            "aj-1-mi-kiosco",
            "Datos del kiosco",
            [
                "<b>Nombre del kiosco</b> (obligatorio): aparece al entrar, en el menú y en la app instalada.",
                "<b>WhatsApp para el resumen del día</b>: con código de área, sin 0 ni 15 (ejemplo: 11 2345 6789). Aparecerá un botón que abre WhatsApp con el resumen ya escrito. Dejalo vacío si no querés usarlo.",
                "<b>Subir foto</b>: el logo (imagen PNG o JPG; se recorta al centro y se ve redondo).",
                btn("Guardar") + ": aparece <i>“Listo: los cambios ya se ven en toda la app”</i>.",
            ],
        )
        + "<h2>Empleados</h2>"
        + p("Cada empleado entra con su nombre y su PIN, y todo lo que hace queda registrado en la auditoría.")
        + fig(
            "aj-2-empleados",
            "Lista de usuarios",
            [
                btn("Nuevo empleado"),
                "<b>Cambiar su PIN</b>.",
                "<b>Entrar como …</b>: el dueño sale de su sesión y entra como ese empleado (para volver, entra de nuevo con su PIN).",
                "<b>Dar de baja</b>: ya no puede entrar (sus ventas se conservan). No se puede dar de baja a alguien que tiene el turno abierto: primero hay que cerrarlo.",
            ],
        )
        + fig(
            "aj-3-nuevo-empleado",
            "Nuevo empleado",
            ["<b>Nombre (usuario)</b>: no puede repetirse con otro usuario activo.", "<b>PIN</b>, de 4 a 6 números.", btn("Guardar")],
            tam="",
        )
        + p("Al guardar, el sistema muestra el PIN <b>una sola vez</b> en el cuadro <b>Anotá el PIN</b>. Anotalo y dáselo al empleado: después no se puede volver a ver, solo cambiar. (El mismo cuadro aparece cuando cambiás el PIN de un empleado con <b>Cambiar su PIN</b>.)")
        + fig("aj-5-anota-el-pin", "El PIN se muestra una sola vez", ["El PIN que hay que anotar.", btn("Listo, ya lo anoté")], tam="")
        + tip("Si un empleado se bloqueó por errores de PIN, junto a su nombre aparece la marca <b>bloqueado</b> y un botón <b>Desbloquear</b>.")
        + "<h2>Aumento de precios</h2>"
        + p("Sirve para subir (o bajar) los precios de muchos productos juntos, por ejemplo cuando aumenta el proveedor. Siempre muestra una <b>vista previa</b> antes de cambiar nada.")
        + fig(
            "aum-1-formulario",
            "Aumento de precios",
            [
                "<b>Porcentaje</b>: positivo para subir, negativo para bajar (entre −90 y 500; no puede ser 0).",
                "<b>¿A qué productos?</b> Todos o los de una categoría.",
                "<b>¿Qué precio?</b> Compra y venta (aumentó el proveedor), solo el de venta o solo el de compra.",
                "<b>Redondear para arriba</b>: no redondear, a $10, a $50 o a $100 (por ejemplo, $1.543 pasa a $1.550 o a $1.600).",
                btn("Ver vista previa"),
            ],
        )
        + pasos(
            [
                "Completá las cuatro opciones y tocá <b>Ver vista previa</b>.",
                "Revisá la tabla: muestra cada producto con el precio de <b>venta antes</b> y <b>después</b>.",
                "Si está bien, tocá <b>Aplicar a N productos</b>; el sistema pide una confirmación (<i>“¿Aplicar +10% a Snacks? Cambia 1 precios.”</i>).",
            ]
        )
        + fig(
            "aum-2-vista-previa",
            "Vista previa: Papas fritas pasa de $1.800 a $2.000 (+10% redondeado para arriba a $50)",
            ["Cuántos productos cambian.", "El producto con su precio de antes y de después.", btn("Aplicar a 1 productos")],
        )
        + ojo("El cambio se aplica de inmediato a todos los productos de la vista previa y no tiene botón de deshacer. Si te equivocás, hay que corregir los precios a mano o con un Excel. Queda registrado en <b>Panel → Precios</b>.", "No se puede deshacer")
        + "<h2>Copia de seguridad</h2>"
        + fig(
            "bk-1-copias",
            "Copia de seguridad",
            [
                "Cuándo fue la última copia.",
                "<b>El sistema guarda una copia solo, cada hora</b> y al cerrar cada turno. En cada carpeta quedan dos: la última y la anterior. Muestra las carpetas donde se guardan.",
                btn("Hacer copia ahora") + ": guarda una copia en esas carpetas al instante.",
                btn("Descargar copia de seguridad") + ": baja un archivo <code>.json.gz</code> para guardarlo donde quieras (un pendrive, Google Drive).",
            ],
        )
        + lista(
            [
                "El archivo incluye los PIN <b>cifrados</b>: no lo compartas ni lo subas a lugares públicos.",
                "No hace falta abrir el archivo. Para recuperar los datos se usa <b>Restaurar copia.bat</b> (ver la guía de instalación).",
            ]
        )
        + "<h2>Mi PIN</h2>"
        + p("Para cambiar el PIN del dueño: escribí el <b>PIN actual</b>, el <b>PIN nuevo</b> (4 a 6 números, distinto al actual) y repetilo; después tocá <b>Cambiar PIN</b>. Al cambiarlo se cierran tus sesiones abiertas en otras computadoras.")
    )
    return seccion("ajustes", "Ajustes: kiosco, empleados, precios, copias y PIN", cuerpo)


def preguntas():
    cuerpo = (
        tabla(
            ["Pregunta", "Respuesta"],
            [
                ["¿Necesito internet?", "No. El sistema funciona en la PC sin conexión. Solo el botón de resumen por WhatsApp necesita internet."],
                ["¿Puedo usarlo desde el celular o desde otra PC?", "No: este sistema funciona en la PC donde está instalado. Es un sistema de una sola caja."],
                ["Me equivoqué al cobrar, ¿qué hago?", "Si fue recién, tocá <b>Deshacer</b> en el aviso verde. Si ya pasó un rato, anulá la venta desde <b>Últimas ventas</b> con el motivo."],
                ["Un cliente me pidió algo que no está en el sistema", "Si el producto no existe, el dueño lo crea desde Inventario → Nuevo producto. Se puede vender un producto sin stock (el sistema solo avisa)."],
                ["La caja no coincide, ¿qué hago?", "Contá de nuevo. Si sigue igual, confirmá: la diferencia queda registrada para el dueño. Revisá que no haya un gasto sin anotar."],
                ["Se cortó la luz mientras vendía", "Al volver, abrí el icono <b>Kiosco</b>. Las ventas ya cobradas están guardadas. Como máximo se podría perder lo que pasó después de la última copia automática de la hora, y solo si el disco se dañó."],
                ["¿Cómo sé cuánto gané?", "En <b>Panel → Resumen</b>, el número <b>Ganancia</b> (ventas menos costo de lo vendido). Para ver un día o la semana, usá el selector de arriba."],
                ["¿Cómo cambio el precio de varios productos?", "Con <b>Ajustes → Aumento de precios</b> (por porcentaje) o con Excel (exportar, editar, importar)."],
                ["Un empleado se fue, ¿qué hago?", "<b>Ajustes → Empleados → Dar de baja</b>. No podrá entrar más, y sus ventas quedan en el historial."],
                ["Quiero cambiar el nombre o el logo", "<b>Ajustes → Mi kiosco</b>."],
                ["¿Dónde están mis datos?", "En <code>C:\\Kiosco\\datos</code>. Esa carpeta es el negocio entero: no la borres."],
            ],
        )
    )
    return seccion("preguntas", "Preguntas frecuentes", cuerpo)


def glosario():
    cuerpo = tabla(
        ["Palabra", "Qué significa en el sistema"],
        [
            ["Turno", "Período de trabajo entre que se cuenta la caja al abrir y al cerrar. Hay uno abierto a la vez."],
            ["Efectivo inicial", "La plata del cajón que se cuenta al abrir el turno."],
            ["Arqueo", "Comparar el efectivo que debería haber con el que se contó al cerrar."],
            ["Caja justa / Falta / Sobra", "El resultado del arqueo."],
            ["Fiado", "Venta que el cliente paga después. Queda anotada a su nombre."],
            ["Mixto", "Cobro en dos partes: una en efectivo y el resto por transferencia."],
            ["Retornable", "Producto con envase que se devuelve. Si el cliente no trae el envase, se le cobra aparte."],
            ["Venta rápida", "Productos que aparecen como botones en la pantalla de venta."],
            ["Stock mínimo", "Cantidad a partir de la cual el producto figura como “para reponer”."],
            ["Ganancia", "Precio de venta menos precio de compra, por cada unidad vendida."],
            ["Dar de baja", "Sacar un producto o un empleado del uso diario sin borrar la historia."],
            ["Anular", "Deshacer una venta con un motivo: devuelve el stock y queda registrada."],
        ],
    )
    return seccion("glosario", "Glosario", cuerpo)


def guia_rapida():
    """Una hoja para tener al lado de la caja."""
    cuerpo = (
        '<div class="hoja">'
        "<h2>Empezar</h2>"
        + pasos(["Abrí el icono <b>Kiosco</b> del escritorio.", "Tocá tu <b>nombre</b> y escribí tu <b>PIN</b>.", "Contá la plata del cajón y escribila en <b>Efectivo inicial</b> → <b>Empezar a vender</b>."])
        + "<h2>Vender</h2>"
        + pasos(
            [
                "Escaneá el código o escribí el nombre y tocá el producto (o Enter). Los de <b>Venta rápida</b> se suman con un toque.",
                "Cambiá cantidades con <b>+ / −</b>. Si es retornable y <b>no trae envase</b>, destildá <b>Trae envase</b>. Si se vende por kilo, tocá el peso.",
                "Cobrá: <b>Efectivo</b> (escribí <b>Paga con</b> para ver el vuelto), <b>Transferencia</b>, <b>Mixto</b> o <b>Fiado</b> (elegí el cliente).",
                "Mirá el aviso verde. Si te equivocaste: <b>Deshacer</b> (unos 8 segundos) o después <b>Anular</b> en <b>Últimas ventas</b>.",
            ]
        )
        + "<h2>Durante el turno</h2>"
        + lista(
            [
                "Sacaste plata del cajón para pagar algo: <b>Gastos y retiros</b> → monto y motivo → <b>Registrar gasto</b>.",
                "Un cliente paga una deuda: menú <b>Fiados</b> → tocá al cliente → <b>Cobrar</b>.",
                "Transferencias: mirá tu cuenta o billetera antes de entregar la mercadería.",
            ]
        )
        + "<h2>Cerrar</h2>"
        + pasos(["Tocá <b>Cerrar turno</b>.", "Contá el efectivo del cajón y escribilo → <b>Cerrar</b>.", "Si dice que la caja no coincide: <b>Contar otra vez</b>. Si el número es correcto: <b>Confirmar</b>.", "Tocá <b>Listo</b>."])
        + aviso("ojo", "Recordá", p("Hay <b>una sola caja</b>: si el turno anterior quedó abierto, hay que contar y cerrarlo antes de abrir el tuyo. Si un producto figura sin stock, igual se puede vender."))
        + "</div>"
    )
    return seccion("rapida", "Guía rápida para el mostrador", cuerpo, primera=True)
