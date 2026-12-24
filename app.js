import { CIUDADES as C } from './ciudades.js'
import { radiosDe, fijasDe, avisar } from './directorio.js'
import { crearTierra } from './tierra.js'
import * as S from './sonido.js'

const $ = (i) => document.getElementById(i), N = C.length, R = Math.PI / 180, mod = (a, n) => ((a % n) + n) % n
const VISTA = document.documentElement.dataset.vista !== undefined // vista previa: ahí el audio está bloqueado
const quieto = matchMedia('(prefers-reduced-motion:reduce)')
const zona = $('zona'), leer = (k) => { try { return localStorage.getItem(k) } catch { return null } }, guardar = (k, v) => { try { localStorage.setItem(k, v) } catch {} }

/* ---- posición: un número que crece hacia el oeste; el entero más cercano es la ciudad ---- */
const inicio = C.findIndex((c) => c.c === leer('ciudad'))
let pos = inicio >= 0 ? inicio : C.findIndex((c) => c.c === 'Buenos Aires'), meta = pos, vel = 0, agarre = null, ruedaHasta = 0, actual = -1
const ciudad = () => C[mod(Math.round(pos), N)]

/* ---- lista ---- */
const filas = Array.from({ length: 15 }, () => { const b = document.createElement('b'); b.letras = []; $('lista').append(b); return b })
function escribir(b, texto) { b.letras = [...texto].map((l) => { const s = document.createElement('i'); s.textContent = l; return s }); b.doblada = false; b.replaceChildren(...b.letras) }
let W, H, cel, fila, medio, vista, letra
function medir() {
  W = innerWidth; H = innerHeight; cel = matchMedia('(max-width:760px),(max-aspect-ratio:1/1)').matches
  const b = filas[0]; if (!b.letras.length) escribir(b, 'A'); const alto = b.offsetHeight
  fila = parseFloat(getComputedStyle(b).fontSize) / (cel ? .72 : .83)
  if (cel) { fila = Math.min(74, H * .09); const pie = $('radio').offsetHeight; medio = Math.min(H * .72, H - pie - fila * 1.45) } else medio = H / 2
  const r = cel ? Math.min(W * .76, H * .36) : Math.min(H * .68, W * .44)
  letra = parseFloat(getComputedStyle(b).fontSize); medirRegla()
  vista = { r, cx: cel ? W * .8 : W * .70, cy: cel ? H * .395 : H / 2, alto, ox: cel ? .12 : .2, k: Math.min(devicePixelRatio || 1, 2) }
}
/* La lista se dobla con la velocidad, como un látigo agarrado del margen, y al frenar se endereza con un rebote. */
let doblez = 0, empuje = 0, posAntes = null, rapidez = 0, luces = 1, apagadas = false, centro = true
function doblar(dt) {
  if (posAntes === null) posAntes = pos
  let v = (pos - posAntes) / dt; if (Math.abs(pos - posAntes) > 3) v = 0 // un salto no es velocidad
  posAntes = pos; rapidez += (v - rapidez) * Math.min(1, dt * 14)
  if (quieto.matches) { doblez = 0; rapidez = 0; return }
  const meta = Math.max(-1, Math.min(1, rapidez / 13)); empuje += ((meta - doblez) * 150 - empuje * 13) * dt; doblez += empuje * dt
  if (Math.abs(doblez) < .0015 && Math.abs(empuje) < .01 && !meta) doblez = empuje = 0
}
function dibujarLista(t, dt) {
  doblar(dt)
  luces += ((apagadas ? 0 : 1) - luces) * (apagadas ? 1 : Math.min(1, dt * 7))
  const e = entrada.e, suena = estado === 'suena' && !quieto.matches, k = doblez * .05, bs = suena ? S.bandas(16, t, VISTA) : null
  const base = Math.round(pos), mitad = filas.length >> 1
  filas.forEach((b, i) => {
    const q = base + i - mitad, d = q - pos, a = Math.abs(d), y = medio + d * fila, c = C[mod(q, N)]
    const cerca = Math.max(0, 1 - a * 2.2), op = Math.max(0, (cel ? .62 : .60) - a * (cel ? .15 : .10)) * (1 - cerca) + cerca
    const fuera = op < .02 || y < (cel ? H * .52 : -fila) || y > H + fila
    b.style.visibility = fuera ? 'hidden' : ''; if (fuera) return
    if (b.q !== q) { b.q = q; escribir(b, c.c) }
    b.style.transform = `translateY(${(y - vista.alto / 2).toFixed(2)}px)`; b.style.opacity = (op * (cerca > .5 && centro ? 1 : luces)).toFixed(3); b.style.fontWeight = Math.round(420 + 220 * cerca)
    const late = bs && cerca > .9, sube = e < 1
    if (!k && !late && !sube) { if (b.doblada) { for (const l of b.letras) l.style.transform = ''; b.doblada = false; b.style.clipPath = '' } return }
    b.doblada = true; b.style.clipPath = sube ? 'inset(0 -20% -4% -5%)' : ''
    b.letras.forEach((l, j) => {
      const x = j * .53, u = sube ? 1 - facil((e * 2.1 - .3 - Math.abs(i - mitad) * .10 - j * .035) / .8) : 0
      const h = late ? 1 + bs[j % 16] * .17 : 1
      l.style.transform = `translateY(${((k * x * x / 2 + u * 1.15) * letra).toFixed(2)}px) rotate(${(k * x).toFixed(4)}rad) scaleY(${h.toFixed(3)})`
    })
  })
}

/* ---- tierra ---- */
const pintar = crearTierra($('tierra'), 'img/tierra.webp')
let onda = 1, lejos = 0, fase = 0, suave = 0, prendido = 0, ver = 1
function dibujarTierra(dt, t) {
  if (!pintar) return
  const i = Math.floor(pos), f = pos - i, e = f * f * (3 - 2 * f), a = C[mod(i, N)], b = C[mod(i + 1, N)]
  const dl = mod(b.lon - a.lon + 180, 360) - 180, lon = a.lon + dl * e, lat = a.lat + (b.lat - a.lat) * e, c = ciudad()
  const n = estado === 'suena' ? (VISTA ? S.movimientoPropio(t) : S.nivel(t)) : 0
  suave += (n - suave) * Math.min(1, dt * 9); prendido += ((estado === 'suena' ? 1 : 0) - prendido) * Math.min(1, dt * 5)
  ver += ((Math.abs(pos - Math.round(pos)) < .12 && Math.abs(vel) < 1.5 ? 1 : 0) - ver) * Math.min(1, dt * 12)
  if (!quieto.matches) fase = (fase + dt * (.22 + suave * .5)) % 1; else fase = .5
  // entra desde lejos girando; con velocidad retrocede un poco y al llegar se acerca
  const v = facil(entrada.e / .78), z = Math.min(1, Math.abs(rapidez) / 16); lejos += (z - lejos) * Math.min(1, dt * (z > lejos ? 9 : 3.6))
  onda = Math.min(1, onda + dt / 1.5)
  const r = vista.r * (.07 + .93 * v) * (1 - (quieto.matches ? 0 : lejos * .15)), cx = W / 2 + (vista.cx - W / 2) * v, cy = H / 2 + (vista.cy - H / 2) * v
  pintar({ w: W, h: H, k: vista.k, cx, cy, r, onda, lat: lat * .98 * R, lon: lon * R - Math.asin(Math.min(.9, vista.ox / Math.cos(lat * .75 * R))) + (1 - v) * 3.4,
    ciudad: [Math.cos(c.lat * R) * Math.sin(c.lon * R), Math.sin(c.lat * R), Math.cos(c.lat * R) * Math.cos(c.lon * R)], nivel: quieto.matches ? .4 : suave, fase, ver: ver * Math.max(0, v * 4 - 3), suena: prendido })
  dibujarRegla(t, lon)
}

/* ---- entrada: 1,9 s, y se apura con el primer toque ---- */
const facil = (x) => x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.pow(1 - x, 4)
const entrada = { e: 0, espera: 0, apuro: false, avanzar(dt) {
  if (quieto.matches) { this.e = 1; return }
  if (pintar && !pintar.listo() && this.espera < 1.5) { this.espera += dt; return } // espera a que baje la imagen de la Tierra
  this.e = Math.min(1, this.e + dt / 1.9 * (this.apuro ? 5 : 1))
} }
for (const k of ['pointerdown', 'wheel', 'keydown']) addEventListener(k, () => { entrada.apuro = true }, { capture: true, passive: true })

/* ---- la regla: marca la longitud de la Tierra, y con la radio sonando sus rayas son el sonido ---- */
const regla = $('regla'), rg = regla.getContext('2d'); let rw = 0, rh = 0, alturas = []
function medirRegla() { rw = regla.clientWidth; rh = regla.clientHeight; const k = Math.min(devicePixelRatio || 1, 2); regla.width = rw * k; regla.height = rh * k; rg.setTransform(k, 0, 0, k, 0, 0) }
function dibujarRegla(t, lon) {
  const paso = 7, cada = 1.5, n = Math.ceil(rw / paso / 2) + 1, c0 = Math.round(lon / cada), bs = estado === 'suena' && !quieto.matches ? S.bandas(n + 1, t, VISTA) : null
  rg.clearRect(0, 0, rw, rh); rg.fillStyle = cel ? '#070708' : '#F3F1EC'
  for (let i = -n; i <= n; i++) {
    const g = c0 + i, x = rw / 2 + (g - lon / cada) * paso, a = Math.abs(i), borde = Math.max(0, 1 - (Math.abs(x - rw / 2) / (rw / 2)) ** 3)
    let h = mod(g, 10) === 0 ? .62 : .3
    if (bs) h = .14 + bs[a] * (1 - a / n * .55) * .95
    else if (estado === 'busca' && !quieto.matches) h = .16 + .7 * Math.max(0, 1 - Math.abs(Math.sin(t * 2.6) * n - i) / 5)
    const o = i + n; alturas[o] = alturas[o] === undefined ? h : alturas[o] + (h - alturas[o]) * .28
    rg.globalAlpha = borde * .75; rg.fillRect(x - .75, rh - alturas[o] * rh, 1.5, alturas[o] * rh)
  }
  rg.globalAlpha = 1; rg.fillRect(rw / 2 - 1.5, 0, 3, rh)
}

/* ---- cuadro a cuadro ---- */
let antes = 0
function cuadro(ms) {
  const dt = Math.min(.05, (ms - antes) / 1000 || .016); antes = ms
  if (!agarre) {
    if (ms > ruedaHasta && Math.abs(vel) < .01) meta = Math.round(meta)
    if (Math.abs(vel) > .01) { pos += vel * dt; vel *= Math.exp(-dt * 3.4); if (Math.abs(vel) < 1.1) { meta = Math.round(pos + vel * .25); vel = 0 } else meta = pos }
    else { const d = meta - pos; pos = quieto.matches || Math.abs(d) < .0004 ? meta : pos + d * (1 - Math.exp(-dt * 7.5)) }
  }
  const parado = !agarre && ms > ruedaHasta && !vel && Math.abs(meta - pos) < .06
  if (parado && actual !== mod(Math.round(meta), N)) { actual = mod(Math.round(meta), N); llegar() }
  entrada.avanzar(dt); dibujarLista(ms / 1000, dt); dibujarTierra(dt, ms / 1000); requestAnimationFrame(cuadro)
}
const mover = (n) => { vel = 0; meta = Math.round(meta) + n }
function ir(i) { vel = 0; const d = mod(i - Math.round(pos) + N / 2, N) - N / 2; meta = Math.round(pos) + d; if (Math.abs(d) > 9) pos = meta - Math.sign(d) * 9 }

/* ---- manos ---- */
zona.addEventListener('wheel', (e) => { e.preventDefault(); const px = (e.deltaMode ? e.deltaY * 34 : e.deltaY); vel = 0; meta += Math.max(-1.2, Math.min(1.2, px / (fila * 1.25))); ruedaHasta = performance.now() + 130 }, { passive: false })
zona.addEventListener('pointerdown', (e) => { if (e.button || agarre) return; zona.setPointerCapture(e.pointerId); agarre = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: e.timeStamp, v: 0, movio: false }; vel = 0 })
zona.addEventListener('pointermove', (e) => {
  const g = agarre; if (!g || g.id !== e.pointerId) return
  const dx = e.clientX - g.x, dy = e.clientY - g.y; if (!g.movio && Math.hypot(e.clientX - g.x0, e.clientY - g.y0) < 6) return
  if (!g.movio) { g.movio = true; g.eje = Math.abs(e.clientX - g.x0) > Math.abs(e.clientY - g.y0) * 1.1 ? 'x' : 'y'; zona.classList.add('agarra') }
  const i = Math.floor(pos), salto = Math.max(2.5, mod(C[mod(i, N)].lon - C[mod(i + 1, N)].lon, 360))
  const dp = g.eje === 'x' ? Math.max(-1, Math.min(1, dx / vista.r / R / salto)) : -dy / fila // de costado gira la Tierra; para arriba baja la lista
  pos += dp; meta = pos; const dt = Math.max(1, e.timeStamp - g.t) / 1000; g.v = g.v * .6 + dp / dt * .4; g.x = e.clientX; g.y = e.clientY; g.t = e.timeStamp
})
const soltar = (e) => {
  const g = agarre; if (!g || g.id !== e.pointerId) return; agarre = null; zona.classList.remove('agarra')
  if (g.movio) { vel = e.timeStamp - g.t > 90 || quieto.matches ? 0 : Math.max(-26, Math.min(26, g.v)); if (!vel) meta = Math.round(pos); return }
  if (e.type === 'pointerup') { const b = filas.find((f) => f.style.visibility !== 'hidden' && (() => { const r = f.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY < r.bottom })()); if (b) { meta = b.q; vel = 0 } else meta = Math.round(pos) } else meta = Math.round(pos)
}
zona.addEventListener('pointerup', soltar); zona.addEventListener('pointercancel', soltar)
addEventListener('keydown', (e) => {
  if ($('panel').open || e.target.matches('input') || e.metaKey || e.ctrlKey || e.altKey) return
  const m = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1, PageDown: 5, PageUp: -5 }[e.key]
  if (m) { e.preventDefault(); mover(m) } else if (e.key === ' ' && !e.target.matches('button')) { e.preventDefault(); alternar() }
})

/* ---- radio ---- */
let estado = 'quieta', quiere = false, radios = [], cual = 0, pedido = 0, elegida = {}
const hora = (z) => new Intl.DateTimeFormat('es-AR', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: z }).format(new Date())
/* El texto nuevo sube desde abajo de su renglón, letra por letra, y empuja al viejo hacia arriba. */
const CURVA = 'cubic-bezier(.22,1,.36,1)'
function cambiar(el, texto, porLetra) {
  if (el.dato === texto) return
  const habia = el.dato !== undefined; el.dato = texto
  const nuevo = document.createElement('span'), viejo = el.querySelector('.va:not(.sale)'); nuevo.className = 'va'
  if (quieto.matches || !habia) { nuevo.textContent = texto; el.replaceChildren(nuevo); return }
  for (const s of el.querySelectorAll('.sale')) s.remove()
  if (viejo) { viejo.classList.add('sale'); viejo.setAttribute('aria-hidden', 'true'); viejo.animate([{ transform: 'none' }, { transform: 'translateY(-110%)' }], { duration: 320, easing: 'cubic-bezier(.6,0,.8,.3)', fill: 'forwards' }).onfinish = () => viejo.remove() }
  el.append(nuevo)
  if (porLetra) { const l = [...texto].map((c) => { const i = document.createElement('i'); i.textContent = c; return i }); nuevo.append(...l); const a = l.map((x, j) => x.animate([{ transform: 'translateY(115%) rotate(9deg)' }, { transform: 'none' }], { duration: 620, delay: 130 + j * 22, easing: CURVA, fill: 'backwards' })); a.at(-1)?.finished.then(() => { if (nuevo.isConnected) nuevo.textContent = texto }).catch(() => {}) }
  else { nuevo.textContent = texto; nuevo.animate([{ transform: 'translateY(110%)' }, { transform: 'none' }], { duration: 520, delay: 190, easing: CURVA, fill: 'backwards' }) }
}
function mostrar(nombre, detalle) {
  cambiar($('nombre'), nombre, true); cambiar($('detalle'), detalle); const di = `${nombre}. ${detalle}`; if (estado !== 'busca' && $('aviso').textContent !== di) $('aviso').textContent = di
  $('play').classList.toggle('suena', estado === 'suena' || estado === 'busca'); $('play').setAttribute('aria-label', estado === 'suena' || estado === 'busca' ? 'Cortar' : 'Escuchar')
  $('otra').style.visibility = radios.length > 1 ? '' : 'hidden'
}
const ficha = () => { const c = C[actual], r = radios[cual]; return [VISTA && estado === 'suena' ? 'Prueba sin sonido' : hora(c.z), VISTA && estado === 'suena' ? '' : r?.g, VISTA && estado === 'suena' ? '' : c.p].filter(Boolean).join(', ') }
const refrescar = () => {
  const c = C[actual], r = radios[cual]
  if (estado === 'suena') return mostrar(r.n, ficha())
  if (estado === 'busca') return mostrar(r?.n || 'Buscando', r ? 'Enganchando la radio' : `Radios de ${c.c}`)
  if (estado === 'nada' && (radios.fallo || VISTA)) return mostrar(VISTA ? c.c : 'No pude buscar radios', VISTA ? 'La vista previa no busca radios acá' : 'Fijate la conexión y volvé a tocar')
  if (estado === 'nada') return mostrar('Acá no hay ninguna que suene', `${c.c}, ${hora(c.z)}`)
  mostrar(r?.n || c.c, r ? ficha() : [hora(c.z), c.p].join(', '))
}
async function llegar() {
  const c = C[actual], mio = ++pedido; guardar('ciudad', c.c)
  zona.setAttribute('aria-valuemax', N); zona.setAttribute('aria-valuenow', actual + 1); zona.setAttribute('aria-valuetext', `${c.c}, ${c.p}`)
  if (!VISTA) S.cortar()
  radios = fijasDe(c); cual = Math.min(elegida[c.c] || 0, Math.max(0, radios.length - 1)); estado = quiere ? 'busca' : 'quieta'; refrescar()
  await new Promise((r) => setTimeout(r, 260)); if (mio !== pedido) return // si sigue de largo, no se pregunta
  if (radios.length) { // las fijas ya se pueden tocar; las del directorio se suman atrás cuando llegan
    radiosDe(c).then((l) => { if (C[actual] === c && l.length > radios.length) { radios = l; if (estado !== 'busca') refrescar() } })
    if (quiere) sonar(); return
  }
  let l = await radiosDe(c); if (mio !== pedido) return
  if (VISTA && !l.length) l = [{ n: c.c, g: '' }]
  radios = l; cual = Math.min(elegida[c.c] || 0, Math.max(0, l.length - 1))
  if (quiere) sonar(); else { estado = 'quieta'; refrescar() }
}
async function sonar(intentos = 0) {
  const mio = ++pedido
  if (!radios.length || intentos >= Math.min(5, radios.length)) { estado = 'nada'; if (!VISTA) S.cortar(); return refrescar() }
  const r = radios[cual]; estado = 'busca'; refrescar()
  let ok
  if (VISTA) { await new Promise((s) => setTimeout(s, 700)); ok = mio === pedido ? true : null } else {
    try { ok = await S.escuchar(r.url, () => { if (mio === pedido && quiere) siguiente(1) }) } catch { if (mio === pedido) { quiere = false; estado = 'quieta'; refrescar() } return }
  }
  if (ok === null || mio !== pedido) return
  if (!ok) { cual = (cual + 1) % radios.length; return sonar(intentos + 1) }
  estado = 'suena'; if (!quieto.matches) onda = 0; elegida[C[actual].c] = cual; refrescar(); if (!VISTA) avisar(r)
  if (navigator.mediaSession) navigator.mediaSession.metadata = new MediaMetadata({ title: r.n, artist: `${C[actual].c}, ${C[actual].p}`, album: 'Radio del barrio' })
}
function siguiente(n) { if (!radios.length) return; cual = mod(cual + n, radios.length); quiere = true; sonar() }
function alternar() {
  if (estado === 'suena' || estado === 'busca') { quiere = false; pedido++; if (!VISTA) S.cortar(); estado = 'quieta'; refrescar(); if (!radios.length) radiosDe(C[actual]).then((l) => { if (!radios.length && estado === 'quieta') { radios = l; refrescar() } }); return }
  quiere = true; if (radios.length) sonar(); else actual = -1
}
$('play').onclick = alternar; $('otra').onclick = () => siguiente(1)
if (S.SIN_VOLUMEN) document.body.classList.add('sinvol')
const v0 = parseFloat(leer('volumen')); if (v0 >= 0 && v0 <= 1) $('volumen').value = v0
S.ponerVolumen(+$('volumen').value); $('volumen').oninput = (e) => { S.ponerVolumen(+e.target.value); guardar('volumen', e.target.value) }
if (navigator.mediaSession) for (const [k, f] of [['play', alternar], ['pause', alternar], ['stop', alternar], ['nexttrack', () => mover(1)], ['previoustrack', () => mover(-1)]]) try { navigator.mediaSession.setActionHandler(k, f) } catch {}
setInterval(() => { if (actual >= 0 && estado !== 'busca') refrescar() }, 15000)

/* ---- todas las ciudades ---- */
const llano = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
function llenar() {
  const q = llano($('buscar').value.trim()), l = C.map((c, i) => ({ c, i })).filter(({ c }) => llano(c.c + ' ' + c.p).includes(q)).sort((a, b) => a.c.c.localeCompare(b.c.c, 'es'))
  $('todas').replaceChildren(...l.map(({ c, i }) => { const li = document.createElement('li'), b = document.createElement('button'), s = document.createElement('span'), t = document.createElement('time'), n = document.createElement('em'); n.textContent = c.c; b.type = 'button'; s.textContent = c.p; t.textContent = hora(c.z); b.append(n, s, t); b.onclick = () => volar(b, i); li.append(b); return li }))
  if (!l.length) { const li = document.createElement('li'); li.textContent = 'Esa ciudad todavía no está en la lista.'; $('todas').append(li) }
}
/* El panel se abre en círculo desde su botón; al elegir, el nombre vuela hasta la lista y el círculo se cierra sobre la Tierra. */
const panel = $('panel'); let cerrando = null
const circulo = (x, y, r) => `circle(${r}px at ${x}px ${y}px)`
function abrirPanel() {
  $('buscar').value = ''; llenar(); panel.showModal(); if (!matchMedia('(hover:hover)').matches) $('cerrar').focus()
  if (quieto.matches) return
  const b = $('abrir').getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2, r = Math.hypot(Math.max(x, W - x), Math.max(y, H - y))
  panel.animate([{ clipPath: circulo(x, y, 0) }, { clipPath: circulo(x, y, r) }], { duration: 720, easing: 'cubic-bezier(.7,0,.2,1)' })
  let k = 0; for (const li of $('todas').children) { const c = li.getBoundingClientRect(); if (c.top > H) continue; li.firstChild.animate([{ transform: 'translateY(105%)' }, { transform: 'none' }], { duration: 640, delay: 230 + Math.min(420, (k++) * 16), easing: CURVA, fill: 'backwards' }) }
}
function cerrarPanel(x, y) {
  if (cerrando) return; if (quieto.matches) { panel.close(); return }
  if (x === undefined) { const b = $('abrir').getBoundingClientRect(); x = b.left + b.width / 2; y = b.top + b.height / 2 }
  const r = Math.hypot(Math.max(x, W - x), Math.max(y, H - y))
  cerrando = panel.animate([{ clipPath: circulo(x, y, r) }, { clipPath: circulo(x, y, 0) }], { duration: 560, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'forwards' })
  cerrando.onfinish = () => { panel.close(); cerrando.cancel(); cerrando = null }
}
function volar(b, i) {
  if (cerrando) return
  quiere = true; const mismo = i === actual, arranca = () => { if (mismo) { if (estado !== 'suena') alternar() } else ir(i) }
  if (quieto.matches) { panel.close(); arranca(); return }
  const n = b.querySelector('em'), de = n.getBoundingClientRect(), tam = parseFloat(getComputedStyle(n).fontSize), copia = document.createElement('div')
  copia.className = 'copia'; copia.textContent = n.textContent; copia.style.fontSize = letra + 'px'; panel.append(copia); n.style.visibility = 'hidden'
  const lado = parseFloat(getComputedStyle(filas[0]).left), e = tam / letra, alto = copia.offsetHeight
  apagadas = true; centro = false; arranca()
  // la copia va fuera del recorte del panel: se muestra sobre la página
  document.body.append(copia); try { copia.popover = 'manual'; copia.showPopover() } catch {}
  const a = copia.animate([{ transform: `translate(${de.left}px,${de.top + de.height / 2 - alto / 2 * e}px) scale(${e})`, color: '#070708' }, { color: '#F3F1EC', offset: .55 }, { transform: `translate(${lado}px,${medio - alto / 2}px) scale(1)`, color: '#F3F1EC' }], { duration: 760, easing: 'cubic-bezier(.65,0,.2,1)', fill: 'both' })
  cerrarPanel(vista.cx + vista.r * vista.ox, vista.cy)
  const fin = () => { apagadas = false; centro = true; requestAnimationFrame(() => requestAnimationFrame(() => copia.remove())) }; a.onfinish = fin; a.oncancel = fin
}
$('abrir').onclick = abrirPanel; $('cerrar').onclick = () => cerrarPanel(); $('buscar').oninput = llenar
panel.addEventListener('cancel', (e) => { e.preventDefault(); cerrarPanel() })

medir(); addEventListener('resize', medir); document.fonts.ready.then(medir); requestAnimationFrame(cuadro)
