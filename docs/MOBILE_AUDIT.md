# EMPIRES — Auditoría de interfaz y móvil (Road to Alpha, bloques 16–17)

> Estado: primera pasada completada (0.35.0): de 100 avisos a 0 en 8 tamaños; regresión automática en la batería e2e. Las capturas y medidas automáticas se hacen con Chromium **emulado** y GPU **por software**: dicen si algo se sale de la pantalla, si un botón es demasiado pequeño o si hay texto diminuto; **no** dicen nada del rendimiento ni de las rarezas de un navegador móvil real. Nada de este documento afirma que el juego funcione bien en un dispositivo físico: eso lo comprueba el propietario con la lista del final.

## Cómo se mide

`node tools/e2e/audit.cjs http://localhost:4173 <carpeta> [tamaños]` juega el mismo estudio (semilla 777) en 8 tamaños y abre 17 pantallas en cada uno. Para cada pantalla guarda una captura y comprueba:

| Comprobación | Qué significa para quien juega |
|---|---|
| `page_scrolls_sideways` | la página se mueve de lado: algo es más ancho que la pantalla |
| `control_cut_sideways` | un botón o campo queda cortado por un borde lateral |
| `control_off_screen` | un botón queda fuera de la pantalla y no hay forma de desplazarse hasta él |
| `small_tap_target` | en pantallas táctiles, un botón de menos de 32 × 32 px (difícil de pulsar con el dedo) |
| `tiny_text` | texto de menos de 11 px |
| `text_cut` | el texto de un botón no cabe y se corta |
| `close_hidden` | la × de la ventana está tapada o fuera de la pantalla |
| `window_wider_than_screen` | la ventana es más ancha que la pantalla |

Tamaños: escritorio 1440×900, portátil 1280×720, tableta horizontal 1180×820 y vertical 820×1180, móvil horizontal 844×390 y vertical 390×844, móvil pequeño horizontal 667×375 y vertical 360×640.

## Resultado (0.35.0)

Mismo estudio, mismas 17 pantallas, 8 tamaños (136 capturas cada vez). Capturas y datos completos en `docs/audit/before-0.34/` y `docs/audit/after-0.35/` (`audit.tsv`, `audit.json`, `summary.txt`, una captura por tamaño y pantalla, `<tamaño>-<pantalla>.jpg`).

| Tamaño | Antes (0.34.0) | Después (0.35.0) |
|---|---|---|
| Escritorio 1440×900 | 1 | 0 |
| Portátil 1280×720 | 2 | 0 |
| Tableta horizontal 1180×820 | 10 | 0 |
| Tableta vertical 820×1180 | 17 | 0 |
| Móvil horizontal 844×390 | 13 | 0 |
| Móvil vertical 390×844 | 20 | 0 |
| Móvil pequeño horizontal 667×375 | 16 | 0 |
| Móvil pequeño vertical 360×640 | 21 | 0 |
| **Total** | **100** (48 cortados de lado, 52 botones pequeños) | **0** |

Errores de JavaScript en la página: 0 antes y 0 después en todos los tamaños.

### Qué se encontró y qué se cambió

1. **Botones pequeños al tacto (52).** «Omitir tutorial» (un enlace de 12,5 px), los botones de parche y «Adaptar a…» en *Tus juegos*, «Contratar» y «Ampliar el estudio» en *Equipo*, y la barra superior del modo decoración en móvil vertical medían 26–30 px de alto. En pantallas táctiles (`pointer: coarse`), los botones pequeños y los enlaces ahora miden al menos 36 px (la barra de decoración, 38 px). En escritorio no cambia nada.
2. **Pestañas y artículos del modo decoración cortados por el borde (48).** La fila de categorías y la de artículos se desplazan de lado, pero nada lo indicaba: en el portátil «Decoración» y «Tecnología» quedaban medio cortadas, y en el móvil la fila volvía al principio cada vez que se tocaba una pestaña. Ahora:
   - en pantallas de 1000 px o más, todas las pestañas se ven a la vez (en dos filas si hace falta);
   - en pantallas estrechas, la fila tiene un fundido en el borde derecho que indica que sigue, encaja con *snap* y deja la pestaña elegida a la vista tras redibujar.
3. **Regresión introducida y corregida en esta misma tanda.** Al impedir que el dinero de la barra de decoración se partiera en tres líneas, la barra se ensanchó y «Listo» quedó cortado en 390 y 360 px de ancho. Corregido: la barra no supera el ancho de la pantalla, puede pasar a dos líneas y en móvil usa letra de 13 px.

### Cambio de criterio de la herramienta (para que se sepa)

Un control que está dentro de una fila con desplazamiento lateral, y cuya fila cabe en la pantalla, **ya no cuenta** como «cortado de lado»: se alcanza deslizando. Parte de la bajada de los 48 avisos de decoración se debe a este cambio de criterio y no a un arreglo. El problema real que había detrás (no se notaba que la fila seguía, y saltaba al principio) sí se ha corregido, como se explica arriba.

### Regresión automática

`tools/e2e/audit.cjs` termina con error si encuentra cualquier aviso o error de página. `tools/e2e/run-all.sh` la ejecuta en tres tamaños representativos (portátil, móvil horizontal y móvil pequeño vertical) en cada pasada de e2e. La auditoría completa de 8 tamaños se repite a mano antes de cada versión.

### Lo que esta auditoría no comprueba

- El rendimiento real (la GPU es por software) ni el calor o la batería.
- El teclado virtual, la barra de gestos, el notch o la isla, ni el zoom con dos dedos.
- Si el texto se entiende o si una pantalla está demasiado llena: eso es cuestión de diseño, no de medidas.
- Contraste de color. Queda para el bloque de accesibilidad (bloque 20).

## Pruebas que solo puede hacer el propietario en dispositivos reales

Marcar cada una en al menos un Android y un iPhone (si es posible, uno de gama baja):

1. Abrir la web por primera vez con datos móviles: tiempo hasta ver la creación del fundador.
2. Crear el fundador con el teclado del móvil: el teclado no tapa el campo ni el botón de empezar.
3. Girar el móvil en cada pantalla (vertical ↔ horizontal): nada queda cortado ni descolocado.
4. Jugar 15 minutos a 1x y a 8x: el juego no se calienta en exceso, no se cierra, la batería baja de forma razonable.
5. Pellizcar para hacer zoom en la oficina y arrastrar para mover la cámara; tocar un Empirian abre su ficha.
6. Modo decoración: arrastrar, girar y colocar un mueble con el dedo; deshacer.
7. Abrir y cerrar cada ventana (nuevo juego, proyecto, resultados, tus juegos, historia, equipo, periódico, finanzas, menú, ayuda) con el dedo; la × siempre se alcanza.
8. Cambiar de aplicación y volver: el juego queda en pausa o sigue donde estaba, sin perder la partida; el sonido se detiene fuera.
9. Bloquear la pantalla durante 5 minutos y volver: la partida sigue ahí.
10. Exportar la partida y volver a importarla en el mismo móvil.
11. Silencio del móvil y volumen del juego: el sonido respeta ambos.
12. Notch / isla y barra de gestos: el HUD no queda debajo.
13. Modo oscuro del sistema y tamaño de letra grande del sistema: el juego sigue siendo legible.
14. Sin conexión (modo avión) con el juego ya abierto: sigue y guarda. Además, probar a abrirlo de cero sin conexión: puede no cargar (no hay *service worker*; depende de la caché del navegador).
