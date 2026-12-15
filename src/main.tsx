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

// Service worker mínimo: Chrome lo pide para ofrecer "Instalar app". No guarda nada en caché,
// así la caja siempre muestra datos al día (necesita internet igual).
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}))
}
