// Imprime a PDF los .html que le pasan: imprimir.mjs <html> <pdf> <título> [<html> <pdf> <título> ...]
// Necesita playwright-core (PW_PATH = ruta a su index.mjs) y el Chromium de Playwright (CHROMIUM = ejecutable).
import { pathToFileURL } from 'node:url'
const { chromium } = await import(process.env.PW_PATH ?? 'playwright-core')
const exe = process.env.CHROMIUM
const b = await chromium.launch({ executablePath: exe, args: ['--no-sandbox'] })
const a = process.argv.slice(2)
for (let i = 0; i < a.length; i += 3) {
  const [html, pdf, titulo] = a.slice(i, i + 3)
  const p = await b.newPage()
  await p.goto(pathToFileURL(html).href, { waitUntil: 'load' })
  await p.evaluate(() => Promise.all([...document.images].map((im) => (im.complete ? 0 : new Promise((r) => (im.onload = im.onerror = r))))))
  await p.pdf({
    path: pdf, format: 'A4', printBackground: true, displayHeaderFooter: true,
    margin: { top: '16mm', bottom: '20mm', left: '16mm', right: '16mm' },
    headerTemplate: '<span></span>',
    footerTemplate: `<div style="width:100%;font-size:8px;color:#64748b;padding:0 16mm;display:flex;justify-content:space-between;font-family:sans-serif"><span>Kiosco · ${titulo}</span><span>Página <span class="pageNumber"></span> de <span class="totalPages"></span></span></div>`,
  })
  console.log('PDF:', pdf)
  await p.close()
}
await b.close()
