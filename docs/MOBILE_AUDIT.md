# EMPIRES — Auditoría de interfaz y móvil (Road to Alpha, bloques 16–17)

> Estado: en curso (0.35.0). Las capturas y medidas automáticas se hacen con Chromium **emulado** y GPU **por software**: dicen si algo se sale de la pantalla, si un botón es demasiado pequeño o si hay texto diminuto; **no** dicen nada del rendimiento ni de las rarezas de un navegador móvil real. Nada de este documento afirma que el juego funcione bien en un dispositivo físico: eso lo comprueba el propietario con la lista del final.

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
14. Sin conexión (modo avión) tras la primera carga: el juego abre y guarda.
