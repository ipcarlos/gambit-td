# Gambit TD

Defiende un castillo con piezas de ajedrez sobre un tablero de ocho por ocho. Cada mundo tiene una campaña de 30 oleadas y un modo infinito que se abre al ganar.

## Jugar

Abre [Gambit TD](https://carlosizquierdo.es/gambit-td/) o su [espejo en GitHub Pages](https://ipcarlos.github.io/gambit-td/). Puedes descargar el [HTML completo](https://github.com/ipcarlos/gambit-td/raw/refs/heads/gh-pages/index.html) y abrirlo sin conexión en un navegador con WebGL 2.

1. Elige un mundo. Empiezas con 20 vidas, 220 de oro y el tablero vacío. El portal rojo indica la entrada y las flechas llevan hasta el castillo.
2. Elige una carta y una casilla libre. El color muestra el alcance. Los círculos señalan las casillas del camino en las que esa pieza puede acertar. Arrastra la carta o pulsa para colocar. En móvil, el primer toque muestra el alcance y el segundo confirma.
3. Pulsa una pieza para mejorarla hasta el nivel 3, elegir objetivos o venderla por el 75 % de lo invertido. Entre oleadas puedes moverla gratis y deshacer los últimos cambios de esa preparación.
4. Consulta **Oleada** para ver el ejército que llega. Al iniciar, las piezas disparan automáticamente y puedes seguir comprando y mejorando. **Congelar** detiene durante tres segundos tanto el avance como la entrada de enemigos. Solo puedes usarlo una vez por oleada.
5. Cada cinco oleadas aparece al menos un jefe. En la última, prepara la defensa para un rey y una dama. Cada uno resta 10 vidas si escapa.

**Un primer experimento** es colocar una torre en C6 y un alfil en D6 en el Bosque de los reyes. Juntos disparan más rápido. Mueve la torre de C6 a C4 y compara el alcance. Puedes deshacer los cambios con Z hasta iniciar la oleada.

## Lee tu defensa

Pulsa la diana o la tecla **C** durante la preparación. Cada cifra cuenta las piezas que pueden disparar a esa casilla. Las casillas sin cobertura se marcan en rojo. Mientras buscas una posición para una pieza, las cifras se actualizan antes de que confirmes el movimiento.

Al tocar una pieza, la ficha de acciones se abre junto a ella. La punta de la ficha y las esquinas doradas indican qué casilla has elegido. Si dos piezas se solapan, apunta al centro de la que quieres mejorar. La ficha muestra el daño y la cadencia con tus bonificaciones.

Abre **Oleada** y despliega **Daño por pieza** para revisar el último asalto. La clasificación distingue bajas e impactos y cuenta solo los puntos de vida que quitó cada golpe. Entre oleadas puedes pulsar una fila para localizar esa pieza.

## Reto diario

Abre **Mundos** y elige **Reto diario**. Cada día a las 00:00 UTC cambia el problema para todos los jugadores. Tienes una vida, un presupuesto fijo y una sola oleada. Puedes deshacer y recuperar todo el oro de una pieza al venderla. Cuando inicias la prueba se bloquean las compras y no hay hechizo de hielo.

Prueba la estrategia tantas veces como quieras. Al volver a intentarlo podrás ajustar la misma formación. El objetivo es que nadie escape y que sobre el mayor oro posible. La marca y el último despliegue del día se guardan aparte de las campañas y los infinitos.

## Reliquias e infinito

Elige una de tres reliquias al superar las oleadas 3, 7, 11, 15, 19, 23 y 27. Tienes dos cambios de oferta por partida. Los iconos bajo la fila de controles abren el inventario. Algunas reliquias, como Tesoro real, se cobran al elegirlas. Otras, como Tributo, surten efecto en cada baja.

Una victoria vale una corona. Con 10 vidas o más recibes dos. Para obtener las tres evita que escape ningún rival, incluso si un escudo absorbe el daño.

**Seguir en infinito** conserva todas las piezas y reliquias, repone las 20 vidas y añade 85 de oro. Desde la oleada 31 se alternan formaciones cada vez más fuertes. El récord cuenta oleadas completas. Si caes, puedes repetir el infinito desde el inicio con la formación ganadora más reciente. Al volver a ganar una campaña puedes retomar tu infinito anterior o comenzar otro con la nueva defensa.

Las campañas antiguas en curso conservan sus 15 oleadas. Si quieres jugar las 30, elige **Reiniciar campaña** en Mundos. La nueva partida reemplaza el progreso de esa campaña y mantiene las victorias, los récords y las partidas infinitas.

## Piezas

En **? → Piezas** puedes tocar las tres versiones de cada miniatura y comparar su daño y el coste de pasar al siguiente nivel sin gastar oro. La guía incluye el efecto de tus reliquias. En el tablero, la ficha también tiene en cuenta las sinergias de la pieza seleccionada.

Las piezas empiezan en marfil. En el segundo nivel ganan una armadura de color y en el tercero, adornos dorados. La torre se corona con un zafiro, el alfil lleva una mitra de jade, el caballo luce un penacho y la dama remata su corona con un rubí. La casilla y el patrón de ataque se mantienen.

![Torre, alfil, caballo y dama. De arriba abajo, niveles 1, 2 y 3.](docs/niveles.webp)

| Carta | Oro | Alcance | Efecto |
| --- | ---: | --- | --- |
| Torre | 80 | Fila y columna | Atraviesa hasta tres enemigos en la misma dirección. El segundo y el tercero reciben el 58 % del daño. |
| Alfil | 100 | Las cuatro diagonales | Ralentiza un 35 % durante 1,6 s. |
| Caballo | 120 | Dos casillas y una perpendicular | Asesta un golpe fuerte y aturde. |
| Dama | 200 | Fila, columna y diagonales | Puede disparar en tres direcciones distintas a la vez. |

Cada casilla se evalúa con las reglas geométricas de la pieza. Enemigos y aliados dejan pasar los proyectiles. El caballo solo cubre los destinos de la L. Los espectros resisten las ralentizaciones y los aturdimientos de las piezas. Los bastiones, los reyes y las damas enemigas llevan armadura. Los alfiles guardianes reducen un 24 % el daño de los compañeros cercanos. Usa la prioridad **Apoyo** para atacarlos antes. La dama carmesí acelera al perder un tercio y dos tercios de su salud.

## Sinergias

Dos piezas diferentes que se tocan por un lado o una esquina activan un vínculo dorado. Una misma pieza admite varias combinaciones distintas. Repetir la misma pareja junto a ella no multiplica ese efecto. El libro **Sinergias** muestra las combinaciones activas.

| Piezas | Combinación | Resultado para ambas |
| --- | --- | --- |
| Torre y alfil | Fuego cruzado | 25 % más de frecuencia de disparo. |
| Torre y caballo | Rompemuros | Ignoran la armadura y hacen un 45 % más de daño a jefes y blindados. |
| Torre y dama | Guardia real | 25 % más de daño. |
| Alfil y caballo | Clavada | Ralentización del 55 % durante 2 s. |
| Alfil y dama | Jaque | Marcan al enemigo para que reciba un 30 % más de daño de todo el tablero durante 2 s. |
| Caballo y dama | Ataque doble | Cada tercer ataque de cada pieza inflige daño doble. |

## Controles y progreso

| Tecla | Acción |
| --- | --- |
| 1 a 4 | Torre, alfil, caballo y dama |
| Flechas e Intro | Seleccionar una casilla y actuar |
| Mayús al colocar | Seguir colocando la misma pieza si queda oro |
| Espacio | Iniciar la oleada o congelar |
| V | Alternar entre 1×, 2× y 3× |
| P | Pausar o continuar |
| S | Abrir sinergias |
| M | Abrir Mundos o volver al menú del reto |
| C | Mostrar u ocultar la cobertura |
| Z | Deshacer durante la preparación |
| Esc | Cancelar la acción, cerrar el menú o pausar |

En Pausa puedes ajustar música, efectos y ambiente por separado. El altavoz silencia la mezcla completa y conserva los niveles. El control de efectos regula también el aviso de mejora de pieza y la recompensa al elegir una reliquia.

La defensa se guarda localmente al prepararla. Recargar durante un combate vuelve al inicio de esa oleada. Si el navegador bloquea el almacenamiento local, puedes seguir jugando y la partida solo dura hasta cerrar la pestaña. El archivo local, GitHub Pages y el sitio principal guardan progresos por separado.

### Llevar la partida a otro dispositivo

1. Abre **Pausa → Copias → Descargar**. El archivo JSON guarda las campañas, las victorias, los infinitos, las coronas y los récords de los tres mundos. Durante el combate recoge la posición al inicio de la oleada.
2. En el otro navegador, abre el juego entre oleadas y pulsa **Pausa → Copias → Abrir archivo**. Elige el JSON, revisa qué partidas quieres sustituir y desmarca los mundos que quieras dejar intactos.
3. Pulsa **Cargar**. Se conservan las mejores marcas y las partidas de modos que falten en la copia. Puedes recuperar la última defensa anterior a la importación con **Ver copia anterior**.

El traslado es manual. El juego lee el archivo en tu dispositivo. Los ajustes de sonido y el reto diario se guardan aparte.

## Desarrollo

Se necesita Node.js reciente con npm para recompilar. Desde esta carpeta, ejecuta `npm ci` y después `npm run dev` para servir el juego en el puerto 5187. Al modificar el código o los recursos se reconstruye el HTML. Recarga el navegador para ver los cambios.

- `npm run build` genera `dist/index.html` y las licencias.
- `npm run balance` compara estrategias automáticas. Para repetir cada estrategia en más partidas, usa por ejemplo `RUNS=64 npm run balance`.
- `npm test` comprueba el motor con una simulación a 60 pasos por segundo. Incluye una partida ganadora reproducible y otra que acaba en derrota.
- `node tests/browser.mjs` prueba el archivo compilado en Chromium con Playwright. Admite `--mobile` para la interacción táctil, `--webkit` para WebKit y `--final` para arrancar justo antes del último asalto. Requiere los navegadores correspondientes de Playwright.
- `node tests/daily-browser.mjs` prueba el reto de una fecha fija y comprueba el regreso a la campaña. `node tests/popover-browser.mjs` comprueba la colocación de la ficha en las 43 casillas libres del bosque con ocho tamaños de pantalla.
- `node tests/selection-browser.mjs` comprueba los clics sobre piezas que se solapan en los tres mapas. `node tests/backups-browser.mjs` descarga una partida y prueba su recuperación en un segundo navegador aislado. Ambos admiten `--webkit`.
- `node tests/levels-browser.mjs` prueba las doce miniaturas, los costes, las mejoras, el movimiento y la recarga. `node tests/rewards-browser.mjs` verifica los sonidos de recompensa en un contexto de audio desconectado. Todas las pruebas de navegador se ejecutan sin salida de sonido.
- [src/game.js](src/game.js) concentra el equilibrio, las rutas, los enemigos, los ataques y la economía.
- [src/models.js](src/models.js), [src/board.js](src/board.js) y [src/scene.js](src/scene.js) contienen los modelos y las animaciones. En WebGL por software se conserva una capa prerenderizada del tablero.
- [src/main.js](src/main.js), [src/ui.js](src/ui.js) y [src/ui.css](src/ui.css) gestionan los controles y la interfaz.
- [Diseño e investigación](DISENO.md) explica las decisiones y las fuentes. [Arte](ARTE.md) recoge los recursos generados y sus créditos.


## Jugar online

Abre **Online** y elige nombre, pieza, mundo y dificultad. Crea una sala y comparte el enlace o el código de seis caracteres. También puedes buscar pareja con tus mismos ajustes. La opción de espectador tiene su propio enlace de solo lectura.

- **Alianza de Reyes**. Cada jugador empieza con 140 de oro. Las dos defensas comparten vidas, botín, sinergias, hielo y reliquias. Las bases azules y naranjas identifican al dueño. Puedes señalar una casilla, pasar 20 de oro o tocar una pieza ajena y después una tuya para proponer un enroque. El otro jugador debe aceptarlo. El azul activa Furia y el naranja activa Escudo una vez por oleada. Se aplica el menor de los dos votos de velocidad.
- **Duelo de Reyes**. Cada jugador empieza con 220 de oro. Tienes un minuto para la primera preparación y medio minuto para las siguientes. Si ambos pulsáis Listo, la oleada empieza antes. En cada preparación puedes enviar un grupo de refuerzos. Aparecerá a mitad del ataque y aumentará tu ingreso por ronda hasta un máximo de 40. Puedes observar la defensa rival. La velocidad es fija a 2×.
- **Copa de Reyes**. Comparte el código con tres amigos. Al llenarse el cuadro empiezan dos semifinales. Al terminar pulsa Volver a la copa para seguir la otra partida o disputar la final. Un empate se decide por daño y después por orden de entrada.

Si el juego pierde la conexión, abre el mismo enlace desde el mismo perfil del navegador. La partida espera tras nueve segundos y termina a los 90 segundos de desconexión. El menú de sala deja el combate en marcha. Al ganar juntos la oleada 30 podéis elegir infinito. En duelo comienza la muerte súbita. Ambos jugadores pueden pedir revancha al terminar una partida normal.

El perfil online pertenece al navegador y al dominio en el que juegas. Cambiar de navegador, borrar los datos del sitio o pasar de GitHub Pages al dominio principal crea otra identidad. La campaña individual y sus copias siguen siendo independientes.
