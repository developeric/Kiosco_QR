// Elegir la semana (lunes a domingo) con flechas y, abajo, un día de esa semana (o toda la semana).
// No se puede ir a una semana que todavía no empezó, ni elegir un día que todavía no llegó.
import { LuChevronLeft, LuChevronRight } from 'react-icons/lu'
import { diaMes, hoy, lunesDe, rangoDia, rangoSemana, sumarDias, type Rango } from '../utils/fechas'

const NOMBRES = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']
const CORTOS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']

export default function SelectorSemana({ rango, onCambiar }: { rango: Rango; onCambiar: (r: Rango) => void }) {
  const h = hoy()
  const lunesActual = lunesDe(h)
  const enCurso = rango.lunes === lunesActual
  const dias = Array.from({ length: 7 }, (_, i) => sumarDias(rango.lunes, i))

  const irASemana = (lunes: string) => onCambiar(rangoSemana(lunes))

  return (
    <div className="space-y-3">
      {/* Flechas y semana */}
      <div className="flex items-stretch gap-2">
        <button
          onClick={() => irASemana(sumarDias(rango.lunes, -7))}
          aria-label="Semana anterior"
          className="grid w-11 shrink-0 place-items-center rounded-xl bg-superficie text-lg shadow-sm hover:bg-superficie-hover"
        >
          <LuChevronLeft />
        </button>
        <p className="flex min-w-0 flex-1 flex-wrap items-center justify-center gap-x-2 rounded-xl bg-superficie px-3 py-2.5 text-center text-sm font-semibold shadow-sm">
          <span>
            Semana del {diaMes(rango.lunes)} al {diaMes(sumarDias(rango.lunes, 6))}
          </span>
          {enCurso && <span className="rounded-full bg-green-700 px-2 py-0.5 text-[10px] font-bold tracking-wide text-white uppercase">En curso</span>}
        </p>
        <button
          onClick={() => irASemana(sumarDias(rango.lunes, 7))}
          disabled={enCurso}
          aria-label="Semana siguiente"
          title={enCurso ? 'Es la semana actual' : undefined}
          className="grid w-11 shrink-0 place-items-center rounded-xl bg-superficie text-lg shadow-sm hover:bg-superficie-hover disabled:opacity-30 disabled:hover:bg-superficie"
        >
          <LuChevronRight />
        </button>
      </div>

      {/* Toda la semana + cada día (el de hoy dice "Hoy"; los que todavía no llegaron no se pueden elegir) */}
      <div className="flex flex-wrap justify-center gap-1.5" role="tablist" aria-label="Día de la semana">
        <BotonDia activo={rango.dia === null} onClick={() => irASemana(rango.lunes)}>
          Semana
        </BotonDia>
        {dias.map((d, i) => (
          <BotonDia
            key={d}
            activo={rango.dia === d}
            deshabilitado={d > h}
            onClick={() => onCambiar(rangoDia(rango.lunes, d))}
            titulo={`${NOMBRES[i]} ${diaMes(d)}`}
          >
            {d === h ? 'Hoy' : (
              <>
                <span className="sm:hidden">{CORTOS[i]}</span>
                <span className="max-sm:hidden">{NOMBRES[i]}</span>
              </>
            )}
          </BotonDia>
        ))}
      </div>
    </div>
  )
}

function BotonDia({ activo, deshabilitado, onClick, titulo, children }: { activo: boolean; deshabilitado?: boolean; onClick: () => void; titulo?: string; children: React.ReactNode }) {
  return (
    <button
      role="tab"
      aria-selected={activo}
      disabled={deshabilitado}
      title={titulo}
      onClick={onClick}
      className={`min-w-14 rounded-xl px-3 py-2.5 text-sm font-medium shadow-sm transition-colors disabled:opacity-35 ${
        activo ? 'bg-blue-600 text-white' : 'bg-superficie text-texto-suave hover:bg-superficie-hover disabled:hover:bg-superficie'
      }`}
    >
      {children}
    </button>
  )
}
