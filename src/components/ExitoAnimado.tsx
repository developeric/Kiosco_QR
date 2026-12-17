// Tilde verde que se dibuja en el centro de la pantalla: "se guardó bien". Dura lo que tarda en cerrarse la ventana.
import { LuCircleCheck } from 'react-icons/lu'

export default function ExitoAnimado({ texto }: { texto: string }) {
  return (
    <div role="status" className="exito-fondo fixed inset-0 z-[60] grid place-items-center bg-superficie/75 backdrop-blur-sm">
      <div className="flex flex-col items-center gap-3">
        <svg viewBox="0 0 52 52" className="size-24 text-green-600" aria-hidden="true">
          <circle className="exito-circulo" cx="26" cy="26" r="23" fill="none" stroke="currentColor" strokeWidth="3.5" />
          <path className="exito-tilde" d="M15 27 l8 8 l15 -17" fill="none" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <p className="exito-texto flex items-center gap-2 text-lg font-bold">
          <LuCircleCheck className="text-green-600" /> {texto}
        </p>
      </div>
    </div>
  )
}
