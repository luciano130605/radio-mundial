// Recorre las ciudades y escucha sus emisoras de verdad: cuenta las que avanzan al menos 2 segundos.
import { CIUDADES } from './ciudades.js'
import { radiosDe, fijasDe } from './directorio.js'
const $ = (i) => document.getElementById(i), espera = (ms) => new Promise((r) => setTimeout(r, ms))
async function suena(url) {
  const a = new Audio(); a.volume = .01; a.src = url
  let r = 'tarde'
  a.onerror = () => { r = 'error' + (a.error?.code ?? '') }
  a.play().catch((e) => { if (r === 'tarde') r = e.name })
  for (let i = 0; i < 48; i++) { await espera(250); if (a.currentTime >= 2) { r = 'ok'; break } if (r !== 'tarde') break }
  a.pause(); a.removeAttribute('src'); a.load()
  return r
}
$('e').textContent += document.createElement('canvas').getContext('webgl2') ? ' · con WebGL2' : ' · sin WebGL2'
$('b').onclick = async () => {
  $('b').disabled = true
  const p = new URLSearchParams(location.search), cola = CIUDADES.filter((c) => !p.get('c') || p.get('c').split(',').includes(c.c)), META = +p.get('m') || 4
  const total = cola.length; let listas = 0
  const obrero = async () => {
    let c
    while ((c = cola.shift())) {
      const l = p.has('fijas') ? fijasDe(c) : await radiosDe(c), bien = [], mal = []
      for (const r of l) { if (bien.length >= META || bien.length + mal.length >= (+p.get('t') || 12)) break; const x = await suena(r.url); (x === 'ok' ? bien : mal).push(x === 'ok' ? r : `${r.n}:${x}`) }
      $('s').textContent += `${c.c} · ${l.fallo ? 'DIRECTORIO CAIDO · ' : ''}${l.length} halladas · ${bien.length} suenan\n${bien.map((r) => `  + ${r.n} | ${r.url} | ${r.g}\n`).join('')}${mal.length ? '  - ' + mal.join(', ') + '\n' : ''}`
      $('e').textContent = `${++listas} de ${total}`
    }
  }
  await Promise.all([1, 2, 3, 4, 5].map(obrero)); $('e').textContent += ' TERMINADO'
}
