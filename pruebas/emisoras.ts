// Recorre las ciudades y escucha sus emisoras de verdad: cuenta las que avanzan al menos 2 segundos.
// npm run dev y abrir /pruebas/emisoras.html. ?fijas prueba solo las fijas, ?ciudades=Lima,Tokio solo esas.
import { CIUDADES } from '../src/datos/ciudades'
import { emisorasDe, fijasDe, type Emisora } from '../src/radio/directorio'

const PARA = 4, INTENTOS = 12 // corta en cada ciudad cuando suenan 4 o probó 12
const boton = document.querySelector('button')!, va = document.querySelector('p')!, sale = document.querySelector('pre')!
const espera = (ms: number) => new Promise((r) => setTimeout(r, ms))

async function suena(url: string) {
  const a = new Audio()
  a.volume = .01
  a.src = url
  let resultado = 'tarde'
  a.onerror = () => { resultado = `error ${a.error?.code ?? ''}` }
  a.play().catch((e) => { if (resultado === 'tarde') resultado = e.name })
  for (let i = 0; i < 48 && resultado === 'tarde'; i++) { await espera(250); if (a.currentTime >= 2) resultado = 'ok' }
  a.pause(); a.removeAttribute('src'); a.load()
  return resultado
}

boton.onclick = async () => {
  boton.disabled = true
  const p = new URLSearchParams(location.search), solo = p.get('ciudades')?.split(',')
  const cola = CIUDADES.filter((c) => !solo || solo.includes(c.nombre)), total = cola.length
  let listas = 0
  async function obrero() {
    for (let c = cola.shift(); c; c = cola.shift()) {
      const emisoras = p.has('fijas') ? fijasDe(c) : (await emisorasDe(c)).emisoras
      const bien: Emisora[] = [], mal: string[] = []
      for (const e of emisoras) {
        if (bien.length >= PARA || bien.length + mal.length >= INTENTOS) break
        const r = await suena(e.url)
        if (r === 'ok') bien.push(e); else mal.push(`${e.nombre} (${r})`)
      }
      sale.textContent += `${c.nombre}: ${emisoras.length} halladas, ${bien.length} suenan\n${bien.map((e) => `  + ${e.nombre} ${e.url}\n`).join('')}${mal.length ? `  - ${mal.join(', ')}\n` : ''}`
      va.textContent = `${++listas} de ${total}`
    }
  }
  await Promise.all([1, 2, 3, 4, 5].map(obrero))
  va.textContent += ', listo'
}
