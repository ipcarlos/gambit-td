# Arte, sonido y tipografía

Gambit TD construye el tablero, las figuras, el terreno y la cascada con Three.js. Los objetos que aparecen en las cartas se renderizan con los mismos modelos que entran al tablero. El logotipo y los símbolos del juego se definen en [iconography.js](src/iconography.js). La animación de la portada muestra cómo se mejora la dama durante la oleada 14 de una partida en el navegador. [El generador del atlas](tests/preview-worlds.mjs) crea las vistas de cada mundo con Playwright, WebKit y cwebp a partir de una compilación del juego.

- Las cuatro piezas tienen tres modelos cada una. [miniatures.js](src/miniatures.js) añade los esmaltes, las armaduras, las gemas y los remates de los niveles 2 y 3. Todas las mejoras mantienen la escala de la pieza inicial. Los retratos de la guía se renderizan con esas mismas figuras.
- Los títulos usan Lilita One. El texto usa Signika Negative. Se sirven localmente desde los paquetes de Fontsource, con sus respectivas licencias SIL Open Font License.
- Las cifras de Gambit TD Contador se dibujan en [contador.py](type/contador.py). El archivo WOFF2 ya está incluido. Para regenerarlo se necesita Python con `fonttools[woff]`.
- Sound generó la música original de preparación, combate, infinito y victoria, los ambientes del bosque, el recodo helado y la forja, y las tomas de madera, monedas y hielo. También generó los dos efectos de recompensa incluidos en `premios.mp3`. El salto de la pieza al mejorar y la llegada de la reliquia al inventario tienen sonidos propios. Los bucles y efectos se editaron para el juego. Web Audio mezcla los sonidos, sitúa los impactos sobre el tablero y limita los picos de volumen.
- La compilación incluye los avisos de Three.js y de las tipografías en el HTML y en `LICENCIAS.txt`.

