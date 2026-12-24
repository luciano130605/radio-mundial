// Busca en Radio Browser las emisoras que transmiten cerca de una ciudad.
import { RESPALDO } from './respaldo.js'
const SERVIDORES = ['de1', 'de2', 'fi1'].map((s) => `https://${s}.api.radio-browser.info/json/`)
const CERCA = 60 // km
// Pocas emisoras de estas ciudades dicen dónde están: también valen las que nombran la ciudad.
const NOMBRA = { 'Hong Kong': /./, Dakar: /dakar|s[eé]n[eé]gal/i, Tokio: /tokyo|東京/i, 'El Cairo': /cairo|القاهرة|egypt|مصر/i, Calcuta: /kolkata|calcutta|bengal/i, Bombay: /mumbai|bombay/i, Lagos: /lagos/i, Reikiavik: /reykjav/i }
// Cadenas que cargan cientos de listas de música con ubicación de relleno: no son radios de la ciudad.
const RELLENO = /radioho\.st|breakz|rautemusik|exclusive\.radio|mystreaming|uber\.radio|0nlineradio|technolovers|laut\.fm|live\.radi\.fm|dropbox/i
const guardadas = new Map()

export function distancia(a, b, c, d) {
  const r = Math.PI / 180, h = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2
  return 12742 * Math.asin(Math.sqrt(h))
}
async function pedir(ruta) {
  for (const s of SERVIDORES) {
    try { const r = await fetch(s + ruta, { signal: AbortSignal.timeout(6000) }); if (r.ok) return await r.json() } catch {}
  }
  return null
}
const GENEROS = { tango: 'tango', cuarteto: 'cuarteto', cumbia: 'cumbia', folklore: 'folclore', folk: 'folclore', jazz: 'jazz', blues: 'blues', soul: 'soul', funk: 'funk', 'classic rock': 'rock clásico', rock: 'rock', indie: 'indie', alternative: 'alternativo', metal: 'metal', classical: 'clásica', 'classical music': 'clásica', opera: 'ópera', news: 'noticias', noticias: 'noticias', talk: 'charla', sports: 'deportes', deportes: 'deportes', electronic: 'electrónica', house: 'house', techno: 'techno', dance: 'dance', ambient: 'ambient', chillout: 'tranqui', lounge: 'tranqui', reggae: 'reggae', reggaeton: 'reguetón', salsa: 'salsa', 'hip hop': 'hip hop', 'hip-hop': 'hip hop', samba: 'samba', mpb: 'música brasileña', bollywood: 'Bollywood', arabic: 'música árabe', culture: 'cultura', cultura: 'cultura', '80s': 'ochentas', '90s': 'noventas', oldies: 'clásicos', pop: 'pop', hits: 'éxitos', 'top 40': 'éxitos' }
export const genero = (t) => { const l = (t || '').toLowerCase().split(',').map((x) => x.trim()); for (const g in GENEROS) if (l.includes(g)) return GENEROS[g]; return '' }
export function limpiar(n) {
  let s = n.replace(/[\u0000-\u001f]/g, ' ').replace(/^[\s#*_.~\-|]+/, '').replace(/\s*[([{].*$/, '').split(/\s[-|–@•:]\s|\s\||,\s/)[0].replace(/\s+/g, ' ').trim()
  if (s.length > 34) s = s.slice(0, 34).replace(/\s\S*$/, '')
  return s
}
export function elegir(filas, ciudad) {
  const vistas = new Set(), sale = []
  for (const f of filas) {
    if (f.hls || !/^(MP3|AAC|AAC\+)$/i.test(f.codec || '') || f.lastcheckok === 0) continue
    const url = (f.url_resolved || f.url || '').replace(/^https:\/\/stream-\d+\.zeno\.fm\/(\w+).*/, 'https://stream.zeno.fm/$1') // sin la clave que vence
    if (!/^https:\/\//.test(url) || RELLENO.test(url)) continue
    if (f.geo_lat == null || f.geo_long == null ? !NOMBRA[ciudad.c]?.test(`${f.name} ${f.state} ${f.tags}`) : distancia(ciudad.lat, ciudad.lon, f.geo_lat, f.geo_long) > CERCA) continue
    const n = limpiar(f.name || ''), k = n.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
    if (!k || vistas.has(k)) continue
    vistas.add(k); sale.push({ n, url, g: genero(f.tags), id: f.stationuuid })
    if (sale.length === 15) break
  }
  return sale
}
const clave = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
export const fijasDe = (ciudad) => (RESPALDO[ciudad.c] || []).map(([n, url, t]) => ({ n, url, g: genero(t) }))
export function radiosDe(ciudad) {
  if (!guardadas.has(ciudad.c)) guardadas.set(ciudad.c, (async () => {
    const comun = 'is_https=true&hidebroken=true&order=clickcount&reverse=true'
    const cerca = await pedir(`stations/search?geo_lat=${ciudad.lat}&geo_long=${ciudad.lon}&geo_distance=${CERCA * 1000}&limit=80&has_geo_info=true&${comun}`)
    let l = elegir(cerca || [], ciudad)
    if (cerca && l.length < 3) { const m = elegir(await pedir(`stations/search?countrycode=${ciudad.cc}&limit=500&${comun}`) || [], ciudad); if (m.length > l.length) l = m }
    const fijas = fijasDe(ciudad)
    const todo = [...fijas, ...l.filter((r) => !fijas.some((f) => clave(r.n).startsWith(clave(f.n)) || r.url === f.url))]
    if (!l.length) guardadas.delete(ciudad.c) // la próxima vez se vuelve a preguntar
    todo.fallo = !cerca
    return todo
  })())
  return guardadas.get(ciudad.c)
}
// Radio Browser pide avisar cada escucha: así ordena las emisoras más elegidas.
export const avisar = (r) => { if (r.id) fetch(`${SERVIDORES[0]}url/${r.id}`).catch(() => {}) }
