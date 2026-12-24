import { useLayoutEffect, useRef } from 'react'
import { quieto } from '../escena/util'

export const CURVA = 'cubic-bezier(.22,1,.36,1)'

interface Props { id: string; texto: string; porLetra?: boolean; como?: 'strong' | 'span' }

/** El texto nuevo sube desde abajo de su renglón y empuja al viejo hacia arriba. */
export function TextoAnimado({ id, texto, porLetra = false, como: Etiqueta = 'span' }: Props) {
  const caja = useRef<HTMLElement>(null), anterior = useRef<string>(undefined)

  // Los dos textos conviven mientras dura el pase, por eso los nodos se manejan a mano.
  useLayoutEffect(() => {
    if (anterior.current === texto) return
    const habia = Boolean(anterior.current) // el primero aparece sin animar
    anterior.current = texto
    cambiar(caja.current!, texto, porLetra, habia)
  }, [texto, porLetra])

  return <Etiqueta id={id} ref={caja as never} />
}

function cambiar(caja: HTMLElement, texto: string, porLetra: boolean, habia: boolean) {
  const nuevo = document.createElement('span'), viejo = caja.querySelector('.va:not(.sale)')
  nuevo.className = 'va'
  if (quieto.matches || !habia) { nuevo.textContent = texto; caja.replaceChildren(nuevo); return }

  for (const s of caja.querySelectorAll('.sale')) s.remove()
  if (viejo) {
    viejo.classList.add('sale')
    viejo.setAttribute('aria-hidden', 'true')
    viejo.animate([{ transform: 'none' }, { transform: 'translateY(-110%)' }], { duration: 320, easing: 'cubic-bezier(.6,0,.8,.3)', fill: 'forwards' })
      .onfinish = () => viejo.remove()
  }
  caja.append(nuevo)
  if (!porLetra) {
    nuevo.textContent = texto
    nuevo.animate([{ transform: 'translateY(110%)' }, { transform: 'none' }], { duration: 520, delay: 190, easing: CURVA, fill: 'backwards' })
    return
  }
  const letras = [...texto].map((l) => { const i = document.createElement('i'); i.textContent = l; return i })
  nuevo.append(...letras)
  const pases = letras.map((l, j) => l.animate(
    [{ transform: 'translateY(115%) rotate(9deg)' }, { transform: 'none' }],
    { duration: 620, delay: 130 + j * 22, easing: CURVA, fill: 'backwards' },
  ))
  // al terminar vuelve a ser texto común, así se puede cortar con puntos suspensivos
  pases.at(-1)?.finished.then(() => { if (nuevo.isConnected) nuevo.textContent = texto }, () => {})
}
