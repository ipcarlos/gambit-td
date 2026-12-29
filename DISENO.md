# Diseño e investigación de Gambit TD

## Qué decisiones debe tomar quien juega

El reto central es cubrir un camino con patrones de ajedrez. En D4 una dama puede disparar en ocho direcciones, pero el número de casillas de camino que atraviesa y las piezas vecinas deciden si compensa pagar por ella. Una torre alineada con una recta dispara muchas veces al mismo grupo. El caballo cubre puntos discontinuos y castiga a los enemigos resistentes que sobreviven hasta el siguiente giro.

El objetivo del diseño es dar información antes de gastar. Al apuntar a una casilla se ve el área de ataque, cuántas casillas de la ruta cubre y qué combinaciones se activarían. Consultar el libro detiene el combate. Así se puede estudiar la próxima decisión sin perder vidas mientras se lee.

## Estudios de juegos modernos

| Juego y fuente | Mecánica observada | Aplicación en Gambit TD |
| --- | --- | --- |
| [Element TD 2, descripción de Element Studios](https://store.steampowered.com/app/1018830/Element_TD_2/) | Sus seis elementos se combinan en 59 torres. Anticipar la composición de una oleada condiciona las mejoras. | Con cuatro piezas hay seis parejas diferentes. Cada una tiene un efecto verificable y se activa al acercar piezas sin consumirlas. El contador de oleada muestra el siguiente asalto. |
| [Bloons TD 6, descripción de Ninja Kiwi](https://store.steampowered.com/app/960090/Bloons_TD_6/) | Especialización mediante rutas de mejora, habilidades activas y eventos de jefes. | Los niveles aumentan el daño. Los vínculos permiten cambiar de especialidad al mover una pieza. El hielo introduce una decisión durante cada combate y los reyes oscuros exigen concentrar el daño. |
| [Emberward, descripción de Refic Games](https://store.steampowered.com/app/2459550/Emberward/) | La forma del camino compite por espacio con las torres. Las runas y reliquias cambian las opciones de la partida. | Tres rutas fijas permiten comparar coberturas en el mismo tablero. La elección periódica de reliquias modifica la economía, el control o el daño de la formación. |
| [Rogue Tower, descripción de Die of Death Games](https://store.steampowered.com/app/1843760/Rogue_Tower/) | La posición, la altura y la expansión del camino alteran el valor de cada torre. Las cartas se combinan con el gasto de dinero. | La ventaja espacial depende de la alineación con el camino. Recolocar entre oleadas permite revisar la estrategia cuando llegan jinetes o blindados. |
| [Kingdom Rush 5 Alliance, Ironhide](https://www.ironhidegames.com/Games/kingdom-rush-alliance) | Control simultáneo de dos héroes y composición de fuerzas con funciones diferentes. | Las dos piezas de una pareja conservan su propio ataque y se refuerzan. Una combinación marca objetivos para todas las defensas, otra perfora armaduras. |
| [Thronefall, descripción de GrizzlyGames](https://store.steampowered.com/app/2239150/Thronefall) | Alterna construcción y combate, y exige equilibrar economía y protección. | La preparación no tiene límite de tiempo. Durante el combate se puede reinvertir el oro de las bajas. El guardado vuelve a la última preparación. |

## Cómo cambia una partida larga

[Freeplay de Bloons TD 6](https://teemo.dev/game-design/bloons-td-6/wiki/modes/freeplay/) prolonga una victoria y aumenta la dificultad. En Gambit TD cada mundo guarda la formación ganadora para que probar el infinito sea una decisión reversible. Las oleadas alternan composiciones de coste parecido, con más vida y velocidad para cada tipo de enemigo. La progresión polinómica de vida acaba superando incluso al tablero lleno. [Las pruebas del infinito](tests/endless.test.js) verifican crecimiento, supervivencia, derrotas y recuperación.

La necesidad de adaptar la formación que plantea [Isle of Arrows](https://store.steampowered.com/app/1946970/Isle_of_Arrows/) se traduce aquí en enemigos con respuestas distintas. Un grupo de espectros exige daño directo. Los alfiles guardianes dan valor a los disparos dirigidos. Reservar hielo para el aviso de carrera de una dama es una alternativa a gastarlo con el primer grupo.

## Un problema de ajedrez que dura una oleada

El formato de reto diario de [Isle of Arrows](https://store.steampowered.com/app/1946970/Isle_of_Arrows/) se combina aquí con una restricción de los problemas de ajedrez. La posición tiene solución y hay que encontrarla antes de iniciar la acción. La sesión es independiente de las campañas y todas las personas reciben el mismo escenario cada día UTC.

[El calibrador](tests/build-daily.mjs) compara 42 formaciones por posición y ajusta la salud de la oleada. Las 366 variantes se verifican con una secuencia legal de compras en [las pruebas diarias](tests/daily.test.js). Ninguna solución se carga en el tablero del jugador. Si cambian las reglas, se puede recalibrar con `node tests/build-daily.mjs --write`.

## Dirección de arte

El informe de [Canva sobre tendencias de 2027](https://www.canva.com/newsroom/news/canva-2027-design-trends/) invita a dar protagonismo al objeto, al proceso y a la identidad del autor. [Creative Boom](https://www.creativeboom.com/inspiration/top-50-fonts-in-2027/) recoge diferentes voces tipográficas y [Game Developer](https://www.gamedeveloper.com/design/down-to-the-letter-the-importance-of-typography-in-video-games) trata la legibilidad en pantalla. Son referencias de diseño. La elección final se comprobó a tamaño de juego.

El logotipo y las cifras tienen dibujo propio. La corona del título reaparece en las monedas y en el estandarte. Cada retrato de pieza se obtiene con una cámara de estudio en Three.js. La reliquia que flota sobre una carta de recompensa es la misma que viaja al inventario. El atlas muestra capturas de la partida en dos proporciones.

## Pruebas y equilibrio

Cada campaña arranca con 220 de oro y el tablero despejado. El jugador puede dividir la inversión entre dos piezas, reforzar una sola o reservar parte para la siguiente compra. Las primeras oleadas mezclan peones y jinetes. Más adelante se suma la armadura y luego llegan los escudos, los espectros y los jefes.

En [la simulación](tests/arena.mjs), cada estrategia compra, mejora, elige ventajas y usa el hielo con las mismas reglas de la partida. Una prueba reproducible compara compras aleatorias, colocaciones por cobertura, estrategias con una sola pieza y una que valora sinergias, alcance y coste. Los resultados sirven para detectar estrategias dominantes y cuellos de botella. No miden la tasa de victoria de personas reales.

```sh
RUNS=64 PROFILES=random,casual,expert,planner,rook,bishop,knight,queen npm run balance
```

La vista previa y el disparo real comparten el cálculo de alcance. Entre dos casillas, el objetivo ocupa la más próxima al centro de su base. La simulación se actualiza a 60 pasos por segundo. Cambiar la velocidad ajusta el número de pasos ejecutados y mantiene independiente el reloj del audio.

[La prueba de campaña](tests/campaign.js) repite compras y elecciones legales en cada mundo. [Las pruebas de navegador](tests/browser.mjs) ejercitan los controles de compra, las transiciones, el guardado y la entrada al infinito.
