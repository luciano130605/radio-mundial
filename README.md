# Radio del barrio

Bajás por una lista de ciudades, gira la Tierra y escuchás sus radios en vivo. Web estática, sin compilar.

- `ciudades.js`: las ciudades, de este a oeste.
- `directorio.js`: busca emisoras cercanas en Radio Browser (directorio abierto, sin clave).
- `respaldo.js`: emisoras fijas de cada ciudad, escuchadas una por una. Van primero.
- `sonido.js`: engancha el vivo y salta la emisora si no abre.
- `prueba.html`: escucha las emisoras y dice cuáles suenan (no se publica; `?fijas` prueba solo las fijas).
- `tierra.js`: el globo en WebGL2, con la imagen Blue Marble de la NASA.

Cada push a `main` publica en Vercel.
