# Servidor de Gambit TD

Con Node.js y PHP 8.2 o superior con PDO SQLite y zlib, ejecuta `npm ci` y `npm run dev:online`. Abre dos perfiles distintos en http://127.0.0.1:5187/. El servidor integrado de PHP es solo para desarrollo. Para comprobar los dos modos con el servidor local activo, ejecuta `node tests/online.mjs --full` y `node tests/online.mjs --duel` con WebKit de Playwright instalado.

## Publicación

1. Ejecuta `npm run build` y `npm run build:server`. El cliente está en `dist`. El segundo comando genera `.qa/net-local/arena.php` con las reglas compartidas de `src/game.js` y `src/waves.js`.
2. El servidor de producción debe ejecutar PHP por HTTPS y admitir solicitudes POST. Instala el archivo generado en el subdirectorio del juego, junto al HTML. Las copias estáticas del juego usan el mismo servicio de carlosizquierdo.es. Si alojas tu propia instancia, ajusta la URL en `src/online.js` y los orígenes permitidos en `server/api.php` antes de compilar.
3. Verifica que la ruta de datos quede fuera de la raíz pública. Por defecto es `.gambit-net` dos niveles por encima del directorio de arena.php. PHP necesita permiso de escritura. Excluye la base de datos de la publicación y del control de versiones.
4. Prueba los dos perfiles tras desplegar. La petición GET a arena.php devuelve la versión del protocolo y la prueba de partida comprueba la escritura real.

## Funcionamiento

El servidor ordena acciones en transacciones SQLite, valida al propietario y avanza el combate en pasos de 1/30 s con su propio reloj. Cada navegador consulta el estado y dibuja posiciones intermedias. Se diseñó para grupos pequeños en un alojamiento compartido. Conviene medir la carga antes de organizar eventos grandes.

El navegador guarda una clave de invitado y el servidor conserva su huella. Los códigos de sala permiten ocupar plazas libres y el enlace de espectador solo da acceso a lectura. Las salas caducan tras un día de inactividad y las salas pendientes tras 20 minutos. El perfil conserva hasta diez resultados y caduca tras un año de inactividad desde la última partida registrada. Los nombres de los duelos puntuables aparecen en la clasificación. El límite de tráfico usa una huella de IP en ventanas cortas.
