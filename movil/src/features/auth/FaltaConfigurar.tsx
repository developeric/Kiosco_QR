export default function FaltaConfigurar() {
  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-2xl bg-superficie p-6 shadow-lg ring-1 ring-borde/60">
        <h1 className="mb-2 text-xl font-bold">Falta configurar Supabase</h1>
        <p className="text-sm text-texto-suave">
          Creá el archivo <code>.env</code> (copiando <code>.env.example</code>) con <code>VITE_SUPABASE_URL</code> y{' '}
          <code>VITE_SUPABASE_PUBLISHABLE_KEY</code>, y volvé a iniciar la app. Si ya está publicada, cargá esas dos variables en el
          hosting y volvé a publicar.
        </p>
      </div>
    </div>
  )
}
