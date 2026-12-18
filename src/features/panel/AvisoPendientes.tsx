// Aviso arriba del Panel: lo que el dueño dejó para después en el asistente de primer uso, cada cosa con su tilde rojo.
// Desaparece solo cuando todo está hecho (o descartado con la X).
import { useState } from 'react'
import { LuX } from 'react-icons/lu'
import { Link } from 'react-router-dom'
import * as categoriasApi from '../../api/categorias.api'
import type { PasoPendiente } from '../../api/auth.api'
import TildeRojo from '../../components/TildeRojo'
import { boton } from '../../components/botones'
import { descartarPendiente, refrescarPendientes, usePendientes } from '../../hooks/usePendientes'
import { NOMBRES_INICIALES } from '../../utils/categoriasIniciales'

const TEXTO: Record<PasoPendiente, { titulo: string; ayuda: string; destino: string; enlace: string }> = {
  local: { titulo: 'Nombre del local', ayuda: 'Ahora se llama "Mi kiosco".', destino: '/administracion', enlace: 'Ponerle nombre' },
  whatsapp: { titulo: 'WhatsApp para el resumen', ayuda: 'Para recibir el resumen del día al cerrar el turno.', destino: '/administracion', enlace: 'Cargar número' },
  logo: { titulo: 'Logo del local', ayuda: 'Se ve en la entrada, el menú y la app instalada.', destino: '/administracion', enlace: 'Subir logo' },
  categorias: { titulo: 'Categorías', ayuda: 'Ordenan el inventario. Bebidas permite envases retornables y "A granel" es para lo que se vende por kilo.', destino: '/inventario', enlace: 'Ir a Inventario' },
}

export default function AvisoPendientes({ activo }: { activo: boolean }) {
  const pendientes = usePendientes(activo)
  const [creando, setCreando] = useState(false)

  if (pendientes.length === 0) return null

  // Crea de una vez las categorías de ejemplo (después se pueden cambiar o borrar desde Inventario)
  const crearCategorias = async () => {
    setCreando(true)
    try {
      for (const nombre of NOMBRES_INICIALES) await categoriasApi.crear(nombre)
    } finally {
      setCreando(false)
      void refrescarPendientes()
    }
  }

  return (
    <section aria-label="Te falta completar" className="mb-3 rounded-xl border-2 border-red-300 bg-red-50 p-3 dark:border-red-800 dark:bg-red-950/30">
      <h2 className="mb-2 text-sm font-bold text-red-800 dark:text-red-200">
        {pendientes.length === 1 ? 'Te falta completar 1 cosa' : `Te faltan completar ${pendientes.length} cosas`}
      </h2>
      <ul className="grid gap-2">
        {pendientes.map((clave) => {
          const t = TEXTO[clave]
          return (
            <li key={clave} className="flex items-start gap-2">
              <TildeRojo />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">{t.titulo}</p>
                <p className="text-xs text-texto-suave">{t.ayuda}</p>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  {clave === 'categorias' && (
                    <button onClick={crearCategorias} disabled={creando} className={`${boton.primario} !px-3 !py-1.5 !text-xs`}>
                      {creando ? 'Creando…' : 'Crear las de ejemplo'}
                    </button>
                  )}
                  <Link to={t.destino} className="text-xs font-medium text-blue-700 underline dark:text-blue-300">
                    {t.enlace}
                  </Link>
                </div>
              </div>
              <button onClick={() => void descartarPendiente(clave)} title="Ya no quiero hacerlo" aria-label={`Descartar: ${t.titulo}`} className="shrink-0 rounded p-1 text-texto-tenue hover:bg-superficie-hover">
                <LuX />
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
