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
  const conTope = (l: number, base: Mira) => entre(l, -LAT_MAX - base.lat, LAT_MAX - base.lat)

  return {
    zoom: () => zoom,
    mira: (base: Mira): Mira => ({ lon: base.lon + lon, lat: base.lat + lat }),

    /** dx y dy en px; radio, el de la Tierra en pantalla. */
    arrastrar(dx: number, dy: number, radio: number, base: Mira) {
      ancla = null
      metaLat = conTope(metaLat + dy / radio / RAD, base)
      metaLon -= dx / radio / RAD / Math.max(.3, Math.cos((base.lat + metaLat) * RAD))
    },

    /** (x, y) es el mouse, en px desde el centro de la Tierra. */
    rueda(delta: number, x: number, y: number, radio: number, base: Mira) {
      metaZoom = entre(metaZoom * Math.exp(-entre(delta, -160, 160) * .0018), ZOOM_MIN, ZOOM_MAX)
      const punto = puntoEn(x / radio, -y / radio, this.mira(base))
      ancla = punto && { x, y, punto }
      if (punto) { metaLon = lon; metaLat = lat }
    },

    /** Vuelve a mirar la ciudad, por el camino corto. El tamaño queda. */
    volver() { ancla = null; lon = vuelta(lon); metaLon = metaLat = 0 },
    tamanoOriginal() { metaZoom = 1; this.volver() },

    /** radioBase es el radio sin zoom. */
    avanzar(dt: number, radioBase: number, base: Mira) {
      const paso = quieto.matches ? 1 : 1 - Math.exp(-dt * 11)
      zoom += (metaZoom - zoom) * paso
      if (Math.abs(metaZoom - zoom) < .0005) zoom = metaZoom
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
