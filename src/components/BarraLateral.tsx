// Menú lateral de la PC (desde 1024 px). Se puede ocultar para ver la pantalla completa y volver a mostrar con la pestañita
// del borde izquierdo. En el celular se usa NavegacionInferior.
//   Trabajo: Vender · Inventario · Fiados · Ajustes · Cerrar turno   (igual que la barra del celular)
//   Panel (solo dueño): Resumen, Ventas, Productos, Caja, Fiados
import { useEffect, type ReactNode } from "react";
import {
  LuArrowLeft,
  LuBoxes,
  LuChevronRight,
  LuLockKeyhole,
  LuNotebookPen,
  LuPanelLeftClose,
  LuRefreshCw,
  LuSettings,
  LuShoppingCart,
} from "react-icons/lu";
import { NavLink, useLocation } from "react-router-dom";
import { useCierreTurno } from "../features/turnos/useCierreTurno";
import { PESTANAS } from "../features/panel/BarraInferior";
import { useConfigKiosco } from "../hooks/useConfigKiosco";
import { useSidebar } from "../hooks/useSidebar";
import LogoKiosco from "./LogoKiosco";

interface Props {
  nombre: string;
  esDueno: boolean;
  tieneTurno: boolean; // tiene un turno propio abierto
  onTurnoCerrado: () => void;
  onVolver: () => void; // sale a la pantalla de ingreso (solo el dueño y sin turno propio abierto)
}

const clase = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm ${
    isActive
      ? "bg-blue-50 font-semibold text-blue-700 dark:bg-blue-950/50 dark:text-blue-300"
      : "text-texto-suave hover:bg-superficie-hover"
  }`;

export default function BarraLateral({
  nombre,
  esDueno,
  tieneTurno,
  onTurnoCerrado,
  onVolver,
}: Props) {
  const { nombre: nombreKiosco } = useConfigKiosco();
  const { abierto, alternar } = useSidebar();
  const { pathname } = useLocation();
  const cierre = useCierreTurno(onTurnoCerrado);

  // Las pantallas dejan lugar a la izquierda mientras el menú está abierto (ver index.css)
  useEffect(() => {
    document.body.classList.add("con-sidebar");
    return () => document.body.classList.remove("con-sidebar");
  }, []);
  useEffect(() => {
    document.body.classList.toggle("sidebar-abierto", abierto);
  }, [abierto]);

  const enlace = (a: string, texto: string, icono: ReactNode, fin = false) => (
    <li key={a}>
      <NavLink to={a} end={fin} className={clase}>
        <span className="text-lg">{icono}</span>
        {texto}
      </NavLink>
    </li>
  );

  return (
    <>
      {/* El menú siempre está; al ocultarlo se desliza hacia la izquierda y se desvanece (y vuelve igual) */}
      <aside
        id="menu-lateral"
        aria-label="Menú principal"
        inert={!abierto}
        className={`menu-lateral fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-borde bg-superficie lg:flex ${abierto ? "menu-abierto" : "menu-cerrado"}`}
      >
        <div className="flex min-w-0 items-center gap-2 py-5 pr-2 pl-5 text-xl font-bold">
          <LogoKiosco className="size-8" />
          <span className="line-clamp-2 min-w-0 flex-1 text-lg leading-tight break-words">
            {nombreKiosco}
          </span>
          <button
            onClick={alternar}
            title="Ocultar el menú"
            aria-label="Ocultar el menú"
            aria-expanded="true"
            aria-controls="menu-lateral"
            className="shrink-0 rounded-lg p-2 text-lg text-texto-suave hover:bg-superficie-hover"
          >
            <LuPanelLeftClose />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3">
          <ul className="space-y-1">
            {enlace("/caja", "Vender", <LuShoppingCart />)}
            {esDueno && enlace("/inventario", "Inventario", <LuBoxes />)}
            {enlace("/fiados", "Fiados", <LuNotebookPen />)}
            {esDueno && enlace("/administracion", "Ajustes", <LuSettings />)}
            {tieneTurno && (
              <li>
                <button
                  onClick={cierre.abrir}
                  className={`${clase({ isActive: false })} w-full text-left`}
                >
                  <span className="text-lg">
                    <LuLockKeyhole />
                  </span>
                  Cerrar turno
                </button>
              </li>
            )}
          </ul>

          {esDueno && (
            <>
              <p className="mt-5 mb-1 px-3 text-xs font-semibold tracking-wide text-texto-tenue uppercase">
                Panel
              </p>
              <ul className="space-y-1">
                {PESTANAS.filter((p) => p.a !== "/panel/fiados").map((p) =>
                  enlace(p.a, p.texto, p.icono, p.a === "/panel"),
                )}
              </ul>
            </>
          )}
        </nav>

        <div className="border-t border-borde p-3">
          <p className="mb-2 truncate px-2 text-xs text-texto-tenue">
            {nombre}
          </p>
          <div className="flex items-center">
            {pathname.startsWith("/panel") ? (
              <button
                onClick={() =>
                  window.dispatchEvent(new Event("kiosco:actualizar"))
                }
                title="Actualizar"
                aria-label="Actualizar"
                className="rounded-lg p-2 text-lg text-texto-suave hover:bg-superficie-hover"
              >
                <LuRefreshCw />
              </button>
            ) : null}
          </div>
          {/* Solo el dueño y sin turno propio abierto: para ir a la pantalla de ingreso (su cuenta o la de un empleado)
              sin tener que abrir y cerrar un turno. Si tiene turno abierto, se sale cerrándolo (se ve el arqueo). */}
          {esDueno && !tieneTurno && (
            <button
              onClick={onVolver}
              className="mt-2 flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-texto-suave hover:bg-superficie-hover"
            >
              <LuArrowLeft className="text-lg" /> Volver
            </button>
          )}
        </div>
      </aside>
      {/* Menú oculto: una pestañita en el borde, siempre a mano pero sin tapar el contenido */}
      <button
        onClick={alternar}
        tabIndex={abierto ? -1 : 0}
        aria-hidden={abierto}
        title="Mostrar el menú"
        aria-label="Mostrar el menú"
        aria-expanded="false"
        aria-controls="menu-lateral"
        className={`pestana-menu fixed top-1/2 left-0 z-30 hidden h-16 w-7 -translate-y-1/2 items-center justify-center rounded-r-lg border border-l-0 border-borde bg-superficie text-lg text-texto-suave shadow hover:bg-superficie-hover lg:flex ${abierto ? "pestana-oculta" : ""}`}
      >
        <LuChevronRight />
      </button>
      {cierre.ventana}
    </>
  );
}
