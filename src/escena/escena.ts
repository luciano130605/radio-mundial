// La escena: la posición en la lista, las manos y el dibujo de cada cuadro.
// Va por fuera de React a propósito: a 60 cuadros por segundo no puede pasar por renders.
import tierraWebp from '../activos/tierra.webp'
import { CIUDADES } from '../datos/ciudades'
import { radio } from '../radio/radio'
import { nivel } from '../radio/sonido'
import { crearGiro } from './giro'
import { crearLista } from './lista'
import { crearPuntos, type Esfera } from './puntos'
import { crearRegla } from './regla'
import { crearTierra } from './tierra'
import { CELU, RAD, entre, facil, quieto, resto, vuelta } from './util'

const N = CIUDADES.length

export interface Partes {
  zona: HTMLElement; tierra: HTMLCanvasElement; puntos: HTMLCanvasElement; lista: HTMLElement; velo: HTMLElement
  reproductor: HTMLElement; regla: HTMLCanvasElement
}
export interface Medidas {
  ancho: number; alto: number; celu: boolean
  fila: number; medio: number; altoFila: number; letra: number
  cx: number; cy: number; radio: number; corrida: number // la ciudad se ve corrida del centro, para el lado de la lista
  escala: number; tapa: { x: number; y: number; ancho: number; alto: number } // el reproductor, para no poner nombres abajo
}
interface Opciones { inicio: number; alLlegar(ciudad: number): void; alUsarShift(): void }
export type Escena = ReturnType<typeof crearEscena>

export function crearEscena(p: Partes, { inicio, alLlegar, alUsarShift }: Opciones) {
  const lista = crearLista(p.lista), regla = crearRegla(p.regla), giro = crearGiro(), puntos = crearPuntos(p.puntos)
  const tierra = crearTierra(p.tierra, tierraWebp)
  const chau = new AbortController(), { signal } = chau

  /* ---- medidas ---- */
  let m!: Medidas
  function medir() {
    const ancho = innerWidth, alto = innerHeight, celu = matchMedia(CELU).matches, muestra = lista.filas[0].el
    const caja = p.reproductor.getBoundingClientRect()
    const letra = parseFloat(getComputedStyle(muestra).fontSize)
    const fila = celu ? Math.min(74, alto * .09) : letra / .83
    m = {
      ancho, alto, celu, fila, letra, altoFila: muestra.offsetHeight,
      medio: celu ? Math.min(alto * .72, alto - p.reproductor.offsetHeight - fila * 1.45) : alto / 2,
      radio: celu ? Math.min(ancho * .76, alto * .36) : Math.min(alto * .68, ancho * .44),
      cx: celu ? ancho * .8 : ancho * .70, cy: celu ? alto * .395 : alto / 2, corrida: celu ? .12 : .2,
      escala: Math.min(devicePixelRatio || 1, 2), tapa: { x: caja.x, y: caja.y, ancho: caja.width, alto: caja.height },
    }
    regla.medir()
  }

  /* ---- posición: un número que crece hacia el oeste; el entero más cercano es la ciudad ---- */
  let pos = inicio, meta = inicio, vel = 0, ruedaHasta = 0, actual = -1
  type Agarre = { id: number; x: number; y: number; x0: number; y0: number; t: number; v: number; movio: boolean; eje: 'x' | 'y' | 'giro' | null; punto: number | null }
  let agarre: Agarre | null = null

  let mouse: { x: number; y: number } | null = null // dónde está, si anda sobre el globo

  function mover(n: number) { giro.volver(); vel = 0; meta = Math.round(meta) + n }
  function ir(i: number) {
    giro.volver(); vel = 0
    const d = resto(i - Math.round(pos) + N / 2, N) - N / 2
    meta = Math.round(pos) + d
    if (Math.abs(d) > 9) pos = meta - Math.sign(d) * 9
  }
  /** Va a una ciudad y deja la radio andando. Desde el globo, la Tierra gira derecho hasta ahí. */
  function elegir(i: number, desdeElGlobo = false) {
    const { ciudad, estado } = radio.foto(), mira = giro.mira(miraDeLaCiudad().base)
    if (i !== ciudad) radio.querer(); else if (estado === 'quieta' || estado === 'nada') radio.alternar()
    ir(i)
    if (desdeElGlobo) giro.volar(mira, vistaDe(CIUDADES[i].lat, CIUDADES[i].lon))
  }
  function avanzarPosicion(ms: number, dt: number) {
    const conLaMano = agarre && agarre.eje !== 'giro'
    if (!conLaMano) {
      if (ms > ruedaHasta && Math.abs(vel) < .01) meta = Math.round(meta)
      if (Math.abs(vel) > .01) {
        pos += vel * dt; vel *= Math.exp(-dt * 3.4)
        if (Math.abs(vel) < 1.1) { meta = Math.round(pos + vel * .25); vel = 0 } else meta = pos
      } else {
        const d = meta - pos
        pos = quieto.matches || Math.abs(d) < .0004 ? meta : pos + d * (1 - Math.exp(-dt * 7.5))
      }
    }
    const parado = !conLaMano && ms > ruedaHasta && !vel && Math.abs(meta - pos) < .06
    const ciudad = resto(Math.round(meta), N)
    if (parado && actual !== ciudad) { actual = ciudad; alLlegar(ciudad) }
  }

  /* ---- entrada: 1,9 s, y se apura con el primer toque ---- */
  let entrada = 0, espera = 0, apuro = false
  function avanzarEntrada(dt: number) {
    if (quieto.matches) { entrada = 1; return }
    if (tierra && !tierra.lista() && espera < 1.5) { espera += dt; return } // espera a que baje la imagen de la Tierra
    entrada = Math.min(1, entrada + dt / 1.9 * (apuro ? 5 : 1))
  }

  /* ---- la Tierra ---- */
  let onda = 1, lejos = 0, fase = 0, suave = 0, prendido = 0, ver = 1
  /** Hacia dónde mirar para que ese lugar quede apenas corrido del centro. */
  function vistaDe(lat: number, lon: number) {
    return { lat: lat * .98, lon: lon - Math.asin(Math.min(.9, m.corrida / Math.cos(lat * .75 * RAD))) / RAD }
  }
  /** La vista de la ciudad, en grados, interpolada entre las dos filas más cercanas. */
  function miraDeLaCiudad() {
    const i = Math.floor(pos), f = pos - i, e = f * f * (3 - 2 * f), a = CIUDADES[resto(i, N)], b = CIUDADES[resto(i + 1, N)]
    const lon = a.lon + vuelta(b.lon - a.lon) * e, lat = a.lat + (b.lat - a.lat) * e
    return { lon, base: vistaDe(lat, lon) }
  }
  const radioTierra = () => m.radio * giro.zoom()

  function dibujarTierra(dt: number, t: number) {
    const suena = radio.foto().estado === 'suena', { lon, base } = miraDeLaCiudad()
    giro.avanzar(dt, m.radio, base)
    const mira = giro.mira(base)
    regla.dibujar(lon + mira.lon - base.lon, radio.foto().estado, m.celu, t)
    p.velo.style.setProperty('--zoom', entre((giro.zoom() - 1) / .9, 0, 1).toFixed(3))
    if (!tierra) return

    suave += ((suena ? nivel(t) : 0) - suave) * Math.min(1, dt * 9)
    prendido += ((suena ? 1 : 0) - prendido) * Math.min(1, dt * 5)
    ver += ((Math.abs(pos - Math.round(pos)) < .12 && Math.abs(vel) < 1.5 ? 1 : 0) - ver) * Math.min(1, dt * 12)
    fase = quieto.matches ? .5 : (fase + dt * (.22 + suave * .5)) % 1
    onda = Math.min(1, onda + dt / 1.5)
    // entra desde lejos girando; con velocidad retrocede un poco y al llegar se acerca
    const v = facil(entrada / .78), z = Math.min(1, Math.abs(lista.rapidez()) / 16)
    lejos += (z - lejos) * Math.min(1, dt * (z > lejos ? 9 : 3.6))
    const elegida = resto(Math.round(pos), N), c = CIUDADES[elegida]
    const cx = m.ancho / 2 + (m.cx - m.ancho / 2) * v, cy = m.alto / 2 + (m.cy - m.alto / 2) * v
    const r = radioTierra() * (.07 + .93 * v) * (1 - (quieto.matches ? 0 : lejos * .15))
    dibujarPuntos(dt, elegida, { cx, cy, radio: r, lat: mira.lat, lon: mira.lon + (1 - v) * 3.4 / RAD })
    tierra.pintar({
      ancho: m.ancho, alto: m.alto, escala: m.escala, onda, fase, suena: prendido,
      cx, cy, radio: r,
      lat: mira.lat * RAD, lon: mira.lon * RAD + (1 - v) * 3.4,
      ciudad: [Math.cos(c.lat * RAD) * Math.sin(c.lon * RAD), Math.sin(c.lat * RAD), Math.cos(c.lat * RAD) * Math.cos(c.lon * RAD)],
      nivel: quieto.matches ? .4 : suave, ver: ver * Math.max(0, v * 4 - 3),
    })
  }

  /* ---- las ciudades sobre la Tierra, con Shift ---- */
  let shift = false
  function dibujarPuntos(dt: number, elegida: number, esfera: Esfera) {
    puntos.ubicar(esfera)
    const encima = shift && mouse && !agarre?.movio ? puntos.en(mouse.x, mouse.y) : null
    p.zona.classList.toggle('en-punto', encima !== null)
    puntos.dibujar({ dt, visible: shift, actual: elegida === actual && Math.abs(pos - meta) < .12 ? elegida : -1, encima, zoom: giro.zoom(), ancho: m.ancho, alto: m.alto, escala: m.escala, tapa: m.tapa })
  }

  /* ---- cuadro a cuadro ---- */
  let antes = 0, pedidoDeCuadro = 0
  function cuadro(ms: number) {
    const dt = Math.min(.05, (ms - antes) / 1000 || .016), t = ms / 1000
    antes = ms
    avanzarPosicion(ms, dt)
    avanzarEntrada(dt)
    lista.dibujar(m, pos, entrada, radio.foto().estado === 'suena', t, dt)
    dibujarTierra(dt, t)
    pedidoDeCuadro = requestAnimationFrame(cuadro)
  }

  /* ---- manos ---- */
  function conShift(si: boolean) {
    shift = si && !m.celu && !document.querySelector('dialog[open]')
    p.zona.classList.toggle('con-shift', shift)
  }

  function alRodar(e: WheelEvent) {
    e.preventDefault()
    // con Shift, Chrome en Windows manda la rueda como desplazamiento de costado
    const px = (e.deltaY || (e.shiftKey ? e.deltaX : 0)) * (e.deltaMode ? 34 : 1)
    if (e.shiftKey && !m.celu) {
      if (px) { giro.rueda(px, e.clientX - m.cx, e.clientY - m.cy, radioTierra(), miraDeLaCiudad().base); alUsarShift() }
      return
    }
    giro.volver(); vel = 0
    meta += entre(px / (m.fila * 1.25), -1.2, 1.2)
    ruedaHasta = performance.now() + 130
  }

  function alApoyar(e: PointerEvent) {
    if (e.button || agarre) return
    const gira = e.shiftKey && e.pointerType === 'mouse' && !m.celu
    p.zona.setPointerCapture(e.pointerId)
    agarre = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: e.timeStamp, v: 0, movio: false, eje: gira ? 'giro' : null, punto: gira ? puntos.en(e.clientX, e.clientY) : null }
    if (!gira) vel = 0
  }

  function alMover(e: PointerEvent) {
    mouse = e.pointerType === 'mouse' ? { x: e.clientX, y: e.clientY } : null
    conShift(e.shiftKey)
    const g = agarre
    if (!g || g.id !== e.pointerId) return
    const dx = e.clientX - g.x, dy = e.clientY - g.y
    if (g.eje === 'giro') {
      if (!e.shiftKey) return soltarGiro()
      if (!g.movio && Math.hypot(dx, dy) < 5) return // todavía puede ser un clic
      g.movio = true; p.zona.classList.add('agarra')
      giro.arrastrar(dx, dy, radioTierra(), miraDeLaCiudad().base)
      alUsarShift()
      g.x = e.clientX; g.y = e.clientY
      return
    }
    if (!g.movio && Math.hypot(e.clientX - g.x0, e.clientY - g.y0) < 6) return
    if (!g.movio) {
      g.movio = true; giro.volver()
      g.eje = Math.abs(e.clientX - g.x0) > Math.abs(e.clientY - g.y0) * 1.1 ? 'x' : 'y'
      p.zona.classList.add('agarra')
    }
    // de costado gira la Tierra; para arriba baja la lista
    const i = Math.floor(pos), salto = Math.max(2.5, resto(CIUDADES[resto(i, N)].lon - CIUDADES[resto(i + 1, N)].lon, 360))
    const dp = g.eje === 'x' ? entre(dx / radioTierra() / RAD / salto, -1, 1) : -dy / m.fila
    pos += dp; meta = pos
    g.v = g.v * .6 + dp / (Math.max(1, e.timeStamp - g.t) / 1000) * .4
    g.x = e.clientX; g.y = e.clientY; g.t = e.timeStamp
  }

  function soltarGiro() { agarre = null; p.zona.classList.remove('agarra') }

  function alSoltar(e: PointerEvent) {
    const g = agarre
    if (!g || g.id !== e.pointerId) return
    if (g.eje === 'giro') {
      soltarGiro()
      if (g.punto !== null && !g.movio && e.type === 'pointerup') { elegir(g.punto, true); alUsarShift() }
      return
    }
    agarre = null
    p.zona.classList.remove('agarra')
    if (g.movio) {
      vel = e.timeStamp - g.t > 90 || quieto.matches ? 0 : entre(g.v, -26, 26)
      if (!vel) meta = Math.round(pos)
      return
    }
    const fila = e.type === 'pointerup' ? lista.en(e.clientX, e.clientY) : null
    if (fila === null) { meta = Math.round(pos); return }
    giro.volver(); vel = 0; meta = fila
  }

  function alTeclear(e: KeyboardEvent) {
    if (e.key === 'Shift') conShift(true)
    const donde = e.target as HTMLElement
    if (document.querySelector('dialog[open]') || donde.matches('input') || e.metaKey || e.ctrlKey || e.altKey) return
    const pasos = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1, PageDown: 5, PageUp: -5 }[e.key]
    if (pasos) { e.preventDefault(); mover(pasos) }
    else if (e.key === ' ' && !donde.matches('button')) { e.preventDefault(); radio.alternar() }
  }

  const sinTrabarse = () => { conShift(false); if (agarre?.eje === 'giro') soltarGiro() }
  p.zona.addEventListener('wheel', alRodar, { passive: false, signal })
  p.zona.addEventListener('pointerdown', alApoyar, { signal })
  p.zona.addEventListener('pointermove', alMover, { signal })
  p.zona.addEventListener('pointerleave', () => { mouse = null }, { signal })
  p.zona.addEventListener('pointerup', alSoltar, { signal })
  p.zona.addEventListener('pointercancel', alSoltar, { signal })
  p.zona.addEventListener('mousedown', (e) => { if (e.shiftKey) e.preventDefault() }, { signal }) // que Shift no estire una selección
  p.zona.addEventListener('dblclick', (e) => { if (e.shiftKey && !m.celu && puntos.en(e.clientX, e.clientY) === null) giro.tamanoOriginal() }, { signal })
  addEventListener('keydown', alTeclear, { signal })
  addEventListener('keyup', (e) => { if (e.key === 'Shift') sinTrabarse() }, { signal })
  addEventListener('blur', sinTrabarse, { signal })
  for (const k of ['pointerdown', 'wheel', 'keydown']) addEventListener(k, () => { apuro = true }, { capture: true, passive: true, signal })
  addEventListener('resize', medir, { signal })
  const dejarDeOir = radio.alSonar(() => { if (!quieto.matches) onda = 0 })

  medir()
  document.fonts.ready.then(() => { if (!signal.aborted) medir() })
  pedidoDeCuadro = requestAnimationFrame(cuadro)

  return {
    mover, elegir,
    esconderLista: lista.esconder, mostrarLista: lista.mostrar,
    /** Dónde queda el nombre de la ciudad en la lista, para el que llega volando desde el panel. */
    renglon: () => ({ x: parseFloat(getComputedStyle(lista.filas[0].el).left), y: m.medio, letra: m.letra }),
    /** Dónde queda la ciudad sobre la Tierra, en px. */
    ciudadEnPantalla: () => ({ x: m.cx + m.radio * m.corrida, y: m.cy }),
    destruir() {
      cancelAnimationFrame(pedidoDeCuadro)
      chau.abort(); dejarDeOir(); tierra?.destruir(); lista.destruir()
    },
  }
}
