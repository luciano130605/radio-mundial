// La regla marca la longitud hacia la que mira la Tierra. Con la radio sonando, sus rayas son el sonido.
import type { Estado } from '../radio/radio'
import { bandas } from '../radio/sonido'
import { quieto, resto } from './util'

const PASO = 7, CADA = 1.5 // px entre rayas y grados por raya

export function crearRegla(lienzo: HTMLCanvasElement) {
  const g = lienzo.getContext('2d')!, alturas: number[] = []
  let ancho = 0, alto = 0
  return {
    medir() {
      const k = Math.min(devicePixelRatio || 1, 2)
      ancho = lienzo.clientWidth; alto = lienzo.clientHeight
      lienzo.width = ancho * k; lienzo.height = alto * k
      g.setTransform(k, 0, 0, k, 0, 0)
    },
    dibujar(lon: number, estado: Estado, celu: boolean, t: number) {
      const n = Math.ceil(ancho / PASO / 2) + 1, c0 = Math.round(lon / CADA)
      const bs = estado === 'suena' && !quieto.matches ? bandas(n + 1, t) : null
      g.clearRect(0, 0, ancho, alto)
      g.fillStyle = celu ? '#070708' : '#F3F1EC'
      for (let i = -n; i <= n; i++) {
        const raya = c0 + i, x = ancho / 2 + (raya - lon / CADA) * PASO, a = Math.abs(i)
        const borde = Math.max(0, 1 - (Math.abs(x - ancho / 2) / (ancho / 2)) ** 3)
        let h = resto(raya, 10) === 0 ? .62 : .3
        if (bs) h = .14 + bs[a] * (1 - a / n * .55) * .95
        else if (estado === 'busca' && !quieto.matches) h = .16 + .7 * Math.max(0, 1 - Math.abs(Math.sin(t * 2.6) * n - i) / 5)
        const o = i + n
        alturas[o] = alturas[o] === undefined ? h : alturas[o] + (h - alturas[o]) * .28
        g.globalAlpha = borde * .75
        g.fillRect(x - .75, alto - alturas[o] * alto, 1.5, alturas[o] * alto)
      }
      g.globalAlpha = 1
      g.fillRect(ancho / 2 - 1.5, 0, 3, alto)
    },
  }
}
