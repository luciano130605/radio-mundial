import { useRef, useState, type RefObject } from 'react'
import { flushSync } from 'react-dom'
import { CIUDADES } from '../datos/ciudades'
import type { Escena } from '../escena/escena'
import { quieto } from '../escena/util'
import { horaEn } from '../hora'
import { radio } from '../radio/radio'
import { CURVA } from './TextoAnimado'

const llano = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
const EN_ORDEN = CIUDADES.map((ciudad, i) => ({ ...ciudad, i })).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))

interface Punto { x: number; y: number }
const circulo = (r: number, { x, y }: Punto) => `circle(${r}px at ${x}px ${y}px)`
/** El radio que alcanza para tapar toda la pantalla desde ese punto. */
const hastaElBorde = ({ x, y }: Punto) => Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
function centroDe(el: Element): Punto { const b = el.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 } }

/** El botón y el panel con todas las ciudades. Se abre en círculo desde el botón; al elegir, el nombre vuela hasta la lista. */
export function Ciudades({ escena }: { escena: RefObject<Escena | null> }) {
  const boton = useRef<HTMLButtonElement>(null), panel = useRef<HTMLDialogElement>(null)
  const cerrar = useRef<HTMLButtonElement>(null), lista = useRef<HTMLUListElement>(null)
  const cerrando = useRef<Animation>(null)
  const [abierto, setAbierto] = useState(false), [busca, setBusca] = useState('')
  const halladas = abierto ? EN_ORDEN.filter((c) => llano(`${c.nombre} ${c.pais}`).includes(llano(busca.trim()))) : []

  function abrir() {
    flushSync(() => { setBusca(''); setAbierto(true) })
    const p = panel.current!
    p.showModal()
    if (!matchMedia('(hover:hover)').matches) cerrar.current!.focus() // en el celu, que no salte el teclado
    if (quieto.matches) return
    const desde = centroDe(boton.current!)
    p.animate([{ clipPath: circulo(0, desde) }, { clipPath: circulo(hastaElBorde(desde), desde) }], { duration: 720, easing: 'cubic-bezier(.7,0,.2,1)' })
    let k = 0
    for (const li of lista.current!.children) {
      if (li.getBoundingClientRect().top > innerHeight) continue
      li.firstElementChild!.animate([{ transform: 'translateY(105%)' }, { transform: 'none' }], { duration: 640, delay: 230 + Math.min(420, k++ * 16), easing: CURVA, fill: 'backwards' })
    }
  }

  function cerrarPanel(hacia = centroDe(boton.current!)) {
    if (cerrando.current) return
    const p = panel.current!
    if (quieto.matches) { p.close(); return }
    const a = p.animate([{ clipPath: circulo(hastaElBorde(hacia), hacia) }, { clipPath: circulo(0, hacia) }], { duration: 560, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'forwards' })
    cerrando.current = a
    a.onfinish = () => { p.close(); a.cancel(); cerrando.current = null }
  }

  function elegir(fila: HTMLElement, i: number) {
    const e = escena.current
    if (cerrando.current || !e) return
    const { ciudad, estado } = radio.foto()
    const arrancar = () => { if (i !== ciudad) { radio.querer(); e.ir(i) } else if (estado !== 'suena') radio.alternar() }
    if (quieto.matches) { panel.current!.close(); arrancar(); return }
    volarNombre(fila.querySelector('em')!, e, arrancar)
    cerrarPanel(e.ciudadEnPantalla())
  }

  return (
    <>
      <header><button id="abrir" ref={boton} type="button" onClick={abrir}>Todas las ciudades</button></header>
      <dialog id="panel" ref={panel} aria-label="Todas las ciudades" onCancel={(e) => { e.preventDefault(); cerrarPanel() }} onClose={() => setAbierto(false)}>
        <div className="dentro">
          <div className="arriba">
            <input id="buscar" type="search" placeholder="Buscar ciudad o país" aria-label="Buscar ciudad o país" autoComplete="off" value={busca} onChange={(e) => setBusca(e.target.value)} />
            <button id="cerrar" ref={cerrar} type="button" onClick={() => cerrarPanel()}>Cerrar</button>
          </div>
          <ul id="todas" ref={lista}>
            {halladas.map((c) => (
              <li key={c.i}>
                <button type="button" onClick={(e) => elegir(e.currentTarget, c.i)}>
                  <em>{c.nombre}</em><span>{c.pais}</span><time>{horaEn(c.zona)}</time>
                </button>
              </li>
            ))}
            {!halladas.length && <li>Esa ciudad todavía no está en la lista.</li>}
          </ul>
          <p>Las radios salen de Radio Browser, un directorio libre que arma la gente. La imagen de la Tierra es de la NASA.</p>
        </div>
      </dialog>
    </>
  )
}

/** Una copia del nombre viaja del panel a su renglón en la lista, por encima de todo. */
function volarNombre(nombre: HTMLElement, escena: Escena, arrancar: () => void) {
  const de = nombre.getBoundingClientRect(), a = escena.renglon()
  const escala = parseFloat(getComputedStyle(nombre).fontSize) / a.letra
  const copia = document.createElement('div')
  copia.className = 'copia'
  copia.textContent = nombre.textContent
  copia.style.fontSize = `${a.letra}px`
  document.body.append(copia)
  try { copia.popover = 'manual'; copia.showPopover() } catch {} // la capa de arriba, para pasar sobre el panel
  nombre.style.visibility = 'hidden'
  const alto = copia.offsetHeight
  escena.esconderLista()
  arrancar()
  const vuelo = copia.animate([
    { transform: `translate(${de.left}px,${de.top + de.height / 2 - alto / 2 * escala}px) scale(${escala})`, color: '#070708' },
    { color: '#F3F1EC', offset: .55 },
    { transform: `translate(${a.x}px,${a.y - alto / 2}px) scale(1)`, color: '#F3F1EC' },
  ], { duration: 760, easing: 'cubic-bezier(.65,0,.2,1)', fill: 'both' })
  // la fila de la lista se prende un cuadro antes de sacar la copia, para que no parpadee
  vuelo.onfinish = vuelo.oncancel = () => {
    escena.mostrarLista()
    requestAnimationFrame(() => requestAnimationFrame(() => copia.remove()))
  }
}
