// Un vivo no se pausa: se corta y se vuelve a enganchar.
// En compu se intenta leer el volumen real. Si la emisora no da permiso, o en iPhone (donde leerlo
// cortaría la radio al bloquear la pantalla), el movimiento es propio y no sigue la música.
const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
export const SIN_VOLUMEN = IOS // iOS no deja cambiar el volumen desde una web
let ctx, medidor, datos, conPermiso, simple, activo = null, turno = 0, volumen = .9
const nuevo = () => { const a = new Audio(); a.preload = 'none'; return a }

function preparar() {
  simple ??= nuevo()
  if (IOS || conPermiso) return
  try {
    const AC = window.AudioContext || window.webkitAudioContext
    ctx = new AC(); conPermiso = nuevo(); conPermiso.crossOrigin = 'anonymous'
    medidor = ctx.createAnalyser(); medidor.fftSize = 512; medidor.smoothingTimeConstant = .72; datos = new Uint8Array(medidor.frequencyBinCount)
    ctx.createMediaElementSource(conPermiso).connect(medidor); medidor.connect(ctx.destination)
  } catch { conPermiso = null }
}
function enganchar(a, url, mio, espera) {
  return new Promise((ok, mal) => {
    const fin = (f, v) => { clearTimeout(t); a.onplaying = a.onerror = null; f(v) }
    const t = setTimeout(() => fin(mal, new Error('tarde')), espera)
    a.onplaying = () => fin(ok); a.onerror = () => fin(mal, new Error('no abre'))
    a.volume = volumen; a.src = url
    a.play().catch((e) => { if (mio === turno) fin(mal, e) })
  })
}
const callar = (a) => { if (a) { a.pause(); a.removeAttribute('src'); a.load() } }
export function cortar() { turno++; activo = null; callar(conPermiso); callar(simple) }
/** Devuelve true si suena, false si no se pudo, null si ya se pidió otra. */
export async function escuchar(url, alCortarse) {
  cortar(); const mio = turno; preparar(); ctx?.resume?.()
  for (const a of [conPermiso, simple]) {
    if (!a) continue
    try {
      await enganchar(a, url, mio, a === simple ? 10000 : 7000)
      if (mio !== turno) return null
      activo = a; a.onended = a.onerror = () => { if (mio === turno) { cortar(); alCortarse() } }
      return true
    } catch (e) {
      if (mio !== turno) return null
      callar(a)
      if (e?.name === 'NotAllowedError') throw e
    }
  }
  return false
}
export function ponerVolumen(v) { volumen = v; for (const a of [conPermiso, simple]) if (a) a.volume = v }
export function nivel(t) {
  if (!activo) return 0
  if (activo === conPermiso) {
    medidor.getByteFrequencyData(datos); let s = 0; for (let i = 1; i < 60; i++) s += datos[i]
    return Math.min(1, (s / 59 / 255 / Math.max(.15, volumen)) * 1.35)
  }
  return movimientoPropio(t)
}
/** n bandas entre 0 y 1: el sonido real si se puede leer, y si no el movimiento propio. */
export function bandas(n, t, propio) {
  const s = new Array(n)
  if (activo && activo === conPermiso && !propio) { for (let i = 0; i < n; i++) s[i] = Math.min(1, datos[2 + Math.floor((i / n) ** 1.4 * 90)] / 255 * 1.25); return s }
  for (let i = 0; i < n; i++) s[i] = movimientoPropio(t + i * .37) * (.55 + .45 * Math.sin(i * 2.4 + t * 3.1))
  return s
}
export const movimientoPropio = (t) => .5 + .22 * Math.sin(t * 2.1) + .16 * Math.sin(t * 5.3 + 1) + .08 * Math.sin(t * 9.7)
