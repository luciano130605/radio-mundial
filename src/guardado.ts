// localStorage puede estar bloqueado (modo privado, permisos): en ese caso no se guarda y listo.
export const leer = (clave: string) => { try { return localStorage.getItem(clave) } catch { return null } }
export const guardar = (clave: string, valor: string) => { try { localStorage.setItem(clave, valor) } catch {} }
