<p align="center">
  <a href="https://carlosizquierdo.es/gambit-td/"><img src="docs/gambit-td.svg" width="370" alt="Gambit TD"></a>
</p>

<p align="center">
  <b>Las negras marchan hacia tu castillo. Las blancas disparan como se mueven.</b>
</p>

<p align="center">
  <a href="https://carlosizquierdo.es/gambit-td/"><b>Jugar en el navegador</b></a>
  &nbsp; · &nbsp; <a href="https://ipcarlos.github.io/gambit-td/">GitHub Pages</a>
  &nbsp; · &nbsp; <a href="https://github.com/ipcarlos/gambit-td/raw/refs/heads/gh-pages/index.html">Descargar para jugar sin conexión</a>
</p>

[![Oleada 14 de Gambit TD. La dama estrena su corona de rubí y el ejército enemigo queda congelado.](docs/combate.webp)](https://carlosizquierdo.es/gambit-td/)

Una torre domina una recta. Un alfil cubre las diagonales. **Júntalos y ambos dispararán más rápido.** Lleva cada pieza al nivel 3, combina seis parejas y elige entre doce reliquias en tres mundos. Sobrevive a las **30 oleadas** para abrir el modo infinito.

¿Tienes un minuto? En **Mundos → Reto diario** tienes una vida y una oleada para resolver el problema del día. Para seguir tu campaña en otro dispositivo, abre **Pausa → Copias**.

**Ratón, teclado o pantalla táctil.** Pulsa `1`–`4` para elegir pieza, `Espacio` para iniciar la oleada o congelar enemigos, `C` para ver la cobertura y `P` para pausar.

[Guía de juego](GUIA.md) · [Diseño y equilibrio](DISENO.md) · [Arte y sonido](ARTE.md)

<details>
<summary><b>Desarrollo local</b></summary>

Usa Node.js y npm desde la raíz del proyecto.

```sh
npm ci
npm run dev
```

Abre [127.0.0.1:5187](http://127.0.0.1:5187/). `npm test` comprueba la simulación y `npm run build` genera el juego autónomo en `dist/index.html`.

</details>
