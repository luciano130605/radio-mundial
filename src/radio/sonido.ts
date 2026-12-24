// Un vivo no se pausa: se corta y se vuelve a enganchar.
// En compu se intenta leer el volumen real. Si la emisora no da permiso, o en iPhone (donde leerlo
// cortaría la radio al bloquear la pantalla), el movimiento es propio y no sigue la música.
const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
export const SIN_VOLUMEN = IOS // iOS no deja cambiar el volumen desde una web

let ctx: AudioContext | undefined
let medidor: AnalyserNode
let datos: Uint8Array<ArrayBuffer>
let conPermiso: HTMLAudioElement | null = null // pide permiso (CORS) para poder medirla
let simple: HTMLAudioElement | null = null
let activo: HTMLAudioElement | null = null
let turno = 0, volumen = .9

function nuevo() { const a = new Audio(); a.preload = 'none'; return a }

function preparar() {
  simple ??= nuevo()
  if (IOS || conPermiso) return
  try {
    ctx = new AudioContext()
    conPermiso = nuevo()
    conPermiso.crossOrigin = 'anonymous'
    medidor = ctx.createAnalyser()
    medidor.fftSize = 512
    medidor.smoothingTimeConstant = .72
    datos = new Uint8Array(medidor.frequencyBinCount)
    ctx.createMediaElementSource(conPermiso).connect(medidor)
    medidor.connect(ctx.destination)
  } catch { conPermiso = null }
}

function enganchar(a: HTMLAudioElement, url: string, mio: number, espera: number) {
  return new Promise<void>((ok, mal) => {
    const terminar = (f: () => void) => { clearTimeout(reloj); a.onplaying = a.onerror = null; f() }
    const reloj = setTimeout(() => terminar(() => mal(new Error('tarde'))), espera)
    a.onplaying = () => terminar(ok)
    a.onerror = () => terminar(() => mal(new Error('no abre')))
    a.volume = volumen
    a.src = url
    a.play().catch((e) => { if (mio === turno) terminar(() => mal(e)) })
  })
}

function callar(a: HTMLAudioElement | null) { if (a) { a.pause(); a.removeAttribute('src'); a.load() } }

export function cortar() { turno++; activo = null; callar(conPermiso); callar(simple) }

/** Devuelve true si suena, false si no se pudo, null si mientras tanto se pidió otra. */
export async function escuchar(url: string, alCortarse: () => void): Promise<boolean | null> {
  cortar()
  const mio = turno
  preparar()
  ctx?.resume()
  for (const a of [conPermiso, simple]) {
    if (!a) continue
    try {
      await enganchar(a, url, mio, a === simple ? 10000 : 7000)
      if (mio !== turno) return null
      activo = a
      a.onended = a.onerror = () => { if (mio === turno) { cortar(); alCortarse() } }
      return true
    } catch (e) {
      if (mio !== turno) return null
      callar(a)
      if (e instanceof DOMException && e.name === 'NotAllowedError') throw e
    }
  }
  return false
}

export function ponerVolumen(v: number) { volumen = v; for (const a of [conPermiso, simple]) if (a) a.volume = v }

const movimientoPropio = (t: number) => .5 + .22 * Math.sin(t * 2.1) + .16 * Math.sin(t * 5.3 + 1) + .08 * Math.sin(t * 9.7)

export function nivel(t: number) {
  if (!activo) return 0
  if (activo !== conPermiso) return movimientoPropio(t)
  medidor.getByteFrequencyData(datos)
  let s = 0
  for (let i = 1; i < 60; i++) s += datos[i]
  return Math.min(1, (s / 59 / 255 / Math.max(.15, volumen)) * 1.35)
}

/** n bandas entre 0 y 1: el sonido real si se puede leer, y si no el movimiento propio. */
export function bandas(n: number, t: number) {
  if (activo && activo === conPermiso) return Array.from({ length: n }, (_, i) => Math.min(1, datos[2 + Math.floor((i / n) ** 1.4 * 90)] / 255 * 1.25))
  return Array.from({ length: n }, (_, i) => movimientoPropio(t + i * .37) * (.55 + .45 * Math.sin(i * 2.4 + t * 3.1)))
}
