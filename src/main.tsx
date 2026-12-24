import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import './estilos.css'
import { registrarPwa } from './pwa/registrar'

createRoot(document.getElementById('app')!).render(<StrictMode><App /></StrictMode>)
registrarPwa()
