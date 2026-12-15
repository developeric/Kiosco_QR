// Error con código HTTP. Los services lo usan para avisar "esto es culpa del pedido"
// (400, 401, 404, 409...) sin tener que conocer Express ni el objeto "res".
//
// "extends Error" hereda todo lo de un error normal (mensaje, stack) y le agregamos "status".
export class ErrorHttp extends Error {
  constructor(
    public status: number, // "public" en el constructor crea la propiedad this.status automáticamente
    mensaje: string,
    // Datos extra para el frontend, por ejemplo { segundos: 30 } cuando un usuario queda bloqueado.
    public datos?: Record<string, unknown>,
  ) {
    super(mensaje) // llama al constructor de Error con el mensaje
  }
}
