# EMPIRES — Pruebas en dispositivos

> **Qué se ha probado y cómo (0.39.0):** todo lo automático se ha hecho en Linux, con Chromium (Playwright) y una GPU **por software** (SwiftShader). Los móviles y tabletas se han **emulado** (tamaño, densidad, pantalla táctil). **No se ha probado ningún dispositivo real**, ni Safari, ni las apps de iOS o Android instaladas: no hay hardware, macOS ni SDK de Android en este entorno. Esta lista es para que el titular lo pruebe en dispositivos reales.

## 0.45.0 — Matriz de navegadores y dispositivos

**Lo que se puede afirmar:** todo lo automático de 0.45.0 se ha ejecutado en **Chromium** (Playwright, Linux, GPU por software). **Eso no garantiza Safari ni Firefox.** Los motores WebKit y Firefox de Playwright **no están instalados** en este entorno; instalarlos (`npx playwright install webkit firefox`) necesita autorización del propietario.

Cómo ejecutarlo cuando estén instalados: `bash tools/e2e/matrix.sh chromium webkit firefox` (o cualquier guion con `EMPIRES_BROWSER=webkit`). Sin el navegador, el guion dice `SKIP` y no instala nada.

| Destino | Cómo se prueba | Estado 0.45.0 |
|---|---|---|
| Escritorio (Chrome/Edge) | e2e completas + auditoría de interfaz | ✅ Chromium automatizado |
| Escritorio Firefox | `matrix.sh firefox` | ⬜ falta instalar el motor (autorización) |
| iPhone con Safari | `matrix.sh webkit` (aproximación) **y** un iPhone real con la lista manual | ⬜ WebKit sin instalar; ⬜ sin iPhone real |
| iPad / tabletas | emulación táctil 820×1180 y 1180×820 (`ui045`, auditoría) | 🟨 emulado en Chromium |
| Android real (Chrome) | lista manual en un móvil real | ⬜ sin dispositivo |
| Móviles pequeños (320–400 px) | `ui045.cjs`: 320, 360, 400 px × 3 tamaños de texto, vertical y horizontal | 🟨 emulado en Chromium |
| Gama media | `tools/perf/scenes.cjs` en el dispositivo (o con su perfil de CPU) | ⬜ solo medido con GPU por software |

**Particularidades de Safari a comprobar a mano:** cuota de `localStorage` (~5 MB) y borrado de datos tras 7 días sin uso si la web no está instalada (ITP); IndexedDB en modo privado; pulsación larga (menú contextual del sistema); `prefers-reduced-motion`; zonas seguras (`env(safe-area-inset-*)`). Las ranuras compactas reducen el riesgo de cuota (D-159), pero no evitan el borrado de ITP: exportar la partida sigue siendo la copia que el jugador controla.

**Rendimiento (0.45.0, GPU por software, comparable solo entre versiones):** escena 9 (equipo, 4 mascotas, juguetes, camas, cuencos y decoración): 0.44.0 ≈ 237 ms/fotograma y 0.45.0 ≈ 228 ms de media en cuatro repeticiones alternas; mismas llamadas de dibujo (131), triángulos (148 k) y geometrías (116). Sin regresión. Valores completos en `docs/perf/scenes-0.45.0.json`. Nota: el estudio de las escenas «10 personas» llega a 7 (límite de plazas), igual que en 0.44.

## Probado automáticamente (emulación, Chromium)

| Tamaño | Táctil | Auditoría de interfaz (`tools/e2e/audit.cjs`) |
|---|---|---|
| Escritorio 1440×900 y portátil 1280×720 | no | limpia |
| Tableta 1180×820 y 820×1180 | sí | limpia |
| iPad vertical 1024×1366 | sí | limpia |
| Teléfono 844×390 y 390×844 | sí | limpia |
| Teléfono pequeño 667×375 y 360×640 | sí | limpia |
| Android alto 412×915 (20:9) | sí | limpia |

La auditoría comprueba en cada pantalla:
- nada se corta ni se desborda;
- todos los objetivos táctiles miden al menos 44×44 px (desde 0.39.0);
- los elementos del HUD no se tapan entre sí (nuevo en 0.39.0);
- no hay errores de JavaScript.

Además se han comprobado:
- **sin conexión, actualización y política de seguridad** (`webprod.cjs`);
- **recuperación de la partida** (`saves.cjs`);
- **fugas de memoria** (`tools/perf/leaks.cjs`);
- **rendimiento** por calidad gráfica (`tools/perf/scenes.cjs`).

## Lista manual (dispositivos reales)

Marca cada punto en cada dispositivo. Anota modelo, versión del sistema y versión del juego (Menú: `EMPIRES v0.39.0 · …`).

**Dispositivos mínimos recomendados:**
- un iPhone reciente y uno de hace unos 4 años (por ejemplo, un iPhone 12);
- un iPad;
- un Android de gama media (4 GB de RAM) y uno de gama baja (2–3 GB);
- una tableta Android;
- en escritorio: Chrome, Safari y Firefox.

### A. Instalación y arranque
1. Instalar (TestFlight / prueba interna de Play / «Añadir a pantalla de inicio» en la web) y abrir. Debe verse la pantalla de inicio con el Empirian sobre el melocotón, sin el logotipo de Capacitor.
2. El icono se ve bien en la pantalla de inicio: en Android con formas distintas (círculo, cuadrado redondeado) y en iOS con modo claro y oscuro.
3. La primera partida: crear el fundador, con el teclado virtual sin tapar el campo de texto.

### B. Controles táctiles
4. Arrastrar con un dedo mueve la cámara; pellizcar hace zoom; tocar a un Empirian abre su ficha; tocar el ordenador abre el trabajo.
5. Modo decoración: elegir, colocar, girar y retirar un mueble con el dedo, sin que la cámara se mueva a la vez.
6. Todos los botones se pulsan con comodidad (sin tocar el de al lado).
7. Ventanas largas (finanzas, plan de proyecto, museo, rivales): el scroll va dentro de la ventana y no mueve la oficina.

### C. Pantalla
8. iPhone con muesca o Dynamic Island, en vertical y horizontal: nada queda debajo de la muesca ni del indicador de inicio.
9. Android con barra de gestos y con botones: nada queda debajo de las barras del sistema.
10. Al girar el dispositivo, la interfaz se recoloca sin cortes.
11. iPad en pantalla dividida (Split View) y en Slide Over: el juego se adapta.

### D. Ciclo de vida y partidas
12. Jugando a 4x, pulsar Inicio. Al volver, el juego está **en pausa** y en el mismo día.
13. Cerrar la app desde el multitarea a mitad de partida y volver a abrirla: se pierde como mucho un minuto de juego.
14. Android: el botón o gesto atrás cierra la ventana abierta y nunca una decisión. Con nada abierto, la app va al inicio y, al volver, la partida sigue.
15. Llamada entrante o alarma durante el juego: se pausa y no suena nada en segundo plano.
16. Exportar la partida y compartirla por correo o con Archivos. Importarla en otro dispositivo: pide confirmación y la carga.
17. Actualizar la app (instalar una build más nueva encima): la partida sigue.
18. Web: abrir, jugar, activar el modo avión y recargar. El juego abre con la partida.

### E. Sonido y vibración
19. El volumen del sistema y el interruptor de silencio del iPhone se respetan. Menú ▸ Sonido ajusta música y efectos.
20. Vibración breve al lanzar un juego y al ganar un premio (solo en las apps).

### F. Rendimiento
21. En el dispositivo de gama baja: Menú ▸ Gráficos en «automático». Tras jugar un rato con la oficina llena, ¿baja sola a «media» o «baja» si va lento? Mira los FPS en Menú ▸ Diagnóstico técnico.
22. 15 minutos seguidos a 8x con 8 o más Empirians: sin cierres, calentamiento ni consumo de batería exagerados (anotarlo).
23. Celebraciones (confeti) en una oficina grande: sin tirones fuertes.

### G. Idiomas y accesibilidad
24. Cambiar a inglés: sin textos en español, sin claves visibles (`algo.algo`) y sin cortes.
25. Tamaño de texto del sistema más grande: el juego sigue siendo usable. Anotarlo, porque el juego usa sus propios tamaños.
26. «Reducir movimiento» activado: sin animaciones de ventanas.
27. VoiceOver y TalkBack: los botones principales tienen nombre. Anotar los que no.

Anota cada fallo con una captura y los datos de Menú ▸ Diagnóstico técnico ▸ Copiar.
