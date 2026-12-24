import { radio } from '../radio/radio'

/** Registra el service worker. Si llega una versión nueva, recarga recién con la app oculta y sin nada sonando. */
export function registrarPwa() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  const yaHabia = Boolean(navigator.serviceWorker.controller)
  let hayNueva = false
  const recargarSiSePuede = () => {
    if (hayNueva && document.hidden && radio.foto().estado !== 'suena' && radio.foto().estado !== 'busca') location.reload()
  }
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    hayNueva = yaHabia
    recargarSiSePuede()
  })
  navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).then((registro) => {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) recargarSiSePuede()
      else registro.update().catch(() => {})
    })
  }, () => {})
}
