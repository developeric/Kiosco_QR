// Lector de códigos de barras con la cámara del celular.
// Se abre a pantalla completa, lee un código y lo devuelve con onCodigo (después se cierra solo).
//
// - Si el navegador trae BarcodeDetector (Chrome en Android) lo usa: es instantáneo y no descarga nada.
// - Si no (iPhone, Chrome en PC), usa la librería "barcode-detector", que lee con WebAssembly.
//   Se carga recién cuando se abre la cámara, así no pesa en el resto de la app.
// - La cámara solo funciona en páginas con HTTPS (o en localhost).
import { useEffect, useRef, useState } from 'react'
import { LuX } from 'react-icons/lu'

interface Props {
  onCodigo: (codigo: string) => void
  onCerrar: () => void
}

const FORMATOS = ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39', 'itf']
// Dirección del archivo .wasm de la librería, empaquetado junto con la app (no depende de internet externo).
const URL_WASM = new URL('../../node_modules/zxing-wasm/dist/reader/zxing_reader.wasm', import.meta.url).href

interface Detector {
  detect: (fuente: HTMLVideoElement) => Promise<{ rawValue: string }[]>
}

async function crearDetector(): Promise<Detector> {
  const nativo = (
    window as unknown as {
      BarcodeDetector?: new (o: { formats: string[] }) => Detector
    }
  ).BarcodeDetector
  if (nativo) return new nativo({ formats: FORMATOS })
  const lib = await import('barcode-detector/ponyfill')
  // Le decimos dónde está el .wasm (por defecto lo buscaría en un CDN)
  lib.prepareZXingModule({
    overrides: {
      locateFile: (ruta: string, prefijo: string) => (ruta.endsWith('.wasm') ? URL_WASM : prefijo + ruta),
    },
  })
  return new lib.BarcodeDetector({
    formats: FORMATOS as never,
  }) as unknown as Detector
}

export default function CamaraEscaner({ onCodigo, onCerrar }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [estado, setEstado] = useState<'iniciando' | 'leyendo' | 'error'>('iniciando')
  const [error, setError] = useState('')
  // La función de afuera cambia en cada render; la guardamos en una ref para no reiniciar la cámara cada vez.
  const alCodigo = useRef(onCodigo)
  alCodigo.current = onCodigo

  useEffect(() => {
    let activo = true
    let flujo: MediaStream | null = null
    let reloj: ReturnType<typeof setInterval> | undefined

    ;(async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia)
          throw new Error('Este navegador no permite usar la cámara (hace falta una página con HTTPS).')
        // facingMode "environment" = cámara trasera
        flujo = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        })
        if (!activo) return flujo.getTracks().forEach((t) => t.stop())
        const video = videoRef.current!
        video.srcObject = flujo
        await video.play()
        const detector = await crearDetector()
        if (!activo) return
        setEstado('leyendo')

        let ocupado = false // evita acumular lecturas si una tarda más que el intervalo
        reloj = setInterval(async () => {
          if (ocupado || !activo || video.readyState < 2) return
          ocupado = true
          try {
            const [lectura] = await detector.detect(video)
            if (lectura && activo) {
              activo = false
              navigator.vibrate?.(60) // un toquecito, donde el celular lo permita
              alCodigo.current(lectura.rawValue)
            }
          } catch {
            // un cuadro que no se pudo leer no es un error: se prueba con el siguiente
          } finally {
            ocupado = false
          }
        }, 250)
      } catch (e) {
        if (!activo) return
        const nombre = (e as Error).name
        setError(
          nombre === 'NotAllowedError'
            ? 'No diste permiso para usar la cámara. Habilitalo en los ajustes del navegador.'
            : nombre === 'NotFoundError'
              ? 'No se encontró ninguna cámara.'
              : (e as Error).message || 'No se pudo abrir la cámara.',
        )
        setEstado('error')
      }
    })()

    // Al cerrar: se apaga la cámara (si no, queda la luz prendida)
    return () => {
      activo = false
      clearInterval(reloj)
      flujo?.getTracks().forEach((t) => t.stop())
    }
  }, [])

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black text-white" role="dialog" aria-label="Escanear con la cámara">
      <div className="flex items-center justify-between p-4">
        <p className="font-semibold">Apuntá al código de barras</p>
        <button onClick={onCerrar} aria-label="Cerrar la cámara" className="rounded-full bg-white/15 p-2 text-xl hover:bg-white/25">
          <LuX />
        </button>
      </div>
      <div className="relative flex-1 overflow-hidden">
        {/* playsInline: en iPhone, si no, el video se abriría a pantalla completa por su cuenta */}
        <video ref={videoRef} playsInline muted className="h-full w-full object-cover" />
        {estado !== 'error' && (
          // Marco guía
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="h-40 w-[80%] max-w-sm rounded-xl border-4 border-white/80" />
          </div>
        )}
        {estado === 'iniciando' && <p className="absolute inset-x-0 bottom-8 text-center text-sm">Abriendo la cámara…</p>}
        {estado === 'error' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-8 text-center">
            <p>{error}</p>
            <button onClick={onCerrar} className="rounded-lg bg-white px-4 py-2 font-semibold text-black">
              Cerrar
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
