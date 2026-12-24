// Las ciudades sobre la Tierra mientras se aprieta Shift: un punto cada una y los nombres que entren sin encimarse.
import { CIUDADES } from '../datos/ciudades'
import { RAD, entre, quieto } from './util'

const CERCA = 26 // px alrededor del punto donde ya vale el clic
const ZOOM_NOMBRES = 1.25 // desde acá se suman los nombres que entren
const TINTA = '#F3F1EC', SOMBRA = '#070708'

/** Cómo quedó la Tierra en el cuadro: centro y radio en px, y hacia dónde mira en grados. */
export interface Esfera { cx: number; cy: number; radio: number; lat: number; lon: number }
interface Caja { x: number; y: number; ancho: number; alto: number }
type Lado = 'der' | 'izq' | 'arriba' | 'abajo'
const LADOS: Lado[] = ['der', 'izq', 'arriba', 'abajo']

interface Punto {
  x: number; y: number; frente: number // 1 de frente, 0 en el borde o del otro lado
  prende: number; crece: number; nombre: number // de 0 a 1, cada uno con su pase
  lado: Lado
}

const seTocan = (a: Caja, b: Caja, aire: number) =>
  a.x < b.x + b.ancho + aire && b.x < a.x + a.ancho + aire && a.y < b.y + b.alto + aire && b.y < a.y + a.alto + aire

export function crearPuntos(lienzo: HTMLCanvasElement) {
  const g = lienzo.getContext('2d')!
  const puntos: Punto[] = CIUDADES.map(() => ({ x: 0, y: 0, frente: 0, prende: 0, crece: 0, nombre: 0, lado: 'der' }))
  const anchos = new Map<string, number>()
  let desde = -1 // segundos desde que se apretó Shift, -1 suelto
  let limpio = true

  /** La cuenta del shader al revés: de latitud y longitud a la pantalla. */
  function ubicar({ cx, cy, radio, lat, lon }: Esfera) {
    const c = Math.cos(lat * RAD), s = Math.sin(lat * RAD)
    CIUDADES.forEach((ciudad, i) => {
      const la = ciudad.lat * RAD, dl = (ciudad.lon - lon) * RAD
      const nx = Math.cos(la) * Math.sin(dl), ny = Math.sin(la), nz = Math.cos(la) * Math.cos(dl), p = puntos[i]
      p.x = cx + nx * radio
      p.y = cy - (ny * c - nz * s) * radio
      p.frente = entre(((ny * s + nz * c) - .04) / .16, 0, 1)
    })
  }

  const letra = (destacado: boolean) => (destacado ? '640 21px Hanken' : '500 17px Hanken')
  function anchoDe(i: number, destacado: boolean) {
    const clave = `${i}${destacado}`
    let a = anchos.get(clave)
    if (a === undefined) { g.font = letra(destacado); anchos.set(clave, (a = g.measureText(CIUDADES[i].nombre).width)) }
    return a
  }

  function caja(i: number, lado: Lado, destacado: boolean, aire: number): Caja {
    const { x, y } = puntos[i], ancho = anchoDe(i, destacado), alto = destacado ? 27 : 22
    if (lado === 'der') return { x: x + aire, y: y - alto / 2, ancho, alto }
    if (lado === 'izq') return { x: x - aire - ancho, y: y - alto / 2, ancho, alto }
    return { x: x - ancho / 2, y: lado === 'arriba' ? y - aire - alto : y + aire, ancho, alto }
  }

  /** Reparte los nombres. Primero la ciudad elegida y la del mouse; el resto, si hay lugar. */
  function repartir(actual: number, encima: number | null, conResto: boolean, ancho: number, alto: number, tapa: Caja) {
    const puestos = new Map<number, Caja>()
    const estorbos = puntos.flatMap((p, i) => (p.frente > .2 ? [{ i, caja: { x: p.x - 7, y: p.y - 7, ancho: 14, alto: 14 } }] : []))
    const fijos = [actual, ...(encima === null || encima === actual ? [] : [encima])].filter((i) => i >= 0 && puntos[i].frente > .1)
    const otros = conResto ? puntos.map((_, i) => i).filter((i) => !fijos.includes(i) && puntos[i].frente > .7) : []
    otros.sort((a, b) => Number(puntos[b].nombre > .3) - Number(puntos[a].nombre > .3)) // los que ya se leen tienen prioridad

    for (const i of [...fijos, ...otros]) {
      const p = puntos[i], fijo = fijos.includes(i), margen = p.nombre > .3 ? 2 : 10
      const entra = (c: Caja) =>
        c.x > 12 && c.x + c.ancho < ancho - 12 && c.y > 8 && c.y + c.alto < alto - 8 && !seTocan(c, tapa, 8)
        && (fijo || c.x > ancho * .34) // a la izquierda está la lista
        && [...puestos.values()].every((o) => !seTocan(c, o, margen))
        && estorbos.every((e) => e.i === i || !seTocan(c, e.caja, 0))
      const lado = [p.lado, ...LADOS].find((l) => entra(caja(i, l, fijo, i === actual ? 24 : 13)))
      if (!lado && !fijo) continue
      p.lado = lado ?? p.lado
      puestos.set(i, caja(i, p.lado, fijo, i === actual ? 24 : 13))
    }
    return puestos
  }

  return {
    /** La ciudad más cercana a (x, y), o null si no hay ninguna a mano. */
    en(x: number, y: number) {
      let cual: number | null = null, menor = CERCA
      puntos.forEach((p, i) => {
        const d = Math.hypot(p.x - x, p.y - y)
        if (p.frente > .1 && d < menor) { menor = d; cual = i }
      })
      return cual as number | null
    },

    ubicar,

    dibujar(o: { dt: number; visible: boolean; actual: number /* -1 mientras viaja */; encima: number | null; zoom: number; ancho: number; alto: number; escala: number; tapa: Caja }) {
      desde = o.visible ? (desde < 0 ? 0 : desde + o.dt) : -1
      if (!o.visible && limpio) return
      const w = Math.round(o.ancho * o.escala), h = Math.round(o.alto * o.escala)
      if (lienzo.width !== w || lienzo.height !== h) { lienzo.width = w; lienzo.height = h }
      g.setTransform(o.escala, 0, 0, o.escala, 0, 0)
      g.clearRect(0, 0, o.ancho, o.alto)

      const puestos = o.visible ? repartir(o.actual, o.encima, o.zoom > ZOOM_NOMBRES, o.ancho, o.alto, o.tapa) : new Map<number, Caja>()
      const pase = (de: number, a: number, rapidez: number) => (quieto.matches ? a : de + (a - de) * (1 - Math.exp(-o.dt * rapidez)))
      const { x: x0, y: y0 } = puntos[o.actual] ?? { x: o.ancho / 2, y: o.alto / 2 }
      let queda = false

      puntos.forEach((p, i) => {
        // aparecen en ronda, de la ciudad elegida hacia afuera
        const turno = quieto.matches ? 0 : Math.hypot(p.x - x0, p.y - y0) * .00045
        const va = desde >= turno && p.frente > 0
        p.prende = pase(p.prende, va ? 1 : 0, va ? 11 : 16)
        p.crece = pase(p.crece, i === o.encima ? 1 : 0, 16)
        p.nombre = pase(p.nombre, va && puestos.has(i) ? 1 : 0, puestos.has(i) ? 12 : 18)
        if (p.prende < .01 && !o.visible) { p.prende = p.crece = p.nombre = 0; return }
        queda = true
        if (i === o.actual) return // a la elegida ya la marca el globo, con sus anillos
        const r = (4.5 + p.crece * 4) * p.prende
        g.globalAlpha = p.frente * p.prende
        g.fillStyle = SOMBRA; g.beginPath(); g.arc(p.x, p.y, r + 2.5 * p.prende, 0, 7); g.fill()
        g.fillStyle = TINTA; g.beginPath(); g.arc(p.x, p.y, r, 0, 7); g.fill()
      })

      // cada nombre sube desde abajo de su renglón, como en la lista
      g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 5
      puntos.forEach((p, i) => {
        if (p.nombre < .01) return
        const destacado = i === o.actual || i === o.encima
        const c = puestos.get(i) ?? caja(i, p.lado, destacado, i === o.actual ? 24 : 13)
        g.save()
        g.beginPath(); g.rect(c.x - 4, c.y - 2, c.ancho + 8, c.alto + 4); g.clip()
        g.globalAlpha = Math.min(1, p.frente * 1.5) * Math.min(1, p.nombre * 2)
        g.font = letra(destacado)
        const y = c.y + c.alto / 2 + 1 + (1 - p.nombre) * c.alto
        g.strokeStyle = SOMBRA; g.strokeText(CIUDADES[i].nombre, c.x, y)
        g.fillStyle = TINTA; g.fillText(CIUDADES[i].nombre, c.x, y)
        g.restore()
      })
      g.globalAlpha = 1
      limpio = !queda
    },
  }
}
