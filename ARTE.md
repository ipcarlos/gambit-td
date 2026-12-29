# Arte, sonido y tipografía

Gambit TD construye el tablero, las figuras, el terreno y la cascada con Three.js. Los objetos que aparecen en las cartas se renderizan con los mismos modelos que entran al tablero. El logotipo y los símbolos del juego se definen en [iconography.js](src/iconography.js). La animación de la portada muestra una partida en el navegador.

- Los títulos usan Lilita One. El texto usa Signika Negative. Se sirven localmente desde los paquetes de Fontsource, con sus respectivas licencias SIL Open Font License.
- Las cifras de Gambit TD Contador se dibujan en [contador.py](type/contador.py). El archivo WOFF2 ya está incluido. Para regenerarlo se necesita Python con `fonttools[woff]`.
- La ambientación del bosque se generó con Sound y se editó para que el final del bucle enlace con el principio. Los efectos interactivos usan Web Audio.
- La compilación incluye los avisos de Three.js y de las tipografías en el HTML y en `LICENCIAS.txt`.

