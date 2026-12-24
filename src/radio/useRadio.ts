import { useSyncExternalStore } from 'react'
import { radio } from './radio'

export const useRadio = () => useSyncExternalStore(radio.suscribir, radio.foto)
