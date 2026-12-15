// Para buscar sin que importen mayúsculas ni tildes: "Galletitas" encuentra "galletitas" y "Gàlletitas".
export const normalizar = (texto: string) =>
  texto
    .normalize('NFD') // separa la letra de su tilde: "é" -> "e" + "´"
    .replace(/[̀-ͯ]/g, '') // borra las tildes sueltas
    .toLowerCase()
    .trim()
