# EMPIRES — Registro de desarrollo

Registro cronológico de bloques de trabajo. Lo más reciente, arriba.

---

## 2027-01-01 — 0.54.0 publicada en empires.top

- Autorizada por el titular («Publicar en la web»).
- Candidata desde `despliegue` `00732d4` (paquete `396de89a…`, 30 archivos): `web-preflight` correcto, `webprod` 13/13, primeros minutos sin errores.
- `production-web`: push normal `c443e3c..026220d`, sin forzar; solo archivos compilados, idénticos a la candidata (`release.mjs publish`).
- Web real: `site-check` 14/14 en escritorio y móvil (versión `0.54.0 · 00732d4`, partida guardada y recuperada, sin errores). Registrada en `WEB_RELEASES.md`.

## 2027-01-01 — 0.54.0 integrada en `despliegue` (sin publicar)

- Autorizada por el titular («venga intégrala»). Versión 0.54.0, compilación 5400 (`package.json` e iOS; Android la toma de `package.json`).
- `despliegue` avanza por fast-forward a `00732d4`, el mismo commit que `desarrollo`.
- Compilación de producción desde ese commit: `webprod` 13/13 y primeros minutos sin errores.
- `production-web` no se ha tocado: la web sigue en 0.53.0.

## 2027-01-01 — Integración y pruebas completas de la expansión (X5)

- **Fallo real encontrado por la batería:** si el juego salía dentro de una tanda de horas, la ventana de la actividad llegaba a abrirse para un juego ya publicado. Ahora la actividad se pierde en el mismo momento de publicar (`market.ts`) y la interfaz nunca abre la de un juego que no esté en desarrollo.
- **Móvil de 320 px:** el corazón de los fans ensanchó la píldora del dinero y el control de tiempo se salía por la derecha. En pantallas de 340 px o menos se quita la moneda (como ya pasaba con texto muy grande) y, con texto muy grande, esas dos píldoras usan el tamaño grande.
- **Lluvia de ideas y opiniones:** seis tarjetas en dos filas de tres en el ordenador (antes, cinco y una, con el texto apretado), y en el resultado «cuánto importaba» va en su propia línea.
- **Pruebas del navegador ajustadas a la ventana que se abre sola** (se aparta como haría el jugador; mismas comprobaciones): `expansion`, `teams2`, `roles`, `uxgoals`. En `uxgoals`, además, con dos juegos a 1x llegan a veces dos decisiones seguidas: la ruta responde hasta tres, como haría el jugador.
- `run-all.sh` incluye ya `fans`, `plancontrols` e `insight` (creadas en X1–X3 y que no estaban en la lista). `petcare` y `hardware` esperaban el formato de guardado 20; desde D-238 es el 21.
- **Dos pruebas de carrera** con más semillas (procedimiento de Q-017; medidas antes y después en D-242): `platforms` (6 semillas en vez de 2) e `identity` (24 en vez de 8). Los límites no cambian.
- Resultados en D-242 y en el informe final (`docs/INFORME_EXPANSION.md`).

## 2027-01-01 — Minijuegos con participación obligatoria (D-242), paso X4

- `activities.ts`:
  - Cuatro actividades nuevas con mecánicas propias: `soundcheck` (parejas), `level` (camino en cuadrícula, con `levelBest` y `levelRoute` para la mejor ruta), `glitch` (encontrar) y `pacing` (ordenar).
  - Cinco mundos por tema (`worldOf`), con casillas y textos propios.
  - Sin resultado del equipo: `snoozeActivity` (aplazar 2 días, dos veces) y `lapseActivity` (se pierde sin efectos si el juego sale antes). La de programación queda `retired`.
- Comandos: `skip_activity` ahora aplaza.
- Interfaz:
  - La ventana se abre sola cuando no hay otra abierta (`openActivityWhenFree`) y se dibuja según la mecánica.
  - El resultado de ideas y opiniones muestra cuánto importaba cada una.
  - En el móvil, las casillas del tablero miden al menos 36 px.
- Iconos nuevos: gema, bandera y roca (A-060).
- Ayuda de depuración: `__empires.startActivity(kind, expert)` y `activityBest()`.
- Pruebas: `activities.test.ts` reescrito para las reglas nuevas, 8/8, sin quitar comprobaciones de lo que sigue igual (la de programación se sigue probando); `i18n` en verde; navegador `activities` (ver D-242).

## 2027-01-01 — Decisiones que se aprenden (D-241), paso X3

- Nuevo `src/sim/systems/insight.ts`:
  - `hintCategory` separa el precio de los efectos.
  - `decisionInsight` calcula qué se enseña según lo vivido.
  - `noteDecision` se llama al resolver cualquier decisión, en `resolveDecision`.
  - `seedLore` reconstruye el conocimiento a partir del historial, dentro de la migración v20 → v21, que aún no se ha publicado.
- La ventana de decisión pinta:
  - una línea de memoria (la primera vez, o la última vez con juego, género y nota);
  - el precio;
  - los efectos aprendidos (con borde), los vagos (con raya discontinua) y cuántas veces se probó cada opción.
- Las pistas completas siguen en la simulación, así que las pruebas que las leen no cambian.
- Pruebas: `insight.test.ts` 6/6, guardado, migraciones, eventos e historia 63/63, `i18n` en verde; navegador `insight` 16/16.

## 2027-01-01 — Controles de creación coherentes (D-240), paso X2

- La barra del presupuesto (D-216) se generaliza para el enfoque y el plazo: el mismo componente con opciones para la escala, los cuadros y el texto para lectores de pantalla. El antiguo control − valor + del asistente desaparece (el del creador de personaje sigue).
- Enfoque: degradado coral → verde con la parte de Diseño y de Tecnología en los extremos.
- Plazo: cuadros por semana coloreados por la estimación; encima, el número de días.
- En horizontal, la escala del plazo tapaba los cuadros: corregido.
- Pruebas en el navegador: `plancontrols` 57/57, `wizard` 63/63, `uxgoals` 158/158, `progression` 15/15, `play` 21/21, `b5` 31/31, `tree` 13/13, `bigproduction` 10/10 y `tutorial` 20/20.

## 2027-01-01 — Trabajadores menos exigentes (D-239), paso X6

- **Pedido del titular:** no revisar sueldos, necesidades y problemas cada tres días; un comportamiento realmente menos exigente, no avisos ocultos.
- **Estudio antes de cambiar** (`workers.report.ts`: cinco estudios, más uno que paga mal y otro sin dinero; jefe pasivo o atento):
  - El ruido venía de las peticiones de ascenso, que caducaban y se repetían.
  - La gente se iba por sueldo estando contenta: los saltos de valor la volvían mal pagada de golpe.
  - Había unas 2 subidas por persona y año.
- **Cambios:**
  - Lo que sienten que valen cambia despacio, y el estudio paga solo (revisión en el aniversario con antigüedad y buen año; ajuste solo si alguien se siente claramente por debajo; espera si no hay dinero).
  - Los problemas van por niveles, con 10 semanas como mínimo antes de una marcha.
  - Las peticiones de ascenso quedan abiertas, con un solo recordatorio.
  - El ánimo baja despacio por debajo de «contento».
  - Los avisos se agrupan, también el cansancio.
- **Problema encontrado y corregido:** que el ánimo bajara despacio en todos los niveles lo dejaba clavado cerca de 100 (de 91 a 99 de media). La oficina dejaba de notarse y una semilla de la prueba de multiplataforma caía de 1,25 a 1,14. La media del multiplataforma seguía en 1,29 y en las 18 semillas el juego multiplataforma vendía más. Se cambió el diseño, no la prueba: solo baja despacio por debajo de 65, y el ánimo y la prueba vuelven a sus valores de antes.
- **Resultados y pruebas:** en D-239. Unitarias 1220/1220. Navegador: `hr` 49/49, `play`, `progression`, `tutorial`, `uxgoals` 158/158 y `fans` 27/27.
- **Sin publicar.**

## 2027-01-01 — Fans del estudio (D-238), paso X1 de la «expansión»

- **Pedido del titular:** fans que empiecen en 0 y crezcan con los juegos; visibles, animados, con peso en la partida y compatibles con partidas anteriores.
- **Diseño:** los fans son la comunidad que ya existía (D-096), no un segundo contador.
  - Cómo llegan: por ritmo, que se fija al publicar (calidad al cuadrado × género × márketing × pulido × ánimo), multiplicado por los compradores elevados a 0,8.
  - Cómo se van: un juego malo hace que se marche hasta el 10 %, y solo se dispersan si el estudio pasa 180 días sin publicar.
  - Qué hacen: hitos que dan expectación a los juegos nuevos, y compradores con rendimiento decreciente.
- **Medida:**
  - Primer intento, escala 0,5: 19 500 fans a 3 años y +20 % de dinero. Demasiado.
  - Con escala 0,1: igual que antes a 3 años, pero +9,4 % de dinero a 10 años.
  - Con la curva de compradores: entre +4,2 % y +5,7 % a 10 años (8 semillas, estrategias Z, H y K). Tabla en D-238.
- **Interfaz:**
  - Primero fue una píldora aparte. `uxgoals` la rechazó: 7 controles en la barra del móvil, cuando el máximo es 6. Pasó a ser un segmento de la píldora del dinero (el corazón abre los fans; el resto, las cuentas).
  - El «+N» subía y se cortaba por arriba de la pantalla. Ahora baja.
  - La etiqueta de fans de los resultados se movió a la línea de ventas, para no alargar la ficha en vertical (`uxgoals`: 1,5 pantallas).
  - La barra de hitos va alineada con las marcas.
  - La comunidad ya no repite la cifra dentro de la ficha de fans.
- **Pruebas:**
  - Unitarias: `fans.test.ts` (9) y `community.test.ts` adaptada (dispersión y compras).
  - Navegador: `fans.cjs` 27/27 (escritorio, móvil horizontal y vertical), `uxgoals` 158/158, y pasan `railfit`, `b7`, `play`, `progression`, `tutorial`, `persistence`, `menu`, `sales` y `story`.
- **Sin publicar.**

## 2026-12-31 — Publicación 0.53.0: batería completa antes de integrar

- **Autorización del titular:** «si, dale publica».
- **Batería de navegador** sobre 0.53.0 (`f1447e8`): 81 de 83 a la primera; auditoría limpia, `webprod` 13/13, primeros minutos sin errores. Los dos fallos eran del procedimiento de la prueba, no del juego. Se corrigieron sin cambiar lo que comprueban:
  - **`story`:** falló con carga en paralelo; sola pasa siempre (11/11). Responde la decisión pendiente por debajo (`dispatch`), y si su ventana acababa de abrirse se quedaba en pantalla tapando la estantería. Ahora la cierra. En el juego, una decisión solo se responde desde su ventana.
  - **`transfer`:** con el equilibrio nuevo, la partida avanzada acababa con una decisión pendiente que tapaba el menú. Ahora se responde antes de la foto que se compara con el archivo exportado, y `closeAll` sabe responder una decisión. 30/30.
- **Publicada:** `despliegue` `be808bb` (avance rápido), candidata `a2546cfd…` (30 archivos; `web-preflight` correcto; sobre ella 10 suites e2e, webprod 13/13 y actualización real 0.52.0 → 0.53.0 6/6; `verify` idéntica). `production-web` `d76cba6..c443e3c`. **Web real:** `site-check` 14/14.

## 2026-12-31 — Q-018 propuesta A: añadir con prisa cuesta; una función que no encaja no paga su trabajo (D-237)

- **Pedido del titular:** «aplica la propuesta A en las dos mecánicas».
- **Añadir a mitad de desarrollo:** si tras añadir no queda una cuarta parte del plan para pulir, «añadir» es un sprint forzado. Trae fallos ×1,3 y el equipo pierde 18 de energía y 4 de ánimo, y la opción lo avisa antes de elegir. La semana extra cuesta expectación ×0,6 (antes ×0,9). Medido con 30 semillas (€/día): plan justo 63 / 48 / 134 (no añadir / añadir / con más tiempo); holgado 110 / 171 / 162.
  - La primera condición («no llega a la fecha») no se activaba nunca: el juego se acababa siempre a tiempo, y lo que cambia entre 30 y 42 días es el tiempo de pulido. Se cambió por la cuarta parte del plan.
- **Encaje de funciones:** una función neutra aporta el 20 % de su atractivo (antes el 50 %) y una fuera de lugar resta. La crítica lo nota: el resultado nombra la función, un crítico puede citarlo y baja la novedad. «No pega con el tema» sale en todas las que restan.
  - Se comparó el 0 % frente al 20 % para las neutras. Las dos arreglan las mecánicas; el 20 % castiga menos un plan razonable.
- **Prueba de ambición:** su plan «bien planeado» (piratas con personalización) usaba una función neutra. Pasa a la granja espacial, donde las dos encajan (1,11× el juego normal), y se añade la comprobación de que la función neutra no compensa (0,88×).
- **Pruebas:**
  - Unitarias: **1205 de 1205** (357 s).
  - Navegador: `features` 7/7, `scope` 5/5, `wizard` 63/63, `play` 21/21; auditoría limpia.
  - `npm run sim` completo no terminó en 15 minutos (son más de 30 informes); se ejecutaron aparte los de funciones, decisiones y elecciones.
- **Informe de decisiones (`decisions.report.ts`):** antes del cambio (`d90c6c7`) marcaba **18** decisiones dominantes en algún escenario; ahora **7**, todas ya presentes antes. `scope_idea` sale como TRADEOFF en los cinco escenarios donde aparece. Han dejado de ser dominantes `feature_trouble`, `polish_plan` (×5), `office_or_project`, `focus_split`, el `streamer_preview` del veterano y `training_request`, porque las funciones y el pulido pesan distinto. Quedan para revisar: `unexpected_idea`, `influential_review` (×2), `streamer_preview` (con prisa), `tech_shortcut` (×2) y `team_debate`.
- **Sin publicar.**

## 2026-12-31 — Q-017 aplicada: pruebas de carrera con más semillas (opción 1 del titular)

- **Medido** cada afirmación con 12–30 semillas en 0.52.0 y en una copia de 0.51.0 (pruebas y simuladores idénticos). Mismos números en las dos: G4 y G6 no rompieron nada; con 2–6 semillas decidía el azar. Tabla en Q-017.
- **Ajustadas al tamaño de lo medido** (`roles`, `staffcost`, `platforms` ×2): más semillas y umbrales que sí se cumplen; ninguna comprobación quitada (la del probador en juego holgado pasa también a 30 semillas).
- **Dos afirmaciones falsas** (`scope`: añadir con el plan justo no compensa; `r017`: las funciones mal elegidas pierden dinero): separadas en su propia prueba, sin cambiar lo que exigen, y en rojo. Nueva pregunta **Q-018** con propuestas; el equilibrio no se ha tocado.
- **Pruebas unitarias:** 1200 de 1202 (antes 1194 de 1200; dos pruebas más al separar las afirmaciones). Fallan solo las dos de Q-018. La suite completa tarda 322 s con 4 núcleos.

## 2026-12-31 — Ventas a la vista en el iPhone y bocadillo del fundador (tras probar 0.52.0)

**Nota del titular** (captura de un iPhone de última generación en horizontal, 0.52.0): «el panel de a la venta está mal».

- **Reproducido** a 956×440 con cuatro juegos a la venta: una franja de texto con cifras de 848 px que cruzaba la oficina, sin líneas ni tendencias (G2 solo había llegado a la tarjeta grande).
- **Arreglo (D-224, cambio del 31-12):** píldora compacta y visual, con los juegos, su línea de ventas, una flecha, «y N más» y el total de la semana. En vertical cabe un juego y en horizontal dos. Sigue sin ser un control.
- **También en la captura:** el bocadillo «¿Un juego nuevo o un encargo?…» quedaba debajo de la barra de arriba y de un aviso (oficina grande, fundador al fondo). Ahora nunca sube por encima de la barra, de un aviso ni de la barra de secciones: si no cabe, baja lo justo y pierde el piquito.
- **Pruebas:** `sales` 19/19 (las comprobaciones del móvil siguen igual: nombre del mejor juego, dinero, encima de los botones, sin tapar avisos, no es un control, ≤ 48 px), `uxgoals` 158/158, `b7` 40/40, `play` 21/21, `tutorial` 20/20, `menu` 54/54, `railfit` 15/15, auditoría limpia y primeros minutos sin errores. Sonda del bocadillo con oficina grande y aviso: queda debajo del aviso, entero.
- **Sin publicar:** está en `desarrollo`. Publicarlo necesita otra autorización del titular.

## 2026-12-31 — Publicación 0.52.0 en empires.top

**Pedido del titular:** «publícalo en despliegue para probarlo en web».

- Versión 0.52.0 (compilación 5200; iOS y Android con `sync-version.cjs`).
- `despliegue` avanza de `2b68544` a `d606ad3` sin forzar (avance directo desde `desarrollo`).
- Candidata `d82a7ff6…` (30 archivos) compilada desde `despliegue`; `web-preflight` correcto.
- Sobre la candidata: webprod 13/13, play 21/21, persistence 11/11, saves 10/10, activities 57/57, expansion 10/10, research 17/17 y **actualización real 0.51.0 → 0.52.0** 6/6 (una partida jugada en la versión publicada se abre igual en la nueva).
- `production-web`: `433aef9..d76cba6`, envío normal desde un worktree aparte (no se tocó `wprod`). Solo archivos compilados.
- **Web real:** `site-check` 14/14 en escritorio y móvil. `release.json` dice 0.52.0 · `d606ad3`.
- **Se publica con seis pruebas unitarias de carrera al límite** (Q-017), con autorización expresa del titular después de informarle.
- Recuperación: `git revert d76cba6` en `production-web` y envío normal (vuelve a 0.51.0).
- Sin probar en iPhone ni iPad reales.

## 2026-12-31 — Decisiones durante el desarrollo (G4, D-235) y actividades/minijuegos (G6, D-236)

**Pedidos:** «Nuevas mejoras de jugabilidad y experiencia» (punto 4: más decisiones durante el desarrollo) y «Minijuegos y actividades durante el desarrollo». Solo en `desarrollo`; `despliegue` y `production-web` no se tocan.

### Hecho
- **G4 (commit `45ce78f`):**
  - `src/sim/systems/tradeoffs.ts`: dos momentos nuevos, «dónde ponemos el esfuerzo» y «recta final». La pareja depende del juego y tienen cupo propio.
  - Pistas ▲▼★◆ con color en las opciones.
  - Escenarios con un juego publicado en el detector de decisiones.
  - `tests/sim/tradeoffs.test.ts`.
- **G6:**
  - `src/sim/systems/activities.ts` (lluvia de ideas, programación y bugs, pruebas con jugadores), con los comandos `play_activity` y `skip_activity` y el paso diario `activitiesDay`.
  - Aviso y línea en la píldora del juego (sin controles nuevos), pantalla de cada actividad (toque, clic, teclas 1–9 e Intro) y pantalla del resultado, en `gameUI.ts` y `theme.css`.
  - 128 textos nuevos en español e inglés (108 de las actividades, 18 del historial y 2 mensajes de error).
  - Pruebas: `tests/sim/activities.test.ts` (7) y `tools/e2e/activities.cjs` (57 comprobaciones), añadida a `run-all.sh`.
  - `salesLife.report.ts` admite `NO_ACT=1` para medir sin actividades.
- **Arreglos encontrados por el camino:**
  - `record()` ya no deja `projectId: undefined` en el estado.
  - Los modificadores nunca valen `-0`.
  - La compactación de la historia borra los campos de actividad.

### Medido
- **Detector de decisiones (G4):** «recta final» es un compromiso en los cuatro escenarios; «dónde ponemos el esfuerzo» es contextual.
- **Economía (G6)**, 6 semillas, 5 años, sin y con actividades: dinero al año 5 entre −3 % y +8 % según la estrategia (+2 % de media); solo encargos, igual.
- **Calibración del equipo solo:** se probaron tres; el ruido entre carreras pesa más que la diferencia entre ellas.

### Verificación
- `tsc` sin errores.
- **Unitarias:** 1194/1200. Fallan seis pruebas de carrera o comparación por un margen mínimo: `r017`, `staffcost`, `roles`, `scope` y dos de `platforms`. Tabla y análisis con 10–36 semillas en D-236; pregunta Q-017 al titular. **No se han cambiado sus expectativas.**
- **Límites de tamaño del guardado** subidos con las medidas anotadas en `history.test.ts`: 5700 → 6000 B por juego y 9 → 10 KB de «industria».
- **Navegador** (Chromium con SwiftShader): la nueva prueba de actividades pasa 57/57 en escritorio y en iPhone horizontal.
- **Cambios por la batería e2e:**
  - La invitación de dos botones en la esquina se quitó: `uxgoals` contaba dos controles de más en las barras. Ahora es una línea en la píldora del juego.
  - La píldora entera llevaba a la actividad, así que no se podía abrir el panel del juego (lo detectaron `expansion`, `team` y `ui045`). Ahora solo la línea lleva a la actividad, y el panel también la ofrece.
  - Investigación en vertical: medía 1,52 pantallas en el iPhone vertical desde el ajuste de precios de G3 (límite 1,5). Se ajustaron los márgenes del mapa y ahora mide 1,48.
  - Investigación en el móvil (`b7`, regla D-212 «solo se desplaza el cuerpo de la ventana»): desde G3, el mapa y la columna lateral se desplazaban cada uno por su lado en el iPhone. Ahora todo el cuerpo de la pantalla es el único que se desplaza en el iPhone, en vertical y en horizontal. En pantallas grandes siguen las dos columnas. `b7` no se había pasado desde G3.
  - `moves.cjs`: el comentario del equipo tras la mudanza llega el mismo día que otros cinco avisos. Según D-170 puede ir directo a la bandeja, y la prueba ya lo acepta, como `lessons` y `topics`. También fallaba con la versión de G3, así que no viene de G4 ni de G6.
- **Sondas con capturas** en escritorio 1366×768, iPad 1180×820, iPhone 844×390 y móvil vertical 390×844: las tres actividades se juegan y caben en pantalla, sin errores de consola. En iPhone horizontal la actividad de código se compactó para que no haga falta desplazarse.
- **Batería e2e completa (82 suites):** todas pasan. 80 pasaron en la ejecución completa; `b7` y `pets` volvieron a pasar con la compilación final, y las suites que toca el último cambio (`uxgoals`, `research`, `activities`) también. Auditoría limpia, `webprod` 13/13 y primeros minutos sin errores. Lo que cambió por la batería está más arriba, en «Cambios por la batería e2e».
- **Partidas antiguas** (fixtures v1, 0.44 y 0.45): cargan, siguen jugando, reciben actividades y decisiones de reparto, y sobreviven a guardar y cargar.

### Limitaciones
- **No probado en dispositivos reales** (iPhone, iPad, Android): solo en Chromium emulando sus medidas. El toque en Safari/WebKit real no está verificado.
- Las seis pruebas de carrera al límite (Q-017).
- Las carreras simuladas no juegan las actividades (las deja el equipo): el efecto de jugarlas bien o mal se mide en pruebas unitarias, no en carreras.

### Próxima tarea recomendada
Que el titular juegue un segundo juego (decisiones de reparto y actividades) y responda Q-017. Después, integrar en `despliegue` y publicar, si lo autoriza.


## 2026-12-30 — Notas del titular: oficina amueblada, ideas, mapa de investigación y elecciones con peso (D-228 a D-231)

### Las notas, mejoradas
Cuatro notas nuevas del titular («úsalas y mejora EMPIRES»), escritas como pedidos:

1. **Al mudarse, la oficina nueva ya trae puestos.** Los muebles del estudio vienen con nosotros, y el edificio nuevo trae mesas montadas según su tamaño (el titular proponía 2 y 4; números a criterio).
2. **Repensar las ideas en la pantalla de crear juego.** No se entendía qué hacían ni por qué estaban al final.
3. **La investigación, como un mapa que se va desbloqueando.** Que cueste dinero pero no tiempo, y que se pueda hacer mientras se desarrollan juegos.
4. **Más peso a las elecciones al crear un juego.**

### Hecho
- **D-228 Oficina amueblada:** el estudio trae 2 mesas más, la sede 4 y el edificio propio 6, con ordenador y silla y sin coste, en el suelo nuevo. La ventana de mudanza lo dice. Solo mesas: con zonas de descanso y reuniones, el estudio medio ganaba un 5–7 %; con plantas y lámparas, el edificio imponía un estilo.
- **D-229 Ideas:** pasan al paso del tema. Cada una dice qué fija, quién la tuvo y lo que cuesta (12 % más de trabajo), y su tema y su funcionalidad llevan una bombilla.
- **D-230 Mapa de investigación:** el laboratorio investiga solo (dinero, 28 puntos al día, sin ocupar al equipo), y la ventana es un mapa de ramas por niveles con detalle al tocar.
- **D-231 Elecciones con peso:** público y dirección rehechos como mercados y apuestas, con sus efectos a la vista (▲ ▼ ◆) y «Lo que os jugáis» en el resumen. Nuevo `choices.report.ts` para medir cualquier elección de la pantalla de crear juego.

### Pruebas
- **Unitarias:** 1183/1183 (142 archivos). Nuevas: `welcomeOffice.test.ts` (8), `choices.test.ts` (6), y en `research.test.ts`, la regla nueva y una partida 0.45 con una investigación a medias.
- **Adaptadas, por cambio de diseño y sin perder comprobaciones:**
  - cuatro pruebas de mudanza exigían que mudarse no añadiera nada; ahora exigen lo antiguo idéntico y exactamente las piezas nuevas;
  - la prueba «investigar junto a un juego solo con segundo equipo» se sustituye por la regla nueva (D-230).
- **Medido con el simulador:**
  - D-228: solo mesas, dentro del ruido;
  - D-230: RS < RN se mantiene, ECB +44 %;
  - D-231: dónde gana cada público y cada dirección, y que ninguna domina; las estrategias que no los usan quedan idénticas.
  - Detalle en `DECISIONS.md`.
- **e2e por suites, en verde:**
  - expansion 10/10, collection 12/12, petcare 52/52, hardware 46/46, decor 10/10, b4 26/26;
  - research 14/14, tree 13/13, b5 31/31, economy 18/18;
  - teams2 15/15, twogames 7/7, transfer 30/30, b7 40/40, compact 14/14, tutorial 20/20, contracts 10/10, products 10/10;
  - creative 11/11.
- **Batería completa (82 suites)**, con la versión final de las cuatro notas:
  - 80/82 en verde; auditoría limpia (todas las pantallas, sin avisos); webprod 13/13; primeros minutos sin errores.
  - `interactions` (3 comprobaciones): colocaba muebles en casillas fijas del suelo nuevo, donde ahora están las mesas del edificio (D-228). La preparación vende esas mesas antes de colocar, porque las mesas no se pueden guardar, y comprueba que se vendieron. El resto de la prueba queda igual: 10/10.
  - `routines` (1): la conocida inestabilidad con cuatro tandas en paralelo; repetida sola, 9/9.
- **No probado** en iPhone ni iPad reales.

---

## 2026-12-29 — Notas del titular: salas fuera, ventas a la vista y más largas, sin editoriales, segundo equipo claro (D-223 a D-227)

### Las notas, mejoradas
El titular envió cinco notas rápidas («mejora estos mensajes, úsalos y mejora EMPIRES»). Escritas como pedidos, con lo aclarado con él:

1. **Quitar las salas con paredes.** Sacar del juego las salas, las paredes interiores y las puertas de D-222. Mantener las zonas listas, las distribuciones y las etiquetas de zona. Las partidas que ya tengan paredes recuperan lo que costaron. *(Aclarado: «solo salas y paredes».)*
2. **Ver en la pantalla de juego los juegos que se están vendiendo.** Sin abrir ninguna ventana: qué juegos están a la venta, cuánto dejó cada uno la última semana, si sube o baja y cuánto lleva en total. Que no estorbe en el móvil.
3. **Que los juegos vendan y den beneficios durante más tiempo.** Hoy casi todo el dinero llega en las diez semanas de lanzamiento. Alargar la vida comercial sin romper la economía ni crear una estrategia dominante, y medirlo antes de decidir.
4. **Quitar las editoriales al crear un juego.** El trato con editorial (adelanto a cambio de parte de las ventas) no aporta. Respetar los tratos de partidas antiguas; los encargos de clientes y la recompra de derechos se quedan. *(Aclarado: «quitar la opción».)*
5. **Aclarar el segundo equipo.** Que se entienda qué es, quién está en cada equipo, qué hace cada uno ahora y cuál es el siguiente paso para darle trabajo.

### Hecho
- **D-223 Salas fuera:** catálogo, pestaña, comandos, comprobaciones, dibujo y textos retirados; los archivos de D-222 que no eran de salas vuelven a su versión anterior. Esquema 19 → **20**: retira paredes y puertas, devuelve su precio (diario y cuentas del año), borra `office.rooms` y el historial de deshacer.
- **D-224 Ventas a la vista:** tarjeta «A la venta (N)» en la esquina de la oficina con el total de la semana y los tres juegos que más dejan (semana, tendencia y total); toca para ver resultados; plegable; se aparta con las ventanas y en Decorar; en pantallas pequeñas, plegada bajo la barra superior. `salesBoard.ts` apunta el dinero semanal de cada juego (ventas, cola, actualizaciones, adaptaciones y otros países).
- **D-225 Ventas más largas:** cola 0,93 → 0,965 por semana; los resultados dicen «sigue vendiendo poco a poco» y, al final, cuántas semanas estuvo en las tiendas. Nuevo informe `salesLife.report.ts`; medidas en `docs/ECONOMIA.md` §5.10.
- **D-226 Sin editoriales:** fuera del plan del juego; la simulación conserva los tratos antiguos.
- **D-227 Segundo equipo:** sección «Dos equipos» a la vista en la ventana del equipo, en dos columnas con el siguiente paso; el panel del proyecto invita a formarlo.

### Pruebas
- **Unitarias:** 1167/1167 (140 archivos). Seis pruebas de salas se fueron con las salas (`rooms.test.ts`); se añadió `officeCapacity.test.ts` (8) y `salesBoard.test.ts` (5).
- **Curva de ventas:** el primer intento (lanzamiento más largo con menos público) rompió cinco pruebas de equilibrio: grandes producciones, «gran idea» (1,31 frente a un límite de 1,3), tamaño del guardado, plataformas y `world`. Se midieron las alternativas con el simulador y se eligió alargar solo la cola. Con ella pasan todas menos `world`, que exigía que un juego dejara de vender a las 60 semanas: se cambió como cambio de diseño (D-225).
- **Batería e2e completa (82 suites)** con la primera versión de la tarjeta: fallaron `uxgoals` (50 comprobaciones), `b7` (4), `sales` y la auditoría (62 avisos). Todo venía de la tarjeta plegable (7 controles en la barra del móvil, botones de 36 px, textos cortados al 130 %) y de la ventana del equipo (2,1 pantallas en vertical, botones de 40 px). Rediseñadas la tarjeta (D-224) y la sección de equipos (D-227).
- **Tras el rediseño:**
  - en verde: `sales` 15/15, `uxgoals` 158/158, `b7` 40/40, `teams2` 15/15, `twogames` 7/7, `b6` 56/56, `deals` 7/7, `routines` 9/9, `tutorial` 20/20;
  - auditoría limpia;
  - la línea del móvil se pisaba con los avisos de arriba (visto en las capturas): bajada encima de los botones de abajo;
  - la guía esquivaba esa línea y acababa tapando la barra con el texto al 130 %: ahora puede taparla, porque es solo texto;
  - en `uxgoals` se afinó la espera de ventanas en cola: unos resultados que llegaban 350 ms después se colaban en la medida.
- **Segunda batería completa** sobre la versión final: 81/82 suites en verde, auditoría limpia, webprod 13/13 y primeros minutos sin errores. Falló una comprobación de `uxgoals` con las cuatro tandas en paralelo (el panel del proyecto tapaba su propio botón durante la medida); repetida sola, 158/158.
- **Partidas antiguas:** la migración 19 (paredes fuera, con reembolso) tiene su prueba; las e2e `petcare` y `hardware` importan partidas 0.43 y 0.45.
- **No probado** en iPhone ni iPad reales.

---

## 2026-12-29 — Oficinas grandes, capacidad y salas (D-222)

Pedido del titular: oficinas mucho más grandes, un límite de personas por oficina que se explique bien, y salas con paredes, puertas y muebles. Sin bonificaciones artificiales y sin un sistema de habitaciones complicado.

### Análisis
- En `docs/OFICINAS.md` §1: tamaños, mudanzas, colocación, colisiones, capacidad, rendimiento y guardado.
- Conclusión: todo se puede apoyar en lo que ya existe. Las salas son paredes (piezas normales) colocadas como una zona lista, más un registro con su tipo y su caja.

### Hecho
- **Edificios:**
  - estudio 20×15, sede 30×22 (12 personas) y edificio propio 40×28 (20 personas); mismos precios;
  - migración 18 → 19: el edificio de las partidas guardadas crece sin mover nada.
- **Piezas nuevas:** `wall_partition`, `wall_glass` y `door_frame` (categoría «Paredes»). La puerta se puede cruzar y no admite nada encima.
- **Salas:**
  - 8 tipos, 3 tamaños y 3 tipos de pared; se colocan como zona generada (`room:…`);
  - las paredes se comparten entre salas y las del edificio cierran la sala;
  - comprobaciones nuevas `room_overlap` y `door_on_wall`;
  - `remove_room`, y deshacer o rehacer con las salas;
  - `roomStatus` dice lo que tiene cada sala y lo que le falta.
- **Distribuciones automáticas:** las paredes se quedan fijas.
- **Dibujo:**
  - todas las paredes en una malla (más una para el cristal), unidas con sus vecinas;
  - suelo teñido por tipo de sala;
  - tocar una pared la selecciona;
  - el zoom máximo crece con el edificio.
- **Interfaz:**
  - Decorar → Zonas → Salas;
  - la oficina llena dice cuántas personas caben y qué edificio viene después, también al intentar contratar;
  - la ventana de mudanza indica cuánto crece la superficie y qué salas permite.

### Pruebas (ejecutadas)
- `tests/sim/rooms.test.ts`: 17 pruebas.
- `tools/e2e/rooms.cjs`: 14/14, con capturas. Añadido a `run-all.sh`.
- Expectativas actualizadas por el cambio intencionado de tamaños:
  - esquema 19 en `pets`, `petCare` y `techgen`;
  - medidas de los edificios en `expansion.cjs`, `bigproduction.cjs` y `layouts.cjs`;
  - tope del catálogo en `office.test.ts`, que cuenta aparte las tres piezas de pared (el tope de 120 muebles sigue igual).
- **Unitarias completas:** 1174/1174.
- **Batería e2e (82 suites):** todas en verde. Detalle en el estado de ROADMAP:
  - 33 suites se repitieron porque el servidor de vista previa se paró por límite de tiempo;
  - `routines` es inestable y pasó al repetirla.
- **Auditoría:** limpia. **webprod:** 13/13. **Primeros minutos:** sin errores.
- **Economía:** sin cambios. Ninguna estrategia del simulador pasa de 9 personas, así que las capacidades nuevas (12 y 20) no alteran sus resultados. Los precios y alquileres son los mismos.
- **No probado** en dispositivos reales.

---

## 2026-12-29 — Coste de los empleados (D-221)

Pedido del titular: en el año 5 estaba endeudado y casi sin salida. Hay que abaratar algo los empleados sin quitar el reto.

### Medido antes de cambiar nada
- Nuevo `tools/sim-runner/staffcost.report.ts`, con escenarios compartidos en `staffcost.ts`. Usa un nuevo gancho diario `onDay` en `career()`.
- Cubre siete tipos de estudio a 5 años con 8 semillas: pequeña, crece, mediana, dos mediocres, contrata 3 pronto, y deuda que rectifica.
- El sueldo por persona se multiplica por 2,3 en cinco años, sobre todo por la fama (+80 %).
- Un estudio mediocre con 5 personas paga en sueldos el 91 % de lo que ingresa, y 3 de 8 partidas acaban en rojo.
- Se compararon tres combinaciones de valores (`SC_BASE`, `SC_LEVEL`, `SC_FAME`).

### Hecho
- `team.salaryBase` 320 → 290, `team.salaryPerLevel` 140 → 125, `economy.salaryFame` 0,8 → 0,55. Nada más cambia.
- Resultados antes y después en `docs/ECONOMIA.md` §5.9 y en D-221.

### Pruebas (ejecutadas)
- `tests/sim/staffcost.test.ts`, 5 pruebas. Con los valores anteriores fallan 3 de 5 (comprobado volviendo a ponerlos).
- Unitarias completas: 1149/1149 con los valores nuevos, antes de añadir las 5 nuevas.
- Informes: `staffcost` (8 semillas), `ecscen` a 5 y 10 años (antes y después), `hr`. Ver ECONOMIA §5.9.
- Sin cambio de formato de guardado: solo cambian valores de configuración. Los sueldos ya pagados no bajan; los nuevos contratos y las revisiones usan la escala nueva.

---

## 2026-12-27 — iPhone horizontal: franja gris y «Menú» fuera de pantalla (D-220)

Captura del titular nada más entrar en la partida. Reproducido simulando la franja (55 px arriba, 59 a los lados, 21 abajo) en 852×393: la barra de secciones necesitaba 360 px y tenía 295, y «Menú» quedaba en 378–426 px sobre una pantalla de 393. Sin franja pero con el indicador de inicio también se pasaba unos pocos píxeles.

### Hecho
- Barra compacta cuando no cabe (se mide al dibujarla y al girar): «Menú» en la barra superior, «Decorar» con las secciones, botones de 40 px como mínimo.
- Color de fondo sólido en la página, para que el navegador tiña su franja con el color del juego.

### Pruebas (ejecutadas)
- `tsc` limpio. Nueva `railfit.cjs`, 15/15: con franja, todo cabe y «Menú» abre el menú; girar y volver; ordenador, iPad y móvil sin franja sin cambios.
- `navigation` 51/51, `uxgoals` 158/158, `menu` 54/54, `b7` 40/40, `ui045` 27/27, `rotatetip` 12/12, `tutorial` 20/20, primeros minutos sin errores, auditoría limpia.
- **Sin probar en un iPhone real:** la franja está simulada, y no sé si el tinte se aplica en todas las versiones de iOS.

---

## 2026-12-27 — Ciclo autónomo 2: rendimiento en partidas largas (D-219)

### Medido
Con la partida del año 9 importada (247 kB): abrir cada panel cuesta 3–43 ms (Historia y Productos son los más caros), un paso de simulación 0,29 ms y el marcador 0,5 ms. El tirón venía del **guardado automático**: 166–210 ms por guardado.

### Hecho
- Una sola compresión por guardado, en lugar de cuatro compresiones y cuatro descompresiones (`CompressedStorage` recuerda los pares ya comprobados).
- El compresor usa números en su diccionario; la salida es la misma bit a bit.
- Guardado: **29–37 ms** (antes 166–210).

### Pruebas (ejecutadas)
- `tsc` limpio; unitarias **1149/1149** (nuevas en `tests/platform/saveCost.test.ts`, 5). Las de coste fallan con el código anterior («expected 4 to be 1») y pasan con el nuevo.
- e2e: `saves` 10/10, `compact` 14/14, `persistence` 11/11, `transfer` 30/30, `hardware` 46/46 (importa la partida 0.45 del año 9), `upgrade-web` 6/6 (de 0.46 publicada a la nueva).
- `downgrade-web` 3/6, **igual con la compilación anterior a este cambio**. Volver de la nueva a 0.46 no puede leer el formato 18: es anterior a D-219 y queda registrado como R-023.

---

## 2026-12-27 — Ciclo autónomo 1: comprar estudios rivales, avisos y respuesta al toque (D-217, D-218)

El titular confirma D-216 y pide trabajar con autonomía (D-217). Auditoría de las capturas de iPhone, iPad y ordenador y de la economía a 20 años.

### Hecho
- **Comprar estudios rivales (R-021):** sistema nuevo `src/sim/systems/acquisitions.ts`, comandos `acquire_rival` / `sell_rival`, caja en la ventana de rivales con confirmación, periódico (`rival_acquired`, `rival_sold`, `sub_release`), historia del estudio y categoría en las cuentas. Calibrado con `tools/sim-runner/acquire.report.ts` en cuatro rondas. La primera daba ×2,4 de patrimonio; la final da entre −3 % y +25 % según cuándo y qué se compre, y perjudica al fabricante de consolas (`ECONOMIA.md` §5.8).
- **Avisos bajo ventanas centradas:** esperan ocultos y salen al cerrar. La batería encontró un caso: el error de importación (respuesta inmediata) quedaba oculto si sustituía a otro aviso. El aviso guarda ahora que es urgente.
- **Respuesta al toque** en chips, pestañas, opciones, tarjetas y botones pequeños. La primera versión usaba `transform` y descolocaba el botón «Ver toda la oficina» al pulsarlo (lo detectó `camera.cjs`); ahora usa `scale`.
- **Resultados:** «Créditos» ya no toca la nota grande.
- **Three.js en un archivo aparte** (123 kB comprimido); el del juego baja de 562 a 439 kB.

### Pruebas (ejecutadas)
- `tsc` limpio; unitarias **1144/1144** (nueva: `tests/sim/acquisitions.test.ts`, 8: precio, condiciones, compra, pagos por nota, mundo idéntico con o sin compra, sin rivalidad, venta, guardado).
- Batería e2e de **80 suites** (nueva `acquire.cjs` 28/28, ordenador y móvil): 75 a la primera.
  - `transfer`: fallo real (corregido); 30/30 tras corregir.
  - `camera`: fallo real del estado pulsado (corregido); 16/16 tras corregir.
  - `story`: 11/11 al repetirla, como `uxgoals` (158/158) y `petcare` (52/52). Coincidieron con una compilación lanzada a mitad de la batería o con carga (medida de rendimiento con 4 procesos a la vez).
  - Auditoría limpia, webprod 13/13, primeros minutos sin errores.
- `uxgoals`, `acquire` y `transfer` repetidas con la compilación final: en verde.
- Informe de decisiones (`decisions.report.ts`, 8 semillas): sin cambios; las opciones «dominantes» siguen siendo contextuales (dependen de la situación), como en revisiones anteriores.

### Riesgos
- Las cifras de la compra son de 2–3 semillas por escenario. La reputación llega a 100 en todos los estudios buenos, así que el requisito de fama solo pesa entre los años 5 y 8.
- Sin prueba en dispositivo real del estado pulsado ni de la caja de compra.

---

## 2026-12-27 — Ajustes de interfaz y creación de juegos (D-216)

### Hecho
- **Presupuesto:** barra gruesa propia (56 px de zona táctil; 48 en móvil horizontal bajo) que se pulsa o arrastra desde cualquier punto con ratón o dedo; la cantidad cambia mientras se desliza; − / + en los extremos; teclado. Mismos escalones redondos.
- **Barra de secciones:** cada botón en su recuadro (72 × 72 px en ordenador y tableta; 64 × 48 en iPhone horizontal; 44–58 × 54 en vertical).
- **Nombres:** 600 nombres originales (20 × 30 temáticas, es/en). 5 ideas sin repetir; «Otras ideas» no repite las anteriores hasta agotar la lista; nombre libre. Lo ya usado en la partida (elegido o escrito) no vuelve. Secuelas con número romano, también en encargos. Sin cambios de guardado.
- **Cuadros (fallo real):** el póster del cohete y el corcho estaban dibujados como parte de las paredes, por eso no se podían tocar. Ahora son muebles de la capa `wall` con su categoría «Cuadros» (más un paisaje enmarcado). Se cuelgan en el fondo o en la izquierda, nunca sobre ventanas; se mueven por las paredes, cambian de pared, se cambian por otro cuadro, se guardan, se duplican y se venden. Sin efectos: la economía no cambia. Esquema 17 → 18 con migración (las partidas antiguas reciben sus dos cuadros donde estaban). Al mudarse, un cuadro que quedaría sobre una ventana se recoloca o va al almacén.
- **Muebles tapados:** sondeo en una sede con 80 muebles: 6 piezas pequeñas no se podían tocar desde la cámara (papelera, cactus, juguetes, cama de mascota, cuadro en caballete detrás de piezas altas). Ahora tocar otra vez la pieza seleccionada elige la de detrás, con aviso. Ningún mueble queda bloqueado por la simulación (todos aceptan moverse a su sitio).

### Pruebas (ejecutadas)
- `npx tsc --noEmit` y `vite build` correctos. Unitarias **1136/1136** (nuevas: `tests/ui/gameNames.test.ts` 13, `tests/sim/wallArt.test.ts` 11).
- Batería e2e de **79 suites** (dos nuevas: `wallart` 32/32 y `gamenames` 32/32, en ordenador y móvil): 76 en verde a la primera. `progression`, `petcare` y `hardware` fallaron porque esperaban el esquema 17 o el presupuesto con − / +; se actualizó lo esperado sin quitar comprobaciones y pasan (15/15, 52/52, 46/46). `wizard` 63/63 con las comprobaciones nuevas de la barra (clic, toque, arrastre con ratón y con dedo, teclado). Auditoría limpia, webprod 13/13, primeros minutos sin errores.
- Pruebas actualizadas por el cambio pedido (no para ocultar fallos): secuela «Turbo 2» → «Turbo II» (`sequels`, `b4`); número de esquema 17 → 18 (`pets`, `petCare`, `techgen`, `hardware`, `petcare`); en `history.test` los dos cuadros cuentan como tamaño fijo de la partida (≈130 B en total), con el mismo límite de 5250 B por juego.

### Riesgos y deuda
- En la sede «campus» la pared del fondo es casi todo ventanal: los cuadros caben sobre todo en la pared izquierda.
- Probado en Chromium emulado (ratón y táctil); falta probar el arrastre de la barra y colgar cuadros en un iPhone y un iPad reales.
- Los cuadros no tienen efecto en el juego (decisión: decoración pura para no tocar la economía). Si el titular quiere que aporten ambiente, habría que medirlo con `npm run sim`.

---

## 2026-12-27 — 0.48.0 publicada en empires.top

- Con autorización del titular («publica en web»): versión 0.48.0 (compilación 4800) desde `despliegue` d346491.
- Sobre la candidata exacta: 1109 unitarias, **77/77 suites e2e**, auditoría limpia en 12 pantallas, webprod 13/13, primeros minutos sin errores, `web-preflight` correcto.
- `production-web` 84a16ab..4887e45 (push normal); `site-check` sobre https://empires.top/ 14/14 en escritorio y móvil.
- Punto de restauración: 84a16ab (0.47.0). Las partidas no cambian de formato (esquema 17).

---

## 2026-12-27 — Rediseño de interfaz, menús y navegación; Decorar desde cero (D-212 a D-215)

### Hecho
- **Navegación única (D-212):** barra de secciones (Estudio, Juegos, Investigar, Industria, Negocio, Decorar, Menú); secciones como paneles junto a la oficina con un solo cuerpo que se desliza; pestañas que recuerdan dónde estabas; «‹ Volver» solo en fichas abiertas desde una pestaña.
- **Decorar (D-214):** panel cuadrado a la izquierda con grupos, fichas de categoría y un solo catálogo con miniaturas voxel; estados claros; «Cambiar por…» con el comando nuevo `replace_item` (6 pruebas); colocación con vista previa y barra flotante; plegar y cerrar.
- **Orientación (D-213):** horizontal primero; vertical compacto con la barra superior en una fila; sugerencia de girar una vez por sesión (`tools/e2e/rotatetip.cjs`); `Info.plist` con iPhone solo en horizontal (iPad todas).
- **Sistema visual (D-215):** superficies sin bordes interiores, color por sección, bloques agrupados, letra algo mayor en pantallas grandes.
- **Fallos reales corregidos:** el regalo de la guía se rechazaba por falta de dinero (prueba nueva en `guide.test`); clic fantasma al tocar la oficina en pantallas táctiles; tarjeta de la guía y de los hitos tapando la píldora del proyecto y «Publicar»; globo del toque largo fuera de la pantalla con la barra abajo; fichas de mascotas saliéndose del panel; barra superior en tres filas en vertical.

### Pruebas (ejecutadas)
- `npx tsc --noEmit` y `npm run build` correctos. Unitarias **1109/1109**.
- Batería e2e (77 suites) sobre el commit 220d9d7: 75 en verde; `routines` falló una vez (encuentro de una pareja en el descanso) y pasó al repetirla; `uxgoals` 160/170.
- Tras los últimos ajustes: `uxgoals` **162/170**, `ui045` 27/27, `routines` 9/9, `rotatetip` 12/12, `b7` 40/40; auditoría **limpia** en 12 pantallas; webprod 13/13; primeros minutos sin errores.
- Pruebas e2e adaptadas a la navegación nueva **sin rebajar comprobaciones** (detalle en D-212): wizard, hardware, b4, b7, play, ui045, uxgoals, identity, business, menu y el «jugador» `lib/player.cjs`.

### Riesgos y deuda
- **Móvil horizontal, «cabe en 1,5 pantallas» (uxgoals):** 8 paneles quedan entre 1,54 y 2,18 pantallas (Equipo 2,11; Mascotas 2,18; Ficha 2,09; Finanzas 1,86; Diario 1,88; Resultados 1,66; Investigar 1,68; Avisos 1,54). Antes pasaban porque D-210 partía cada ventana en páginas; con D-212 el contenido se desliza. **Decidido por el titular (2026-12-27): se acepta que se deslicen en horizontal.** `uxgoals` mantiene el límite en vertical e imprime la medida en horizontal como dato: **158/158**.
- La orientación de la app iPhone (solo horizontal) es una propuesta: no se ha compilado en Xcode (no hay Mac en este entorno).
- La batería e2e tarda unos 60 minutos; recompilar mientras corre puede provocar fallos falsos.

---

## 2026-12-26 — Integración en `despliegue` y versión candidata 0.47.0

- **Integración** autorizada por el titular: `despliegue` avanzó por fast-forward hasta `desarrollo` (2e09828). Comprobado desde `despliegue` antes de subir: compilación de producción, unitarias 1102/1102, e2e play 21/21, transfer 30/30, b7 40/40 y webprod 13/13.
- **Versión 0.47.0** (compilación iOS 4700; Android `versionCode` 4700, calculado desde `package.json`), a petición del titular: `package.json`, `package-lock.json` y el proyecto de Xcode.
- **Publicada en empires.top** con autorización del titular: candidata desde `despliegue` 3509e99 (bundle `c07e1418…`), comprobada (webprod, play, persistence, primeros minutos), enviada a `production-web` (84a16ab, push normal). Web real: `site-check` 14/14 en escritorio y móvil. iOS sin compilar.

---

## 2026-12-26 — Notas del iPhone (D-203): bloques 7 (interfaz) y 8 (personajes), y batería final

### Hecho (D-210, D-211)
- **Ninguna ventana se desplaza:** `src/ui/windowPager.ts` parte la ventana que no cabe en páginas («‹ 2 / 3 ›»), con título, × y botones principales siempre a la vista. Solo oculta (no reconstruye): lo escrito o elegido no se pierde. Vuelve a partir al abrir un «Más», al girar y cuando algo crece dentro.
- **44 px también con ratón** (antes, solo en táctil); ningún tamaño de letra cambiado.
- **«‹ Volver»** a la ventana de la que venías, en su página; las pestañas comparten la vuelta; la × cierra todo. Se conservan la página al reconstruir, la pestaña de Historia/Rivales y el plan de un juego cerrado sin empezar (120 días).
- **Estudio en móvil horizontal** en dos columnas (tareas | todos los destinos), en una sola página. **Equipo:** los candidatos antes de la sección de RR. HH.
- **Avisos:** una negativa que responde a un toque, y una importación rechazada, salen al momento en vez de esperar detrás de otros.
- **Traje** en la ropa (y en algunos candidatos con gestión ≥ 4, sin sorteos nuevos). **Personajes hechos a mano:** `src/content/customCharacters.ts`, vacío; guía en `docs/PERSONAJES.md`; datos de prueba solo en `tests/fixtures`.

### Resultados reales
- **Auditoría ampliada antes de arreglar** (iPhone vertical y horizontal, iPad, ordenador): 24 ventanas se desplazaban y 88 botones medían menos de 44 px en ordenador. Después, limpia.
- **Unitarias:** 1102/1102 (nuevas `suit.test`, `customCharacters.test` y dos casos en `toastQueue.test`, que fallan antes).
- **Primera batería completa** (76 suites, con los bloques 7 y 8): 10 suites fallaron. Causas: el «jugador» de las pruebas no pasaba página antes de abrir un «Más» (label, business, research, hr, pets); la ventana de resultados se salía de la pantalla en un móvil pequeño (fallo real del paginador); el Estudio horizontal pasaba a 3 páginas y Equipo dejaba a los candidatos en la 2.ª en portátil (uxgoals, «dos toques»); la caja del segundo equipo no iba a su página (b6); una importación rechazada esperaba detrás de otro aviso (transfer); las zonas listas se desplazaban en el panel de decorar (auditoría). Todo arreglado en el juego o haciendo que el jugador de las pruebas pase página como una persona; **ninguna comprobación eliminada ni rebajada**.
- **Batería final, sobre el código definitivo:** compilación (`npm run build`) correcta; unitarias **1102/1102**; e2e **76/76 suites** en verde (incluidas b1 a b8); auditoría de interfaz **limpia en las 12 pantallas** (0 incidencias, 0 errores de página); webprod 13/13; primeros minutos sin errores.
- **Simulaciones finales** (`years`, `money5`, `hr`): la economía no cambia con los bloques 6–8 (mismo dinero que tras el bloque 5 en K, Q, D y A; comparado también con 3 semillas contra el commit del bloque 5, idéntico). Algo nuevo cada año del 1 al 5 en todas las semillas.

### Riesgos y deuda
- El paginador es general: una ventana nueva con una lista muy larga se partirá en muchas páginas (Ayuda: hasta 22 en móvil horizontal). Mejor que desplazar, pero conviene acortar textos largos.
- Con la caja de un «Más» en otra página, el jugador debe pasar página antes de abrirlo (como en las pruebas).

### Próxima tarea
Probar en el iPhone real (lista en el informe final) y decidir la integración en `despliegue`.

---

## 2026-12-26 — Notas del iPhone (D-203): bloque 6, tutorial y guía

### Hecho (D-209)
- **Primera pieza gratis:** en el paso de decorar, la tienda marca «Gratis» lo que cuesta hasta 600 € (no puestos); colocarlo no cobra. Una vez, solo con la guía, y vendido no devuelve nada.
- **Una caja por hito:** mudanza posible, investigación, hardware y segundo equipo. «Llévame» abre el sitio; «Ahora no» la guarda. Partidas antiguas: los hitos pasados cuentan como vistos.
- **Lista de tareas** en el Estudio (hasta 3, botones de 44 px; en fila en pantallas bajas).

### Resultados reales
- **Unitarias:** 1094/1094 (nueva `guide.test`, 4/4 fallan en el commit anterior). Una prueba de tipografía falló al principio por usar «» en inglés; corregido el texto, no la prueba.
- **e2e:** b6 56/56 (4 pantallas), tutorial 20/20, b3 24/24, uxgoals 170/170, navigation 51/51.
- **Capturas** revisadas en las 4 pantallas. Arreglado al verlas o medirlas: en ordenador los botones de la caja medían menos de 44 px; en móvil horizontal la lista de tareas hacía el Estudio más alto que 1,5 pantallas (uxgoals), ahora van en fila; en horizontal la tienda abre plegada (la prueba toca la categoría, como haría el jugador).

### Riesgos y deuda
- El regalo es dinero (≤600 €, una vez); no se ha medido con el simulador porque los bots no siguen la guía.

### Próxima tarea
Bloque 7: interfaz sin scroll y navegación pulida.

## 2026-12-26 — Notas del iPhone (D-203): bloque 5, progresión de los años 1 a 5

### Hecho (D-208)
- **Algo nuevo cada año:** plataformas y encargos de editoras esperan al año 2, otros territorios al 3, el sello al 4 y la superproducción se presenta en el 5. Antes, de los años 3 a 5 solo llegaban temas y ordenadores (medido con `years.report.ts`).
- **Cinco tamaños:** Minijuego (nuevo), Pequeño, Mediano, Gran producción y Superproducción, con su explicación en el plan. El precio pasa a su propia pantalla.
- **Encargos que crecen** con el equipo (trabajos y clientes más grandes, misma paga por trabajo).
- **Tecnologías en su momento:** aviso «Nueva tecnología: X. Con esto podrás…», el ordenador la presenta y la investigación la pone primero con «Nuevo».

### Resultados reales
- **Unitarias:** 1090/1090. Nuevas: `ladder.test` (4 de 5 fallan antes), `contractsGrow.test` (2 de 3 fallan antes), `techMoments.test`. Actualizadas con la comprobación del año: `label.test`, `superproduction.test`. `history.test`: 5200 → 5250 B por producto (5210 medidos; mismas claves, otra trayectoria). `hr.test`: 10 → 20 carreras con las mismas reglas (ver D-208).
- **e2e:** b5 31/31; tree 12/12, wizard 54/54 (actualizado: el tamaño se elige por su nombre y el precio va en otra pantalla), play 21/21, profiles 4/4, b4 26/26, bigproduction 10/10, tutorial 20/20, progression 15/15, funds 24/24, compact 14/14, contracts 10/10.
- **Capturas** en iPhone vertical y horizontal, iPad y ordenador, revisadas. Arreglado al verlas: en horizontal la explicación del tamaño no cabía junto al precio (ahora van en pantallas distintas); en ordenador los botones de tamaño medían 40 px (ahora 44).
- **Medidas** en `docs/ECONOMIA.md` §5.8.

### Riesgos y deuda
- Las grandes producciones no llevan año mínimo: con año 3 dejaban de compensar (`bigProduction.test`).
- Los bots del simulador no investigan; la superproducción se presenta en el año 5, pero empezarla sigue pidiendo la herramienta, la sede y 8 personas.
- Con el equipo «dos equipos» el dinero mínimo baja a −8,7 k en una semilla (encargos más largos).

### Próxima tarea
Bloque 6: tutorial y guía.

## 2026-12-26 — Notas del iPhone (D-203): bloque 4, crear y cuidar juegos

### Hecho (D-207)
- **Creación por pantallas que caben:** ningún paso desplaza en iPhone vertical u horizontal, iPad ni ordenador. Botones «−» y «+» en lugar de barras; las cuadrículas largas pasan página con ‹ ›.
- **Juego nuevo o secuela, lo primero.** La secuela rellena mundo y nombre y se salta el tema.
- **El ordenador lo enseña todo,** con lo recomendado primero y su motivo.
- **Ventana «Cuidar un juego»:** por juego, ganancia estimada, fama, coste, días y botón. Las reediciones de clásicos van aparte.
- **Solo juegos del último año** para parches, DLC y adaptaciones.
- **Más efecto, medido:** cuidar juegos pasa de −10,8 % a −3,9 % de dinero a 2 años frente a hacer solo juegos, con +51 % de fama; gana en 3 de 12 semillas (`docs/ECONOMIA.md` §5.7).
- **Resumen al acabar las ventas:** aviso discreto en la bandeja; gráfica y beneficio o pérdida; se puede releer en «Tus juegos».
- **Fallos encontrados de paso:**
  - la cabecera tapaba la «×» de la creación en iPhone horizontal (`play.cjs`);
  - mis reglas nuevas no chocan con el ‹ › del fundador (comprobado).

### Resultados reales
- **Unitarias:** 1080/1080. Las 4 nuevas (`tests/sim/care.test.ts`) fallan antes y pasan después.
- **e2e sobre la compilación final:**
  - b4 26/26 (en 0.46 falla: desplazamiento, barras, sin «nuevo o secuela»); wizard 51/51; play 21/21; b3 24/24.
  - Antes de los últimos retoques de estilo: products 10/10 (con una comprobación nueva), platforms 12/12, bigproduction 10/10, tree 12/12, sequels 10/10, funds 24/24, progression 15/15, creative 8/8, compact 14/14, deals 7/7, topics 12/12, lessons 16/16, profiles 4/4, fame 7/7, features 7/7, hardware 46/46, economy 18/18, collection 10/10, contracts 10/10, pause 19/19, team 14/14, tutorial 20/20, twogames 7/7, story 11/11, sound 12/12, b1 20/20, desktop 15/15.
- **Capturas** en iPhone vertical y horizontal, iPad y ordenador, revisadas. Arreglado al verlas: botón cortado en la ventana de cuidar (horizontal), motivo de la recomendación oculto, «×» sobre una pestaña.

### Riesgos y deuda
- `gallery.cjs` (fuera de `run-all`) falla al principio igual que en 0.46: busca un botón del creador de fundador que ya no existe.
- El gesto rápido de `b3` dependía de la velocidad de la máquina; ahora se simula como un gesto real.
- La ganancia estimada de un juego recién lanzado, sin semanas de ventas, sale «pocas ventas extra».
- La recomendación del ordenador es una regla sencilla; puede no ser la mejor jugada.

### Próxima tarea
Bloque 5: progresión de los años 1 a 5.

## 2026-12-26 — Notas del iPhone (D-203): bloques 1 a 3

### Hecho
- **Bloque 1, fallos (D-204):**
  - subir el sueldo pasa siempre;
  - el motivo de un botón que no hace nada sale debajo de él;
  - la oficina sigue el tamaño real al girar;
  - las fichas paran el tiempo;
  - «Año 4 · Día 212» junto al dinero;
  - los avisos duran lo que tarda en leerse su texto.
- **Bloque 2, equipo y sueldos (D-205):**
  - sin negociación;
  - subidas automáticas por valía y por coste de la vida (3 % al año), en un solo aviso;
  - marchas solo con motivo, aviso de cuatro semanas y un botón que lo arregla.
- **Bloque 3, decoración (D-206):**
  - arrastrar con el dedo;
  - baldosas verdes donde cabe la pieza;
  - guardar cualquier pieza;
  - efectos en palabras al colocar;
  - seis zonas listas a precio de catálogo, usando lo guardado primero;
  - la tarjeta de la guía no tapa lo que pide tocar.
- **Fallo encontrado de paso:** un aviso importante que esperaba un toque bloqueaba todos los siguientes (lo destapó `tabletop`, 42/44). Ahora cede el sitio cuando llega otro.

### Resultados reales
- **Unitarias:** 1075/1075 antes del bloque 3, y las nuevas de zonas (10) en verde.
- **e2e por bloque** (sobre la compilación de cada bloque):
  - b1 20/20; hr 49/49; petcare 52/52; uxgoals 170/170;
  - funds 24/24 (ahora lee también el motivo junto al botón);
  - b3 24/24 (dos veces); decor 10/10; editor 73/73; layouts 30/30;
  - tabletop 44/44 (tras el arreglo de avisos); tutorial 20/20.
- **Reproducido antes de arreglar, en la compilación 0.46:**
  - b1 daba 12/19;
  - la tarjeta de la guía tapaba el catálogo de decorar en 3 de 4 pantallas;
  - colocar una zona no completaba el paso «decora» (prueba unitaria que fallaba).
- **Medidas del bloque 2:** `docs/ECONOMIA.md` §5.6.

### Riesgos y deuda
- Con inflación del 3 %, los estudios grandes acaban con algo más de dinero a 10 años: ECB, de 7,6 a 8,1 M. Es una palanca para el titular.
- Ignorar los avisos de marcha sigue saliendo de media un 10 % más rico en un escenario, con mucha variación, como en 0.46.
- Al elegir una pieza, la vista se reencuadra porque cambia la barra inferior.
- En el iPhone horizontal la habitación se ve pequeña con el catálogo abierto. Queda para el bloque 7.

### Próxima tarea
Bloque 4: crear y cuidar juegos.

## 2026-12-25 — Versión candidata 0.46.0 y dos ramas permanentes

### Hecho
- **R-021 y R-022:** la fama exige y la fórmula cansa (D-200); temas avanzados por número de juegos o experiencia (D-201). Medido a 10 y 20 años (`docs/ECONOMIA.md` §5.5).
- **Versión 0.46.0, compilación 4600:** en `package.json` y en el proyecto de Xcode. `sync-version.cjs` confirma iOS y Android.
- **Ramas (D-202):** se crea `desarrollo` con los 34 commits de `claude/friendly-ptolemy-klybh8` y se sube con push normal; `despliegue` se integra con fast-forward. `production-web` se conserva como canal técnico de Hostinger, por decisión del titular. Las ramas antiguas no se han borrado.
- **Documentación:** `docs/RAMAS.md`, `docs/PRUEBAS_0.46.md` y `docs/VALIDATION_0.46.md`, nuevos. Actualizados `CLAUDE.md`, `README.md`, `DEPLOY_WEB`, `IOS_RELEASE`, `CONTINUAR_DESARROLLO`, `RELEASE_CHECKLIST`, `ROADMAP`, `DECISIONS` y `GAME_DESIGN` §40.7.

### Resultados reales
- **Unitarias:** 1060/1060.
- **e2e:** `run-all.sh` (63 guiones). `topics` falló 2 comprobaciones porque su preparación usaba 12 juegos y daba por hecho que abrían todos los temas: ahora usa 24 y da 12/12. `uxgoals` falló 1 comprobación por sincronización (una decisión del juego abrió encima del menú) y en las dos repeticiones dio 170/170. El resto, en verde a la primera.
- **Auditoría:** limpia. **webprod:** 13/13. **firstminutes:** 0 errores.
- **iOS:** `npx cap sync ios` correcto (4 plugins, sin cambios en archivos versionados). No se puede compilar en Linux.

## 2026-12-25 — Revisión de economía, progresión y desbloqueos (EC1–EC6, commits locales, sin publicar)

**Qué:**
- **Diagnóstico medido antes de tocar nada** (`econdiag.report.ts`): las ventas apenas dependían de la nota y un juego pagaba un año de gastos.
- **Economía:** ventas reescaladas y más sensibles a la nota (D-196); mercado que madura (D-194); expectativa técnica por generación (D-193).
- **Mascotas** caras de adoptar y baratas de mantener (D-195).
- **Conocimiento:** know-how de la empresa con especialidad, y 5 tecnologías y 7 temas ligados a la experiencia (D-197).
- **Seis etapas** con migración 16 → 17 (D-198).
- **Rivales** con camino tecnológico (D-199).
- **Finanzas:** gastos fijos frente a puntuales y previsión del mes.
- **Herramientas:** escenarios A–G en `ecscen.report.ts`; estrategias de bots prudentes y con plazos según el equipo en `careers.ts`.

**Medidas:** `docs/ECONOMIA.md` §5. A 10 años: B 8,57 M, D 8,92 M, C′ 5,76 M, E 3,74 M, A 3,43 M, F 3,35 M, C 0,81 M. A 20 años: B 23,3 M, E 22,5 M, A 6,6 M.

**Pruebas:**
- Vitest: 1057/1057.
- Nuevas: `knowhow.test.ts` y `ecProgress.test.ts`. Ampliadas: etapas, esquema 17 y la migración del recuerdo y el titular.
- Dos pruebas de no-dominancia pasan a 10 semillas con los mismos límites; por qué, en §5.3.
- e2e nuevo `economy.cjs` (18/18). `hardware.cjs` importa el guardado real de 0.45 por el menú.
- e2e en la compilación final: research, tree, finance, topics, wizard, saves, progression, industry, platforms, menu, ui045, uxgoals (170/170), hardware (46/46), pets, petcare, compact y economy en verde; audit limpio; webprod 13/13; firstminutes sin errores.
- `uxgoals` fallaba desde la actualización de hardware: Juegos en móvil apaisado ocupaba 1,52 pantallas. La causa era la rejilla de la cabecera lateral, que dejaba unos 210 px vacíos al final de cada ventana. Arreglado; ahora ocupa 1,08 pantallas.

**Riesgos:** R-021 (saturación tardía) y R-022 (temas que se abren pronto). Rendimiento de la simulación +10 % en una carrera de 10 años.

## 2026-12-25 — Progresión tecnológica e industria del hardware (HW1–HW7, commits locales, sin publicar)

**Qué:**
- Árbol ampliado con 4 ramas y nivel 3 (D-183), etapas del estudio (D-184) y generaciones G1–G6 (D-185).
- Motores básico, Vértice y propio con versiones y licencias (D-189).
- Diseñador, desarrollo y lanzamiento de consolas (D-186), mercado por públicos (D-187), compañías con hardware (D-188) y ecosistema (D-190).
- Interfaz: Juegos › Industria, Estudio › Hardware, bloque del motor, elección de motor en el asistente, celebración de la primera consola, laboratorio de hardware y pieza de museo (D-192).
- Medición económica con escenarios A–G y calibración (D-191). Detalle en `docs/HARDWARE.md` §12.

**Errores que encontró la medición (y se corrigieron):**
- La consola se reconstruía con piezas de la generación nueva al lanzarse.
- El precio recomendado estaba por debajo del coste tras la tienda.
- Las consolas no envejecían.
- No había coste fijo de producción.
- La primera consola del estudio tenía más marca que los fabricantes veteranos.
- Se fabricaba en números rojos.
- «Marketing tecnológico» no hacía nada; ahora la campaña de lanzamiento llega un 30 % más lejos.
- «Compatibilidad hacia atrás» prometía más de lo que hacía; el texto se ha corregido.

**Guardados:**
- Esquema 16, con migración desde el 15 (solo campos opcionales).
- Partidas reales creadas con el código de 0.44.0 y 0.45.0 (`tests/fixtures/save-v15-*`): cargan, conservan el estudio, juegan 400 días y se vuelven a guardar idénticas.
- El identificador `top.empires` no cambia.

**Pruebas:** ver la sección de pruebas de la entrega final; los resultados de e2e se anotan abajo.

## 2026-12-25 — Pulido tras partidas reales (sobre la UX, commits locales, sin publicar)

**Qué:**
- Cuatro partidas en la interfaz real con un bot de tres estilos (nuevo, normal y malas decisiones) y un estudio de 4 años importado.
- Hallazgos en `docs/PULIDO.md`, separando lo comprobado de lo que es opinión.
- Seis mejoras con un commit y una prueba cada una (fallaba antes, pasa después):
  - tutorial que no se atasca (D-177);
  - avisos de progreso al día (D-178);
  - «Comprar un escritorio» (D-179);
  - créditos con nombre (D-180);
  - aviso de agotamiento útil (D-181);
  - catálogo plegado (D-182).
- Herramienta nueva: `tools/sim-runner/pulido.report.ts` (frecuencia de preguntas y partida de 4 años como guardado).

**Sin cambios** de equilibrio ni de formato de guardado; sin dependencias nuevas.

**Pruebas (ejecutadas en esta sesión):**
- `tsc` limpio; compilación correcta.
- 997/997 pruebas unitarias.
- Batería e2e completa (`run-all.sh`, 70 pruebas): 69 pasan a la primera, con la auditoría de interfaz limpia, `webprod` 13/13, `firstminutes` sin errores y `uxgoals` 170/170.
- `story` falló 2 comprobaciones por tiempo, una vez de cada dos: llegaba una pregunta (una crítica) justo antes de tocar la estantería.
  - Se corrigió la prueba pausando el reloj antes del toque, sin cambiar lo que comprueba.
  - Después pasó 3/3.
- Repetición de la partida 1 en móvil vertical: 2 juegos, 0 errores. Avisos de progreso en orden («Mitad», «Ya se ve el final», «Producción terminada»). La guía avanza a publicar y decorar.
- Repetición de la partida 3 en móvil vertical: 5 juegos, 0 errores. El aviso nombra a quien está agotado («A Alex…», «A Olivia…»).
- Partida de 4 años en portátil y móvil: recarga en el mismo día; 0 errores.

**No comprobado:**
- el sonido (el navegador de pruebas no tiene audio);
- el rendimiento con GPU real;
- dispositivos físicos.

**Pendiente del propietario:** Q-015 (economía a largo plazo, R-018) y Q-016 (dificultad); D-169 a D-182; Q-014.

## 2026-12-25 — Simplificación de la interfaz (sobre 0.45.0, commits locales, sin publicar)

**Qué:** análisis con capturas y medidas «antes» (3 tamaños, jugador nuevo y partida avanzada), diseño y
6 pasos de implementación con un commit cada uno (HUD y navegación; avisos; panel del proyecto y crear
juego; equipo, finanzas y tecnología; menú y resto de ventanas; tutorial), más dos commits de
comprobación (e2e al día, prueba `uxgoals`, ventanas en horizontal y recorrido del jugador nuevo).
Todo el detalle en `docs/UX_SIMPLIFICACION.md`; decisiones D-169 a D-174 [PROPUESTA].

**Sin cambios** en simulación, equilibrio ni formato de guardado; sin dependencias nuevas. La única
preferencia nueva es de interfaz (`localStorage` `empires.ui.more`, apartados abiertos).

**Pruebas:** `tsc` limpio; 990/990 unitarias; batería e2e completa con la nueva prueba de objetivos;
auditoría de interfaz limpia (lo que hay dentro de un apartado cerrado ya no cuenta como «fuera de
pantalla»); recorrido del jugador nuevo hasta el primer juego en los tres tamaños (11 toques, 0 errores).
Las e2e llegan a cada función por la ruta del jugador (`tools/e2e/lib/player.cjs`).

**Errores encontrados al comprobar y corregidos:** pasar de una ventana que pausa a otra que no dejaba
el tiempo parado; las voces del equipo, los temas nuevos y los objetos guardados al vender una mesa
iban a la bandeja sin verse; una nota del tutorial tapaba el botón de cerrar los resultados; pasos del
plan y «Cambiar» por debajo de 44 px.

**Límites conocidos:** ver §6 de `docs/UX_SIMPLIFICACION.md` (9 controles en ordenador con el botón del
2.º equipo; contratar en móvil a 3 toques; velocidad en ordenador a 2 clics; Safari/Firefox y móviles
reales sin probar).

## 2026-12-23 — 0.45.0: pendientes cerrados antes de la revisión (sin publicar)

Encargo del titular: estabilizar la e2e de mascotas, revisar `tech_shortcut`, repetir todas las pruebas y preparar la validación en Mac. Publicación no autorizada.

### Hecho
- **Mascotas (D-167):** dos fallos intermitentes, reproducidos con una versión instrumentada de la prueba. Los dos existían ya en 0.44.0.
  - **Toque sobre Nico:** el fundador oculto se llevaba el toque, porque three.js lanza el rayo también contra mallas ocultas. `pick()` y el doble clic ignoran ahora lo que no se ve.
  - **«Llamar»:** Nico iba a donde estaba el fundador al llamarlo. Ahora le sigue durante 10 s de mundo si el fundador se aleja.
  - La comprobación de «Llamar» comparaba con la posición final del fundador. Ahora compara con su posición cuando Nico ya ha llegado.
  - Dos comprobaciones deterministas nuevas, que fallan en 0.44.0 y pasan en 0.45.0. Sin esperas añadidas y sin ampliar tolerancias.
- **`tech_shortcut` (D-168, Q-014):**
  - sonda reproducible `tools/sim-runner/techShortcut.report.ts`, con resultados en `docs/balance/tech-shortcut-0.45.txt`;
  - escenario `team-ready` en el detector (publica cuando el juego está listo);
  - equilibrio **sin cambios**: la corrección probada para la base sólida la hace dominante cuando sobra tiempo, así que la decisión es del titular.
- **Validación pendiente:**
  - `docs/VALIDATION_0.45.md`, con los pasos exactos para el Mac (sync, Xcode, `top.empires`, instalación y actualización) y para un Android real;
  - `npx cap sync ios` ejecutado en Linux: el `capacitor.config.json` generado ya dice `top.empires`, y ningún archivo versionado cambia.

### Pruebas (todas ejecutadas el 2026-12-23 sobre el código del commit `05c2cf3`; los commits posteriores solo cambian documentación)
- `tsc` limpio; `npm run build` correcta.
- Unitarias: 116 archivos, **984/984**.
- e2e Chromium, `run-all.sh`: **66/66 suites a la primera** (1184/1184 comprobaciones), `audit` limpia, `webprod` 13/13 y `firstminutes` 0 errores. `pets` 52/52 dentro de la batería, y 52/52 también aislada (rendimiento 1,38 ms frente a 1,34 ms sin mascotas).
- Guardados, migraciones e importación/exportación:
  - `saves` 10/10, `persistence` 11/11, `compact` 14/14, `transfer` 30/30;
  - `upgrade-web` de 0.44.0 a 0.45.0: 6/6; `downgrade-web`: 6/6;
  - unitarias de plataforma y guardado: 58/58.
- Detector:
  - con 8 semillas, el informe se regenera con `team-ready`, y los demás escenarios dan exactamente lo mismo que antes;
  - con 16 semillas, ninguna decisión sale hueca ni dominante en todos los escenarios, y los existentes coinciden con la auditoría;
  - nuevo con `team-ready`: `scope_idea` sale como `add = add_time` (el plazo no cuenta si se publica al estar listo) y `polish_plan` con «probar» dominante (4 semillas, ya aceptado como contextual).
- Android: `assembleDebug` y `bundleRelease` correctos. El APK declara `top.empires`, 4500 y 0.45.0. **No se ha instalado** en ningún teléfono.

### Limitaciones conocidas
- **iOS no está validado**: no se ha compilado (hace falta un Mac con Xcode 26).
- No se ha probado en Safari/WebKit, Firefox ni en dispositivos reales.
- Q-014 («Base sólida») está pendiente del titular.

---

## 2026-12-22 — 0.45.0 «Base sólida» (rama de desarrollo, sin publicar)

Encargo del titular: «EMPIRES 0.45 — BASE SÓLIDA». Implementación autorizada; publicación no.

### Hecho
- **A5 + E4 Decisiones** (D-157, D-158): detector reproducible (`tools/sim-runner/decisionAudit.ts`); corregidas gran idea «guardarla», refactorización completa, mesa pequeña de la feria y prueba de visión. Informe final con 8 semillas: ninguna decisión siempre dominante (`docs/balance/decisions-0.45.txt`).
- **E3 Guardados** (D-159): ranuras rápidas compactas (LZW propio, síncrono), escritura verificada, sin espacio → se sacrifica solo la copia más antigua, avisos en pantalla y en el menú; copia duradera y exportación en JSON plano.
- **E6 Registro de errores** (D-160): últimos 30, local, informe para copiar o exportar.
- **D9 Vocabulario** (D-161): una palabra por tramo de nota.
- **A8/D1, D2, D3, D4** (D-162): HUD compacto ≤ 400 px, iconos con nombre y pulsación larga, matraz para investigación, bandeja de 30 avisos, panel del proyecto con indicadores y frase del responsable.
- **D8 Accesibilidad** (D-163): texto en 3 niveles, movimiento reducido, estados con símbolo.
- **E2 + E5 + A9** (D-164): `EmpirianActor` y el menú de mascotas en sus módulos; selector de navegador para las e2e y `matrix.sh`; escena de rendimiento con mascotas y juguetes.
- **Versión** (D-165): 0.45.0, iOS/Android 4500. Esquema 15 sin migración nueva.
- **A1** (Q-013 → D-166): el propietario eligió «empires.top»: identificador **`top.empires`** en Android e iOS (antes `top.expires.empires`, nunca publicado). APK de depuración compilado con `package top.empires`, 4500, 0.45.0; iOS sin compilar (sin Mac).

### Pruebas ejecutadas (resultados exactos)
- Unitarias e integración: **116 archivos, 984/984** (`npx vitest run`).
- `tsc --noEmit` limpio; `npm run build` correcto.
- e2e Chromium: las 66 suites de `run-all.sh` (`ui045` incluida), más `audit`, `webprod` y `firstminutes`, en verde. Cuatro (expansion, pause, twogames, business) fallaron en la primera pasada **por carga** (otra compilación y otra e2e en paralelo: una decisión aparecía antes del clic) y pasaron completas en serie con la máquina libre. La auditoría de interfaz encontró las etiquetas nuevas a 10 px (mínimo 11): corregido, «audit clean».
- Guardados: `compact` 14/14, `saves` 10/10, `persistence` 11/11, `transfer` 30/30 (importar/exportar), `upgrade-web` 6/6 (0.44 → 0.45), `downgrade-web` 6/6 (0.45 → 0.44 → 0.45), `webprod` 13/13.
- Mascotas/oficina: `pets` 48/48, `petcare` 52/52, `tabletop` 44/44, `editor` 73/73, `navigation` 51/51.
- Matriz: Chromium 8/8 suites; WebKit y Firefox **SKIP** (no instalados).
- Rendimiento: sin regresión frente a 0.44.0 (`DEVICE_TESTING.md`).

### Auditoría final (2026-12-23, sin cambios de código)
- `tsc` limpio; unitarias 116 archivos, 984/984; build correcta.
- `run-all.sh`: 64/66 a la primera. `story` (una decisión llegó justo antes del clic) pasó 11/11 dos veces aislada y 11/11 en 0.44.0; `pets` («Llamar») falla también en el 0.44.0 publicado: intermitencia anterior. `audit` limpia, `webprod` 13/13, `firstminutes` 0 errores, `upgrade-web` 6/6, `downgrade-web` 6/6.
- Detector: con 8 semillas el informe se reproduce exactamente. Con 16, ninguna decisión es siempre dominante; nuevo: `tech_shortcut` casi igual entre «hacerlo bien» y «base sólida» en `direction-deep` (lógica sin cambios en 0.45; pendiente para la próxima versión).
- iOS: `ios/App/App/capacitor.config.json` (generado, fuera de git) conserva el identificador antiguo hasta ejecutar `npx cap sync ios` en el Mac.

### Limitaciones conocidas
- Nada probado en Safari, Firefox ni dispositivos reales.
- `pets.cjs` tiene una comprobación sensible a tiempos (toque a Nico en el teléfono, medida de rendimiento): falló 2 de 4 pasadas en el desarrollo y pasó 48/48 en la pasada final y en 0.44.
- Ranuras manuales compactadas: 0.44 las ve dañadas si se vuelve atrás (no se pierden).
- La bandeja de avisos vive en la sesión (no se guarda en la partida).

## 2026-12-22 — 0.44.0 «Cuidado de mascotas» (P1–P5, rama de desarrollo)

Encargo del titular: «EMPIRES 0.44.0 — Actualización de mascotas y cierre de versión» y, después, la publicación en Hostinger autorizada expresamente.

### Hecho
- **P1 Simulación** (D-155):
  - nueve objetos en una capa nueva `pet`, que se pisa y nunca corta caminos ni queda encajonada;
  - `syncPetItems` recoloca o guarda los que dejan de caber tras una distribución, una mudanza o al cargar;
  - planificación con juguetes, cuencos y camas por especie y tamaño, horas, rutinas, costumbre y repetición penalizada;
  - premios (uno por semana), «Jugar», cariño gradual hacia una persona con decaimiento y limpieza, y caracteres nuevos;
  - ánimo que tiende a un nivel cómodo en lugar de caer a cero;
  - esquema 15.
- **P2 Render:**
  - modelos voxel (`src/render/models/petItems.ts`);
  - poses de jugar, tirar de la cuerda, comer y pedir; tumbarse sobre el cojín de la cama;
  - juguetes que botan, ruedan y se mueven mientras juegan; reacciones con hueso y corazón;
  - iconos de hueso y pelota.
- **P3 Interfaz:**
  - ficha con vínculo, favoritos, Premio (con los días que faltan) y Jugar;
  - Decoración ▸ Mascotas con los objetos y para quién es cada uno.
- **P4 Cierre:**
  - e2e nueva `tools/e2e/petcare.cjs`: compra con el flujo normal, uso por iniciativa propia, premio, juego, ficha, distribución, guardar y recargar, exportar e importar en otro contexto, partida 0.43 importada y rendimiento;
  - ganchos de prueba `saveNow`, `checksum`, `activeToys` y `bed` en la instantánea;
  - versión 0.44.0 (iOS y Android 4400).

### Problemas encontrados por las pruebas y corregidos
- Los objetos comprados seguidos quedaban apiñados y encajonaban los juguetes, y entonces «Jugar» no hacía nada. Ahora cada objeto necesita una casilla libre al lado y no puede quitársela a su vecino.
- Un día de juego dura 3 s reales. La bajada diaria de ánimo de 0.43 exigía atención constante; «un premio al día» permitía un premio cada 3 s y la afinidad se formaba en segundos. Se recalibró: el ánimo tiende a un nivel cómodo, hay un premio por semana y el cariño tarda semanas de juego en formarse y meses en perderse.
- Bigotes casi nunca usaba sus cosas porque huía de los perros que había junto a ellas. Ahora, al apartarse, tiende a ir a su ratón o a su cuenco.

### Pruebas cambiadas, con su motivo
- `pets.test.ts`: esquema 14 → 15.
- `office.test.ts`: tope del catálogo de 110 a 120 (nueve objetos nuevos).
- `pets.cjs`: caracteres nuevos pedidos por el titular y botones Premio y Jugar en la ficha.
- `petCare.test.ts`: las suyas (premio semanal, ánimo cómodo, cariño en semanas).

### Verificación (ejecutada)
- `tsc` limpio.
- **Pruebas unitarias 939/939** (111 archivos).
- **Batería e2e completa** (`run-all.sh`, Chromium):
  - 63 bloques correctos, 1091/1091 comprobaciones; auditoría limpia, `webprod` 13/13, primeros minutos sin errores;
  - `pets` falló 6/48 por los caracteres antiguos; corregida y repetida sola, 48/48;
  - `petcare` 52/52 (portátil y teléfono).
- Rendimiento con 25 Empirians, 4 mascotas y 9 objetos: 1,59 ms por fotograma frente a 1,06 ms sin ellas.
- Android: `cap sync` + `assembleDebug`, APK de 4,9 MB que lleva 0.44.0.
- **iOS:** solo se actualizó el número de versión del proyecto; compilarlo necesita macOS y Xcode.
- **Transferencia:** exportar en un contexto de navegador e importar en otro limpio trae mascotas, objetos y cariño intactos, y una partida 0.43 se abre. **No probado:** transferencia real entre dos dispositivos físicos, ni Safari o Firefox.

### P5 Publicación (autorizada expresamente por el titular)
- **Copia previa:** `git bundle` de `production-web`, `git archive` de `a880944` (0.42.1) y descarga de lo que servía empires.top, idéntico byte a byte a `a880944`.
- **Candidata:** `release.mjs candidate` desde `e5ec6d6` (bundle `62eb6757…`, 29 archivos) y `web-preflight` 13/13. e2e sobre la candidata: play, persistence, saves, menu, petcare, transfer, webprod y primeros minutos, todo correcto.
- **Publicación:** `release.mjs publish` en `production-web` y commit `88d9d29` encima de `a880944`, con push normal sin forzar.
  - No se fusionó la rama de desarrollo en `production-web`: esa rama solo lleva archivos compilados (D-127). Fusionar el código fuente volvería a dejar la web en blanco y el repositorio legible, como antes del 2026-12-19.
- **Verificado en https://empires.top:** `site-check` 14/14 en escritorio y móvil.
  - La partida nueva se guarda y se recupera al recargar.
  - Lo servido es idéntico byte a byte a lo publicado.
  - CSP activa; los archivos privados dan 404.
- **Recuperación:** `git revert 88d9d29` y push normal.

---

## 2026-12-22 — 0.43.0 «Mesas, Estatua de Nico y mascotas» (N1–N5, rama de desarrollo, sin publicar)

Encargo del titular: «EMPIRES — Versión 0.43.0» y «Mascotas funcionales», sin publicar, sin tocar `production-web`, sin rama `main`, con compatibilidad de partidas.

### Hecho
- **N1 Importar/exportar** (commit `f0a9b36`): selector sin filtro de tipo en móvil, hoja de compartir, descarga en iOS, BOM, errores claros, partida importada en pausa, alternativa con almacenamiento lleno.
- **N2 Mesas con objetos** (`3fb8d04`, D-152): tres mesas con superficie y ocho objetos de mesa; se mueven con su mesa y nunca se pierden.
- **N3 Estatua de Nico** (`12353a4`): caniche toy caramelo como en la foto del titular.
- **N5 Mascotas** (D-153): `src/content/pets.ts`, `src/sim/systems/pets.ts` (planificación determinista según carácter, energía y ánimo; suelo libre; ambiente y comida), comandos `adopt_pet`, `pet_pet`, `call_pet`, `pet_moved`, `pet_home`; modelos por piezas (`src/render/models/pets.ts`) y animación (`src/render/petView.ts`: andar, correr, sentarse, tumbarse, dormir, estirarse, alegría, mirar); escena (`officeScene.ts`: caminos, visitas, juego entre mascotas, reacciones, seguir con la cámara); menú «Mascotas» (`gameUI.ts`, botón en la barra superior) y pestaña en Decoración.
- **Arreglo de paso:** el bocadillo del fundador tapaba los botones de la barra superior en vista cercana; ahora queda por debajo de la barra.
- **N4:** versión 0.43.0 (`package.json`, iOS 4300, Android 4300); esquema de guardado 14 (migración 13→14 sin cambios de datos).
- Pruebas de render ajustadas: los objetos de mesa se miden contra su hueco en la mesa (no tienen huella en el suelo); una comilla española en un texto inglés corregida.

### Verificación (ejecutada)
- `tsc` limpio. **Pruebas unitarias 904/904** (110 archivos), con 20 nuevas de mascotas en la simulación (incluida la de no-dominancia frente a la decoración) y 4 de modelos.
- e2e (Chromium, portátil y teléfono): `pets` 48/48, `tabletop` 44/44, `transfer` 30/30, `decor` 10/10, `editor` 73/73, `play` 21/21, `menu` 54/54, `tutorial` 20/20, `catalog` 9/9, `saves` 10/10, `persistence` 11/11. No se ha pasado la batería e2e completa (`run-all.sh`).
- Rendimiento con 25 Empirians: 1,49–2,51 ms por fotograma con 4 mascotas frente a 1,53–1,61 ms sin ellas (dos pasadas; la medición es ruidosa, muy por debajo de 16 ms).
- Exportar en un navegador e importar en otro contexto limpio trae las cuatro mascotas. **No probado:** transferencia real entre dos dispositivos físicos (solo Chromium en este entorno).

---

## 2026-12-21 — iPhone: texto agrandado y maquetación (iPhone 16 Pro Max; rama de desarrollo, sin publicar)

El propietario probó 0.42.0 en un iPhone 16 Pro Max: letras demasiado grandes y detalles de maquetación que rompen el estilo; en escritorio, todo bien.

### Causas y arreglos
- **Zoom al escribir** (`src/ui/style.css`): en horizontal el campo de texto bajaba a 15 px; iOS amplía la página entera al enfocar un campo de menos de 16 px y la deja ampliada. Arreglo: campos a 16 px como mínimo **solo en el WebKit de iOS** (`@supports (-webkit-touch-callout: none)`) y `maximum-scale=1` en el `viewport` (`index.html`; los navegadores de escritorio lo ignoran).
- **Ajuste automático del texto de iOS**: faltaba `-webkit-text-size-adjust: 100%` (iOS agranda bloques de texto, sobre todo en horizontal). Los navegadores de escritorio lo ignoran.
- **Ventanas bajo la Dynamic Island y la barra de inicio**: `.backdrop` tenía 12 px de margen fijo. Ahora 12 px + `env(safe-area-inset-*)` (en escritorio, 0: igual que antes).
- **Barra de decoración más ancha que la pantalla** en vertical (440 px): el arreglo de 0.40 solo llegaba a 400 px. Ahora hasta 480 px en pantallas táctiles, con botones de 44 px.
- **Avisos en horizontal** tapaban los botones de la derecha: van a la izquierda, bajo día, dinero y objetivo, dos a la vez (solo táctil).
- Sin `100vh`, `vw` tipográficos, `clamp()` sin tope ni tamaños de letra calculados en JS que lo causaran (revisados).

### Verificación
- `tools/e2e/audit.cjs` con dos tamaños nuevos (`ip16P` 440×956 e `ip16L` 956×440) que simulan las zonas seguras del iPhone (62/34 px en vertical; 62/21 px en horizontal): antes 1 problema (`#decor-done` cortado), después **12 tamaños × 17 pantallas: 0 problemas, 0 errores**.
- **Escritorio idéntico:** estilos calculados de todos los elementos (pantalla inicial, HUD y ventana de equipo) a 1440×900 y 1280×720, versión anterior frente a la nueva: 0 diferencias en 157 elementos.
- e2e: play 21/21, menu 54/54, persistence 11/11, decor 10/10, tutorial 20/20, webprod 13/13.
- **Límite:** Chromium no reproduce el ajuste de texto ni el zoom de iOS; queda comprobarlo en el iPhone real.

---

## 2026-12-21 — 0.42.0: herramientas sin uso (D-151, respuesta a D-150)

El propietario eligió «Penalizar herramientas» para la prueba de investigación que fallaba.

### Hecho
- Una herramienta que ninguno de los últimos 3 juegos aprovecha cuesta 30 €/día por persona además de su mantenimiento (`idleTools`, `idleToolsCost` en `research.ts`; `tree.idleGames`, `tree.idleSeat`). Sin campos nuevos en el guardado.
- Interfaz: etiqueta «Sin uso: +X €/día» con explicación en cada herramienta (`[data-idle]`), resumen `#research-idle` en Investigación y nota `#week-idle-tools` en la factura semanal. 5 claves nuevas o reescritas en `es.ts`/`en.ts`.
- Medición previa: cobrar por persona a todas las herramientas castigaba más a las necesarias (descartado). Con la regla elegida, 3 grupos de 6 carreras de 6 años: necesarias +0,7 % / +6,7 % / +6,9 %; innecesarias −1,5 % / −8,3 % / −5,3 %.

### Verificación
- `tsc` limpio. **Pruebas unitarias 849/849** (105 archivos), incluida «the wrong tools cost money», que ahora pasa **sin haber cambiado su expectativa**. Nueva: «D-151: a tool none of the latest games used…».
- e2e: `research` 13/13 (2 comprobaciones nuevas), `tree` 12/12, `funds` 24/24, `finance` 8/8, `business` 36/36.
- `npm run sim`: 17/17 informes; las estrategias que no investigan dan las mismas cifras que antes (`docs/balance/r024-reports-0.42.txt`, ahora una única pasada limpia).

---

## 2026-12-20 — 0.42.0 «Oficinas, progresión, equipos y economía» (M1–M8, rama de desarrollo, sin publicar)

Encargo del titular: «EMPIRES — Mejoras de oficinas, progresión, equipos y economía» (12 puntos), sin publicar, sin tocar `production-web`, sin rama `main`, con compatibilidad de partidas.

### Hecho (un commit por fase)
- **M1/M3** `c1e6800` — ordenadores: corregido mejorar el ordenador desde el escritorio; 20 modelos con estrellas, desbloqueo progresivo y aspecto propio (A-043, D-144).
- **M2** `d7e83cf` — navegación: los Empirians llegan a su escritorio y se quedan trabajando (D-145).
- **M4** `e16d4a9` — calendario «Año N — Día D» en toda la interfaz (D-146).
- **M5** `32ffea5` — gastos semanales (sueldos + oficina) con desglose y avisos; banco con varios préstamos (D-147).
- **M6** `7863f43` — progresión más lenta por hitos (juegos, notas, tamaños), nunca solo por dinero; requisitos con texto natural, sin mensajes de desbloqueo artificiales; servidor en la sede (D-148).
- **M7** `9277934` — RR. HH.: sueldo con deslizador y efecto en el ánimo, peticiones de aumento y ascenso, primas, crecimiento de habilidades visible, comparación al contratar/despedir, ascensos (sénior, líder), historial por persona, reuniones (comida, uno a uno, retrospectiva), dimisiones con aviso previo; todo guardado (D-149).
- **M8** — versión 0.42.0 (`package.json`, iOS), documentación, verificación completa.

### Corregido por el camino
- Una decisión pendiente cuyo portavoz había dimitido bloqueaba la partida (bucle infinito en las carreras simuladas): ahora habla el fundador. Prueba de regresión en `hr.test.ts`.
- Desbordamiento horizontal de los roles del equipo en móvil (≤ 480 px).
- `review.report.ts` usaba temas bloqueados desde D-140 (`topic_locked`): ahora usa `BASE_TOPICS`.

### Verificación
- `tsc` limpio. **Pruebas unitarias 847/848** (105 archivos). Falla 1: `research.test.ts` «the wrong tools cost money» (mide +0,037 cuando espera < 0). Con semillas distintas el valor oscila alrededor de 0 (+0,034 / −0,026 / +0,029 / −0,027): con la progresión más lenta (M6) la diferencia es ruido. **No se ha cambiado la expectativa**; queda como `[PREGUNTA]` en D-150.
- Nuevas: `hr.test.ts` (17, incluida la no-dominancia del sueldo: pagar 0,75× pierde 8/10 semillas a 3 años, −5,4 % de media; pagar 1,4× pierde 7/10, −1,3 %).
- **e2e completa** (`run-all.sh`): 55 scripts a la primera (810/810); fallaron 5 por expectativas antiguas de M4/M6 (`routines`, `menu`, `moves`, `movereq`) y `navigation` (1/51, 37 % sentados con la máquina cargada). Corregidos y repetidos uno a uno: routines 9/9, moves 30/30, menu 54/54, movereq 22/22, navigation 51/51, hr 41/41 (nuevo). Auditoría limpia, web de producción local 13/13, primeros minutos sin errores.
- **`npm run sim`**: 17/17 informes tras las correcciones (14 a la primera; `platforms` y `economy` agotaban el tiempo, `review` el error de temas). Resultado en `docs/balance/r024-reports-0.42.txt`.

### Cambios en pruebas existentes (con motivo)
- `history.test.ts`: presupuesto por producto 5120 → 5200 B; el historial creció de 5126 a 5148 B por la nueva ruta de carrera, sin campos nuevos por producto (comprobado clave a clave).
- `office.test.ts`: el rack de servidores ya no está «para más adelante», pide la sede (`needs_bigger_office`).
- `routines.cjs` concede el hito `studio` antes del proyecto mediano; `moves.cjs` usa `readyToMove()` en vez de 6/15 juegos; `menu.cjs` acepta «Día» con mayúscula; `movereq.cjs` busca el texto natural nuevo («Cuando se cumpla todo»), que pidió el titular.
- Pruebas que comprueban una mecánica y no un hito usan `grantUnlock`.
- Informes `platforms`/`economy`/`review`: tiempo máximo de 30 min (solo informes).

### No hecho / límites
- Nada publicado ni desplegado; `production-web` intacta; sin fusiones.
- `research.test.ts` sigue fallando (D-150, decisión del titular).
- `navigation.cjs` es sensible a la carga de la máquina (umbral ~40 % sentados).
- A 1 año, pagar poco aún sale barato (informe de economía); el castigo llega a los 2–3 años con las dimisiones.
- Emulación solamente: sin móviles reales.

---

## 2026-12-20 — 0.41.0 «Actualización de mejoras y correcciones» (U1–U8, rama de desarrollo, sin publicar)

Encargo del titular: «EMPIRES — Nueva actualización de mejoras y correcciones», por fases, sin publicar ni desplegar, sin tocar `production-web` ni fusionar.

### Hecho (un commit por fase)
- **U1** `65cbe46` — fondos al producir: reserva de dos semanas de gastos para empezar, contratar, investigar o mudarse; el plan dice cuánto falta o quedará; préstamo del banco; números rojos sin bancarrota automática, con tarjeta de salidas (D-137).
- **U2** `3e93bd5` — lanzamiento sin fecha y botón «Publicar» siempre visible; los contratos con fecha mantienen sus penalizaciones (D-138).
- **U3** `2010bd7` — reseñas por medio (carácter propio) y por aspecto del juego, coherentes con la nota y sin repetir frases (D-139).
- **U4** `2559049` — 22 temas nuevos (30) en 13 familias, integrados con funcionalidades, público, plataformas, territorios y lecciones (D-140).
- **U5** `ddef1fd` — mudanzas: botón «Mudanza» con texto en Decorar, aviso cuando está disponible, requisitos visibles (hito, juegos, dinero con reserva, 60 días entre mudanzas), nunca un bloqueo permanente (D-141).
- **U6** `2f4225c` — distribuciones de oficina por zonas (trabajo, reuniones, descanso, entretenimiento, exposición), gratis y reversibles, sin quitar escritorios; edificios más amplios (17×13, 23×17, 29×19) (D-142).
- **U7** `c7cf5ee` — creación del juego por pantallas con Atrás/Siguiente, plan y estimación siempre a la vista, resumen con «Cambiar»; corrige que la comprobación de fondos no contara el prototipo (D-143).
- **U8** — versión 0.41.0 (`package.json`, iOS y Android sincronizados), documentación, pruebas completas y simulaciones.

### Verificación
- `tsc` limpio; **pruebas unitarias 804/804** (101 archivos). Nuevas: `funds` (15), `launchWait` (7), `reviews` (8), `topics` (9), `moves` (+7), `layouts` (10).
- **e2e completa** (`tools/e2e/run-all.sh`, compilación de 0.41.0): **57 scripts, 829/829 comprobaciones** (55 scripts a la primera; `progression` y `wizard` fallaron por un identificador repetido `#np-next` entre el botón del asistente y el aviso de «lo próximo»; corregido el botón a `#np-forward`, recompilado y repetidos: 15/15 y 45/45). Auditoría limpia, web de producción local 13/13, primeros minutos sin errores. e2e nuevos: `funds`, `postpone`, `topics`, `movereq`, `layouts`, `wizard`.
- **Auditoría de interfaz en los 10 tamaños:** 0 problemas, 0 errores.
- **Simulaciones:** `balance.report.ts` (40 semillas) igual que en 0.40: óptimos interiores, sin opción dominante (ritmo normal 30,6 k, crunch 29,9 k, tranquilo 25,9 k; pruebas al 60 %; gran idea aprobada 36,7 k frente a sencilla 36,9 k). `longgame` y `economy20` sin errores (las carreras se mudan igual que antes de D-141). `invest.report.ts` a 10 años, 8 semillas (`docs/balance/r023-10y-0.41.txt`): mismas posiciones que en 0.40; «realista con 2 contrataciones» +6 % (ya no baja de 0 € gracias a la reserva), imperio −2 %, encargos −5 %; ninguna estrategia nueva domina.

### Cambios en pruebas existentes (con motivo)
- Mudanzas en partidas recién creadas (`catalog`, `desks`, `expansion`, `moves` y 11 e2e): ahora cumplen de verdad los requisitos de D-141 con `tests/helpers/moves.ts` / `readyToMove()` (hito, juegos de relleno publicados, sin mudanza reciente). `expansion.test.ts` comprueba además el error nuevo `move_games`. No se ha relajado ninguna expectativa.
- Tamaños fijos de los edificios en `expansion.cjs` y `bigproduction.cjs` (D-142).
- `consequences.test.ts` y `balance.report.ts`: el presupuesto máximo de prueba pasa de 7500 a 7400 porque el inicio debe dejar dos semanas de gastos (D-137).
- `features.cjs` lee la estimación de producción (`#np-prod`); antes leía el primer aviso, que desde U1 es el de fondos.

### No hecho / límites
- Nada publicado ni desplegado; `production-web` intacta; sin fusiones. El despliegue web sigue esperando los datos del titular para las páginas de privacidad.
- Emulación solamente: sin pruebas en móviles reales ni en Safari o Firefox.
- Las oficinas ya existentes conservan su tamaño (como en D-132); `[PREGUNTA]` en D-142 sobre ampliarlas.
- `gallery.cjs` (capturas, fuera de la batería) se queda esperando un control del editor del fundador que ya no existe con ese nombre; no se ha tocado.
- El menú sigue diciendo «Prerelease 1» junto a la versión 0.41.0; cambiar el nombre es decisión del titular.

---

## 2026-12-19 — 0.40.0 «Prerelease 1» (fases A–I, rama de desarrollo, sin publicar)

Encargo del titular: «EMPIRES — PRERELEASE 1», en fases y en orden, sin publicar ni desplegar, sin tocar `production-web` ni fusionar.

### Hecho (un commit por fase)
- **A** `be9dfdb` — 39 logros en 8 grupos, 6 secretos como «?» (D-129).
- **B** `dd1304c` — marcas ficticias de la industria (D-128).
- **C** `d8e07bf` — aspecto del fundador ampliado (D-130).
- **D** `7bc52cb` — menú principal, partida nueva por pasos y ranuras (D-131).
- **E** `9785757` — primera oficina más grande y mudanzas por etapas (D-132).
- **F** `a616040` — editor de mobiliario integrado: deshacer/rehacer de 50 pasos, duplicar, puestos personales personalizables; 15 personas sin solapes (D-133).
- **G** `6f11afe` — 30 muebles nuevos (79 en total), canal «social», equipo grande solo en oficinas grandes, prueba de no-dominancia del catálogo; corrige que una mesa nueva pudiera dejar la caja en negativo (D-134).
- **H** `a901d71` — «Lo que hemos aprendido»: conclusiones solo de los juegos publicados, con evidencia y nivel de confianza, sin cifras; notas del equipo tras cada lanzamiento y «El equipo recuerda» al planificar (D-135).
- **I** — plan de juego nuevo en cuatro pestañas con la estimación siempre a la vista; diario en dos pestañas; barra del editor que cabe en 360 px; versión 0.40.0 con «Prerelease 1» en el menú (D-136).

### Verificación
- `tsc` limpio; **pruebas unitarias 748/748** (96 archivos), incluidas `catalog.test.ts` (8) y `lessons.test.ts` (10).
- **e2e completa** (`tools/e2e/run-all.sh`, compilación final): **51 scripts, 692/692 comprobaciones**, más auditoría limpia (3 tamaños), web de producción local 13/13 y primeros minutos sin errores.
- **Auditoría de interfaz en los 10 tamaños** (`audit.cjs`: escritorio, portátil, tableta horizontal y vertical, iPad vertical, móviles horizontales y verticales, 360 × 640 y 412 × 915): **0 problemas, 0 errores**. Antes del arreglo marcaba «Listo» cortado en el editor a 360 px.
- **Simulaciones:** `balance.report.ts` (40 semillas): óptimos interiores, sin opción dominante (ritmo normal 30,6 k frente a crunch 29,9 k y tranquilo 25,9 k; pruebas al 60 % mejor que al 5 % o al 90 %; gran idea aprobada 36,7 k frente a sencilla 36,9 k); `longgame` y `economy20` sin errores; `invest.report.ts` a 10 años (`docs/balance/r022-10y-0.40.txt`) y 20 años (`r022-20y-0.40.txt`), 8 semillas. Ninguna estrategia domina; los estudios con equipo ganan un 10–14 % menos que en 0.39, con mejor nota (R-019, decisión del titular).
- Modelos nuevos revisados en capturas (oficina con las 27 piezas, primer plano); plan por pestañas y «Lo que hemos aprendido» revisados en portátil y móvil.

### Cambios en pruebas existentes (con motivo)
- `office.test.ts`: el tope del catálogo sube de 50 a 90 piezas, porque el encargo pedía ampliarlo considerablemente.
- `twogames.cjs`: pausa antes de comprobar el panel del segundo juego (una decisión aleatoria tapaba el botón; carrera de la prueba).
- 25 scripts e2e usan `np.cjs` para abrir la pestaña de un control antes de usarlo. No se ha cambiado ninguna expectativa.

### No hecho / límites
- Nada publicado ni desplegado; `production-web` intacta; sin fusiones.
- Emulación solamente: sin pruebas en móviles reales ni en Safari o Firefox.
- Sin rebalancear la economía (R-019): queda para el titular.
- Ventanas largas que podrían dividirse más adelante: ficha del Empirian, finanzas y panel del proyecto en estudios grandes (`[FUTURO]` en D-136).

---

## 2026-12-19 — Lanzamiento web: empires.top restaurada con 0.35.0; 0.39.0 a la espera de los datos de privacidad

Encargo del titular: «despliegue completo de la versión web en producción», con autorización para actualizar `production-web` y desplegar en Hostinger.

### Inspección
- **Dominio:** el titular corrige que la web es **empires.top**, no `expires.top`. Corregido en la web y la documentación (Q-005). El identificador de las apps (`top.expires.empires`) no se toca: lo decide el titular.
- **Estado de la web pública:** **rota desde el 2026-12-05.**
  - `https://empires.top/` servía el `index.html` de desarrollo. El navegador no puede ejecutar `/src/app/main.ts` («MIME type video/mp2t») y la página quedaba en blanco.
  - Además, todo el repositorio era legible: `CLAUDE.md`, `package.json`, `docs/`, `tools/`. No contiene secretos (revisado en 0.39.0), pero no debía estar expuesto.
- **Mecanismo real:** despliegue Git de Hostinger sobre `production-web`, automático y sin compilar.
  - Pruebas: la fecha de los archivos coincide con el commit `c3cf2ef` (7 s de diferencia); `/.git/` responde 403 (existe y está protegido); el nuevo envío se publicó en ~13 s.
  - No hacen falta credenciales de Hostinger. No se ha tocado DNS ni la configuración de Hostinger.
- **0.39.0:** comprobación previa correcta salvo los 6 datos del titular en la política de privacidad. El titular eligió esperar a darlos, así que **0.39.0 no se ha publicado.**

### Hecho
- **Restauración con 0.35.0**, la versión estable aprobada:
  - recompilada desde `a8e9f22` con su `package-lock` (npm ci) y la etiqueta `a8e9f22 · 2026-12-05`;
  - **idéntica byte a byte** al paquete probado: huella `d639dafa…`, igual que en `release.json`.
- **`production-web` (D-127):** el commit `947c677` (envío normal, sin reescribir historia) sustituye el código fuente por los archivos compilados, más `release.json` y `README.md`. `release.mjs check` confirma que la rama contiene exactamente esa candidata.
- **Verificación en https://empires.top** (`tools/e2e/site-check.cjs`, nuevo): **14/14**, en escritorio y en móvil (Pixel 7):
  - carga, escena 3D con WebGL y pantalla del fundador;
  - partida nueva guardada y recuperada al recargar;
  - menú `EMPIRES v0.35.0 · a8e9f22 · 2026-12-05`;
  - sin archivos que falten ni errores de JavaScript;
  - `CLAUDE.md`, `package.json`, `src/` y `docs/` dan 404; los archivos del juego llevan caché de un año.
- **Herramientas:** `release.mjs publish` y `check` para la nueva forma de `production-web`; `site-check.cjs` probado también con 0.39.0 en local (14/14).
- **Red:** `empires.top` y `www.empires.top` permitidos en el entorno «Empires», con aprobación del titular.

### No hecho / límites
- **0.39.0 sin publicar:** faltan el nombre o la razón social y el correo de soporte para la política de privacidad, y la decisión sobre la redirección de `www`.
- **Etiquetas Git:** `web-0.35.0-source` (en `c3cf2ef`) y `web-v0.35.0` (en `947c677`) se crearon en local, pero el proxy de este entorno no deja enviarlas. Las versiones se identifican por commit y `release.json`.
- **`http://` → `https://`:** no se ha podido comprobar desde aquí, porque el entorno solo sale por HTTPS. La web ya responde con HTTPS y certificado válido.

---

## 2026-12-18 — 0.39.0: preparación del despliegue web (no desplegada)

Encargo del titular: «Preparar despliegue web». **No se ha desplegado nada**: `production-web` sigue en `c3cf2ef` (0.35.0), sin tocar, y no se ha abierto ningún PR.

### Hecho
- **Páginas de privacidad** (D-126, propuesta), con el texto del borrador de `docs/PRIVACY_AND_COMPLIANCE.md`:
  - `public/privacidad/index.html` → `https://expires.top/privacidad/`;
  - `public/privacy/index.html` → `https://expires.top/privacy/`;
  - en la web, Créditos enlaza la política en otra pestaña (objetivo de 44 px); en las apps no hay enlace;
  - **3 datos del titular por idioma sin rellenar** (fecha, nombre o razón social, correo de soporte). No se han inventado.
- **Comprobación previa** `tools/release/web-preflight.cjs`:
  - comprueba archivos, el service worker (lista exacta y caché de la versión), la etiqueta de versión y de commit, mapas de código, secretos, archivos de firma, tamaño, sitios externos y datos del titular;
  - los datos del titular sin rellenar **bloquean** el paquete;
  - `--package` genera el ZIP para `public_html/` y su SHA-256.
- **Redirección `www` → `expires.top`** escrita en `.htaccess`, pero **comentada**: la decide el titular (D-126).
- **Fallo corregido en el complemento del service worker** (`vite.config.ts`):
  - escribía siempre en `dist/`, aunque se compilara en otra carpeta;
  - por eso `release.mjs verify` fallaba con 0.39 y además sobrescribía `dist/sw.js`;
  - ahora usa la carpeta de salida real, y `verify` da «idéntico».
- **Fallo corregido en las partidas duraderas** (`src/app/main.ts`):
  - una partida existente sin copia en IndexedDB solo la obtenía en el primer guardado (hasta 60 s o al salir); es el caso de todos los jugadores que actualizan desde 0.35;
  - ahora se crea al abrir el juego;
  - nueva comprobación en `saves.cjs`.
- **Actualización real 0.35.0 → 0.39.0**, nueva prueba `tools/e2e/upgrade-web.cjs`:
  - la 0.35.0 se compiló desde `production-web` en un worktree aparte, sin modificar la rama;
  - partida de 0.35 con 6 juegos y 602 días;
  - con 0.39 se abre la misma partida (nombre, semilla, juegos y dinero al céntimo);
  - el service worker se instala, la copia duradera se crea y la partida sigue ahí tras recargar, sin errores: **6/6**;
  - límite: la 0.35 se compiló con las dependencias actuales (Vite 8.3.8 en lugar de 8.3.5), no con su `package-lock`.
- **`business.cjs`, carrera de la prueba:**
  - fallaba 1 de cada 3 veces: el mundo corre en tiempo real y llegaba una decisión justo al abrir el Daily (las decisiones van antes que cualquier ventana, por diseño);
  - ahora la prueba pausa el juego y contesta la decisión antes de abrir el Daily, como `industry.cjs`; la expectativa no cambia;
  - 8/8 seguidas.

### Verificación (candidata `62bfd7c`, compilada con `release.mjs candidate` desde un commit limpio)
- **Pruebas unitarias:** 616/616. Tipos correctos. `npm audit --omit=dev`: 0 vulnerabilidades.
- **E2E completa:** 47 de 48 bloques OK a la primera:
  - auditoría limpia;
  - `webprod` 13/13, con las dos páginas de privacidad;
  - `saves` 10/10;
  - primeros minutos, 0 errores;
  - `business`: 1 fallo por la carrera descrita arriba, corregida en la prueba y 8/8 después.
- **Auditoría en los 10 tamaños:** limpia.
- **ZIP extraído en una carpeta vacía y servido:** `webprod` 13/13. El paquete está completo, con `.htaccess`.
- **Reproducible:** recompilar con la etiqueta de la candidata da `dist/` **idéntica byte a byte**.
- **`web-preflight.cjs`:** todo OK salvo los 6 datos del titular (bloqueante a propósito). Se generó solo el **borrador** `.release/empires-web-0.39.0-62bfd7c-BORRADOR.zip`:
  - 0,39 MB, 29 archivos, 1,32 MB descomprimido;
  - SHA-256 `577c4f67b89d98ffd70f1ec9f3ec56425a7de6c40be6bedcf25f5c658453d09a`;
  - no se publica y no está en Git.

### Falta (titular)
1. Rellenar los datos en `public/privacidad/index.html` y `public/privacy/index.html`, y decidir la redirección de `www`.
2. Con esos cambios: candidata nueva, `web-preflight.cjs dist --package` (debe decir «correcto»), `webprod` y `upgrade-web`.
3. Pruebas manuales en Safari (iPhone y Mac) y Firefox.
4. Aprobar el paso a `production-web` y desplegar (`docs/WEB_RELEASE.md`).

---

## 2026-12-18 — v0.39 «Release Candidate: web, App Store y Google Play» (0.39.0, no publicada)

`production-web` sigue en 0.35.0, sin tocar. Todo lo nuevo es provisional (D-120…D-125). Estado por plataforma en `docs/RELEASE_READINESS.md` y detalle en `docs/PLATFORM_MATRIX.md`.

### Estado inicial y final
- **Inicial:** 0.38.0 (`38d91c6`), igual que el remoto; sin proyectos nativos; `public/` solo con `.htaccess`; 605 pruebas unitarias.
- **Final:** 0.39.0, con proyectos `android/` e `ios/`, PWA, 616 pruebas unitarias y un AAB compilado.

### Hecho (implementado y probado)
- **Arquitectura** (D-121): un solo juego web empaquetado con Capacitor 8.5.3 para Android e iOS.
  - Adaptador `src/platform/native.ts` (botón atrás, ciclo de vida, vibración, almacenamiento, exportar con «Compartir»). La web no carga ningún complemento nativo.
  - Identificador `top.expires.empires`.
  - Una sola versión desde `package.json`: 0.39.0, build 3900.
- **Partidas a prueba de pérdidas** (D-120):
  - copia duradera en IndexedDB (web) o en un archivo privado (apps), con recuperación si `localStorage` se pierde, probada en el navegador;
  - guardado automático cada minuto;
  - almacenamiento persistente;
  - indicador de último guardado;
  - confirmación propia al importar, empezar partida nueva o despedir.
- **Web instalable** (D-122):
  - service worker por versión, generado al compilar: sin conexión tras la primera visita;
  - actualizaciones anunciadas y nunca forzadas, guardando antes;
  - manifiesto, iconos, metadatos, Open Graph y 404;
  - `.htaccess` con HTTPS, CSP estricta, cabeceras de seguridad y compresión.
- **Calidad gráfica** automática, alta, media o baja, que baja sola si el juego va lento, y **diagnóstico técnico** local (D-123).
- **Táctil:**
  - 44 px en todos los objetivos;
  - el HUD ya no se solapa en móviles horizontales ni en tabletas;
  - avisos abajo en vertical (D-124).
- **Accesibilidad:** etiquetas en las muestras de color, la casilla de silencio y el nombre del juego. Comillas inglesas en inglés (con prueba).
- **Identidad de publicación** original:
  - icono, pantallas de inicio de Android e iOS, gráfico destacado, imagen para compartir;
  - **56 capturas reales** (iPhone 6,9″, iPad 13″, teléfono y tableta Android; es/en);
  - textos de tienda en es/en, dentro de los límites (comprobador).
- **Créditos y licencias** dentro del juego, con los avisos de terceros generados.
- **Seguridad:**
  - Vite 8.3.5 → 8.3.8 (aviso crítico del servidor de desarrollo);
  - sin secretos en archivos ni en el historial;
  - `npm audit --omit=dev` limpio.
- **Documentos nuevos:** `RELEASE_READINESS`, `PLATFORM_MATRIX`, `IOS_RELEASE`, `ANDROID_RELEASE`, `WEB_RELEASE`, `PRIVACY_AND_COMPLIANCE`, `THIRD_PARTY_LICENSES`, `DEVICE_TESTING`, `STORE_LISTINGS`, `RELEASE_CHECKLIST`. También se ha actualizado `DEPLOY_WEB`.

### Problemas encontrados y corregidos
- La copia web de las partidas dependía solo de `localStorage`, con un límite cercano en Safari y el riesgo de borrado.
- Exportar partida no habría funcionado en las apps, porque un WebView no descarga archivos: ahora usa «Compartir».
- 137 objetivos táctiles por debajo de 44 px en un móvil vertical, y solapamientos del HUD en móvil horizontal y tabletas, que la auditoría no detectaba (ahora sí).
- En móvil vertical, los avisos tapaban el día, el dinero y el objetivo.
- En inglés se usaban comillas españolas.
- Las muestras de color tenían etiquetas técnicas sin traducir.
- Los iconos y pantallas de inicio de Capacitor por defecto se han sustituido.
- En la descripción web ponía «Gratis», que es un modelo de negocio sin decidir: retirado.
- Las piezas del museo y los iconos de 0.38 no estaban en el registro de recursos.

### Pruebas
- **Unitarias:** 616/616 (88 archivos). Nuevas: `durable.test.ts` (6), `quality.test.ts` (4) y tipografía por idioma (1).
- **e2e nuevas:**
  - `saves.cjs` 9/9;
  - `webprod.cjs` 11/11;
  - auditoría a 44 px + HUD en 10 tamaños: limpia;
  - `tools/perf/leaks.cjs`: sin fugas.
- **e2e adaptadas** (`play`, `persistence`, `team`, `gallery`), con su motivo: confirmación propia en lugar de la del navegador; «almacenamiento vacío» incluye ahora IndexedDB; las muestras de color se localizan por un atributo estable y no por su texto accesible.
- **Batería e2e completa** (`run-all.sh`, 48 bloques), con la versión final:
  - 43 OK a la primera; auditoría de interfaz limpia; `webprod` 11/11; primeros minutos sin errores.
  - Fallaron 4 por tiempos: `desktop`, `expansion`, `roles` y `story`. El mundo corre en tiempo real durante la prueba y, con la máquina cargada (yo depuraba en paralelo), llega una decisión justo antes de un clic.
    - La tecla «1» sí respondía; la prueba exigía que no quedara ninguna otra decisión.
    - En `story`, `play(8)` podía no cruzar el cambio de día, que es cuando se evalúan los logros.
  - Corregidas para responder las decisiones antes de comprobar y avanzar un día completo, sin cambiar lo que comprueban. Repetidas solas: `desktop` 15/15, `expansion` 8/8, `roles` 10/10, `story` 10/10 (dos veces).
- **Android:** AAB recompilado con `@capacitor/share` (3,4 MB). APK de depuración de 5,2 MB.

### Rendimiento (`docs/perf/scenes-0.38.0.json` → `scenes-0.39.0-high.json` / `-low.json`)
- **Alta:** igual que 0.38 (mismas llamadas, geometría y texturas; tiempos dentro del ruido).
- **Baja:** de 54 a 130 ms por fotograma frente a 145–240 ms (−45…−63 %), con GPU por software.

### Economía
- Sin cambios: `git diff 38d91c6..HEAD -- src/sim src/content` vacío.
- 10 años con 8 semillas en `docs/balance/r021-10y-0.39.txt`. Por ejemplo: A 7,63 M, K 8,03 M, Z 7,48 M, P 8,69 M, Q 8,49 M, DT 8,73 M, CO 4,62 M y X 5,66 M.
- 20 años: igual que 0.38 (`r020-after-0.38.txt`).
- R-018 sigue abierto.

### Limitaciones
- Ningún dispositivo real; iOS sin compilar (no hay Mac); AAB sin firmar y sin ejecutar (no hay KVM).
- Safari y Firefox sin probar.
- Accesibilidad sin lector de pantalla real.

---

## 2026-12-13 — v0.38 «El negocio, la competencia y el legado» (0.38.0, no publicada)

0.35.0 sigue siendo la estable en `production-web` (sin tocar). Todo lo nuevo es provisional (D-112…D-119).

### Hecho (implementado y probado)
- **Juegos por encargo y derechos** (D-112, `commissions.ts`):
  - La editorial pide género, tamaño, nota pactada y plazo, y pone la producción. Paga en dos partes, más un extra por llegar a la nota.
  - El retraso descuenta, y una entrega floja cuesta reputación y la confianza del cliente.
  - El juego es del cliente: sin secuelas, ediciones ni adaptaciones propias.
  - Más adelante, el cliente puede encargar la secuela, y los derechos se pueden recuperar a los dos años.
- **Otros territorios** (D-113, `distribution.ts`):
  - Hay tres territorios ficticios, con su tamaño y sus géneros favoritos.
  - Con distribuidor: adelanto que se recupera, parte, promoción, plazo, expectativa y exclusiva.
  - Por cuenta propia: costes ahora y menos alcance.
  - Las dos vías ocupan al equipo con la adaptación, y la acogida es incierta fuera de los géneros favoritos.
- **Condiciones de las editoriales** (D-114): fecha de entrega (el retraso sube su parte) y exclusiva sin adaptaciones (Orbit).
- **Rivales con estrategia propia** (D-115, `rivals.ts`):
  - Especialidad, referente, rachas, cambio de rumbo tras fracasos y pérdida de brillo.
  - Reacción indirecta al terreno del jugador, sin copiarle.
  - Ventana «Los otros estudios», con el motivo de cada cambio.
- **Museo del estudio** (D-117, `museum.ts`):
  - Piezas de hitos reales: primer juego, éxito, premio, culto, saga, superproducción, fracaso, tecnología, aniversarios y negocios.
  - Cada pieza con nombre, motivo, origen, fecha y quién estaba.
  - Expuestas en las vitrinas de la sala del museo (8 por sala, sin nuevas colisiones), con nostalgia de quien participó.
- **Reconocimiento tardío** (D-118, `afterlife.ts`): solo para juegos modestos con motivo, como mucho uno al año.
- **Finanzas:** lo que dejó cada juego e inversiones, en apartados plegados.
- **Equilibrio:**
  - Juegos grandes con más público (D-116), porque casi nunca compensaban.
  - Fatiga de reediciones (D-119), porque reeditarlo todo duplicaba el dinero.
- **Robustez:** los titulares y las ofertas ya no usan el contador común de identificadores. Antes, añadir una noticia cambiaba la suerte de los proyectos posteriores, y eso volvía frágiles las pruebas de no dominancia.

### Pruebas
- **Unitarias:** 605/605 en 86 archivos. Nuevas:
  - `commissions` (9)
  - `distribution` (8)
  - `rivals` (6)
  - `museum` (7)
  - `editionFatigue` (2)
  - `save038` (partida 0.37 de 10 años cargada y jugada en 0.38)
- **Pruebas de no dominancia:**
  - Dos dependían de la suerte (4 semillas). Pasaron a 12 y 8 semillas, con las mismas expectativas y el motivo anotado.
  - Medido con 12 semillas: las funcionalidades mal elegidas pierden un 7,8 % (con 4 semillas salía +0,6 %).
- **Expectativas actualizadas, con su motivo:**
  - Acuerdo con Lumen: ahora incluye su fecha (D-114).
  - Tamaño de los rivales en el guardado: hasta 3 KB, acotado (D-115).
  - Titulares de rivales: se comprueban contra su estado en el momento de publicarse.
  - Juego que sigue vendiendo en la semana 60: solo si hubo una vuelta de su género.
- **e2e nueva:** `business.cjs`, 34/34 en escritorio y móvil (territorios, encargos, rivales, museo y finanzas).
- **Batería e2e completa** (`run-all.sh`, 46 suites): 46/46 OK; auditoría de interfaz limpia en 3 tamaños; primeros minutos sin errores.
- **Rendimiento** (`tools/perf/scenes.cjs`, 0.37.0 frente a 0.38.0, misma máquina; `docs/perf/scenes-0.37.0.json` y `scenes-0.38.0.json`):
  - Geometría, triángulos y llamadas iguales (±7 llamadas según lo que hagan las personas); +1 textura en la escena de la colección grande.
  - El tiempo de fotograma y la memoria varían igual en las dos versiones (GPU por software): sin regresión medible.
  - Las escenas no incluyen un museo lleno: son como mucho 8 piezas pequeñas por sala, reconstruidas solo cuando llega una pieza.

### Medido (20 años, 8 semillas; `docs/balance/r020-before-0.38.txt` → `docs/balance/r020-after-0.38.txt`)

| Estrategia | Antes | Después | Nota |
|---|---|---|---|
| A (solo juegos) | 15,7 M | 16,2 M | |
| K | 17,0 M | 17,4 M | |
| Z | 15,6 M | 16,2 M | |
| S (secuelas) | 13,8 M | 14,3 M | No dominan |
| X (reediciones) | 30,0 M | 14,4 M | D-119 |
| P (grandes) | — | 20,8 M | Con D-116 |
| Q (imperio) | 16,9 M | 19,9 M | Con D-116 |
| SP (superproducciones) | 10,7 M | 17,3 M | Con D-116 |
| SN | 9,0 M | 11,6 M | Con D-116 |
| TG | 15,5 M | 16,2 M | |
| TN | 13,4 M | 14,2 M | |
| Y2 | 16,2 M | 16,9 M | |
| DL (Lumen siempre) | 12,9 M | 13,7 M | |
| DE (editorial solo si falta dinero) | 15,5 M | 16,6 M | |

Estrategias nuevas:

| Estrategia | Dinero | Detalle |
|---|---|---|
| CO (todos los encargos) | 10,1 M | −38 % frente a Z: se ceden las ventas; 23 derechos recuperados por carrera |
| CS (encargos solo con poco dinero) | ≈ Z | Casi nunca se da el caso |
| DT (territorios con distribuidor) | 18,5 M | +14 % frente a Z, con tiempo del equipo; 28 adelantos sin recuperar para el distribuidor |
| DS (territorios por cuenta propia) | 18,4 M | 1,1 M de costes |

### Riesgos y limitaciones
- **R-018 empeora:** las grandes empresas ganan más y los territorios suman un 14 %. Q y P superan los 19 M, y P (equipo de 3 con juegos grandes) pasa a ser la más rica sin contar X. Que crecer compense es lo que se pidió, pero hay que vigilar que no se convierta en la única vía.
- **Pruebas frágiles:** las de no dominancia con pocas semillas son sensibles; se reforzaron dos. La de grandes producciones (8 semillas) pasa con D-116.
- **Sin implementar** (`GAME_DESIGN` §33, [FUTURO]):
  - participación de la editorial en decisiones y características obligatorias;
  - plantillas, compras y fusiones de rivales;
  - jubilación de veteranos;
  - mods de la comunidad;
  - salas temáticas del museo.
- **Revisión de interfaz:** solo las pantallas nuevas, más la auditoría automática en 3 tamaños.

---

## 2026-12-12 — v0.37 «Calidad, profundidad y vida propia» (0.37.0, no publicada)

0.35.0 sigue siendo la estable en `production-web` (sin tocar). Todo lo nuevo es provisional (D-108…D-111).

### Hecho (implementado y probado)
- **Créditos por juego** (D-108): quién hizo cada juego y cuántas horas, en la tarjeta de resultados (`#res-credits`) y en la ficha de cada persona («Sus juegos», `#emp-games`). Las partidas antiguas se rellenan con un respaldo.
- **Explicaciones por causa real:** el techo de calidad dice de dónde viene:
  - idea guardada;
  - idea del equipo;
  - gran idea;
  - aspecto o banda sonora;
  - especialidad;
  - presupuesto, pulido o recorte de una superproducción;
  - un momento concreto.

  Antes decía «techo bueno» o «techo malo» sin más.
- **Sello indie** (D-109), una línea de negocio nueva:
  - Se abre con 8 juegos y reputación 55.
  - Llegan propuestas de estudios pequeños; financiar cuesta de verdad y el retorno depende del juego que salga.
  - Leer bien una propuesta exige conocer el género (2 juegos propios de él); si no, la lectura sale «desconocida».
  - Financiar a ciegas pierde dinero (0,80 € por euro); elegir con criterio gana poco (1,28).
  - Aciertos y fracasos salen en el Daily y en los recuerdos.
- **Reacciones de los Empirians** (D-110): ascensos celebrados una vez; ganas o recelo al empezar un juego según su historia; alegría, disgusto o frustración al cambiarlos de equipo. Pequeñas, sin azar y sin ventanas.
- **Noticias que no contradicen la partida:** el juego del rival de un acontecimiento entra en su catálogo y la noticia coincide con él. Prueba de veracidad del Daily (`newsTruth.test.ts`) en 3 carreras largas.
- **Sonidos de momentos clave:**
  - empezar proyecto;
  - fin de producción;
  - premio;
  - investigación terminada;
  - ampliación;
  - fracaso (amable, después del resultado).

  Respetan pausa y volúmenes.
- **Ritmo** (D-111): un juego pequeño en un estudio veterano es una historia corta (1 momento y 1 acontecimiento), y los momentos repetidos pasan al final de la cola.
- **Arreglos de la auditoría por la interfaz real** (`GAMEPLAY_REVIEW.md` §14):
  - el plazo se ajusta al tamaño elegido (antes «Mediano» proponía un plan imposible);
  - el rótulo «¡A la venta!» ya no tapa ventanas;
  - el confeti no sale de la habitación;
  - iconos de recuerdos sin «!» de alarma.

### Pruebas
- **Unitarias:** 571/571 en 79 archivos. Nuevas:
  - `label` (8)
  - `reactions` (5)
  - `newsTruth` (3)
  - `onePlace` (1; nadie está en dos juegos a la vez)
  - `save037` (partida 0.36 de 10 años cargada y jugada en 0.37)
  - `pacing037` (2)
  - `ceilingFactors`
- **e2e nuevas:** `label.cjs` (16/16) y `crew.cjs` (12/12), en escritorio y en móvil apaisado. `career.cjs` (2 años por la interfaz real) es más robusta.
- **Batería e2e completa** (`run-all.sh`, 45 suites):
  - 43 OK a la primera; auditoría de interfaz limpia en 3 tamaños; primeros minutos sin errores.
  - Fallaron dos, y las dos se corrigieron:
    - `launch`: el arreglo de la auditoría quitaba el rótulo «¡A la venta!» al abrirse una ventana. Ahora pasa detrás de la ventana, de modo que sigue visible y no tapa nada.
    - `story`: esperaba 10 logros, pero hay 12 desde D-106 (0.36.0). Era una expectativa desfasada; se actualizó con su motivo.
  - Repetidas tras el arreglo: `story` 10/10, `launch` 10/10, `crew` 12/12, `label` 16/16; auditoría limpia.

### Medido
- **Sello indie a 20 años** (8 semillas; `docs/balance/r019-label-0.37.txt`):

  | Estrategia | Dinero | Frente a TN |
  |---|---|---|
  | TN | 13,42 M | |
  | LB (financiar todo) | 11,50 M | −14 % |
  | LE (solo lo prometedor) | 13,68 M | +2 % |

  No es dinero gratis ni estrategia dominante.
- **Tamaños de estudio a 20 años** (8 semillas; `docs/balance/r019-sizes-0.37.txt`):

  | Grupo | Estrategias |
  |---|---|
  | Pequeños | A 15,7 M · K 17,0 M · Z 15,6 M |
  | Medianos | TN 13,4 M · Y2 16,2 M · LE 13,7 M |
  | Grandes | SN 9,0 M · SP 10,7 M · Q 16,9 M |

  Nada pierde ingresos frente a 0.36. A sube por D-111 (ver riesgo).
- **Rendimiento** (`tools/perf/scenes.cjs`, 0.36.0 frente a 0.37.0, misma máquina; `docs/perf/scenes-0.36.0.json`, `docs/perf/scenes-0.37.0.json`):
  - Llamadas de dibujo, triángulos, geometrías y texturas iguales, con ±8 llamadas según lo que hagan las personas.
  - Fotograma y memoria, dentro del ruido de la GPU por software: repetidas, las escenas 5 y 7 oscilan entre 29 y 80 MB en ambas versiones.
  - Sin regresión medible; sin mejora tampoco.

### Riesgos y limitaciones
- **El fundador en solitario se acerca a crecer:** −8 % frente a K, antes −24 %. No domina, pero crecer pesa menos.
- **R-018 sigue parcial:** el sello indie es otro destino del dinero, pero modesto.
- **Diseñado y no implementado** (`[FUTURO]` en GAME_DESIGN §32): condiciones de contratos, distribución, derechos, dependencia de editora, financiación de superproducciones, vitrinas del museo y carteles por era, y rivales que reaccionen.
- La revisión de interfaz de este ciclo se limitó a las pantallas nuevas y a la auditoría automática en 3 tamaños; no hubo una revisión visual completa pantalla a pantalla.

---

## 2026-12-09 — v0.36 «Una economía con sentido y un estudio que crece de verdad» (0.36.0, no publicada)

0.35.0 sigue siendo la versión estable en `production-web` (sin tocar).

### Hecho
- **Árbol de investigación por ramas** (D-102): 8 ramas y herramientas de nivel 1 y 2, con requisitos y oficina mínima. Abre posibilidades reales:
  - géneros «ciudad» y «misterio»;
  - aspecto cuidado o escaparate;
  - banda sonora propia;
  - motor propio;
  - kit de adaptación;
  - QA automatizado;
  - flujo de soporte;
  - superproducciones.

  Ventana nueva por ramas (`.tech-tree`) y bloque «Tecnología del estudio» en el plan (`#np-tech`).
- **Especialidad del estudio** (D-103): noticia en el Daily, recuerdo, bonus explicado en el libro causal para los juegos afines y candidatos de su perfil.
- **Demasiadas manos** (D-104, coste de crecer): juegos pequeños y medianos con sitio para pocas personas; aviso en el plan.
- **Superproducciones** (D-105): presupuesto que compra calidad, encrucijada a mitad, veredicto memorable (hito o decepción), con noticias y reputación.
- **Recuerdos físicos** (D-106): pedestal del hito y placa de la especialidad.
- **Eras de la industria** (D-107): garaje, online (año 8) y mundos (año 15); solo suman.
- **Simulador:** estrategias TG/TA/TD/TT (árbol), TN/TAN/TDN (referencias) y SP/SH/SB/SN (superproducciones); informe `tools/sim-runner/invest.report.ts`.
- **Pruebas:**
  - Unitarias nuevas: `researchTree.test.ts` (13), `superproduction.test.ts` (6) y `eras.test.ts` (3); en total 543.
  - e2e nueva: `tools/e2e/tree.cjs` (12/12).
  - e2e repetidas: research 11/11, bigproduction 10/10, platforms 12/12, play 21/21.

### Medido (R-018; `docs/balance/r018-before-0.36.txt` → `docs/balance/r018-after-0.36.txt`; 6 semillas, 20 años)
- **Estrategias existentes conservadas:**

  | Estrategia | Antes | Después | Cambio | Motivo |
  |---|---|---|---|---|
  | A | 12,97 M | 13,01 M | +0 % | |
  | K | 17,2 M | 17,1 M | −1 % | |
  | Z | 15,6 M | 15,4 M | −1 % | |
  | Y2 | 16,2 M | 16,5 M | +2 % | |
  | P | 17,6 M | 18,4 M | +5 % | Era de los mundos |
  | Q | 16,3 M | 17,0 M | +4 % | Era de los mundos |
  | PM | 17,6 M | 18,5 M | +5 % | Era online |
  | RS | 22,5 M | 24,2 M | +8 % | Multijugador en la era online |

  Nada pierde ingresos.
- **Árbol** (frente al mismo equipo y los mismos juegos sin árbol): TG +16 %, TT +7 %, TD +13 %, TA +17 %, con ~80–150 k invertidos. La primera calibración daba +40–60 % y se corrigió.
- **Superproducciones** (frente a SN, 8,9 M):

  | Estrategia | Dinero | Diferencia | Detalle |
  |---|---|---|---|
  | SP (pulir) | 11,1 M | +25 % | 40 % hitos, 42 % decepciones |
  | SH (mantener rumbo) | 8,3 M | −7 % | |
  | SB (todo a una) | 6,2 M | −31 % | Más premios |

### Limitaciones
- R-018 queda **parcialmente** resuelto. Hay destinos de dinero que importan (superproducciones de 150 k–1,5 M; árbol de ~400 k en total), pero un estudio de 6 personas sigue acumulando 13–21 M en 20 años. No se recortan ingresos, por la regla del propietario.
- La investigación es barata comparada con los ingresos tardíos. Si el propietario lo pide, se puede hacer que el coste escale con la fama.
- El simulador sigue políticas fijas: «pulir» es la mejor respuesta de la estrategia en la encrucijada, pero con presupuestos y temas distintos cambia.
- No hay modelo voxel propio para «ciudad» y «misterio» más allá de las portadas.
- Las eras no tienen evento visual en la oficina (solo el Daily y el recuerdo).

## 2026-12-05 — Road to Alpha, primera parte (0.34.0 «New Horizons»)

0.33.0 publicada (`795dfdc`).

### Hecho (0.34.0)
- **R-017 resuelto** (D-098): alcance de las funcionalidades según encaje y con rendimientos decrecientes, integración entre funcionalidades (trabajo y errores; la optimización ayuda), expectativas de las producciones ambiciosas relativas al estudio. `tests/sim/r017.test.ts` falla con el código anterior (comprobado en un worktree).
- **Plataformas ficticias** (D-099): `src/content/platforms.ts` (PC, Kubo, Pip, Nimbo y dos generaciones más), `src/sim/systems/platforms.ts` (vida, públicos, solapamiento, costes, exclusivas, juego de lanzamiento, certificación, adaptaciones, noticias). Desbloqueo `platforms` con el tercer juego; la funcionalidad «Multiplataforma» deja de ofrecerse entonces. Interfaz: plataformas en el plan (`#np-platforms`), línea en los resultados (`#res-platforms`), adaptaciones en «Tus juegos» (`[data-port]`), tema de ayuda, noticias de Empires Daily.
- **Adaptaciones** como trabajo de soporte (`kind: 'port'`), con su ola de ventas (`result.platforms.port`) y cola más ancha.
- **Corrección:** las olas de ventas de las actualizaciones no descontaban la parte de la editorial (D-097).
- **Publicación reproducible** (D-100): fecha de compilación = fecha del commit; etiqueta `-dirty` con cambios sin commit; `tools/release/release.mjs` (candidate/stamp/verify, manifiesto SHA-256); `release.json` en `production-web` (la etiqueta es el commit de origen mientras el código sea idéntico); la galería falla si una imagen listada no se generó en la ejecución y escribe `MANIFEST.json`; g46 se fuerza de forma determinista.
- Simulador: estrategias PM, PA, PX, PS, PB, PZ, PP; informe `tools/sim-runner/platforms.report.ts`. e2e nueva `platforms.cjs` (12 comprobaciones).

### Medido
Ver `GAMEPLAY_REVIEW.md` §12: multiplataforma bien elegida +15 % a 6–10 años; a ciegas, +4–5 %; mal encaje, ≈ −1 %; exclusivas a ciegas, −5 a −20 %; adaptarlo todo, ≈ 0. La primera calibración era dominante (+48–59 %) y se corrigió antes de publicar.

### Limitaciones
- El dinero acumulado sigue siendo enorme (Z: 4 M a 6 años): R-018 pendiente; las cuotas fijas (kits) pierden peso en estudios ricos, por eso el coste de lanzamiento es proporcional.
- La Expo todavía no presenta plataformas; no hay acuerdos de publicación con el fabricante más allá de la exclusiva.

## 2026-12-04 — Beyond Limits, cuarta parte (0.33.0)

0.32.0 publicada (`7a8e4dc`, corregida en `4feeca8`; bundle `4d654340…`).

### Hecho (0.33.0)
- **Música ambiental procedural** (D-095): `src/audio/music.ts` (compositor puro y determinista) y programación por compases en `SoundEngine`; volumen «Música».
- **Comunidad de jugadores** (D-096): `src/sim/systems/community.ts`; sección en la historia del estudio (H), avisos, ayuda; estrategias CM/CL.
- **Editoriales** (D-097): `src/content/publishers.ts`, `src/sim/systems/deals.ts`; elección en el plan, línea en resultados y en finanzas; estrategias DP/DL/DO/DE.
- Pruebas: `tests/audio/music.test.ts`, `tests/sim/community.test.ts`, `tests/sim/deals.test.ts`; e2e `community.cjs`, `deals.cjs`, `sound.cjs` ampliada; informe `community.report.ts`.

### Problemas encontrados
- **Error de publicación (corregido):** el commit de 0.32.0 incluyó un enlace simbólico `node_modules` creado para compilar en un worktree (`.gitignore` tenía `node_modules/`, que no cubre enlaces). Al fusionarlo se sustituyó la carpeta real de dependencias. Corregido con un commit sin cambios de código en `production-web` (`4feeca8`, bundle idéntico), `.gitignore` ahora ignora `node_modules` también como enlace y se reinstaló con `npm ci`. Lección: en los worktrees de publicación, añadir archivos por ruta, nunca `git add -A`.
- La comunidad compraba en cada lanzamiento: «dos juegos a la vez» llegaba a +32 % frente a Z. Corregido con el apetito que se recupera con el tiempo (+11 %).
- Las editoriales pagaban adelantos ridículos (−27 %/−40 % siempre): ahora el adelanto es un anticipo con descuento de su parte esperada.
- `roles` (e2e) fallaba a veces en la tanda: una decisión tapaba el menú. Corregido como `story`.

---

## 2026-12-04 — Beyond Limits, tercera parte (0.32.0)

0.31.0 publicada (`291abff`).

### Hecho (0.32.0)
- **Rendimiento:** cada mueble, una sola malla (D-094): un 30–35 % menos de llamadas de dibujo en las escenas con oficina; aspecto idéntico.
- **Historia de la industria:** ganadores de cada ceremonia guardados por año (D-094).
- **Línea del tiempo del estudio** en la ventana de la historia (D-094).
- **Empirians contratados en pausa** aparecían amontonados en el centro hasta reanudar: ahora se colocan en su sitio al crearse.
- Pruebas: historial de premios acotado (`industry.test.ts`); e2e `timeline.cjs` (7/7). `tools/e2e/run-all.sh` ejecuta todas las e2e en serie.

### Problemas encontrados
- La e2e `story` fallaba a veces en la serie completa: las horas simuladas podían traer una decisión que tapaba el panel de decoración. La prueba ahora la responde antes (3/3 seguidas).

---

## 2026-12-04 — Beyond Limits, segunda parte (0.31.0)

0.30.0 publicada (`31e7c46`; bundle `57ce9add…`; 37 suites e2e, galería 59, actualización 0.29 → 0.30 sin errores).

### Hecho (0.31.0)
- **Libro de cuentas y finanzas** (D-092): `finance.ts`; 32 puntos que cambiaban el dinero pasan por `book()` (mismas cantidades: las simulaciones dan los mismos resultados con los cambios económicos desactivados). Ventana de finanzas desde el dinero del HUD.
- **Cierre anual con impuesto** y **revisión salarial** (D-092), medidos antes/después con las mismas semillas (tabla en `GAMEPLAY_REVIEW.md` §10).
- **Catálogo grande** (búsqueda, filtros, orden, sagas juntas), **ayuda progresiva**, **banderín del segundo equipo**, **escenas de rendimiento** (D-093).
- Pruebas: `tests/sim/finance.test.ts` (el libro cuadra con el dinero, cierre una sola vez, reglas del impuesto, guardado acotado, partida antigua sin libro, revisión salarial); e2e `finance.cjs` (8/8) y `catalog.cjs` (9/9).

### Problemas encontrados
- Redondear cada apunte del libro descuadraba 3 € en 800 días: se guarda el valor exacto.
- La prueba de no-dominancia de la investigación (4 semillas, 3 años) era ruido: con el nuevo impuesto daba −6 %; con 6 semillas y 6 años, +4 % (10 años: +8 %). Se ajustó al método del informe.
- Rendimiento (escenas): las llamadas de dibujo crecen ~19 por Empirian; el tiempo de fotograma en GPU por software no representa un dispositivo real.

### Riesgos
- R-017 (funcionalidades casi gratis con equipos grandes) y R-018 (sigue habiendo millones) en `ROADMAP.md`.

---

## 2026-12-04 — Decimoctava sesión: Beyond Limits (0.30.0)

Estado inicial real: `production-web` = 0.29.0, rama limpia.

### Hecho (0.30.0)
- **Dos juegos a la vez** (D-090): dos huecos (`activeProjectId` + `secondProjectId`, opcional, sin migración). Decisiones, momentos y plazos con su `projectId`; HUD con los dos juegos; panel por juego; el segundo no se anuncia. Pruebas: `tests/sim/twoGames.test.ts` (sin trabajo doble, presupuestos separados, decisiones por juego, ambos se publican una vez en cualquier orden, guardar/cargar, pausa) y `tools/e2e/twogames.cjs` (7/7).
- **Investigación y tecnología propia** (D-091): `src/content/tech.ts`, `src/sim/systems/research.ts`, ventana desde el HUD, pastilla de progreso, investigación del segundo equipo junto a un juego. Pruebas: `tests/sim/research.test.ts` (desbloqueo, coste, resultado a medias sembrado, refinar, efectos reales, segundo equipo, máximo, no-dominancia) y `tools/e2e/research.cjs` (11/11).
- **Escena:** un Empirian creado con el mundo en pausa (contratar en pausa, cargar) aparecía amontonado en el centro de la sala hasta reanudar; ahora aparece ya en su sitio.

### Medición (simulador de carreras, `tools/sim-runner/beyond.report.ts`, 6 semillas)
| Estrategia (equipo de 4) | 3 años | 6 años | Juegos (6 a) | Nota |
|---|---|---|---|---|
| Z — un juego cada vez | 2,20 M | 5,42 M | 22 | 8,28 |
| Y2 — dos juegos a la vez, 1.ª versión | 4,32 M (+97 %) | 10,4 M (+92 %) | 71 | 8,37 |
| Y2 — con «lanzamientos propios a la vez» (60 d, 0,5) | 2,45 M (+11 %) | 5,92 M (+9 %) | 71 | 8,37 |
| FN — funciones ambiciosas, sin herramientas | 3,53 M | 9,96 M | 22,5 | 8,29 |
| FR — las mismas, investigando sus herramientas | 3,89 M (+10 %) | 10,7 M (+8 %) | 22,5 | 8,49 |
| RS — herramientas que no encajan | −13 % | −8 % | 22 | 8,40 |

Primer intento de la regla de mercado (ventana de 45 días sin condición de desarrollo simultáneo): rompía la prueba de auditoría porque afectaba a juegos cortos hechos uno tras otro. Se limitó a juegos **hechos a la vez**.

### Riesgos
- El dinero acumulado a 6 años (5–10 M) sigue siendo alto en todas las estrategias: es el bloque de economía (siguiente).
- Los juegos del segundo equipo de dos personas salen casi tan bien como los del equipo principal: el tamaño del equipo influye poco en la nota de los juegos pequeños.

---

## 2026-12-02 — Decimoséptima sesión: The Next Generation (0.29.0; 0.28.0 no se publicó)

**0.28.0 no se publicó:** su candidata (`d34b30f`) mostraba una clave sin traducir en la barra inferior durante una edición especial (faltaban los textos `support.pill.*`). Se detectó al escribir la interfaz de los equipos; se paró su tanda e2e y todo salió junto como 0.29.0. Nueva prueba: cada tipo de trabajo de soporte necesita sus textos (comprobada quitando una clave a propósito).

Estado inicial real: `production-web` = 0.27.0 (`2134e96`), rama = `41476be`, limpio.

### Auditoría de la primera hora (jugando por la interfaz, 1 día = 3 s a 1x)
| Minuto (1x) | Qué pasa | Problema |
|---|---|---|
| 0–3 | primer juego (≈ 43 días), 3 ventanas | bien: sencillo |
| 3 | primer lanzamiento: 4 desbloqueos a la vez | la ilusión de cada novedad se diluye |
| 4–60 | objetivo del HUD fijo: «Mejora tu ordenador» | si el jugador no lo hace, nunca se le sugiere contratar, ampliar, un juego mediano… |
| 3–60 | 2–6 ventanas por minuto (≈ 4–5 por juego), casi siempre las mismas | rutina: gran idea, plan de pulido, idea de alcance en cada juego |
| cada 14 días | «Han llegado currículums» aunque no haya sitio | aviso que no se puede atender |
| 60 | 2,1 M €, sin contratar a nadie | el dinero no le dice nada a un jugador que no explora |
Correcciones en D-085. Después: los objetivos rotan (contratar → juego mediano → crítica de 8 → legado…) y las ventanas de rutina bajan a partir del cuarto juego.

### Hecho
- Identidad creativa con público y dirección, momento «escuchar o mantener la visión», críticas contextuales (D-086).
- Ediciones especiales (D-087), juegos favoritos (D-088).
- Interfaz: la identidad va en la columna izquierda del diálogo (la derecha crecía sin fin).
- **Dos equipos** (D-089): un juego y un encargo o un trabajo de soporte a la vez, con responsables; ventana del equipo con el reparto y quién coordina; indicador en la barra inferior.

### Problemas encontrados
- Las tres identidades eran dominantes en su primera versión (+18 a +34 %): reequilibradas con medición (D-086).
- La ilusión por la secuela del juego favorito, aplicada también al fundador, rompía la prueba de no-dominancia de las secuelas: solo empleados.
- Dos personas que proponen la misma idea son una idea (deduplicación existente): la prueba esperaba otra cosa.
- **Defecto real de interfaz detrás de varias e2e intermitentes:** la ventana de resultados se abría sola 1,8 s después de cada lanzamiento y **sustituía la ventana que el jugador acababa de abrir** (Historia, catálogo, diálogo de nuevo juego…). Las pruebas lo esquivaban reabriendo su ventana; ahora el juego lo corrige: los resultados esperan a que el jugador cierre su ventana o salga del modo decoración. Tras el arreglo, `story` (que falló en la tanda completa) pasa 3/3.

---

## 2026-11-29 — Decimosexta sesión (2.ª parte): marketing, promesas y la Empires Expo (0.27.0)

### Hecho
- Anuncio del juego con promesa y campaña; sorpresa del boca a boca para los juegos no anunciados (D-083).
- Empires Expo anual como acontecimiento de calendario (D-084).
- Higiene de guardado: los impulsos de ventas caducados y los «momentos ofrecidos» (solo útiles durante el desarrollo) salen del guardado.

### Problemas encontrados (y cómo se midieron)
- **Anunciar era casi dominante** (+8,6 %, mejor en 12/12): se añadió la estrategia contraria (sorprender) y se bajó el interés del anuncio.
- **La sorpresa también premiaba secuelas** (absurdo: sus fans las esperaban) y hacía que las secuelas perdieran su prueba de no-dominancia: excluidas.
- **La Expo dentro del sorteo de acontecimientos** consumía tiradas y desplazaba el calendario: con las 12 semillas de la prueba de economía, los juegos parecían un 8–9 % más pobres. Se aisló la causa (sin Expo, cifras idénticas a 0.26; respondiendo «seguir trabajando», la misma caída) y se midió con 48 semillas (−2,3 % real). Calendario propio + recuerdo al salir: neutra.
- La prueba de economía pasa de 12 a 36 semillas (más potencia estadística, mismos umbrales; ya se sabía sensible a la suerte, D-055).
- Presupuesto de guardado: la Expo deja una línea y un recuerdo al año; cuentan en el presupuesto acotado (medido: 6,15 KB, ≈ 0,35 KB por año), que pasa de 6 a 8 KB. El de 5 KB por producto se mantiene (se liberaron datos que solo servían durante el desarrollo).

### Pruebas ejecutadas (0.27.0)
- `npx vitest run`: **426 pruebas** (nuevas: marketing y promesas, no-dominancia del anuncio).
- E2E en serie: **32 suites en verde a la primera** (nueva `marketing` 8/8) + primeros minutos sin errores. Galería 58. Actualización real 0.26.0 → 0.27.0 sin errores.

---

## 2026-11-29 — Decimosexta sesión: The Empire Era — 1.ª parte (0.26.0)

Estado inicial real: `production-web` = 0.25.0 (`32027fa`), rama = `49aea59`, árbol limpio.

### Economía a 20 años (antes de 0.26.0; 6 semillas, `economy20.report.ts`)
- Desde el 2.º año entran ≈ 600 000 €/año (estudio en solitario) y apenas se gasta: presupuestos de 1 500 € por juego, sin alquiler en la primera oficina, salarios de ≈ 25 000 €/año por persona. Un juego pequeño rinde ≈ 80 000 €; uno mediano con equipo, ≈ 270 000 €.
- Dinero: 0,24 M (1 año), 1,4 M (3), 2,8 M (5), 6,1 M (10), 12,5 M (20). El dinero deja de importar hacia el 2.º año.

### Hecho
- Grandes producciones (D-080), la sede (D-081), instalaciones y prestigio (D-082).
- El simulador amplía la oficina cuando el equipo no cabe (antes, las estrategias con contrataciones se quedaban en dos personas sin avisar).

### Después (5 y 10 años)
| Estrategia | Gasto a 10 años (salarios + presupuestos + oficina) | Dinero 5 / 10 años | Nota 10 años |
|---|---|---|---|
| K (equipo de 3, juegos medianos) | 0,65 M | 3,7 M / 8,3 M | 8,55 |
| P (grandes producciones) | 1,04 M | 3,8 M / 9,4 M | 8,39 |
| Q (imperio: 5 personas, instalaciones, grandes producciones) | 1,91 M | 3,6 M / 8,8 M | 8,43 |
- Tres caminos con forma distinta y resultado parecido; ninguno dominante. **Sigue habiendo mucho dinero acumulado**: el propietario pidió no recortarlo artificialmente; los siguientes destinos (ferias, ediciones especiales, investigación) deben ofrecer más decisiones a un estudio rico.

### Problemas encontrados
- Primera versión de las grandes producciones, dominante (+53 % a 10 años): alcance rebajado (×3,4 → ×2,6); ahora es una apuesta.
- El prefijo «L» de la nueva estrategia ya existía: el informe medía la estrategia equivocada. Renombrada a «P».
- El escáner de claves de traducción tomó por clave el nombre de un parámetro (`key: 'testing'`): parámetro renombrado.

### Pruebas ejecutadas (0.26.0)
- `npx vitest run`: **417 pruebas** (nuevas: grandes producciones con no-dominancia, instalaciones, sede).
- E2E en serie: **31 suites en verde a la primera** (nueva `bigproduction` 10/10) + primeros minutos sin errores. Galería 58. Actualización real 0.25.0 → 0.26.0 sin errores.
- Rendimiento (SwiftShader, gráficos por software, no un dispositivo real): sede con 4 personas y 12 muebles nuevos: 93 llamadas de dibujo, 116 k triángulos, 77 geometrías, 28–36 FPS; la oficina inicial ronda 28 llamadas y 44 k triángulos.

---

## 2026-11-29 — Decimoquinta sesión (2.ª parte): identidad, legado y partida larga (0.25.0)

### Hecho
- Identidad emergente del estudio, 8 ambiciones de legado que continúan los objetivos del HUD, clásicos (D-078).
- Análisis de partida larga con el simulador (`tools/sim-runner/longgame.report.ts`, 8 semillas por estrategia) y madurez de la industria (D-079).

### Partida larga (antes → después de D-079)
| Estrategia | 3 años | 10 años |
|---|---|---|
| A (juegos pequeños) | nota 7,33 → 7,23; premios 3,6 → 2,5 | nota 8,09 → 7,72; premios 17,1 → 7,8; dinero 6,9 M → 5,7 M |
| S (sagas) | legado 5,0/8 → 4,9/8 | premios 17,8 → 11,0; legado 7,0 → 6,4/8 |
| J (equipo) | nota 7,97 → 7,85 | nota 8,85 → 8,50; premios 9,1 → 4,6 |
| N (ideas del equipo) | nota 7,51 → 7,41 | premios 17,9 → 11,4 |
- Lo que sigue roto: el **dinero se acumula** sin destino (propuestas en GAME_DESIGN 27.10).
- La identidad que surge depende de la estrategia: sagas (S), cuidar productos (M), calidad/maestros de una temática (A, D, J, N).

### Problemas encontrados
- **Visual:** los hitos de legado salían en la Historia como «Logro: ach.undefined.name…» (reutilizaban el tipo de recuerdo `achievement`, que tiene otra plantilla). Tipo propio `legacy`; prueba unitaria y comprobación e2e de que la Historia no muestra claves ni «undefined».
- La exigencia de la crítica, aplicada desde el día 1, hacía los encargos relativamente mejores (prueba de economía): ahora empieza el segundo año, que además respeta el inicio sencillo.
- Presupuesto de guardado: los datos de la industria y de la historia del estudio (acotados) tienen ahora su propio límite, medido (4,1 KB en una carrera de 30 juegos), y el de 5 KB por producto se mantiene.

### Pruebas ejecutadas (0.25.0)
- `npx vitest run`: **397 pruebas**.
- E2E en serie: **30 suites en verde a la primera** + primeros minutos sin errores. Galería 58. Actualización real 0.24.0 → 0.25.0 sin errores.

---

## 2026-11-29 — Decimoquinta sesión: From Studio to Empire — 1.ª parte (0.24.0)

Estado inicial real: `production-web` = 0.23.0 (`8aaae14`); rama de desarrollo = `3213e9b` (solo documentación encima). Ya existían cámara, mover/rotar/deshacer muebles, interacciones con objetos, decisiones contextuales, tendencias y secuelas: no se rehízo nada de eso.

### Hecho
- **Industria** (`src/sim/systems/industry.ts`): rivales con trayectoria, estilo, prestigio, sagas y noticias propias; una tendencia nacida del éxito del rival innovador; **Empires Awards** anuales por méritos (juego del año, innovación, estudio pequeño), con estatuilla, recuerdo, titular y chip en «Tus juegos». Sección «La industria» en el Daily.
- **Catálogo:** cada juego muestra su saga («Saga «Turbo» · entrega 2») y sus premios.
- **Carreras** (`src/sim/systems/careerPath.ts`): trayectoria, aniversarios con celebración, sueños de los empleados.
- **Luz del día** suave en la escena.

### Problemas encontrados
- La prueba de «cada titular corresponde a un cambio real» falló con los titulares nuevos (aún no los conocía): ampliada para comprobarlos de verdad (el rival publicó hoy ese juego con esa nota; el premio está en el estado).
- Las plurales del i18n usan `count` y claves `_one/_other`, no la sintaxis ICU que escribí al principio.
- La primera versión de la e2e esperaba la estatuilla antes de que se comprobaran los logros (diario) y un aniversario antes del día 366: expectativas de la prueba, no fallos del juego.
- En la tanda completa, `industry` falló porque una ventana en cola sustituyó al Daily (la prueba ahora lo reabre hasta que es el visible) y `story` contaba 9 logros (ahora 10, con el premio). `roles` falló una vez (una ventana lateral tapó el menú) y pasó 3 de 3 al repetirla sola: intermitente, anotado.

### Pruebas ejecutadas (0.24.0)
- `npx vitest run`: **390 pruebas** (nuevas: rivales, premios, carreras; prueba de titulares ampliada).
- E2E en serie: **30 suites** (nueva `industry` 12/12); `story` e `industry` corregidas y repetidas en verde; `roles` intermitente (3/3 al repetir). Primeros minutos sin errores. Galería 58. Actualización real 0.23.0 → 0.24.0 sin errores.

---

## 2026-11-27 — Decimocuarta sesión (3.ª parte): secuelas y sagas (0.23.0)

Bloque 7 de «Build Your Own Empire» (D-073).

### Hecho
- `src/sim/systems/sequels.ts`: secuela de un juego con nota ≥ 6,5 (una por juego, misma temática): fans según nota y ventas del original (interés inicial, alcance en el lanzamiento), 10 % menos de trabajo, comparación de la crítica con el original (decepción o superación, explicada en los resultados), cansancio de la saga desde la tercera entrega, recuerdo de cada entrega.
- Diálogo de nuevo juego: «O una secuela» con los juegos que pueden tenerla, sus fans en palabras y el nombre numerado.
- Simulador: estrategia «S» e informe `tools/sim-runner/sequels.report.ts`.

### Problemas encontrados
- **La primera versión era dominante** (+9,5 % a dos años, mejor en casi todas las semillas): la decepción solo llegaba por debajo de «original − 0,3» y el alcance extra era del 25 %. Ahora los fans esperan al menos lo mismo que el original y el alcance es del 15 %: +3,3 % de media, peor en 6 de 16 semillas.
- La e2e no encontraba el botón: la ventana de resultados pendiente sustituía al diálogo (comportamiento existente de la cola de ventanas); la prueba cierra antes los resultados.
- El botón de secuela salía sin estilo (el CSS de las ideas cuelga de `.ideas`).

### Pruebas ejecutadas (0.23.0)
- `npx vitest run`: **376 pruebas** (nuevas: secuelas, sagas y no-dominancia con 10 carreras de dos años).
- E2E en serie: **29 suites** (nueva `sequels` 7/7) + primeros minutos sin errores. `play` falló una vez en «la copia de seguridad recupera la partida» (el aviso tardó; era la primera suite, con el navegador en frío) y pasó 3 de 3 veces al repetirla sola: intermitente conocido, sin relación con 0.23. Galería 58 (nueva g59). Actualización real 0.22.0 → 0.23.0 sin errores.

---

## 2026-11-27 — Decimocuarta sesión (2.ª parte): la oficina funcional (0.22.0)

Bloques 2 y 3 de «Build Your Own Empire» (D-072).

### Hecho
- **Acabados nuevos:** 5 paredes (ladrillo con patrón de juntas, hormigón, blanco, bosque, coral) y 5 suelos (hormigón moteado, espiga en diagonal, baldosa blanca, madera oscura, ajedrez); muestras con su textura en el panel.
- **Muebles con uso:** mesa de reuniones, rincón de la tele, lámpara de arco, armario alto (modelos voxel originales, A-026). `use` en el catálogo: jugar (recreativa, consola), leer (estantería), mirar (vitrina), pizarra, reunión, ver la tele.
- **Interacciones:** puntos de interacción por uso con su postura (nuevas poses `play`, `read`, `watch` en `EmpirianView`), orientados al objeto; **reservas** (un punto, una persona); con mesa de reuniones, las charlas se hacen en sus extremos, frente a frente; el puf o el sofá siguen siendo el sitio para descansar (la tele no les quita el sitio).
- **Zonas y estilo de oficina** (`src/sim/systems/officeZones.ts`): zonas que surgen de muebles relacionados y cercanos (con su nombre flotando en el modo decoración) y un estilo combinable (industrial, acogedor, retro, moderno, minimalista, creativo). Descriptivos, sin efecto económico.

### Problemas encontrados
- Posiciones de interacción de la recreativa y la estantería dentro del mueble (la cabeza atravesaba): corregidas con la prueba de geometría real (`tests/render/interactions.test.ts`).
- La tele «robaba» el sitio de descanso al puf (el mejor descanso se elegía por número, sin mirar la postura): ahora el descanso es solo para asientos de tipo sofá.
- La capa de etiquetas de zonas tapaba los botones del panel (regla `#ui > *` con `pointer-events: auto`): ahora va debajo del panel y sin eventos. Lo detectó la verificación visual, no las pruebas: añadido a la e2e.
- Faltaban textos de los objetos nuevos y ninguna prueba lo detectaba: `i18n.test.ts` comprueba ahora nombre y descripción de **todos** los objetos del catálogo.
- La e2e de reservas se comprobó **contra código defectuoso** (reservas desactivadas): falla (28 muestras compartidas) y pasa con el código correcto.
- La e2e `style` contaba exactamente los 5+4 acabados antiguos: actualizada a 10+9.

### Pruebas ejecutadas (0.22.0)
- `npx vitest run`: **368 pruebas** (nuevas: interacciones con geometría real, zonas y estilo, textos de todos los objetos).
- E2E en serie: **28 suites** en verde (nueva `interactions` 10/10; `style` tras actualizar la cuenta de acabados) + auditoría de primeros minutos sin errores. Galería 57 (nueva g58). Actualización real 0.21.0 → 0.22.0 sin errores.

---

## 2026-11-27 — Decimocuarta sesión: Build Your Own Empire — 1.ª parte (0.21.0)

### Estado verificado al empezar
Coincide: `production-web` = 0.20.0 (`91533a8`), desarrollo `f1ca28e`, 335 pruebas, 26 suites e2e.

### Resumen
- **Cámara nueva** (D-071): zoom suave, desplazar, órbita suave, ver de cerca, seguir, vista general; en pausa también.
- **Deshacer en decoración** (D-071), **avisos agrupados**, **HUD vertical en móvil** corregido.
- **Decisiones pendientes** (D-070): oficina o proyecto; un juego antiguo vuelve a estar de moda.

### Problemas encontrados
- El botón «Vista general» no aparecía: la hoja de estilos lo oculta y el código restauraba el estilo vacío (encontrado por la e2e nueva).
- «Mejorar la oficina» era una mejora momentánea que nunca compensaba (−4 % de dinero en la referencia): ahora es una renovación duradera; medido, ninguna opción domina.
- El umbral de «oficina sencilla» estaba por debajo de la oficina inicial (0,71): el evento nunca salía. Ahora es relativo al tamaño del equipo.
- Las nuevas decisiones rompían el simulador automático (sin respuesta por defecto) y la prueba de textos (las forzaba en un estado donde no aplican): adaptados; la prueba del juego antiguo exige que el evento aparezca.
- Móvil vertical: la velocidad 1x quedaba fuera de la pantalla.
- La galería falló porque una decisión nueva aparecía justo al abrir el diálogo de nuevo juego: ahora contesta lo pendiente antes.

### Pruebas ejecutadas (0.21.0)
- `npx vitest run`: **350 pruebas** (nuevas: cámara, deshacer, decisiones nuevas).
- E2E en serie: **27 suites** en verde a la primera (nueva camera 16/16) + auditoría de primeros minutos. Galería 57 (nueva g57). Actualización real 0.20.0 → 0.21.0 sin errores.

---

## 2026-11-26 — Decimotercera sesión (3.ª parte): acontecimientos contextuales y ritmo (0.20.0)

### Resumen
- **Recomendación de clientes** (noticia sin ventana) y **personalidad en el debate** (D-069).
- **Ritmo:** el simulador de carreras registra los días con algo notable; los periodos tranquilos largos (hasta 79 días con equipo y juegos medianos) se acortan con ideas de «ensoñación» durante producciones largas (25–31 días como máximo).

### Problemas encontrados
- Una prueba de la recomendación era **vacía**: en partidas normales la lista de ofertas está llena y la recomendación nunca ocurría. Ahora sustituye a la oferta que antes caduca y la prueba exige que ocurra.
- Exigir que no cambiara la suerte del resto de la economía era imposible (cambiar la lista de ofertas cambia sorteos posteriores): la prueba comprueba determinismo y el equilibrio se comprueba con las carreras.
- La prima del 15 % llevaba los encargos a 0,755 del dinero de solo juegos (límite 0,75); con 5 %, 0,744.
- Ideas de ensoñación al azar: «seguir siempre» bajaba al 87 % (trampa). Ahora eligen el tema con más demanda; la estrategia del simulador planifica +5 días al seguir una idea; resultado: mejor nota, menos dinero (intercambio).
- Cada idea dejaba un recuerdo y el guardado volvió a superar su presupuesto: el recuerdo se crea al usar la idea.

### Pruebas ejecutadas (0.20.0)
- `npx vitest run`: **335 pruebas**. E2E en serie: 26 suites en verde a la primera + auditoría de primeros minutos. Actualización real 0.19.0 → 0.20.0 sin errores. Galería sin cambios visuales nuevos (56).

---

## 2026-11-26 — Decimotercera sesión (2.ª parte): recuerdos físicos, identidad e ideas (0.19.0)

### Resumen
- **Identidad de cada juego** (D-067): caja voxel y portada 2D derivadas del juego (temática, nota, tamaño, actualizaciones), en resultados y en «Tus juegos».
- **Cajas físicas:** todos los juegos, solos y en orden, en vitrinas (primero) y estanterías; partidas antiguas incluidas. Vitrina de juegos nueva.
- **Recuerdos de hitos reales:** portada enmarcada del primer juego, cartucho de oro (10 juegos), tablón de fans (primera actualización).
- **Catálogo nuevo:** consola retro (punto de ocio de los Empirians), estante de figuras, pila de libros, monstera.
- **Historia del producto:** versión, ventas en miniatura, aniversarios de juegos destacados.
- **Ideas del equipo** (D-068).

### Problemas encontrados
- **Escala:** diseñé los modelos nuevos con celdas de 10 vóxeles; son de 6. Una prueba nueva de huella para **todo** el catálogo lo detectó y destapó dos fallos antiguos: las cajas de la estantería atravesaban su lateral y una se apoyaba dentro de una balda (corregidos); el sillón y la planta pequeña sobresalen hasta 1 vóxel (documentado en la prueba).
- La balda central de la estantería tiene adornos: las cajas van en la balda superior y encima; las cajas de juegos medianos son más anchas, no más altas, para caber en cualquier balda.
- Primera versión de la prueba de cajas: con medio vóxel en dos ejes la comprobación de choque no comprobaba nada. Corregida.
- **Ideas dominantes:** la primera versión daba ventaja gratis (+7–8 % de dinero, gana 11–12/12 semillas). Con +12 % de trabajo: −0,7 %/+2 % según el horizonte (5/12 y 8/12).
- **Tamaño de guardado:** los aniversarios de todos los juegos cada año superaban el presupuesto por producto (5126 > 5120 bytes) y llenaban de avisos. Medido: limitado a juegos destacados y años 1, 5 y 10 (4,85 KB).
- La vitrina quedaba vacía porque se llenaba antes la estantería: ahora las vitrinas van primero.
- e2e `story` contaba 6 logros y 5 trofeos bloqueados: ahora 9 y 7 (los tres recuerdos nuevos). Actualizada.

### Pruebas ejecutadas (0.19.0)
- `npx vitest run`: **331 pruebas** (nuevas: identidad y huella de catálogo, inspiración, aniversarios, recuerdos de hitos, no-dominancia de ideas).
- E2E en serie, sin nada más ejecutándose: 26 suites en verde (nueva collection 10/10; story 10/10 tras actualizar sus cuentas) + auditoría de primeros minutos sin errores.
- Galería 56 (nuevas g55 vitrina, g56 ideas). Actualización real 0.18.0 → 0.19.0 sin errores.

---

## 2026-11-26 — Decimotercera sesión: A Living Little World — 1.ª parte (0.18.0)

### Estado verificado al empezar
Coincide: `production-web` = 0.17.0 (`e992610`), desarrollo `b1df2f6`, 260 pruebas.

### Resumen
- **Shaders (validación):** arranque 0.17.0 frente a desarrollo, navegador en frío, 3 ejecuciones cada uno: hasta dos frames tras empezar, 89–106 ms frente a 67–72 ms; memoria JS 15–16 MB igual; 6 → 9 programas de shader y 12 → 13 texturas; durante 15 s de juego, 0.17.0 tiene congelaciones de 0,56–1,09 s y desarrollo ninguna. No hay espera inicial añadida ni problema de memoria apreciable.
- **Empirians vivos (D-065):** gestos con personalidad y ritmo propio, reacciones escalonadas, saludos al cruzarse, miradas al que levanta la mano o a la decoración nueva.
- **Oficina viva:** objetos personales por rasgo, vapor de taza por la mañana, luz del ordenador que parpadea al trabajar.
- **Sonido (D-066):** identidad sonora procedural con volúmenes y silencio.

### Problemas encontrados
- Un gesto programado para el futuro se descartaba en el primer frame; por eso la primera prueba de geometría de gestos pasaba **sin comprobar nada**. Al corregirlo, la prueba detectó un fallo real: sentado en la silla ergonómica, echar la cabeza atrás (estirarse, bostezar) la metía en el respaldo. Ahora, sentado, la cabeza apenas se inclina hacia atrás.
- La comprobación con cajas alineadas a los ejes exageraba los choques de una cabeza girada (casi todos los gestos «chocaban»): se cambió a una comprobación orientada (vóxeles del mueble en el espacio local de la cabeza).
- Brazos levantados invisibles: con el brazo arriba, la rotación que lo separa del cuerpo lo llevaba **hacia dentro**, detrás de la cabeza. Afectaba también a la celebración existente. Corregido.
- En las capturas, el tiempo del mundo avanza más despacio que el real (pocos frames y delta limitado a 250 ms): las sondas visuales esperan en tiempo de mundo.
- El detector de claves de traducción confundió `key: 'master'` (un tipo) con una clave: renombrado.
- **e2e `routines`:** «un fracaso decepciona al equipo» miraba las caras en el mismo instante; con reacciones escalonadas (y con el mundo en pausa, que las retiene) ya no tenía sentido. La prueba ahora deja correr 1,3 s de mundo y comprueba además que **no** reaccionan todos a la vez (9/9).
- **e2e `play`:** una vez falló «la partida corrupta se recupera de una copia»: la recuperación fue correcta (tick esperado), pero el aviso no había aparecido a los 2,5 s fijos. Coincidió con pruebas unitarias pesadas que lancé en paralelo (error mío de método). En solitario pasó 3/3; la prueba espera ahora al aviso (hasta 6 s). Causa probable, no demostrada.

### Pruebas ejecutadas (0.18.0)
- `npx vitest run`: **286 pruebas**.
- E2E en serie sobre el build: 25 suites con comprobaciones en verde (nuevas: sound 11/11; routines 9/9 con la comprobación nueva) + auditoría de primeros minutos sin errores.
- Galería: 54 capturas (nueva g54, menú de sonido). Actualización real 0.17.0 → 0.18.0 sin errores.

---

## 2026-11-24 — Después de 0.17.0: rendimiento (bloque 10), en desarrollo

- **Tirones por compilación de shaders en mitad de la partida.** Perfil de CPU de un primer juego completo: dos tareas largas de 1,3–1,6 s (`WebGLProgram.getUniforms` → `getProgramInfoLog`) en el primer bocadillo (material `Sprite`) y en otro material diferido. Con GL por software es extremo; en GPU real son decenas de ms, pero sigue siendo un tirón visible.
- **Corrección:** `OfficeScene.warmUpShaders()` tras la primera sincronización de la oficina (mismas luces que la escena real): compila con `renderer.compileAsync` los materiales que se usan más tarde (bocadillos, confeti, fantasma y rejilla de Decorar, casilla de colocación). Los objetos temporales son microscópicos y los materiales se mantienen vivos (si se liberan, three.js libera también el programa).
- **Medido (3 ejecuciones):** antes, 2 tareas > 1,3 s durante el primer juego; después, ninguna por encima de 60 ms (la carga inicial de la página sigue en ~430 ms). e2e launch 10/10, pause 19/19, routines 8/8.
- Publicado en 0.18.0.

---

## 2026-11-24 — Duodécima sesión: Make the Game Come Alive (0.17.0)

### Estado verificado al empezar
Coincide: `production-web` = 0.16.0 (`9506242`), desarrollo `43b14ea`, 243 pruebas.

### Resumen
- **0.1 Cabeza dentro de la silla:** causa medida — los respaldos medían 9–10 vóxeles por encima del asiento justo donde queda la cabeza sentada (cabeza desde 10,2; respaldo hasta 14–18). Respaldos más bajos (silla básica y ergonómica sin reposacabezas) y asiento medio vóxel más adelante. `tests/render/seating.test.ts` monta un Empirian real sentado y comprueba cráneo, torso y pelo contra los vóxeles de cada silla; falla con el código anterior.
- **0.2 Tutorial intermitente:** ver «Problemas encontrados». Tres causas reales, medidas y corregidas; no se da por resuelto por repetir la prueba.
- **1.3 Objetivo siguiente:** una línea en el HUD (`systems/goals.ts`) con la próxima ambición cercana; al tocarla abre lo que corresponde.
- **3.1 Pantallas expresivas:** cada monitor muestra la actividad de su dueño (`render/screens.ts`, una textura por actividad, compartida).
- **5 Lanzamientos:** banner «¡A la venta!», nivel del lanzamiento (fracaso/correcto/sorpresa/éxito, `systems/launch.ts`), nota que sube contando, lección en los fracasos, avisos de progreso 25/50/75 %.
- **0.3 Revisión visual:** sofá, sillón y puf comprobados con geometría real (`tests/render/lounge.test.ts`: ni la cabeza ni el torso atraviesan el mueble, sin flotar); pantallas revisadas exportando sus texturas (colores de código repetidos y filas borrosas en «pruebas», corregidos).
- **GT.6 Productos persistentes (D-064, `docs/PRODUCTS.md`):** catálogo «Tus juegos», parches, contenido nuevo (pequeño relanzamiento, máx. 2, rendimientos decrecientes) y vida posterior con notas tranquilas. Tercera actividad con coste de oportunidad real. Desbloqueo nuevo; guardado v12.

### Problemas encontrados (bloque 0.2, con medidas)
1. **Congelación de 4 s al lanzar.** Instrumentando la UI (registro de modales en `?debug`) se vio que la tarjeta de resultados, programada a 1,8 s, se abría a los 9 s. Un perfil de CPU (CDP) atribuyó el bloqueo a `iconUrl → toDataURL`: cada icono pedido con un tamaño nuevo (40 px en el banner, 22 px en la tarjeta) leía un lienzo 2D acelerado por GPU, lo que obliga a esperar a que la GPU termine todo lo encolado (la oficina). 4,0–4,5 s por tamaño con GL por software; en un móvil real sería mucho menos, pero también una espera síncrona. Corrección: lienzo de CPU (`willReadFrequently`). Después: resultados a +1,8 s exactos, ninguna tarea larga > 1,5 s alrededor del lanzamiento (comprobado en `launch.cjs`).
2. **Bloqueo sin salida (error real de juego).** `openModal` cerraba en silencio el modal anterior: si una decisión llegaba justo al lanzar, los resultados la tapaban; la decisión quedaba pendiente e invisible y el juego en pausa sin forma de seguir hasta recargar. Reproducido de forma determinista (lanzar + `forceEvent('critical_bug')`). Corrección: la decisión va primero y los resultados esperan en cola; una decisión nunca sustituye a los resultados; el paso «críticas» del tutorial solo cuenta si el jugador cierra los resultados (no si otra ventana los sustituye).
3. **Resaltado perdido durante un frame.** Al reconstruirse el HUD (p. ej. al cambiar la velocidad) el botón nuevo no tenía el resaltado del tutorial hasta el siguiente frame (~160 ms aquí). Corrección: el resaltado se reaplica en el mismo momento en que se reconstruye el HUD.
- Además, la prueba del móvil medía el coach a 600 ms fijos (menos de dos frames con GL por software): ahora espera a que aparezca.
4. **Paso «meet» y «Ayuda reinicia» (artefacto de la prueba, demostrado).** Tras los arreglos anteriores siguió fallando a veces el paso 2. Primera hipótesis (CPU compartida con `vitest`) **descartada**: volvió a fallar en serie. Con diagnóstico ampliado: a los 655 ms el estado era correcto (paso «meet», tutorial activo, sin modal) pero el coach no estaba; a los 2,6 s sí. Sonda con navegador en frío: el coach aparece en 130–210 ms, pero **1,1–1,65 s si justo antes se hace una captura de Playwright** (sin tareas largas en la página: es el canal de renderizado por software poniéndose al día). La prueba hacía una captura justo antes de esos dos clics. Corrección en la prueba: esperar al coach (hasta 4 s) en lugar de 600/400 ms fijos. El juego no tenía fallo en este punto.

### Problemas encontrados (GT.6)
- Primer diseño de actualizaciones = trampa: solo multiplicaban la cola de ventas (≈ 5 % de la primera semana) y rendían menos que la mitad de lo que daría ese tiempo en un juego nuevo. Rediseñadas como ola de ventas proporcional al lanzamiento.
- El sorteo de la vida posterior consumía el generador aleatorio del mercado y reordenaba la suerte de todo (la prueba de economía de encargos saltó de 0,74 a 0,765): ahora usa su propio hash.
- Parches de 12–19 días en la primera versión (demasiado caros): ahora ~1 semana.
- En la e2e, el bocadillo del fundador pedía «¿Un juego nuevo o un encargo?» durante un parche, y el tema salía como clave sin traducir: corregidos.

---

## 2026-11-23 — Undécima sesión: From Little to Empire — progresión por desbloqueos (0.16.0)

### Estado verificado al empezar
Coincide: `production-web` = 0.15.0 (`f40fb50`), desarrollo `5bdcae4`, 230 pruebas.

### Resumen
- **Auditoría** de lo que ve un jugador nuevo (`tools/e2e/firstminutes.cjs`), antes y después, con capturas en `docs/screenshots/progression/`.
- **Diseño** en `docs/PROGRESSION.md` y D-062: 7 desbloqueos por hitos reales (mejor equipo, planificar, periódico, encargos, equipo, estudio, ampliación), nunca por esperar días; nada se vuelve a bloquear.
- **Simulación:** `systems/progress.ts`, guardado v11 con migración que reconstruye el progreso de las partidas antiguas sin avisos; primer juego sin eventos del estudio ni ideas de alcance; ofertas de encargos solo tras desbloquearse; contratar con el desbloqueo «equipo».
- **Interfaz:** HUD, primer juego, tarjeta del proyecto, Decorar (incluidos trofeos sin ganar) y atajos de teclado solo muestran lo desbloqueado; una línea anuncia lo siguiente; aviso «¡Nuevo!», confeti, recuerdo y punto «nuevo» de 3 días.

### Pruebas ejecutadas
- `npx vitest run`: **239 pruebas** (nuevas: `tests/sim/progress.test.ts` 9; las pruebas de mecánicas usan `unlockAll`).
- E2E en serie sobre el build publicado: **progression 15/15** (nueva) y las otras 21 suites en verde. Las suites de mecánicas llaman a `__empires.unlockAll()` (prueban la mecánica, no cuándo se desbloquea).
- Galería 49. Actualización real 0.15.0 → 0.16.0 (v10 → v11) sin errores ni tutorial forzado; partida antigua con un juego publicado: conserva planificar, periódico y encargos sin avisos.

### Problemas encontrados
- El simulador anual dejó de contratar (0 contrataciones): solo contrataba entre proyectos, y el desbloqueo «equipo» llega ahora con el segundo lanzamiento, cuando ya ha empezado el siguiente juego. Un jugador puede contratar siempre; el simulador ahora también.
- La estrategia «solo encargos desde el día 1» ya no es posible por diseño (los clientes llegan con las primeras ventas).
- Pruebas e2e que daban por hecho que todo existía desde el principio (periódico, encargos, funcionalidades, categorías de Decorar) o que el último recuerdo era el suyo: adaptadas.
- `tutorial` falló una vez en el paso 11 (contratar) y pasó en 4 repeticiones; queda un diagnóstico en la prueba por si vuelve.

---

## 2026-11-23 — Décima sesión (2.ª parte): D.4 tipos de proyecto y decisiones conectadas (0.15.0)

### Revisión previa
Ya existían: tamaños pequeño/mediano, funcionalidades y prototipo (D-053), contratos con tarifa, plazo y penalización (LS.8), eventos de clientes (D-055), deuda (D-057) y fama (D-059). No se crean modos: el tipo de proyecto sale del plan y los encargos reutilizan los contratos.

### Resumen
- **Indie / ambicioso / encargos** (D-060): etiqueta en el plan; chispa indie solo con una idea redonda; expectativas, fenómeno o decepción y coordinación para los ambiciosos; relación con cada cliente (habituales que pagan más, clientes defraudados que tardan en volver), visible en las ofertas.
- **Conexiones** (D-061): la experiencia reduce el riesgo oculto (y la etiqueta de riesgo del plan); un prototipo validado aumenta el interés; documentadas las conexiones existentes sin dobles castigos.

### Pruebas y validación
- `npx vitest run`: **230 pruebas** (nuevas: `tests/sim/ambition.test.ts` 6, una de riesgo por experiencia en `features.test.ts`).
- Simulaciones comparativas (en D-060): indie en solitario, con equipo, mediano, ambicioso bien y mal planeado, con plazo justo; año completo de juegos, encargos y mixto.
- E2E en serie sobre el build publicado: **profiles 4/4** (nueva) y las otras 20 suites en verde.
- Galería 49 (nueva g48 plan ambicioso). Actualización real 0.14.0 → 0.15.0 sin errores.

### Problemas encontrados
- La chispa indie se daba sola a cualquier juego pequeño bien enfocado: los juegos pequeños pasaban a dominar (1,59×). Ahora exige elegir una funcionalidad que encante a los jugadores del tema.
- El proyecto ambicioso dominaba porque su riesgo nunca aparecía: subido el listón (decepción < 7, fenómeno ≥ 8) y medido un caso mal planeado (−24 %).
- Pruebas e2e que daban por hecho el orden de las tarjetas: `play` (una decisión en vez del resultado), `story` (el resultado se abre 1,8 s después del lanzamiento) y la galería (la cuadrícula de funcionalidades se redibuja tras cada clic). Corregidas las pruebas; el juego se comportaba bien.

---

## 2026-11-23 — Décima sesión: Reputation & Identity — pausa corregida de raíz y F3.8 reputación (0.14.0)

### Estado verificado al empezar
Coincide con lo comunicado: `production-web` = 0.13.0 (`877f6ff`), desarrollo `db81e25`, 210 pruebas, sin trabajo a medias.

### Prioridad 0 — la pausa
- **Reproducido** el fallo intermitente (1 de 6 en la e2e) y **capturado** con instrumentación opcional (`EMPIRES_DIAG=1`): el fundador caminaba de vuelta a su silla con un tramo pendiente; en el último fotograma antes de pausar alcanzó un punto intermedio, y en el primer fotograma pausado (tiempo del mundo 0) su orientación objetivo saltó de −1,287 a −2,521 hacia el siguiente tramo. La rotación visible no cambió (−1,2735), porque se interpola con el tiempo; la prueba detectaba el cambio interno.
- **Corrección de raíz:** sin tiempo del mundo, `step()` no toca ruta ni orientación; al alcanzar un punto ya se orienta hacia el siguiente tramo en ese mismo fotograma; la postura tampoco cambia en pausa (salvo la vista previa del editor). La foto de la prueba registra ahora también la rotación visible y la postura.
- **Prueba de regresión** `tests/render/pause.test.ts`: falla con el código anterior (comprobado) y pasa con la corrección. E2E de pausa ampliada a 1x/2x/4x/8x: 16 ejecuciones seguidas a 19/19.
- **Dos falsos fallos de la prueba**, demostrados con datos y no con la corrección del juego: (1) el renderizador por software a veces no dibuja ningún fotograma en 400 ms (el tiempo del mundo y la simulación no avanzan), y (2) a 8x una decisión aparece a veces entre contestar y pulsar pausa (el modal intercepta el clic, comportamiento correcto). La prueba espera a que avance el tiempo del mundo y reintenta tras contestar.

### Bloque 1 — F3.8 reputación con memoria (D-059)
- Trayectoria del estudio en tres aspectos (calidad, cumplimiento, innovación) a partir de hechos reales; recuperable, con tope y olvido semanal; contada con palabras en la Historia y en el plan del siguiente juego; efectos moderados en la paciencia de la crítica con los fallos, el interés inicial y los clientes.
- Fallo de diseño detectado por las pruebas: con una media móvil simple, un pequeño hecho malo "mejoraba" una fama muy mala. Ahora cada hecho solo mueve la fama en su dirección.

### Pruebas ejecutadas
- `npx vitest run`: **223 pruebas** (nuevas: `tests/render/pause.test.ts` 3, `tests/sim/reputation.test.ts` 10).
- E2E en serie sobre el build publicado: **fame 7/7** (nueva), **pause 19/19** (ampliada), scope 5/5, debt 9/9, relations 7/7, tutorial 20/20, roles 10/10, events 9/9, features 7/7, expansion 8/8, style 7/7, identity 13/13, decor 10/10, routines 8/8, play 21/21, persistence 10/10, desktop 15/15, team 13/13, story 10/10, contracts 10/10.
- Galería 48 (nueva g47 fama). Actualización real 0.13.0 → 0.14.0 sin errores.

---

## 2026-11-23 — Novena sesión (3.ª parte): idea de alcance y tester revisado (0.13.0)

### Resumen
- **Idea de alcance** (D-058): a mitad de producción, si quedan huecos, la persona más creativa propone añadir la funcionalidad que mejor encaja (o la que llega a más gente si el tema está de moda): añadirla, añadirla con 7 días más o seguir con lo planeado. Queda en la Historia.
- **Ritmo:** una sola propuesta de equipo por proyecto (atajo de código o idea de alcance), para no interrumpir más.
- **Tester revisado** (corrige D-054): con un plan de pulido equilibrado el tester nunca compensaba; ahora construye la mitad del tiempo, reduce más los bugs de los demás y, al revisar el código, reduce a la mitad la deuda técnica del equipo. Gana en medianos ajustados, empata en holgados, pierde en pequeños.

### Pruebas ejecutadas
- `npx vitest run`: **210 pruebas** (nuevas: `tests/sim/scope.test.ts` 4; `roles.test.ts` medido con plan equilibrado; guardado < 5 KB por producto).
- E2E en serie sobre el build publicado: **scope 5/5** (nueva), debt 9/9, relations 7/7, tutorial 20/20, roles 10/10, events 9/9, features 7/7, expansion 8/8, style 7/7, identity 13/13, decor 10/10, routines 8/8, pause 16/16, play 21/21, persistence 10/10, desktop 15/15, team 13/13, story 10/10, contracts 10/10.
- Galería 47 (g46 ahora es "propuesta del equipo"). Actualización real 0.12.0 → 0.13.0 sin errores.

### Problemas encontrados
- La medida de D-054 era engañosa (dependía de una política extrema del simulador). Corregido el tester y la prueba.
- `pause` falló 1 de 3 veces (un giro del fundador durante la pausa a 4x) y pasó en las dos repeticiones; no se encontró la causa (las tarjetas de decisión no mueven la cámara ni a nadie). Se deja anotado como intermitente.
- `persistence` fallaba a veces: al importar, la página se recarga y la prueba miraba la interfaz a los 2,5 s. La partida se restauraba bien; ahora la prueba espera a que vuelva el HUD (3 de 3).
- `pause` y `debt` se adaptaron: ahora contestan las decisiones que aparecen (nuevas ideas en solitario) y eligen el proyecto que recibe el atajo.

---

## 2026-11-23 — Novena sesión (2.ª parte): F3.4 deuda técnica (0.12.0)

### Revisión previa (para no duplicar)
Ya existían: momentos contextuales (F3.1: agotamiento, retraso, plan de pulido), funcionalidades y prototipo con problemas ocultos (D-053), eventos de historia con portavoz (D-055), ritmo de trabajo y plan de pruebas, herencia de ideas entre proyectos y relaciones (D-056). Faltaba F3.4 (consecuencias diferidas en el código), que es lo implementado, reutilizando el motor de momentos, el registro causal y la Historia.

### Resumen
- **Deuda técnica** (D-057, `src/sim/systems/debt.ts`): se acumula al programar (crunch ×2, tranquilo ×0,5; experiencia, perfeccionistas y buenas relaciones la reducen), frena la programación, añade bugs y baja un poco la nota (todo con tope); el 40 % pasa al siguiente juego.
- **Decisiones nuevas** (momentos con portavoz: quien mejor programa): *atajo / hacerlo bien / base sólida* (solo con equipo) y *revisión del código* (reescribir / arreglar lo urgente / seguir así) cuando hay mucha deuda. Quedan en la Historia con quien lo propuso; la deuda aparece en el "¿Por qué?".
- **Interfaz:** "Código: sólido / con parches / frágil" en la tarjeta del proyecto; aviso de código heredado o base sólida al planear el siguiente juego; tema de Ayuda.
- Corregido de paso: la experiencia de gestión de un momento planteado por un empleado iba al empleado (ahora al fundador).

### Pruebas ejecutadas
- `npx vitest run`: **206 pruebas** (nuevas: `tests/sim/debt.test.ts` 9, con no-dominancia del atajo y de la base sólida).
- E2E en serie sobre el build publicado: **debt 9/9** (nueva), relations 7/7, tutorial 20/20, roles 10/10, events 9/9, features 7/7, expansion 8/8, style 7/7, identity 13/13, decor 10/10, routines 8/8, pause 16/16, play 21/21, persistence 10/10, desktop 15/15, team 13/13, story 10/10, contracts 10/10.
- Simulaciones comparativas (6–8 semillas, en D-057). Galería: 47 capturas (nueva g46). Actualización real 0.11.0 → 0.12.0 sin errores.

### Problemas encontrados
- Los momentos nuevos, al ir primeros, desplazaban a "vas con retraso" (máx. 3 por proyecto): ahora van al final y el atajo solo se plantea con equipo.
- Primer equilibrio: el atajo y la base sólida nunca compensaban, y el crunch quedaba un 24 % peor. Ajustado y medido (D-057).
- Una comparación salía engañosa porque el simulador contestaba "plan de pulido" con todo pulido y nada de pruebas; se usa el plan equilibrado.
- La prueba e2e de equipo se quedaba esperando la nueva pregunta del atajo (comportamiento correcto del juego): ahora la contesta.

---

## 2026-11-22 — Novena sesión: People & Possibilities — E.3 relaciones en el equipo (0.11.0)

### Estado verificado al empezar
Coincide con lo comunicado: `production-web` = 0.10.0 (`ff906b1`), desarrollo en `10b0826`, 187 pruebas, sin trabajo a medias. Diferencia de entorno: este contenedor tiene npm 10.9.9 (D-028 pide ≥ 11); `npm ci` y el build funcionan igual.

### Resumen
- **Relaciones profesionales** (D-056, `src/sim/systems/relations.ts`): vínculo por pareja que solo cambia por hechos (charlas, días trabajando juntos con tope, lanzamientos y éxitos compartidos, discusiones y acuerdos, crunch). Surgen amistad, buen equipo, respeto, mentoría, tensión y rivalidad.
- **Consecuencias moderadas:** coordinación ±5 %, ánimo ±0,3/día, mentoría (el aprendiz aprende más rápido), los amigos charlan más, la tensión evita charlas y las discusiones surgen donde la relación es peor. La tensión se suaviza con el tiempo.
- **En la oficina:** corazones, nube de tormenta o libro sobre los dos cuando cambia una relación; sesiones de mentoría cara a cara cada dos días. **Ficha:** sección "Con el equipo" (≤ 3 líneas con su significado). **Historia:** recuerdos con ambos. Ayuda: tema "Relaciones".

### Pruebas ejecutadas
- `npx vitest run`: **197 pruebas** (nuevas: `tests/sim/relations.test.ts` 10).
- E2E en serie sobre el build publicado: **relations 7/7** (nueva), tutorial 20/20, roles 10/10, events 9/9, features 7/7, expansion 8/8, style 7/7, identity 13/13, decor 10/10, routines 8/8, pause 16/16, play 21/21, persistence 10/10, desktop 15/15, team 13/13, story 10/10, contracts 10/10.
- Galería: 46 capturas (nuevas g44 amistad, g45 ficha con relaciones). Actualización real 0.10.0 → 0.11.0 sin errores.

### Problemas encontrados
- Primera versión: todos acababan siendo amigos (trabajar juntos sumaba sin límite todo el año). Ahora trabajar juntos solo lleva hasta "buen equipo"; la amistad requiere charlas o éxitos.
- "Respeto" y "buen equipo" nunca se anunciaban (se medía el estado anterior después de contar el lanzamiento): corregido.
- Los corazones quedaban tapados por la burbuja de charla del mismo instante o expulsados por burbujas de trabajo en lotes de muchos ticks: ahora se dibujan más arriba y se procesan al final del lote.
- La clave `rel.` ya se usaba para "publicar": las nuevas usan `bond.`.

---

## 2026-11-17 — Octava sesión (2.ª parte): reparto de tareas y primeros eventos de historia (0.10.0)

### Estado verificado al empezar
`production-web` = 0.9.0 (`3a3c40c`); desarrollo en `2a6fb75` con el reparto de tareas a medias (sin confirmar); guardado v10.

### Resumen
- **E.2 — Reparto de tareas** (D-054): en Equipo → Reparto de tareas, cada persona en Auto, Diseño, Código o Pruebas, con botón de reparto automático y la mezcla actual explicada. Especialistas +12 % pero el juego exige su mezcla; el de Pruebas encuentra bugs mientras se construye y reduce los de los demás. La ficha muestra el papel.
- **Primeros eventos de historia** (D-055): idea de un empleado, el cliente pide cambios, feria, crítica influyente, discusión en el equipo y petición de formación. Pregunta la persona implicada; queda en la Historia y en su ficha.
- El "¿Por qué esta nota?" ya no culpa de los bugs a eventos que no los causaron (una mesa en una feria aparecía como causa); sí cita la discusión que aceleró a costa de bugs.

### Pruebas ejecutadas
- `npx vitest run`: **187 pruebas**, todas pasan (nuevas: `tests/sim/roles.test.ts` 7, `tests/sim/storyEvents.test.ts` 11; `economy.test.ts` pasa a 12 semillas).
- E2E en el build publicado (`index-cCI8BzHV.js`), en serie: **roles 10/10**, **events 9/9**, tutorial 20/20, features 7/7, expansion 8/8, style 7/7, identity 13/13, decor 10/10, routines 8/8, pause 16/16, play 21/21, persistence 10/10, desktop 15/15, team 13/13, story 10/10, contracts 10/10.
- Galería: 44 capturas (nuevas g42 reparto, g43 evento de historia).
- Actualización real 0.9.0 → 0.10.0 con la partida en el almacenamiento: misma partida, esquema 10, sin errores, sin tutorial forzado.

### Problemas encontrados
- **Tester inútil** en la primera versión (la mitad de velocidad a cambio de casi ningún bug menos): ahora construye el 35 % del tiempo y los demás cometen un 40 % menos de bugs; compensa en juegos medianos o ajustados (medido).
- **Todos de Pruebas = juego bloqueado**: si nadie construye, construyen igualmente.
- **El tutorial no avanzaba** si la primera decisión era un evento dinámico (solo contaban los momentos del proyecto): ya cuentan los eventos. Fallo latente desde 0.7.0 que salió al cambiar el orden de las tiradas.
- **La experiencia de gestión de una decisión iba a quien preguntaba** (un empleado) en vez de al fundador: corregido.
- Las pruebas e2e `play`, `story` y `contracts` y la galería avanzaban el tiempo sin contestar preguntas; con los eventos nuevos se quedaban esperando una decisión (comportamiento correcto del juego). Nueva ayuda de depuración `__empires.play(n)` que contesta con la primera opción.
- Con 6 semillas, la prueba de economía "encargos tras un fracaso ≥ 0,95× juegos" fallaba por suerte (0,90×); con 52 semillas es 0,94–1,0×. Se documenta en D-055 y la prueba usa 12 semillas y ≥ 0,92×.
- La captura g13 (críticas) aparece semitransparente sobre la oficina; ya ocurría en 0.9.0 (no es una regresión), pendiente de revisar.

---

## 2026-11-17 — Octava sesión: The Next Chapter — Bloque C (identidad), E.1 (estudio más grande) y D.1/D.2 (funcionalidades y prototipos) (0.9.0)

### Estado verificado al empezar
`production-web` = 0.8.0 (`1fdc373`); desarrollo en `95eb89c` sin trabajo posterior; guardado v10.

### Resumen
- **Editor de Empirians** (fundador y empleados): nombre, apodo, peinado, colores, ropa y accesorios; solo cambia el aspecto y los nombres. El personaje se ve de frente y solo mientras se edita.
- **Ficha del personaje** al lado de la oficina: retrato, apodo, personalidad, energía, ánimo, tarea actual, antigüedad, habilidades, especialidades, recuerdos y una biografía construida con hechos reales.
- **Oficina**: 5 colores de pared y 4 suelos con vista previa antes de pagar; puf, alfombra redonda y mesita; rincón acogedor (+1 descanso, sin acumular). La pestaña "Paredes y suelo" va la primera.
- Ayuda actualizada (editar personajes, paredes y suelo, rincón acogedor, mudanza). Actividades de pausa con texto en la ficha (antes mostraban la clave).
- **E.1 — estudio más grande** (adelantado porque la habitación solo admitía un empleado): 14×10 casillas, 25 000 € + 60 €/día, hasta 6 empleados; todo se conserva; celebración y recuerdo. Accesos: barra de Decorar y tarjeta de Equipo.
- **D.1/D.2 — funcionalidades y prototipos** (sobre F3.2 y el motor de momentos de F3.1): 7 funcionalidades con trabajo, riesgo oculto, atractivo según el tema o alcance; huecos por tamaño y desbloqueos; prototipo opcional. Primer reequilibrio medido (D-053): las primeras cifras hacían que las funcionalidades nunca compensaran y que el prototipo no valiera nunca la pena.

### Pruebas ejecutadas
- `npx vitest run`: **169 pruebas**, todas pasan (nuevas: `tests/sim/biography.test.ts` 3, `tests/sim/officeStyle.test.ts` 4, `tests/sim/expansion.test.ts` 5, `tests/sim/features.test.ts` 7, límites de aspecto contra la paleta).
- E2E: **identity 13/13**, **style 7/7**, **expansion 8/8**, **features 7/7**, decor 10/10, routines 8/8, pause 16/16, tutorial 20/20, play 21/21, persistence 10/10, desktop 15/15, team 13/13, story 10/10, contracts 10/10.

### Problemas encontrados
- En el editor el personaje quedaba detrás de un escritorio y de espaldas (mundo en pausa): ahora se coloca en la casilla libre más cercana a la cámara y se gira al instante.
- Al aplicar un acabado había un parpadeo del anterior hasta el siguiente fotograma: se aplica directamente.
- La oficina no crecía en pantalla: la vista solo se sincronizaba cuando cambiaban los muebles; ahora también cuando cambia el tamaño.
- La prueba de pausa falla si se ejecuta a la vez que otras pruebas de navegador (sin fotogramas por el renderizado por software); en solitario, estable (3 de 3).

---

## 2026-11-17 — Séptima sesión (2.ª parte): A World Alive — Bloque B, oficina viva (0.8.0)

### Resumen
Los Empirians hacen pausas con propósito (beber, descansar, charlar), cada una en su sitio y visible unos segundos; tienen hábitos según su personalidad y estado (estirarse, bostezar, el curioso que mira lo nuevo, el sociable que busca compañía, el noctámbulo en crunch, el perfeccionista y los bugs); el equipo reacciona a éxitos, fracasos, logros, contrataciones y despedidas; el tiempo libre ya no es un paseo al azar. Nueva fuente de agua. Todo determinista en la simulación y congelado en pausa en la vista.

### Correcciones de base
- Si un destino no era alcanzable, el Empirian **atravesaba los muebles** en línea recta: ahora se queda donde está y lo reintenta (prueba en `tests/render/render.test.ts`).
- Una pausa de 1 hora dura 0,4 s reales a 1x: la vista la mantiene visible 4,5 s del reloj del mundo (sin tocar la simulación), para que dé tiempo a levantarse y volver.

### Equilibrio
Las pausas evitaban el agotamiento en los encargos (sin control de ritmo) y los hacían casi tan rentables como los juegos (≈ 235 000 € frente a 242 000 €/año). Reajuste documentado en D-050: tarifa 62 → 40, estimación 0,85 → 0,95, margen 20–60 % → 5–50 % → encargos ≈ 142 000 € (58 %). Juegos: +1 %.

### Pruebas ejecutadas
- `npx vitest run`: 23 archivos, **149 pruebas**, todas pasan (nuevas: `tests/sim/routines.test.ts` 6, ruta inalcanzable; prueba de progresión ahora promedia 3 semillas).
- E2E: **routines 8/8** (pausa en su sitio, pareja cara a cara, nadie atraviesa muebles, pausa congelada, reacción a un fracaso), tutorial 20/20, play 21/21, decor 10/10, contracts 10/10, persistence 10/10, desktop 15/15, team 13/13, pause 16/16, story 10/10.

### Problemas encontrados
- Las bebidas consumían la única pausa diaria y nunca había charlas: un día de cada dos, con alguien sociable, la pausa es una charla.
- Un fallo aislado de la prueba de pausa se debía a una decisión abierta al pulsar pausa: la prueba responde antes y verifica la velocidad.

---

## 2026-11-17 — Séptima sesión: A World Alive — Bloque A, tutorial integrado (0.7.0)

### Estado verificado al empezar
`production-web` = 0.6.0 (`ac31f27`); desarrollo limpio en `3be726b`; guardado v9.

### Resumen
Tutorial de 11 pasos, contextual y visual: tarjeta guía que no bloquea (dentro de la ventana cuando hay una abierta), resaltado del botón y flecha sobre el fundador o la estantería; cada paso se completa con hechos reales; nunca durante una decisión; se puede omitir desde la primera pantalla y repetir desde la nueva Ayuda (Menú o tecla ?). Textos para ratón (con atajos) y para dedo, en español e inglés. Guardado v10.

### Pruebas ejecutadas
- `npx vitest run`: 21 archivos, **142 pruebas**, todas pasan (nuevas: `tests/sim/tutorial.test.ts`, 6: sesión completa, progreso por cuenta propia, omitir, reiniciar sin tocar la partida, guardar/cargar a mitad, migración de partidas anteriores).
- E2E: **tutorial 20/20** (dos ejecuciones seguidas) y sin regresiones: play 21/21, decor 10/10, contracts 10/10, persistence 10/10, desktop 15/15, team 13/13, pause 16/16, story 10/10. Galería: 36 capturas.

### Problemas encontrados
- El bocadillo del fundador ("toca el ordenador") contradecía la guía: calla mientras el tutorial guía.
- La tarjeta tapaba el selector de tamaño del nuevo proyecto: con una ventana abierta, la guía se integra dentro.
- El paso de críticas se completaba al abrir los resultados y su explicación no llegaba a verse: ahora cuenta al cerrarlos.
- La galería se atascaba con el tutorial activo: las capturas generales lo omiten y hay capturas propias del tutorial.

### Siguiente
Bloque B — oficina viva (rutinas con propósito, zona de descanso, reacciones), congelado en pausa.

---

## 2026-11-16 — Sexta sesión: More Life, More Fun (ML.1–ML.3) → 0.5.1 y 0.6.0

### Resumen
- **ML.1 (0.5.1):** la pausa congela el mundo. Causa raíz: la escena animaba con tiempo real; ahora hay un reloj del mundo que solo avanza con la simulación. Publicada enseguida en `production-web` por ser una corrección pedida.
- **ML.2/ML.3 (0.6.0):** el estudio recuerda (álbum desde la estantería y los trofeos, historia de cada producto desde su caja) y 6 logros desbloquean 6 decoraciones nuevas (pestaña Trofeos).

### Pruebas ejecutadas
- `npx vitest run`: 20 archivos, **136 pruebas**, todas pasan (nuevas: `tests/render/worldClock.test.ts`, `tests/sim/story.test.ts`).
- E2E: play 21/21, decor 10/10, contracts 10/10, persistence 10/10, desktop 15/15, team 13/13, **pause 16/16**, **story 10/10**. Galería: 34 capturas.

### Problemas encontrados
- La prueba de i18n tomaba el campo `key` de los recuerdos por una clave de texto: renombrado a `fact`.
- Una compra en el tick 0 quedaba fuera del escaneo del registro causal (`<=`): se reescanea el mismo tick (los recuerdos se deduplican).
- La galería falló una vez por un tiempo de espera; a la segunda, correcta.

### Pendiente (ML)
ML.4 colores de paredes/suelo y nuevos objetos con zona de descanso; ML.5 editar aspecto/nombre/apodo; ML.6 personalidad visible; ML.7 eventos nuevos.

---

## 2026-11-16 — Quinta sesión (2.ª parte): Growing Together GT.1 — contratar al primer Empirian (0.5.0)

### Resumen
El estudio puede crecer: llegan candidatos con habilidades, personalidad y sueldo; hace falta comprar un puesto; el contratado se sienta en su escritorio, trabaja en proyectos y encargos, aprende, se cansa y cobra cada semana. Base de GT.2 (rasgos, energía y ánimo propios) y GT.3 (coordinación).

### Cambios
- Simulación: `systems/team.ts`; trabajo por persona en `project.ts` (`contribute`) y `contracts.ts`; energía, ánimo y café por persona en `step.ts`; sueldos semanales; estimaciones con todo el equipo (`teamSpeedFactor`); el escritorio en uso no se vende; guardado **v8** con migración.
- Interfaz: botón de equipo con contador (tecla T), tarjeta de candidatos (desactivado y con atajo a decorar si no hay puesto), ficha del empleado con rasgo, sueldo y despedir, avisos; icono nuevo.
- Escena: cada empleado va a su propio escritorio; quien se marcha desaparece.
- Versión **0.5.0**.

### Pruebas ejecutadas
- `npx vitest run`: 18 archivos, **128 pruebas**, todas pasan (nuevas: `tests/sim/team.test.ts`, 6). Las pruebas anteriores no cambian: con el fundador solo, la simulación da exactamente los mismos resultados.
- E2E: play 21/21, decor 10/10, contracts 10/10, persistence 10/10, desktop 15/15, **team 13/13**.
- `economy.report.ts` con estrategias de contratación (ver D-046). Galería: 32 capturas.

### Problemas encontrados
- El bucle de contratación del simulador de carreras se quedaba sin avanzar cuando no cabía un escritorio (ahora reintenta una vez por semana).
- La prueba de rasgos mezclaba los bugs del fundador con los del empleado: ahora se mide por persona con los eventos de la simulación.
- En la habitación actual solo cabe un escritorio más: la segunda contratación espera a GT.4 (oficina más grande).

### Pendiente
- GT.2: reacciones visibles por rasgo y por cansancio/sueldo; GT.3: asignar tareas; GT.4: ampliar la oficina; GT.7: reequilibrio (el dinero sigue acumulándose, aunque contratar ya es una inversión clara).
- Entrada del candidato por la puerta (`[FUTURO]`). Móviles reales.

---

## 2026-11-16 — Quinta sesión (1.ª parte): versión web estable 0.4.0

### Resumen
LS.9 cerrada (sesión anterior) y verificada; preparación de una versión web estable para que el propietario la despliegue desde Hostinger: guardado blindado, versión visible, experiencia de ordenador, guía de despliegue y rama `production-web`. Nueva etapa "Growing Together" documentada.

### Estado real verificado
- **Hechas:** LS.1, LS.2, LS.3, LS.4, LS.5, LS.7, LS.8, LS.9, F3.1, WEB.1–WEB.6.
- **Parcial:** LS.6 (cola de ventas y resurgimientos hechos; falta la historia del producto al tocar su caja → GT.6/F3.9).
- **Pendientes:** F3.2–F3.10; F1.11/WEB.7 (móviles reales, del propietario); GT.1–GT.7.

### Cambios
- **Guardado a salvo (D-045):** `?debug` usa ranuras propias; `?fresh`/`?seed`/`?stress` solo con `?debug`. Antes, abrir `?fresh` sobrescribía la partida real al autoguardar: **riesgo de pérdida eliminado**.
- **Versión 0.4.0** y commit en el menú (inyectados por Vite).
- **`public/.htaccess`** opcional (caché correcta tras actualizar).
- **Ordenador (D-043):** atajos de teclado, fantasma que sigue al ratón y clic para colocar, diálogos laterales en pantallas grandes, pistas de teclado solo con ratón. Corregido: Espacio no reanudaba tras pausar.
- **Estimación de proyecto** con la velocidad de la oficina (de LS.9).
- **Docs:** `DEPLOY_WEB.md`, `WEB_RELEASES.md`, D-043–D-045, Q-011 respondida, ROADMAP (WEB, GT), GAME_DESIGN §18 y §24, README.

### Pruebas ejecutadas (realmente)
- `npx vitest run`: 17 archivos, 122 pruebas, todas pasan. `tsc` y `npm run build` sin errores.
- `npm ci` limpio desde el lockfile con npm 10.9.9 y con npm 11.21.1, seguido de compilación: correcto.
- `dist/` servido con un servidor estático simple (Python) en una subcarpeta: carga sin errores ni peticiones fallidas; el bundle no hace peticiones a otros dominios.
- E2E (Chromium): `play` 21/21, `decor` (táctil) 10/10, `contracts` 10/10, `persistence` 10/10 (partida v1 tras actualizar, guardado al ocultar, `?fresh` inofensivo, sandbox, exportar/importar, versión en el menú), `desktop` 15/15 (teclado, ratón, 1280×720 a 2560×1440).
- Galería regenerada (30 capturas).
- **No** probado en móviles reales.

### Problemas encontrados
- `?fresh` podía borrar la partida real (corregido, ver arriba).
- Espacio pausaba pero no reanudaba (la pausa manual se recordaba a propósito para los menús): velocidad de juego separada para el atajo.
- El panel de proyecto (dos columnas) no cabía como diálogo lateral en 1366×768: se queda centrado.
- La galería esperaba la "gran idea" como primera decisión y colocaba muebles con clics que ahora confirman: actualizada.

### Pendiente
- Validación en móviles reales; inglés en borrador; GT.1 (contratar) es lo siguiente.

---

## 2026-11-16 — Cuarta sesión: "A Living Studio"

### Resumen
El estudio pasa de encadenar juegos a ser un pequeño mundo vivo: el fundador aprende haciendo, la oficina se compra, coloca y mueve con efectos reales, el mundo publica su periódico (Empires Daily) con tendencias, competidores y economía, aparecen eventos dinámicos con consecuencias diferidas y la primera actividad alternativa (encargos de clientes). Cierra con una revisión económica de un año con 9 estrategias. Sin cambios de motor, arquitectura ni identidad visual; guardado v1→v7 con migraciones.

### Commits
| Commit | Contenido |
|---|---|
| `60ad307` | Respuestas del propietario (D-032–D-036) y plan "A Living Studio" |
| `829a215` | LS.1 Experiencia y habilidades del fundador (D-037) |
| `302360e` | LS.2–LS.4 (simulación): catálogo, reglas de colocación, efectos, guardado v4 (D-038) |
| `aecdf0d` | LS.2–LS.4 (vista): oficina dinámica, modo decoración táctil, modelos voxel |
| `9c33358` | LS.5–LS.6 Empires Daily, tendencias, competidores, cola de ventas, resurgimientos (D-039) |
| `e097045` | LS.7 Eventos dinámicos con efectos diferidos (D-040) |
| `081dde9` | LS.8 Encargos externos (D-041) |
| (este) | LS.9 Revisión económica (D-042, Q-011), galería ampliada, avisos en móvil, documentación |

### Pruebas ejecutadas (realmente, en este entorno)
- `npx vitest run`: **17 archivos, 122 pruebas, todas pasan** (nuevas: progresión, oficina, mundo, eventos, encargos, economía; actualizadas: guardado, i18n, arquitectura).
- `npx tsc --noEmit` y `npm run build`: sin errores.
- E2E en Chromium (SwiftShader, escritorio 1280×720): `play.cjs` 21/21, `decor.cjs` 10/10 (con toques), `contracts.cjs` 10/10.
- `npm run gallery`: 30 capturas (8 nuevas, g22–g29).
- **No** hay pruebas en dispositivos móviles reales (F1.11 sigue pendiente).

### Mediciones de balance (detalle en `GAMEPLAY_REVIEW.md` §9 y D-037–D-042)
- Aprendizaje: ≈ +1,3 de nota media tras 10 juegos; programación ≈ 6,8 tras un año.
- Oficina: sensata +9 % al año, cara solo +2 % más; imprescindible para proyectos largos (energía).
- Tendencias: perseguir cualquiera −37 %; anticiparse −10 % con más riesgo.
- Eventos: ninguna opción domina en todos los contextos.
- Encargos: ≈ 57 % de los ingresos de "solo juegos", menos riesgo, ≈ 10 % de entregas tarde.
- **Excedente de dinero**: 137 000–310 000 € al año en todas las estrategias → Q-011.

### Problemas encontrados y cómo se resolvieron
- El aprendizaje hacía las especializaciones demasiado rápidas y la velocidad se acumulaba → xp en horas y velocidad suavizada (D-037).
- Las tendencias no premiaban a nadie → los rivales reaccionan en el pico y las tendencias son más fuertes (D-039).
- Eventos demasiado frecuentes y opciones dominantes; el rival dependía de la nueva fecha del jugador → ritmo limitado y fecha propia del rival (D-040).
- Encargos poco rentables y tardíos → tarifa, margen de plazo y estimación honesta (D-041).
- En la revisión: "crecer a mediano" parecía malo porque el plan automático usaba 70 días y nunca descansaba; con 98 días y descanso humano rinde +26 %/día.
- La estimación de un proyecto ignoraba el ordenador comprado → corregido.
- En móvil horizontal los avisos de noticias se apilaban y tapaban la oficina → uno a la vez y más compactos en pantallas bajas.
- La galería esperaba la "gran idea" como primera decisión; ahora responde antes a los eventos dinámicos.

### Limitaciones y deuda técnica conocidas
- Validación en móviles reales pendiente (F1.11). Las capturas de móvil son de Chromium de escritorio.
- En móvil horizontal el catálogo de decoración ocupa la mitad inferior de la pantalla; se podría plegar.
- Se puede colocar un mueble donde está el Empirian en ese momento (se aparta al moverse); solo visual.
- El inglés de los textos nuevos es borrador.
- La historia de cada producto al tocar su caja sigue pendiente (F3.9/F5).
- Los encargos no tienen todavía pantalla de "cliente" propia en el ordenador (usa las animaciones de programar/diseñar).

### Decisiones pendientes del propietario
- **Q-011**: cómo dar uso al dinero acumulado (recomendado: adelantar contratación y ampliación de F4, reequilibrar después).
- Validar en juego el ritmo de eventos, noticias y encargos (provisionales D-039–D-041).

### Próxima tarea recomendada
Probar la versión en el móvil (F1.11) y responder Q-011. Si se aprueba la opción recomendada: primer empleado con salario (F4 adelantado) y, a continuación, F3.2 (funcionalidades y alcance).

---

## 2026-11-15 — Tercera sesión: consolidación de la v0.1 y arranque de F3

### Resumen
Consolidación técnica completa (instalación, idiomas, historial, guardado, móvil horizontal), galería de revisión visual, revisión del gameplay con simulaciones y corrección de tres estrategias dominantes, desglose de F3 y primera tarea de F3 (momentos decisivos contextuales).

### Commits
| Commit | Contenido |
|---|---|
| `d364c77` | npm ≥ 11 sin `--legacy-peer-deps`, versiones exactas, decisiones aprobadas (D-028) |
| `ebf36bf` | Internacionalización: español base, inglés en borrador, guardado v2 (D-031) |
| `44872b9` | Compactación del historial, SaveManager con copias y cuarentena (D-029) |
| `3e3f836` | Galería de revisión con índice; ventanas en dos columnas en móvil horizontal |
| `d4bac26` | Revisión del gameplay y ajustes de balance (D-030) |
| `bec5774` | F3.1: momentos decisivos contextuales |
| (este) | Documentación: roadmap F3, decisiones, registro, arquitectura |

### Estado real del roadmap
- **F1.11, F1.12, F2.12: siguen pendientes** (dispositivos reales y revisión/juego del propietario). No se han marcado como hechas.
- **F3:** desglosada en 10 tareas; **F3.1 hecha**. Siguiente: F3.2 (funcionalidades y alcance).

### Pruebas ejecutadas
| Prueba | Resultado |
|---|---|
| `npm test` | ✅ 73/73 (antes 40): + idiomas (8), partidas largas (6), gestor de guardado (7), migración 1→2 con partidas reales (2), no-dominancia (6), momentos contextuales (4) |
| `npm run typecheck`, `npm run build` | ✅ |
| `npm audit` (npm 11) | ✅ 0 vulnerabilidades |
| Instalación desde cero sin indicadores (npm 11.21.1 y 12.2.1) | ✅ |
| e2e en Chromium contra la build de producción | ✅ 21/21 (añadidas: recuperación de autoguardado dañado, cuarentena, momento contextual) |
| Simulación de estrategias (648 planes × 30 semillas) | ✅ ejecutada antes y después de D-030 |
| **Rendimiento en móviles reales** | ⏸ **No probado**. Chromium de escritorio no lo valida. |
| Diversión / claridad | ⏸ **No evaluable automáticamente** (F2.12) |

### Problemas encontrados
- **`--legacy-peer-deps`:** fallo interno de npm 10.9.x al instalar Vitest (reproducido de forma aislada). Solución: npm ≥ 11.
- **Errores introducidos y detectados por las pruebas e2e durante la sesión:** el guardado al ocultar la página sobrescribía una partida recién importada (corregido con una marca de recarga).
- **El worker de la sesión se reinició** a mitad de la galería; no se perdió trabajo (se rehízo el paso y se reverificó todo).
- **Momento "bugs acumulados"** retirado por no tener consecuencias apreciables.
- **La imagen de referencia sigue sin recibirse.** No se ha usado ningún recurso externo ni se ha cambiado la estética.

### Capturas
`docs/screenshots/README.md` — 22 capturas con índice (JPEG, 2 MB), regenerables con `npm run gallery`.

### Balance: antes y después de D-030 (plan por defecto de 42 días, 30–40 semillas)
| | Antes | Después (con F3.1) |
|---|---|---|
| Gran idea: aprobar / sencilla / mantener | 37 701 / 30 532 / 24 298 € | 32 529 / 29 148 / 23 202 € (y la aprobación es una apuesta) |
| Ritmo a 28 días: tranquilo / normal / crunch | 5 509 / 14 831 / 8 917 € | 5 325 / 14 645 / 17 178 € (crunch con descanso; ignorando el agotamiento: ~10 700 €) |
| Tamaño: pequeño / mediano | 26 658 / 20 704 € | 26 350 / 55 671 € (mediano en ~3× el tiempo) |
| Planes a menos del 5 % del mejor | 2 de 648 | 7 de 648 |
| Decisiones por proyecto | 2 | 3–4 |
| Variación de la nota con el mismo plan | ± 0,23 | ± 0,25 |

### Limitaciones y deuda conocidas
- La traducción inglesa es un borrador sin revisar.
- Escala económica sin presión (sobra dinero): pendiente de decisión tras F2.12.
- Los mejores planes siguen usando presupuesto alto: el presupuesto aún no es una decisión interesante (F3.6).
- Resultados previsibles (± 0,25) hasta que lleguen los riesgos (F3.3).
- El guardado sigue en localStorage (D-023): revisar antes de versiones comerciales.
- En móviles pequeños (667×375) la tarjeta de nuevo proyecto aún pide un pequeño desplazamiento.

### Decisiones pendientes del propietario
1. **F1.12** — revisión visual con la galería (identidad, cámara D-009a, escala D-022).
2. **F2.12** — jugar la v0.1 y valorar diversión, ritmo y claridad.
3. **Escala económica** (GAMEPLAY_REVIEW §2): ¿reducir ingresos para que el dinero importe?
4. **Experiencia del fundador en F3.8** (adelanta una parte pequeña de F4): ¿aprobada?
5. **Dispositivos** para F1.11.
6. Revisión de la traducción inglesa cuando se quiera activar.

### Próxima tarea
F3.2 — Funcionalidades y alcance personalizables.

---

## 2026-11-14 — Bloque 3: pulido visual

- Planta rediseñada con hojas anchas (antes se leía como un cactus).
- El puf (se veía como una caja o un pastel escalonado) se sustituye por un **sillón** acogedor; el Empirian se sienta mirando al jugador.
- Peinados con las esquinas superiores recortadas (silueta menos "caja").
- La burbuja de diálogo se ancla sobre el pelo, no en el cuello.
- Comprobado: `npm test` 40/40, build ✅, e2e 18/18, estrés 91 draw calls. Capturas regeneradas.

---

## 2026-11-14 — Bloque 2 de la sesión autónoma: estrés, exportar/importar, pausa manual

- **F1.10 escena de estrés** (`?stress=10`, `tools/e2e/stress.cjs`): 11 Empirians → 91 draw calls, 81 k triángulos (antes de fusionar cabeza+pelo: 102). Captura `13-stress-10.png`. Los Empirians extra son solo visuales y se solapan entre sí: la evitación entre personajes se hará con la contratación (F4).
- **Exportar/importar** probados de extremo a extremo (descarga real del archivo `.empires` y selector de archivos): e2e ahora **18/18**.
- **Bug corregido:** si el jugador pausaba y abría el menú, al cerrarlo el juego se reanudaba. Ahora la pausa manual se respeta; tras un Momento Decisivo el juego sí continúa.
- **Tarjetas compactas** en pantallas bajas (móvil horizontal): captura `12-phone-new-project.png`.
- Pruebas: `npm test` 40/40, `npm run build` ✅, e2e 18/18.

---

## 2026-11-14 — Sesión autónoma F1–F2 (Claude Code)

### Resumen

EMPIRES se puede jugar de principio a fin en el navegador: crear al Empirian fundador, ver la habitación voxel, crear un videojuego (tema, tamaño, enfoque, presupuesto, plazo, precio), ver al Empirian trabajar con burbujas ligadas a la simulación, tomar un Momento Decisivo, publicar, recibir críticas con explicación causal, ver las ventas semana a semana, guardar la caja en la estantería, guardar y recuperar la partida.

### Commits

| Commit | Contenido |
|---|---|
| `adbd3a5` | F1.1–F1.3, F2.1–F2.3: proyecto TS, simulación determinista, guardado versionado, balance headless |
| `67cfef1` | F1.4–F1.10, F2.4–F2.11: oficina voxel, Empirian modular animado, UI táctil y ciclo jugable |
| `75d62cb` | Vite 8 / Vitest 5 (0 vulnerabilidades), configuración de Capacitor, calzado, capturas |
| (este) | Documentación: roadmap, decisiones, registro, dirección artística, arquitectura |

### Estado real del roadmap

- **F0:** hecho (la imagen de referencia no llegó; ver Problemas).
- **F1:** hecho salvo **F1.11** (bloqueada: no hay SDK de Android/Xcode ni dispositivos) y **F1.12** (revisión del propietario). La escena de estrés con 10 Empirians (parte de F1.10) queda pendiente.
- **F2:** F2.1–F2.11 hechas; **F2.12** (prueba de juego del propietario) pendiente.

### Pruebas ejecutadas (todas realmente ejecutadas en este entorno)

| Prueba | Resultado |
|---|---|
| `npm test` — 40 pruebas Vitest (simulación, reloj, determinismo, replay, consecuencias, estimaciones, guardado y migración, límites de arquitectura, modelos voxel, Empirian, rutas) | ✅ 40/40 |
| `npm run typecheck` | ✅ |
| `npm run build` | ✅ (570 kB JS / 151 kB gzip) |
| `npm audit` | ✅ 0 vulnerabilidades (tras actualizar Vite/Vitest) |
| `npm run sim` — balance con 30–40 semillas | ✅ ver tabla abajo |
| `tools/e2e/play.cjs` contra la build de producción (Chromium headless) | ✅ 16/16 |

Comprobaciones e2e (16 en este bloque; 18 tras el bloque 2): creación del fundador, personalización aplicada por comando, inicio de proyecto, **la pausa detiene el tiempo**, 4x avanza el tiempo, burbujas generadas por eventos, decisión tomada desde la UI y registrada en el registro causal, publicación con 4 críticas, tarjeta de resultados con explicación, ventas que generan dinero, caja en la estantería, **guardar + recargar restaura el estado exacto** (comparación JSON completa), la caja persiste tras recargar, sin errores de página.

Requisitos específicos pedidos por el propietario:

| Requisito | Cómo se comprueba | Estado |
|---|---|---|
| La simulación funciona sin Three.js | Todas las pruebas de `tests/sim` se ejecutan en Node sin render; `architecture.test.ts` prohíbe importar Three.js/DOM en `src/sim` | ✅ |
| Misma semilla + mismas decisiones = mismos resultados | `determinism.test.ts` (+ replay del registro de comandos) | ✅ |
| FPS distintos no cambian resultados | `clock.test.ts`: partida completa con decisiones a 120, 60, 30, 10 y 4 FPS → estado idéntico | ✅ |
| La pausa detiene el tiempo | `clock.test.ts` + e2e | ✅ |
| Guardar y recuperar conserva el estado | `save.test.ts` (incluido continuar la partida tras cargar) + e2e | ✅ |
| Presupuesto y cronograma tienen consecuencias reales | `consequences.test.ts` (rendimientos decrecientes, óptimo interior, presupuesto que deja de compensar, pruebas, crunch, decisiones) | ✅ |
| Los Empirians se representan correctamente | `render.test.ts` (todas las combinaciones de peinado × accesorio × prenda, esqueleto, poses) + revisión visual de capturas | ✅ (revisión del propietario pendiente) |
| La compilación funciona | `npm run build` | ✅ |
| La interfaz permite completar el ciclo | e2e 16/16 | ✅ |
| **Rendimiento en móviles reales** | — | ⏸ **No probado** (sin dispositivos) |
| Exportar/importar partida desde la UI | e2e (bloque 2) | ✅ |

### Balance (npm run sim, 40 semillas, juego pequeño, enfoque ideal)

| Plan | Nota | Bugs publicados | Beneficio |
|---|---|---|---|
| 14 días | 2.0 | 6.8 | −3 641 € |
| 28 días | 5.5 | 4.4 | 15 347 € |
| 42 días | 6.5 | 0.2 | 25 419 € |
| **56 días** | 6.6 | 0.0 | **26 388 €** (óptimo) |
| 84 días | 6.8 | 0.0 | 25 802 € |
| 112 días | 6.9 | 0.0 | 24 449 € |
| Presupuesto 4 000 € vs 7 500 € | 6.53 vs 6.59 | — | 27 457 € vs 27 278 € |
| Precio 4,99 / 9,99 / 14,99 / 19,99 € | — | — | 19 169 / 25 676 / 23 805 / 18 892 € |

Más tiempo mejora la nota cada vez menos y, pasado el óptimo, reduce el beneficio: **dedicar más tiempo no garantiza mejores resultados**.

### Capturas disponibles (`docs/screenshots/`)

`01-founder-creation`, `02-room`, `03-new-project`, `04-working`, `05-decision`, `06-release-party`, `07-results`, `08-shelf-box`, `09-after-reload`, `10-phone-landscape` (844×390), `11-phone-portrait` (390×844), `cam-dimetric`, `cam-isometric`.

### Problemas encontrados y cómo se resolvieron

- **La imagen de referencia no llegó** (ni en esta sesión ni en la anterior). Se siguió con la descripción textual, como indicó el propietario.
- **Deriva de coma flotante en el reloj** (299 vs 300 ticks con fotogramas de 1000/120 ms): corregido con un épsilon en el acumulador; prueba añadida.
- **Botones del HUD reemplazados en cada cambio de estado** (el botón "¡Publicar!" se desprendía del DOM durante el toque): el HUD ahora solo se reconstruye cuando cambia su estructura y los valores se actualizan en el sitio.
- **Empirian demasiado grande** respecto al mobiliario: escala 0,78 (D-022).
- **Pelo como "caja hueca"**, **zapatos que parecían separados**, **Empirian hundido en silla, puf y alfombra**: corregidos.
- **Marketing con retorno lineal** (más presupuesto siempre ganaba) y **precio bajo siempre mejor**: rebalanceado con saturación y precio esperado según la nota (D-024).
- **Vulnerabilidades en Vite 5 / Vitest 2** (solo servidor de desarrollo): actualizado a Vite 8.3.5 / Vitest 5.0.5. npm falla al resolver *peer dependencies* opcionales; se instala con `--legacy-peer-deps` (D-025).

### Limitaciones y deuda técnica conocidas

- Rendimiento móvil sin medir (R-001 sigue abierto). Las cifras de FPS de este entorno (render por software) no son representativas.
- Textos de la UI en español incrustados en el código (sin sistema de localización todavía).
- La tarjeta de "Nuevo videojuego" es larga en móvil horizontal (hay que desplazarse).
- El registro causal no se compacta todavía (R-004); en partidas largas crecerá.
- La bancarrota no existe todavía (el dinero puede ser negativo; hay aviso de dinero bajo).
- Solo hay un tipo de producto (videojuego) y un Empirian.
- Al importar una partida o empezar una nueva, la página se recarga (forma simple y robusta de reconstruir la escena).

### Decisiones pendientes del propietario

- **F1.12:** aprobar o corregir la identidad visual (capturas), la cámara dimétrica (D-009a) y la escala del Empirian (D-022).
- **D-026:** identificador de la app `top.expires.empires` (no se puede cambiar tras publicar).
- **D-020:** ubicación de los documentos (sigue sin aprobar; no bloquea nada).
- Dispositivos físicos de prueba para F1.11.

### Próxima tarea recomendada

1. **F2.12** — Que el propietario juegue la v0.1 (`npm run dev`) y comente diversión, ritmo y claridad.
2. **F1.11** — Build Capacitor en un equipo con Android Studio/Xcode y medición en 1–2 móviles.
3. Después, **F3** (consecuencias y personalización ampliadas).


## 0.35.0 (en desarrollo, sin publicar) — Auditoría de interfaz y móvil (Road to Alpha, bloques 16–17)

### Hecho
- **Auditoría automática** (`tools/e2e/audit.cjs`): el mismo estudio (semilla 777) en 8 tamaños (escritorio, portátil, tableta horizontal/vertical, móvil horizontal/vertical, móvil pequeño horizontal/vertical) y 17 pantallas; captura de cada una y medidas: desplazamiento lateral de la página, controles cortados o fuera de pantalla, botones táctiles < 32 px, texto < 11 px, texto cortado, × tapada, ventana más ancha que la pantalla.
- **Antes (0.34.0): 100 avisos** (52 botones pequeños al tacto, 48 controles cortados de lado en decoración), 0 errores de página. **Después: 0 avisos**, 0 errores. Capturas: `docs/audit/before-0.34/`, `docs/audit/after-0.35/`.
- Correcciones (`src/ui/style.css`, `src/ui/decorUI.ts`): botones pequeños y enlaces ≥ 36 px en pantallas táctiles; pestañas de decoración en dos filas en pantallas ≥ 1000 px; en estrechas, fundido en el borde, *snap* y la pestaña elegida queda a la vista al redibujar; barra superior de decoración que no supera el ancho de la pantalla (regresión creada y corregida en la misma tanda).
- **Regresión automática:** la auditoría termina con error ante cualquier aviso; `run-all.sh` la ejecuta en portátil, móvil horizontal y móvil pequeño vertical.
- **Editoras:** tras fracasos, la editorial ya no ofrece un adelanto de ~0 €: «Ahora no le interesa» (mínimo 1.000/3.000/8.000 € por tamaño, `SIM_CONFIG.deals.minAdvance`); comando rechazado con `deal_declined`; prueba nueva. El simulador de carreras quita la editorial si la rechaza.
- e2e `finance` e `industry`: fallaban de forma intermitente en la batería completa (una ventana de resultados en cola tapaba el HUD). Causa: tras simular un año de golpe quedan ~6 resultados en cola, que se abren con retraso. Solución en la prueba: `quiet()` vacía la cola y espera 2,4 s sin ventanas. 2 pasadas seguidas sin fallos.

### Cambio de criterio (transparencia)
Un control dentro de una fila con desplazamiento lateral que cabe en pantalla ya no cuenta como «cortado». Parte de la bajada en decoración viene de este cambio; el problema real (no se notaba que la fila seguía y saltaba al principio) sí se corrigió.

### Verificación
- 519 pruebas unitarias.
- Batería e2e completa: 40 OK; `finance` e `industry` fallaron por la carrera descrita (corregida, 2/2 cada una después); auditoría limpia; primeros minutos sin errores.

### Limitaciones
- Todo es emulación (Chromium, GPU por software): nada dice cómo va en un móvil real. Lista de 14 pruebas físicas en `docs/MOBILE_AUDIT.md`.
- No mide contraste de color ni si una pantalla está demasiado llena.
- La regla de 36 px es propia (las guías de plataforma recomiendan 44–48 px); se eligió para no rediseñar las listas densas. A revisar en el bloque de accesibilidad.
- El rechazo de editoras no se ha medido con el simulador de carreras: solo afecta tras fracasos.

### Próxima tarea recomendada
Rendimiento (bloque 18) con `tools/perf/scenes.cjs`, antes/después.
