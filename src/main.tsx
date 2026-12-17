import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.tsx'
import './utils/instalar' // empieza a escuchar el aviso de "se puede instalar" lo antes posible

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* BrowserRouter hace que la URL cambie (/inventario, /fiados...) y que el botón "atrás" del navegador funcione */}
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
)

// Service worker: permite instalar la app y que ABRA sin internet (ver public/sw.js).
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}))
}

// Pide al navegador que NO borre lo guardado en el dispositivo (ventas sin subir) aunque falte espacio.
navigator.storage?.persist?.().catch(() => {})
