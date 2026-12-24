// Busca en Radio Browser las emisoras que transmiten cerca de una ciudad.
import type { Ciudad } from '../datos/ciudades'
import { EMISORAS } from '../datos/emisoras'

export interface Emisora { nombre: string; url: string; genero: string; id?: string }
export interface Hallazgo { emisoras: Emisora[]; fallo: boolean }

interface FilaDelDirectorio {
  name?: string; url?: string; url_resolved?: string; codec?: string; hls?: number; lastcheckok?: number
  geo_lat?: number | null; geo_long?: number | null; state?: string; tags?: string; stationuuid?: string
}

const SERVIDORES = ['de1', 'de2', 'fi1'].map((s) => `https://${s}.api.radio-browser.info/json/`)
const CERCA = 60 // km
const MAXIMO = 15
// Pocas emisoras de estas ciudades dicen dónde están: también valen las que nombran la ciudad.
const NOMBRA: Record<string, RegExp> = {
  'Hong Kong': /./, Dakar: /dakar|s[eé]n[eé]gal/i, Tokio: /tokyo|東京/i, 'El Cairo': /cairo|القاهرة|egypt|مصر/i,
  Calcuta: /kolkata|calcutta|bengal/i, Bombay: /mumbai|bombay/i, Lagos: /lagos/i, Reikiavik: /reykjav/i,
}
// Cadenas que cargan cientos de listas de música con ubicación de relleno: no son radios de la ciudad.
const RELLENO = /radioho\.st|breakz|rautemusik|exclusive\.radio|mystreaming|uber\.radio|0nlineradio|technolovers|laut\.fm|live\.radi\.fm|dropbox/i
const GENEROS: Record<string, string> = {
  tango: 'tango', cuarteto: 'cuarteto', cumbia: 'cumbia', folklore: 'folclore', folk: 'folclore', jazz: 'jazz', blues: 'blues',
  soul: 'soul', funk: 'funk', 'classic rock': 'rock clásico', rock: 'rock', indie: 'indie', alternative: 'alternativo', metal: 'metal',
  classical: 'clásica', 'classical music': 'clásica', opera: 'ópera', news: 'noticias', noticias: 'noticias', talk: 'charla',
  sports: 'deportes', deportes: 'deportes', electronic: 'electrónica', house: 'house', techno: 'techno', dance: 'dance',
  ambient: 'ambient', chillout: 'tranqui', lounge: 'tranqui', reggae: 'reggae', reggaeton: 'reguetón', salsa: 'salsa',
  'hip hop': 'hip hop', 'hip-hop': 'hip hop', samba: 'samba', mpb: 'música brasileña', bollywood: 'Bollywood', arabic: 'música árabe',
  culture: 'cultura', cultura: 'cultura', '80s': 'ochentas', '90s': 'noventas', oldies: 'clásicos', pop: 'pop', hits: 'éxitos', 'top 40': 'éxitos',
}

const clave = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')

function genero(etiquetas = '') {
  const lista = etiquetas.toLowerCase().split(',').map((x) => x.trim())
  return Object.entries(GENEROS).find(([g]) => lista.includes(g))?.[1] ?? ''
}

function distancia(lat1: number, lon1: number, lat2: number, lon2: number) {
  const r = Math.PI / 180
  const h = Math.sin((lat2 - lat1) * r / 2) ** 2 + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin((lon2 - lon1) * r / 2) ** 2
  return 12742 * Math.asin(Math.sqrt(h))
}

/** Los nombres del directorio traen lemas, frecuencias y adornos: queda solo el nombre. */
function limpiar(nombre: string) {
  const s = nombre.replace(/[\u0000-\u001f]/g, ' ').replace(/^[\s#*_.~\-|]+/, '').replace(/\s*[([{].*$/, '')
    .split(/\s[-|–@•:]\s|\s\||,\s/)[0].replace(/\s+/g, ' ').trim()
  return s.length > 34 ? s.slice(0, 34).replace(/\s\S*$/, '') : s
}

function esDeAca(f: FilaDelDirectorio, ciudad: Ciudad) {
  if (f.geo_lat == null || f.geo_long == null) return NOMBRA[ciudad.nombre]?.test(`${f.name} ${f.state} ${f.tags}`) ?? false
  return distancia(ciudad.lat, ciudad.lon, f.geo_lat, f.geo_long) <= CERCA
}

function elegir(filas: FilaDelDirectorio[], ciudad: Ciudad) {
  const vistas = new Set<string>(), sale: Emisora[] = []
  for (const f of filas) {
    if (f.hls || !/^(MP3|AAC|AAC\+)$/i.test(f.codec ?? '') || f.lastcheckok === 0) continue
    // zeno.fm guarda links con una clave que vence: se usa el link corto
    const url = (f.url_resolved || f.url || '').replace(/^https:\/\/stream-\d+\.zeno\.fm\/(\w+).*/, 'https://stream.zeno.fm/$1')
    if (!url.startsWith('https://') || RELLENO.test(url) || !esDeAca(f, ciudad)) continue
    const nombre = limpiar(f.name ?? ''), k = clave(nombre)
    if (!k || vistas.has(k)) continue
    vistas.add(k)
    sale.push({ nombre, url, genero: genero(f.tags), id: f.stationuuid })
    if (sale.length === MAXIMO) break
  }
  return sale
}

async function pedir(ruta: string): Promise<FilaDelDirectorio[] | null> {
  for (const s of SERVIDORES) {
    try {
      const r = await fetch(s + ruta, { signal: AbortSignal.timeout(6000) })
      if (r.ok) return await r.json()
    } catch {}
  }
  return null
}

export const fijasDe = (ciudad: Ciudad): Emisora[] =>
  (EMISORAS[ciudad.nombre] ?? []).map(([nombre, url, etiqueta]) => ({ nombre, url, genero: genero(etiqueta) }))

async function buscar(ciudad: Ciudad): Promise<Hallazgo> {
  const comun = 'is_https=true&hidebroken=true&order=clickcount&reverse=true'
  const cerca = await pedir(`stations/search?geo_lat=${ciudad.lat}&geo_long=${ciudad.lon}&geo_distance=${CERCA * 1000}&limit=80&has_geo_info=true&${comun}`)
  let halladas = elegir(cerca ?? [], ciudad)
  if (cerca && halladas.length < 3) {
    const delPais = elegir(await pedir(`stations/search?countrycode=${ciudad.codigo}&limit=500&${comun}`) ?? [], ciudad)
    if (delPais.length > halladas.length) halladas = delPais
  }
  if (!halladas.length) guardadas.delete(ciudad.nombre) // la próxima vez se vuelve a preguntar
  const fijas = fijasDe(ciudad)
  const nuevas = halladas.filter((r) => !fijas.some((f) => clave(r.nombre).startsWith(clave(f.nombre)) || r.url === f.url))
  return { emisoras: [...fijas, ...nuevas], fallo: !cerca }
}

const guardadas = new Map<string, Promise<Hallazgo>>()
export function emisorasDe(ciudad: Ciudad) {
  let p = guardadas.get(ciudad.nombre)
  if (!p) guardadas.set(ciudad.nombre, (p = buscar(ciudad)))
  return p
}

/** Radio Browser pide avisar cada escucha: así ordena las emisoras más elegidas. */
export const avisarEscucha = (r: Emisora) => { if (r.id) fetch(`${SERVIDORES[0]}url/${r.id}`).catch(() => {}) }
