// Con Shift, en compu, la Tierra se mueve a mano: arrastrar la gira y la rueda la agranda o achica.
// Se guarda como un desvío sobre la vista de la ciudad, así al elegir otra ciudad alcanza con volver a cero.
import { RAD, entre, quieto, vuelta } from './util'

export const ZOOM_MIN = .6, ZOOM_MAX = 2.4
const LAT_MAX = 85
interface Mira { lon: number; lat: number }

/** Qué punto de la Tierra se ve en (x, y), con el centro en 0 y el borde en 1. Es la misma cuenta que hace el shader. */
export function puntoEn(x: number, y: number, mira: Mira): Mira | null {
  const d = x * x + y * y
  if (d > .97) return null
  const z = Math.sqrt(1 - d), c = Math.cos(mira.lat * RAD), s = Math.sin(mira.lat * RAD)
  return {
    lon: mira.lon + Math.atan2(x, z * c - y * s) / RAD,
    lat: Math.asin(entre(y * c + z * s, -1, 1)) / RAD,
  }
}

export function crearGiro() {
  let lon = 0, lat = 0, metaLon = 0, metaLat = 0, zoom = 1, metaZoom = 1
  let ancla: { x: number; y: number; punto: Mira } | null = null // el punto bajo el mouse, que no se corre al agrandar
  let vuelo: { va: Mira; hasta: Mira } | null = null // de un clic en el globo: va derecho, sin pasar por las ciudades del medio
  const quedarse = () => { if (vuelo) { vuelo = null; metaLon = lon; metaLat = lat } }
  const conTope = (l: number, base: Mira) => entre(l, -LAT_MAX - base.lat, LAT_MAX - base.lat)

  return {
    zoom: () => zoom,
    mira: (base: Mira): Mira => ({ lon: base.lon + lon, lat: base.lat + lat }),

    /** dx y dy en px; radio, el de la Tierra en pantalla. */
    arrastrar(dx: number, dy: number, radio: number, base: Mira) {
      quedarse()
      ancla = null
      metaLat = conTope(metaLat + dy / radio / RAD, base)
      metaLon -= dx / radio / RAD / Math.max(.3, Math.cos((base.lat + metaLat) * RAD))
    },

    /** (x, y) es el mouse, en px desde el centro de la Tierra. */
    rueda(delta: number, x: number, y: number, radio: number, base: Mira) {
      quedarse()
      metaZoom = entre(metaZoom * Math.exp(-entre(delta, -160, 160) * .0018), ZOOM_MIN, ZOOM_MAX)
      const punto = puntoEn(x / radio, -y / radio, this.mira(base))
      ancla = punto && { x, y, punto }
      if (punto) { metaLon = lon; metaLat = lat }
    },

    /** Vuelve a mirar la ciudad, por el camino corto. El tamaño queda. */
    volver() { ancla = vuelo = null; lon = vuelta(lon); metaLon = metaLat = 0 },
    /** De donde está mirando ahora a otra ciudad, por el camino más corto. */
    volar(va: Mira, hasta: Mira) { ancla = null; metaLon = metaLat = 0; vuelo = { va: { ...va }, hasta } },
    tamanoOriginal() { metaZoom = 1; this.volver() },

    /** radioBase es el radio sin zoom. */
    avanzar(dt: number, radioBase: number, base: Mira) {
      const paso = quieto.matches ? 1 : 1 - Math.exp(-dt * 11)
      zoom += (metaZoom - zoom) * paso
      if (Math.abs(metaZoom - zoom) < .0005) zoom = metaZoom
      if (vuelo) {
        const { va, hasta } = vuelo, k = quieto.matches ? 1 : 1 - Math.exp(-dt * 5)
        const faltaLon = vuelta(hasta.lon - va.lon), faltaLat = hasta.lat - va.lat
        va.lon += faltaLon * k; va.lat += faltaLat * k
        lon = vuelta(va.lon - base.lon); lat = va.lat - base.lat
        // termina cuando la lista también llegó; lo que falte lo cierra el paso normal
        if (Math.abs(faltaLon) + Math.abs(faltaLat) < .3 && Math.abs(lon) + Math.abs(lat) < .5) vuelo = null
        return
      }
      if (!ancla) {
        const suave = quieto.matches ? 1 : 1 - Math.exp(-dt * (metaLon || metaLat ? 18 : 5.5))
        lon += (metaLon - lon) * suave; lat += (metaLat - lat) * suave
        return
      }
      const r = radioBase * zoom
      for (let i = 0; i < 4; i++) {
        const ahora = puntoEn(ancla.x / r, -ancla.y / r, this.mira(base))
        if (!ahora) break
        lon += vuelta(ancla.punto.lon - ahora.lon)
        lat = conTope(lat + ancla.punto.lat - ahora.lat, base)
      }
      metaLon = lon; metaLat = lat
      if (zoom === metaZoom) ancla = null
    },
  }
}
