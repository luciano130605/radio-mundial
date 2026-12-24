import { useEffect, useRef, useState, type RefObject } from 'react'
import { CIUDADES } from '../datos/ciudades'
import type { Escena } from '../escena/escena'
import { guardar, leer } from '../guardado'
import { horaEn } from '../hora'
import { radio, type Foto } from '../radio/radio'
import { SIN_VOLUMEN, ponerVolumen } from '../radio/sonido'
import { useRadio } from '../radio/useRadio'
import { TextoAnimado } from './TextoAnimado'

interface Props { caja: RefObject<HTMLElement | null>; regla: RefObject<HTMLCanvasElement | null>; escena: RefObject<Escena | null> }

export function Reproductor({ caja, regla, escena }: Props) {
  const foto = useRadio(), { estado, emisoras } = foto
  const prendida = estado === 'suena' || estado === 'busca'
  const [nombre, detalle] = textos(foto)
  useReloj()
  useControlesDelSistema(escena)

  // Al lector de pantalla se le cuenta el resultado, no cada intento.
  const dicho = useRef('')
  if (estado !== 'busca') dicho.current = nombre && `${nombre}. ${detalle}`

  return (
    <section id="radio" ref={caja} aria-label="Radio">
      <canvas id="regla" ref={regla} aria-hidden="true" />
      <button id="play" type="button" className={prendida ? 'suena' : ''} aria-label={prendida ? 'Cortar' : 'Escuchar'} onClick={radio.alternar}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path className="p1" d="M8 5l12 7-12 7z" />
          <path className="p2" d="M6 5h4v14H6zM14 5h4v14h-4z" />
        </svg>
      </button>
      <div id="datos" aria-hidden="true">
        <TextoAnimado id="nombre" como="strong" texto={nombre} porLetra />
        <TextoAnimado id="detalle" texto={detalle} />
      </div>
      <button id="otra" type="button" style={{ visibility: emisoras.length > 1 ? 'visible' : 'hidden' }} onClick={radio.siguiente}>Otra de acá</button>
      <p id="aviso" aria-live="polite">{dicho.current}</p>
      {!SIN_VOLUMEN && <Volumen />}
    </section>
  )
}

/** El renglón grande y el chico, según en qué anda la radio. */
function textos({ estado, ciudad, emisoras, cual, fallo, sinRed }: Foto): [string, string] {
  const c = CIUDADES[ciudad], r = emisoras[cual]
  if (!c) return ['', '']
  const hora = horaEn(c.zona)
  if (sinRed && estado !== 'suena') return ['Sin internet', 'Vuelven cuando te conectes']
  if (estado === 'busca') return [r?.nombre ?? 'Buscando', r ? 'Enganchando la radio' : `Radios de ${c.nombre}`]
  if (estado === 'nada') return fallo ? ['No pude buscar radios', 'Fijate la conexión y volvé a tocar'] : ['Acá no hay ninguna que suene', `${c.nombre}, ${hora}`]
  return r ? [r.nombre, [hora, r.genero, c.pais].filter(Boolean).join(', ')] : [c.nombre, `${hora}, ${c.pais}`]
}

function Volumen() {
  const [volumen, setVolumen] = useState(() => {
    const v = parseFloat(leer('volumen') ?? '')
    return v >= 0 && v <= 1 ? v : .9
  })
  useEffect(() => ponerVolumen(volumen), [volumen])
  return (
    <label id="vol">
      <span>Volumen</span>
      <input
        id="volumen" type="range" min="0" max="1" step="0.02" value={volumen}
        onChange={(e) => { setVolumen(+e.target.value); guardar('volumen', e.target.value) }}
      />
    </label>
  )
}

/** Vuelve a dibujar cada 15 segundos para que la hora no se atrase. */
function useReloj() {
  const [, latir] = useState(0)
  useEffect(() => {
    const id = setInterval(() => latir((n) => n + 1), 15000)
    return () => clearInterval(id)
  }, [])
}

/** Los botones del teclado, los auriculares y la pantalla bloqueada. */
function useControlesDelSistema(escena: RefObject<Escena | null>) {
  useEffect(() => {
    if (!('mediaSession' in navigator)) return
    const acciones: [MediaSessionAction, () => void][] = [
      ['play', radio.alternar], ['pause', radio.alternar], ['stop', radio.alternar],
      ['nexttrack', () => escena.current?.mover(1)], ['previoustrack', () => escena.current?.mover(-1)],
    ]
    for (const [accion, f] of acciones) try { navigator.mediaSession.setActionHandler(accion, f) } catch {}
  }, [escena])
}
