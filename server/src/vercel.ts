// Punto de entrada para Vercel. Allá no se hace "app.listen": Vercel recibe la app de Express ya armada
// y la llama en cada pedido.
import 'dotenv/config'
import { app } from './app.js'

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  // Sin esto los tokens se firmarían con "undefined". Mejor que el servidor falle y se note.
  throw new Error('Falta JWT_SECRET (de al menos 32 caracteres) en las variables de entorno de Vercel.')
}

export default app
