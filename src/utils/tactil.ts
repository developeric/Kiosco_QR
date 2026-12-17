// En un celular o tablet (pantalla táctil) NO se enfoca ningún campo solo: abriría el teclado a cada cambio de pantalla.
// En la PC sí, para poder escribir o escanear directo. Se usa en autoFocus={!esTactil()}.
export const esTactil = () => typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches
