# Radio mundial

Un globo terráqueo con 58 ciudades y las radios que suenan en cada una, en vivo. Pasás la lista de ciudades, la Tierra gira hasta ahí y tocás Escuchar.

**[Abrir la web](https://radio-del-barrio.vercel.app)**

![La lista de ciudades sobre el globo, con el reproductor abajo](docs/captura.webp)

## Qué hace

- 58 ciudades con radios de verdad. Si una emisora no contesta, prueba la siguiente sola.
- Al cambiar de ciudad, la radio sigue sonando con la primera de ahí.
- El dial y las ondas del mapa se mueven con el sonido, cuando la emisora deja leerlo.
- En la compu, con Shift, aparecen las ciudades sobre el globo: un clic en una y suena su radio. También se arrastra y se agranda con la rueda. Shift y doble clic lo vuelve a su tamaño.
- Se instala en el celular o la compu y abre sin internet.
- Anda con teclado, avisa a los lectores de pantalla y respeta la opción de reducir el movimiento.

## Cómo correrla

Hace falta Node 22 o más nuevo.

```bash
npm install
npm run dev      # desarrollo
npm run build    # revisa los tipos y compila en dist/
npm run preview  # sirve lo compilado, con el service worker
```

Para escuchar todas las emisoras y ver cuáles suenan: `npm run dev` y abrir `/pruebas/emisoras.html`.

## Con qué está hecha

React 19, TypeScript y Vite. El globo es WebGL2 escrito a mano y el sonido pasa por Web Audio. No usa librerías de 3D ni de animación, y no tiene servidor propio.

| Carpeta | Qué hay |
| --- | --- |
| `src/componentes` | La interfaz: reproductor, panel de ciudades, textos animados |
| `src/escena` | Todo lo que se mueve cuadro a cuadro: globo, lista, dial y gestos |
| `src/radio` | El estado de la radio, el audio y la búsqueda de emisoras |
| `src/datos` | Las ciudades y sus emisoras fijas |
| `src/pwa` | El service worker y su registro |

## Decisiones

**La animación no pasa por el estado de React.** React dibuja la interfaz y la escena mueve el globo, la lista y el dial en un solo `requestAnimationFrame`. Así un cuadro nunca dispara un render.

**La radio vive en un store chico, fuera de los componentes.** Los componentes lo leen con `useSyncExternalStore` y la escena lo consulta directo. Cada pedido lleva un número: si pasás rápido por varias ciudades, las respuestas viejas se descartan.

**Un shader en lugar de una librería 3D.** Hace falta una esfera, una textura, luz y unas ondas. Entra en un archivo y no suma peso.

**Emisoras fijas más un directorio.** Cada ciudad tiene emisoras probadas a mano, para que siempre haya algo que escuchar. Las demás llegan de [Radio Browser](https://www.radio-browser.info), consultado desde el navegador de quien escucha.

**Sin internet, pero sin versiones viejas.** El service worker guarda la app y nunca las radios. La página se pide primero a la red. Si hay una versión nueva con la app abierta, se aplica cuando está oculta y sin nada sonando.

## Créditos

Las emisoras salen de Radio Browser, un directorio libre. La imagen de la Tierra es de la NASA. La tipografía es Hanken Grotesk.
