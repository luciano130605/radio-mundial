const relojes = new Map<string, Intl.DateTimeFormat>()
export function horaEn(zona: string) {
  let r = relojes.get(zona)
  if (!r) relojes.set(zona, (r = new Intl.DateTimeFormat('es-AR', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: zona })))
  return r.format(new Date())
}
