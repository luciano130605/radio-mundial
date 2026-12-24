import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

/** Escribe sw.js con la lista exacta de archivos del build, para que la app abra sin internet. */
function serviceWorker(): Plugin {
  return {
    name: 'service-worker',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, paquete) {
      const archivos = ['/', ...Object.keys(paquete).filter((a) => a !== 'index.html').map((a) => `/${a}`), ...readdirSync('public').map((a) => `/${a}`)]
      const plantilla = readFileSync('src/pwa/sw.js', 'utf8')
      const version = createHash('sha256').update(plantilla)
      for (const a of Object.values(paquete)) version.update(a.type === 'chunk' ? a.code : a.source)
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: plantilla.replace('__ARCHIVOS__', JSON.stringify(archivos)).replace('__VERSION__', version.digest('hex').slice(0, 10)),
      })
    },
  }
}

export default defineConfig({ plugins: [react(), serviceWorker()] })
