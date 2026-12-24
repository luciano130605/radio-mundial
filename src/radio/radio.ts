// El estado de la radio, fuera de React: lo leen los componentes (useRadio) y la escena, cuadro a cuadro.
import { CIUDADES } from '../datos/ciudades'
import { avisarEscucha, emisorasDe, fijasDe, type Emisora } from './directorio'
import * as sonido from './sonido'

export type Estado = 'quieta' | 'busca' | 'suena' | 'nada'
export interface Foto {
  estado: Estado
  ciudad: number // índice en CIUDADES, -1 hasta llegar a la primera
  emisoras: Emisora[]
  cual: number
  fallo: boolean // el directorio no contestó
  sinRed: boolean
}

const INTENTOS = 5
const resto = (a: number, n: number) => ((a % n) + n) % n

function crearRadio() {
  let foto: Foto = { estado: 'quieta', ciudad: -1, emisoras: [], cual: 0, fallo: false, sinRed: !navigator.onLine }
  let quiere = false // apretó Escuchar: al cambiar de ciudad sigue sonando
  let pedido = 0 // cada pedido nuevo deja sin efecto a los anteriores
  const elegidas = new Map<number, number>()
  const oyentes = new Set<() => void>(), alSonar = new Set<() => void>()

  function poner(cambio: Partial<Foto>) {
    foto = { ...foto, ...cambio }
    for (const f of oyentes) f()
  }

  async function sonar(intentos = 0) {
    const mio = ++pedido
    if (foto.sinRed) { sonido.cortar(); return poner({ estado: 'quieta' }) } // al volver la red, sigue
    if (!foto.emisoras.length || intentos >= Math.min(INTENTOS, foto.emisoras.length)) { sonido.cortar(); return poner({ estado: 'nada' }) }
    const emisora = foto.emisoras[foto.cual]
    poner({ estado: 'busca' })
    let ok: boolean | null
    try {
      ok = await sonido.escuchar(emisora.url, () => { if (mio === pedido && quiere) siguiente() })
    } catch { // el navegador pide un toque
      if (mio === pedido) { quiere = false; poner({ estado: 'quieta' }) }
      return
    }
    if (ok === null || mio !== pedido) return
    if (!ok) { poner({ cual: (foto.cual + 1) % foto.emisoras.length }); return sonar(intentos + 1) }
    elegidas.set(foto.ciudad, foto.cual)
    poner({ estado: 'suena' })
    for (const f of alSonar) f()
    avisarEscucha(emisora)
    contarleAlSistema(emisora)
  }

  function contarleAlSistema(emisora: Emisora) {
    if (!('mediaSession' in navigator)) return
    const c = CIUDADES[foto.ciudad]
    navigator.mediaSession.metadata = new MediaMetadata({
      title: emisora.nombre, artist: `${c.nombre}, ${c.pais}`, album: 'Radio mundial',
      artwork: [{ src: '/icono-512.png', sizes: '512x512', type: 'image/png' }],
    })
  }

  /** La lista frenó en una ciudad. */
  async function llegar(ciudad: number) {
    const mio = ++pedido, c = CIUDADES[ciudad], fijas = fijasDe(c)
    sonido.cortar()
    const cualDe = (l: Emisora[]) => Math.min(elegidas.get(ciudad) ?? 0, Math.max(0, l.length - 1))
    poner({ ciudad, emisoras: fijas, cual: cualDe(fijas), fallo: false, estado: quiere ? 'busca' : 'quieta' })
    await new Promise((r) => setTimeout(r, 260))
    if (mio !== pedido) return // si sigue de largo, no se pregunta
    const hallazgo = emisorasDe(c)
    if (fijas.length) { // las fijas ya se pueden tocar; las del directorio se suman atrás cuando llegan
      hallazgo.then(({ emisoras }) => { if (foto.ciudad === ciudad && emisoras.length > foto.emisoras.length) poner({ emisoras }) })
      if (quiere) sonar()
      return
    }
    const { emisoras, fallo } = await hallazgo
    if (mio !== pedido) return
    poner({ emisoras, fallo, cual: cualDe(emisoras) })
    if (quiere) sonar(); else poner({ estado: 'quieta' })
  }

  function siguiente() {
    if (!foto.emisoras.length) return
    poner({ cual: resto(foto.cual + 1, foto.emisoras.length) })
    quiere = true
    sonar()
  }

  function alternar() {
    if (foto.estado === 'suena' || foto.estado === 'busca') {
      quiere = false; pedido++
      sonido.cortar()
      return poner({ estado: 'quieta' })
    }
    quiere = true
    if (foto.emisoras.length) sonar(); else if (foto.ciudad >= 0) llegar(foto.ciudad)
  }

  addEventListener('offline', () => poner({ sinRed: true }))
  addEventListener('online', () => { poner({ sinRed: false }); if (quiere && foto.estado !== 'suena') sonar() })

  return {
    foto: () => foto,
    suscribir(f: () => void) { oyentes.add(f); return () => { oyentes.delete(f) } },
    /** Avisa cada vez que una emisora engancha. */
    alSonar(f: () => void) { alSonar.add(f); return () => { alSonar.delete(f) } },
    llegar, siguiente, alternar,
    /** Que suene apenas llegue a la próxima ciudad. */
    querer() { quiere = true },
  }
}

export const radio = crearRadio()
