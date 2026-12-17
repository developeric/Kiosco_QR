// Convierte la foto que elige el usuario en un PNG cuadrado de 256x256 (recortando al centro).
// Así pesa poco y queda lista para mostrarse en círculo.
export async function fotoACuadradoPng(archivo: File, lado = 256): Promise<string> {
  if (!archivo.type.startsWith('image/')) throw new Error('Elegí una imagen (PNG o JPG)')
  const url = URL.createObjectURL(archivo)
  try {
    const img = await new Promise<HTMLImageElement>((ok, mal) => {
      const i = new Image()
      i.onload = () => ok(i)
      i.onerror = () => mal(new Error('No se pudo leer la imagen'))
      i.src = url
    })
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = lado
    const lado0 = Math.min(img.naturalWidth, img.naturalHeight)
    const x = (img.naturalWidth - lado0) / 2
    const y = (img.naturalHeight - lado0) / 2
    canvas.getContext('2d')!.drawImage(img, x, y, lado0, lado0, 0, 0, lado, lado)
    return canvas.toDataURL('image/png')
  } finally {
    URL.revokeObjectURL(url)
  }
}
