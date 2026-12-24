export const RAD = Math.PI / 180
export const resto = (a: number, n: number) => ((a % n) + n) % n
export const entre = (a: number, min: number, max: number) => Math.max(min, Math.min(max, a))
/** Lleva una diferencia de longitudes al camino más corto, entre -180 y 180. */
export const vuelta = (grados: number) => resto(grados + 180, 360) - 180
/** Arranca rápido y frena suave. */
export const facil = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.pow(1 - x, 4))
export const quieto = matchMedia('(prefers-reduced-motion:reduce)')
export const CELU = '(max-width:760px),(max-aspect-ratio:1/1)'
