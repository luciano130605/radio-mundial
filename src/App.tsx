import { useEffect, useRef, useState } from 'react'
import { Ciudades } from './componentes/Ciudades'
import { Pista } from './componentes/Pista'
import { Reproductor } from './componentes/Reproductor'
import { CIUDADES } from './datos/ciudades'
import { crearEscena, type Escena } from './escena/escena'
import { guardar, leer } from './guardado'
import { radio } from './radio/radio'
import { useRadio } from './radio/useRadio'

function ciudadInicial() {
  const guardada = CIUDADES.findIndex((c) => c.nombre === leer('ciudad'))
  return guardada >= 0 ? guardada : CIUDADES.findIndex((c) => c.nombre === 'Buenos Aires')
}

export function App() {
  const tierra = useRef<HTMLCanvasElement>(null), puntos = useRef<HTMLCanvasElement>(null), velo = useRef<HTMLDivElement>(null)
  const zona = useRef<HTMLElement>(null), lista = useRef<HTMLDivElement>(null)
  const reproductor = useRef<HTMLElement>(null), regla = useRef<HTMLCanvasElement>(null)
  const escena = useRef<Escena>(null)
  const [conocePista, setConocePista] = useState(() => leer('pista') !== null)
  const ciudad = CIUDADES[useRadio().ciudad]

  // React arma la página una vez; desde acá, el movimiento lo lleva la escena.
  useEffect(() => {
    const e = crearEscena({
      tierra: tierra.current!, puntos: puntos.current!, velo: velo.current!, zona: zona.current!, lista: lista.current!,
      reproductor: reproductor.current!, regla: regla.current!,
    }, {
      inicio: ciudadInicial(),
      alLlegar(i) { guardar('ciudad', CIUDADES[i].nombre); radio.llegar(i) },
      alUsarShift() { guardar('pista', 'usada'); setConocePista(true) },
    })
    escena.current = e
    return () => { escena.current = null; e.destruir() }
  }, [])

  return (
    <>
      <canvas id="tierra" ref={tierra} aria-hidden="true" />
      <div id="velo" ref={velo} aria-hidden="true" />
      <main
        id="zona" ref={zona} tabIndex={0} role="slider" aria-label="Ciudades"
        aria-valuemin={1} aria-valuemax={CIUDADES.length} aria-valuenow={ciudad ? CIUDADES.indexOf(ciudad) + 1 : 1}
        aria-valuetext={ciudad && `${ciudad.nombre}, ${ciudad.pais}`}
      >
        <div id="lista" ref={lista} aria-hidden="true" />
      </main>
      <canvas id="puntos" ref={puntos} aria-hidden="true" />
      <h1>Radio mundial</h1>
      <Ciudades escena={escena} />
      <Pista vista={!conocePista} />
      <Reproductor caja={reproductor} regla={regla} escena={escena} />
    </>
  )
}
