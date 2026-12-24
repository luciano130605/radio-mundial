// Los nombres gigantes. Son 15 filas que se reciclan: cada una muestra la ciudad que le toca según la posición.
import { CIUDADES } from '../datos/ciudades'
import { bandas } from '../radio/sonido'
import type { Medidas } from './escena'
import { facil, quieto, resto } from './util'

const N = CIUDADES.length, FILAS = 15
interface Fila { el: HTMLElement; letras: HTMLElement[]; doblada: boolean; q: number | null }

export function crearLista(caja: HTMLElement) {
  const filas: Fila[] = Array.from({ length: FILAS }, () => {
    const el = document.createElement('b')
    caja.append(el)
    return { el, letras: [], doblada: false, q: null }
  })
  escribir(filas[0], 'A') // para poder medir antes del primer cuadro

  function escribir(f: Fila, texto: string) {
    f.letras = [...texto].map((l) => { const i = document.createElement('i'); i.textContent = l; return i })
    f.doblada = false
    f.el.replaceChildren(...f.letras)
  }

  // La lista se dobla con la velocidad, como un látigo agarrado del margen, y al frenar se endereza con un rebote.
  let doblez = 0, empuje = 0, posAntes: number | null = null, rapidez = 0
  function doblar(pos: number, dt: number) {
    posAntes ??= pos
    let v = (pos - posAntes) / dt
    if (Math.abs(pos - posAntes) > 3) v = 0 // un salto no es velocidad
    posAntes = pos
    rapidez += (v - rapidez) * Math.min(1, dt * 14)
    if (quieto.matches) { doblez = 0; rapidez = 0; return }
    const meta = Math.max(-1, Math.min(1, rapidez / 13))
    empuje += ((meta - doblez) * 150 - empuje * 13) * dt
    doblez += empuje * dt
    if (Math.abs(doblez) < .0015 && Math.abs(empuje) < .01 && !meta) doblez = empuje = 0
  }

  // Mientras un nombre vuela desde el panel, la lista espera apagada.
  let luces = 1, apagada = false

  return {
    filas,
    rapidez: () => rapidez,
    esconder() { apagada = true },
    mostrar() { apagada = false },
    /** La fila que está bajo ese punto de la pantalla, si hay. */
    en(x: number, y: number) {
      const f = filas.find(({ el }) => {
        if (el.style.visibility === 'hidden') return false
        const r = el.getBoundingClientRect()
        return x >= r.left && x <= r.right && y >= r.top && y < r.bottom
      })
      return f?.q ?? null
    },
    dibujar(m: Medidas, pos: number, entrada: number, suena: boolean, t: number, dt: number) {
      doblar(pos, dt)
      luces += ((apagada ? 0 : 1) - luces) * (apagada ? 1 : Math.min(1, dt * 7))
      const curva = doblez * .05, bs = suena && !quieto.matches ? bandas(16, t) : null
      const base = Math.round(pos), mitad = FILAS >> 1
      filas.forEach((f, i) => {
        const q = base + i - mitad, d = q - pos, a = Math.abs(d), y = m.medio + d * m.fila, estilo = f.el.style
        const cerca = Math.max(0, 1 - a * 2.2)
        const opacidad = Math.max(0, (m.celu ? .62 : .60) - a * (m.celu ? .15 : .10)) * (1 - cerca) + cerca
        const fuera = opacidad < .02 || y < (m.celu ? m.alto * .52 : -m.fila) || y > m.alto + m.fila
        estilo.visibility = fuera ? 'hidden' : ''
        if (fuera) return
        if (f.q !== q) { f.q = q; escribir(f, CIUDADES[resto(q, N)].nombre) }
        estilo.transform = `translateY(${(y - m.altoFila / 2).toFixed(2)}px)`
        estilo.opacity = (opacidad * (cerca > .5 && !apagada ? 1 : luces)).toFixed(3)
        estilo.fontWeight = String(Math.round(420 + 220 * cerca))

        const late = bs && cerca > .9, sube = entrada < 1
        if (!curva && !late && !sube) {
          if (f.doblada) { for (const l of f.letras) l.style.transform = ''; f.doblada = false; estilo.clipPath = '' }
          return
        }
        f.doblada = true
        estilo.clipPath = sube ? 'inset(0 -20% -4% -5%)' : ''
        f.letras.forEach((l, j) => {
          const x = j * .53
          const u = sube ? 1 - facil((entrada * 2.1 - .3 - Math.abs(i - mitad) * .10 - j * .035) / .8) : 0
          const h = late ? 1 + bs[j % 16] * .17 : 1
          l.style.transform = `translateY(${((curva * x * x / 2 + u * 1.15) * m.letra).toFixed(2)}px) rotate(${(curva * x).toFixed(4)}rad) scaleY(${h.toFixed(3)})`
        })
      })
    },
    destruir() { caja.replaceChildren() },
  }
}
