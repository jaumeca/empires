# Simplificación de la interfaz (0.45, tarea UX) — análisis y diseño

> Estado: **[PROPUESTA]** pendiente de confirmación del propietario (D-169 a D-174).
> Rama `claude/friendly-ptolemy-klybh8`, commits locales sin push.
> Herramienta de medida: `tools/ux/measure.cjs`. Prueba de objetivos: `tools/e2e/uxgoals.cjs`.

La oficina y los Empirians son los protagonistas; la interfaz acompaña. Este documento recoge
qué se midió, qué problemas hay, qué se propone y dónde queda cada función.

---

## 1. Método

- **Tamaños:** móvil vertical 390×844, móvil horizontal 844×390 (táctil) y ordenador 1280×800.
- **Partida de jugador nuevo** (`?fresh&debug&seed=7`, sin desbloqueos forzados, con tutorial):
  creador → día uno → oficina → plan del primer juego → producción → panel del proyecto →
  después del primer lanzamiento → menú.
- **Partida avanzada:** todo desbloqueado, un juego publicado, oficina ampliada, 4 contratados en
  dos equipos, dos juegos a la vez, un candidato esperando, dos mascotas, varios avisos.
- **Medidas, por pantalla** (`tools/ux/measure.cjs`, en la página):
  - **controles:** botones, enlaces y campos visibles y alcanzables (que no tapa otro elemento);
  - **palabras** de la ventana abierta (lo plegado en «Más detalles» no cuenta, porque no se ve);
  - **pantallas de desplazamiento:** altura del contenido entre altura visible de la ventana;
  - **textos cortados** (con puntos suspensivos), **avisos flotantes** visibles,
    **globos rojos** (badges) y **filas** que ocupa la barra superior;
  - **tamaño táctil:** controles de menos de 44 px.
- El panel de diagnóstico de `?debug` (FPS) no es del juego: se oculta en las capturas.

Las capturas «antes» están en el scratchpad de la sesión (`ux/before/`), y las «después» en
`ux/after/`. Se generan con:

```bash
node tools/ux/measure.cjs http://localhost:4173 /tmp/ux before
```

## 2. Lo medido antes (0.45.0, commit `7bb905f`)

### 2.1 Barra de juego (HUD)

| Estado | Tamaño | Controles en pantalla | Filas arriba | Globos rojos | Avisos flotantes |
|---|---|---|---|---|---|
| Jugador nuevo, oficina | móvil vertical | 9 | 3 (iconos, dinero, objetivo) | 0 | 0 |
| Jugador nuevo, oficina | móvil horizontal | 12 | 3 | 0 | 0 |
| Jugador nuevo, oficina | ordenador | 12 | 1 | 0 | 0 |
| Tras el primer juego | móvil vertical | 10 | 3 | 2 | 2 |
| Tras el primer juego | ordenador | 13 | 1 | 2 | 4 |
| Avanzada | móvil vertical | 12 en HUD (+2 pastillas abajo) | **5** | 3 | 2 |
| Avanzada | móvil horizontal | 15 | 3 | 3 | 1 |
| Avanzada | ordenador | 15 | 1 | 3 | 3 |

### 2.2 Ventanas (partida avanzada)

| Ventana | Palabras | Pantallas móvil vertical | Pantallas móvil horizontal | Pantallas ordenador |
|---|---|---|---|---|
| Proyecto | 89 | 1,28 (botones fijos tapan la fecha) | 1,35 | 1,00 |
| Equipo (5 personas + candidato) | 346 | 3,35 | 4,93 | 3,44 |
| Finanzas | 390 | 2,79 | 3,93 | 1,84 |
| Investigación | 507 | 4,57 | 5,05 | 2,13 |
| Juegos (catálogo) | 59 | 1,00 | 1,00 | 1,00 |
| Diario | 289 | 2,04 | 2,65 | 2,04 |
| Avisos (bandeja) | 365 | 4,86 | 7,09 | 4,40 |
| Mascotas | 379 | 2,63 | 3,62 | 2,56 |
| Ficha de un Empirian | 228 | 1,83 | 2,92 | 1,85 |
| Menú | 56 | 1,00 | 1,60 | 1,00 |
| Plan del primer juego | 87 | 1,00 | 1,41 | 1,00 |

### 2.3 Los 7 problemas señalados, comprobados

1. **HUD saturado — confirmado.** Avanzada: 12 controles en móvil vertical, 15 en horizontal y
   ordenador, todos iguales. En móvil vertical, los iconos ocupan dos filas; debajo van el dinero
   y el objetivo (5 filas en total, casi un tercio de la pantalla).
2. **Demasiados avisos — confirmado.** Hasta 3 avisos flotantes a la vez en ordenador, más el
   objetivo, más 3 globos rojos (Diario 9, Equipo 4, Avisos 9+), más el cartel «¡Ya a la venta!»
   que en móvil horizontal tapa los iconos.
3. **Textos cortados — confirmado.** «Investi…» (etiqueta del icono) y el objetivo en ordenador
   («Mejora tu or…», «Termina «Kart Mania», …»).
4. **Panel del proyecto en móvil — confirmado.** Los botones fijos («Anunciar», «Publicar ya»,
   «Seguir trabajando») tapan el selector de fecha; ritmo, pruebas, fecha, presupuesto, anunciar y
   publicar aparecen a la vez.
5. **Ventanas largas — confirmado** (tabla 2.2): Investigación 507 palabras y 4,6 pantallas;
   Finanzas 390 y 2,8; Equipo 346 y 3,4 con equipo grande.
6. **«Juegos» vacío — solo con desbloqueos forzados.** En una partida normal el botón aparece
   con el desbloqueo `products`, después de publicar; con `unlockAll` aparece sin juegos y abre una
   ventana casi vacía. Aun así ocupa un botón fijo para algo que se usa de vez en cuando.
7. **Menú técnico — confirmado.** «En este dispositivo: 32 KB · compacta · copia duradera al día»
   y «Nueva partida» como botón grande y rojo al mismo nivel que «Guardar».

### 2.4 Problemas nuevos encontrados

8. La pastilla del proyecto es un `div` con clic: no se alcanza con el teclado ni la anuncia
   el lector de pantalla como botón.
9. La bandeja de avisos llega a 7 pantallas en móvil horizontal.
10. Las pestañas del plan del juego («1 · El juego», «2», «3») miden menos de 44 px en táctil.
11. En móvil horizontal, los avisos flotantes van arriba a la izquierda y se montan con el
    objetivo; el cartel de lanzamiento tapa los iconos.
12. Los nombres bajo los iconos solo se ven las 3 primeras sesiones (D-162): después, 8 iconos
    sin nombre.
13. Tres sitios distintos llevan a los avisos (campana, chip del Diario y avisos flotantes),
    dos a las finanzas (dinero y menú del Diario) y dos a las mascotas (icono y Menú › Estudio).

### 2.5 Uso de cada elemento

| Elemento (antes) | Uso | ¿Duplicado? | ¿Se entiende sin explicación? |
|---|---|---|---|
| Pausa y velocidades | constante | teclas | sí |
| Dinero (abre finanzas) | constante | — | sí, pero no parece botón |
| Día (pastilla aparte) | constante | junto al dinero en móvil | sí |
| Objetivo | a veces | tutorial, bocadillo | sí; se corta |
| Proyecto (pastilla abajo) | constante | ordenador de la oficina, tecla P | sí |
| Publicar | una vez por juego | panel del proyecto | sí |
| Nuevo proyecto / Contratos | una vez por juego | ordenador, bocadillo | sí |
| Investigación (matraz) | casi nunca (pocas veces por partida) | pastilla del 2.º equipo | no: icono ambiguo |
| Diario (periódico) | a veces | — | regular |
| Mascotas (corazón) | a veces | Menú › Estudio, tocar la mascota | no: el corazón también es «interés» |
| Decorar | a veces | tecla D | sí |
| Juegos (caja) | casi nunca | estantería | no: «caja» |
| Equipo | a veces | tecla T | sí |
| Avisos (campana) | a veces | chip del Diario | sí |
| Menú | a veces | Esc, M | sí |

## 3. Diseño

### 3.1 Principios

1. **Siempre a la vista, solo lo esencial:** dinero y día, el tiempo, el proyecto (o la acción
   principal) abajo y el acceso al resto.
2. **Cuatro destinos permanentes, con icono y nombre completo:** **Estudio**, **Juegos**,
   **Decorar** y **Menú**. «Juegos» aparece cuando hay un juego publicado.
3. **Lo que aún no sirve no aparece.** Las pestañas de cada destino aparecen con su desbloqueo
   (Investigación, Mascotas, Diario…).
4. **Una sola llamada de atención a la vez.** Un aviso flotante cada vez; los secundarios van
   directos a la bandeja; como mucho un globo en la barra.
5. **Cada ventana responde primero a «¿cómo voy?» y «¿qué puedo hacer?»,** con una acción
   principal. El resto va en «Más detalles», cerrado por defecto en todos los tamaños. Si el
   jugador lo abre, se recuerda en este navegador (preferencia de interfaz, no de partida).
6. **La escena sigue siendo un acceso:** tocar a un Empirian, su mesa, el ordenador, la
   estantería, el periódico o una mascota abre lo suyo; cada cosa tiene además otro camino.
7. **En ordenador, paneles laterales:** Estudio, Juegos, el proyecto, los avisos y las fichas se
   abren a la derecha y dejan la oficina a la vista.

### 3.2 Barra de juego

```
MÓVIL (vertical y horizontal)                 ORDENADOR / TABLETA
┌──────────────────────────────────┐          ┌──────────────────────────────────────────────────────┐
│ [● 5.040 € · día 53] [⏸][1x▾] [☰]│          │ [● 246.075 € · Año 1, día 65]  [⏸][1x▾]  [Estudio][Juegos][Decorar][Menú] │
│                                  │          │                                                      │
│            (oficina)             │          │                       (oficina)                      │
│     [ un aviso a la vez ]        │          │                [ un aviso a la vez ]                 │
│ [ Galaxy Farm ▓▓░░ 🐞0 ⏱65d ]    │          │           [ Galaxy Farm ▓▓░░ 🐞0 ⏱65d ]              │
└──────────────────────────────────┘          └──────────────────────────────────────────────────────┘
```

- **Estado** (`#hud-money`): dinero y día en una pastilla. Tocarla abre Estudio › Finanzas.
- **Tiempo:** pausa/reanudar (`#hud-playpause`) y velocidad (`#hud-speed-menu`, menú 1x–8x) en
  todos los tamaños. Las teclas Espacio y 1–4 siguen igual.
- **Móvil:** un solo botón de acceso, **☰ Menú** (`#hud-more`), que abre el **lanzador**: los cuatro
  destinos con sus apartados como baldosas grandes (Equipo, Investigación, Finanzas, Mascotas;
  Juegos, Diario, Historia; Decorar; Avisos; Partida y opciones), el objetivo y los avisos.
- **Ordenador y tableta:** los cuatro destinos como botones con icono y nombre (`#hud-studio`,
  `#hud-games`, `#hud-decor`, `#hud-menu`).
- **Abajo:** la pastilla del proyecto (ahora un `button`), «Publicar» cuando está listo, el
  juego del 2.º equipo y, sin proyecto, «Nuevo proyecto» y «Contratos».
- **Fuera de la barra:** el objetivo (pasa al lanzador y a la cabecera de Estudio, y se anuncia una
  vez como aviso cuando cambia), la campana (la bandeja está en el lanzador y en Estudio), la
  propuesta de mudanza (aviso importante + Estudio + Decorar) y los nombres temporales de iconos.
- **Un solo globo** en la barra, en el acceso (móvil) o en Estudio (ordenador): un punto cuando hay
  un aviso importante sin leer o candidatos esperando con mesa libre.

### 3.3 Avisos

- **Un aviso flotante a la vez**, en una posición fija (arriba en el centro en ordenador; sobre la
  barra de abajo en móvil vertical; bajo la barra en móvil horizontal).
- Cola corta: si llega otro mientras se ve uno, espera su turno (máximo 3 en cola; el resto va solo
  a la bandeja). Los **secundarios** no se muestran flotando: van directos a la bandeja.
- Los «nuevo desbloqueo» y los hitos usan la misma cola.
- El cartel «¡Ya a la venta!» se queda debajo de la barra (nunca la tapa).
- La bandeja muestra los 6 últimos; los demás, en «Más avisos».

### 3.4 Ventanas

| Ventana | Arriba («¿cómo voy?» / «¿qué hago?») | Acción principal | En «Más detalles» |
|---|---|---|---|
| Proyecto | 3 indicadores, la frase de quien lo dirige, ritmo | Seguir trabajando / Publicar | Pruebas, fecha, presupuesto, anunciar, publicar ya, datos |
| Equipo | caras del equipo, candidatos (nombre, habilidades, rasgo, sueldo) | Contratar | RR. HH., roles, dos equipos, comparación y caducidad de cada candidato |
| Finanzas | dinero, próximo pago (y si alcanza), beneficio del año | — (Pedir préstamo si faltan fondos) | Recibo semanal, banco, años, historial, juegos, inversiones, sello |
| Tecnología (antes «Investigación») | lo que se investiga ahora, licencias sin uso, las 4 herramientas más baratas (una línea cada una) | Investigar (por herramienta) | El árbol completo por ramas, qué hace cada herramienta |
| Diario | las 5 últimas noticias | — | Noticias antiguas, la competencia |
| Avisos | 6 últimos | Ir a lo que dice | Avisos anteriores |
| Mascotas | cada mascota y su acción principal | Jugar / Acariciar | Favoritos, vínculo, tienda |
| Ficha de Empirian | cara, ánimo, energía, tarea, habilidades | (ninguna fija) | Biografía, ordenador, especialidades, juegos, RR. HH., relaciones, recuerdos |
| Menú | Nombre del estudio, Guardar, Ranuras, Menú principal | Guardar | «Archivos»: exportar, importar y datos del guardado; «Nueva partida» discreta al final |
| Resultados de un juego | veredicto, nota, reseñas, ventas, 3 razones principales | Seguir | Todas las razones con sus causas y la vida del juego |

### 3.5 Estudio y Juegos (destinos con pestañas)

- **Estudio:** Equipo · Tecnología · Finanzas · Mascotas. Abre en Equipo (o en Finanzas desde el
  dinero; con solo el fundador y sin contratar desbloqueado, abre en Finanzas). Cabecera común:
  objetivo actual («Siguiente: …» → ir), «Avisos (n)» y, si hay, la propuesta de mudanza.
  Las pestañas con algo nuevo llevan un punto; Equipo muestra cuántos candidatos esperan.
- **Juegos:** Catálogo · Diario · Competencia · Historia. Abre en el Catálogo.
- Las pestañas aparecen con sus desbloqueos; una ventana nunca muestra una pestaña vacía.

### 3.6 Objetivos medibles y cómo se comprueban

| Objetivo | Prueba |
|---|---|
| Móvil: ≤ 6 controles en juego normal, una fila arriba | `uxgoals.cjs` en 390×844 y 844×390 |
| Ordenador: ≤ 8 controles | `uxgoals.cjs` en 1280×800 |
| Un solo aviso flotante a la vez | `uxgoals.cjs` (3 avisos seguidos → 1 visible) |
| Ventanas principales ≤ 1,5 pantallas en móvil con detalles cerrados | `uxgoals.cjs` (proyecto, equipo, finanzas, investigación, diario, avisos, mascotas, menú) |
| Acciones comunes ≤ 2 toques | tabla 3.7 y `uxgoals.cjs` |
| 44 px táctiles, sin textos cortados ni tapados, también al 130 % | `uxgoals.cjs` + `ui045.cjs` |

«Juego normal» = un juego en desarrollo, sin ventanas abiertas. Los estados más cargados (dos
juegos a la vez con uno listo para publicar) se miden también y se informan aparte.

### 3.7 Las 10 acciones más comunes (toques)

| Acción | Antes móvil | Antes ordenador | Después móvil | Después ordenador | Motivo si empeora |
|---|---|---|---|---|---|
| Pausar / reanudar | 1 | 1 | 1 | 1 | — |
| Cambiar la velocidad | 2 | 1 | 2 | 2 | En ordenador, el límite de 8 controles; las teclas 1–4 siguen a 1 pulsación |
| Ver el proyecto en curso | 1 | 1 | 1 | 1 | — |
| Cambiar el ritmo de trabajo | 2 | 2 | 2 | 2 | — |
| Publicar un juego terminado | 2 | 2 | 2 | 2 | — |
| Empezar un juego nuevo | 1 | 1 | 1 | 1 | — |
| Decorar | 1 | 1 | 2 | 1 | En móvil, el límite de 6 controles |
| Contratar a un candidato | 2 | 2 | 3 | 2 | En móvil, el límite de 6 controles (☰ → Equipo → Contratar); el aviso de candidatos lleva directo (2) |
| Ver las finanzas | 1 | 1 | 1 | 1 | — |
| Ver los avisos | 1 | 1 | 2 | 2 | Un sitio para los avisos en lugar de tres |

Otras: investigar (antes 2, después 3: Estudio/☰ → Investigación → Investigar), Diario (antes 1,
después 2), Mascotas (antes 1, después 1 tocando la mascota o 2 por Estudio/☰).

## 4. Mapa de funciones: dónde estaba y dónde queda

| Función | Antes | Después |
|---|---|---|
| Día | Pastilla propia (arriba izquierda) | Dentro de la pastilla del dinero |
| Dinero → finanzas | Pastilla del dinero | Igual (abre Estudio › Finanzas) |
| Nombre del estudio | Junto al dinero (pantallas anchas) | Menú y lanzador |
| Objetivo | Pastilla arriba | Lanzador (☰), cabecera de Estudio y un aviso al cambiar |
| Pausa / velocidades | 5 botones (anchos) o pausa + menú (estrechos) | Pausa + menú en todos los tamaños; teclas igual |
| Investigación | Icono matraz | Estudio › Investigación; ☰ › Investigación; pastilla del 2.º equipo |
| Diario | Icono periódico | Juegos › Diario; ☰ › Diario; tecla N; periódico de la oficina |
| Mascotas | Icono corazón y Menú › Estudio | Estudio › Mascotas; ☰ › Mascotas; tocar la mascota |
| Decorar | Icono | Botón «Decorar» (ordenador); ☰ › Decorar (móvil); tecla D |
| Juegos (catálogo) | Icono caja | Botón «Juegos» (ordenador); ☰ › Juegos (móvil); estantería |
| Equipo | Icono con globo | Estudio › Equipo; ☰ › Equipo; tecla T |
| Avisos (bandeja) | Campana con globo; chip del Diario | ☰ › Avisos; cabecera de Estudio; chip del Diario; tocar el aviso flotante |
| Menú (partida, opciones) | Icono | Botón «Menú» (ordenador); ☰ › Partida (móvil); Esc, M |
| Historia, logros, museo | Menú › Estudio | Juegos › Historia; Menú › Historia; estantería; tecla H |
| Propuesta de mudanza | Chip arriba | Aviso importante; cabecera de Estudio; Decorar › Mudarse |
| Nombres de iconos | 3 primeras sesiones | Siempre (destinos con nombre); pulsación larga en los iconos solos |
| Anunciar el juego | Botón fijo del panel | Panel › Más opciones |
| Publicar ya (incompleto) | Botón fijo del panel | Panel › Más opciones |
| Pruebas, fecha, presupuesto | Siempre visibles en el panel | Panel › Más opciones |
| Datos del guardado (KB, copia) | Cabecera del menú | Menú › Partida › Datos del guardado |
| Nueva partida | Botón grande y rojo | Botón discreto al final, con confirmación |

Ninguna función se elimina: todas siguen accesibles; algunas quedan un toque más lejos con el
motivo escrito en 3.7.

## 5. Decisiones

Ver D-169 a D-174 en `docs/DECISIONS.md` (todas **[PROPUESTA]**). Cambian parte de D-162 (nombres
de iconos solo 3 sesiones, campana en la barra, «Más datos» abierto en ≥ 900 px) y amplían D-136
y D-163.

## 6. Resultados después

Medido con `tools/ux/measure.cjs` sobre la misma partida que el «antes» (390×844, 844×390 y
1280×800; partida avanzada con 5 personas, dos juegos a la vez, dos mascotas y candidatos).
Capturas comparadas en `docs/ux/antes-despues-{portrait,landscape,laptop}.jpg`.

### 6.1 Barra de juego

| Estado | Tamaño | Controles antes → después | Filas arriba | Globos rojos | Avisos flotantes |
|---|---|---|---|---|---|
| Jugador nuevo, oficina | móvil vertical | 8 → **5** | 3 → **1** | 0 → 0 | 0 → 0 |
| Jugador nuevo, oficina | móvil horizontal | 11 → **5** | 3 → **1** | 0 → 0 | 0 → 0 |
| Jugador nuevo, oficina | ordenador | 11 → **7** | 1 → 1 | 0 → 0 | 0 → 0 |
| Tras el primer juego | móvil vertical | 9 → **5** | 3 → **1** | 2 → **0** | 2 → **1** |
| Tras el primer juego | ordenador | 12 → **8** | 1 → 1 | 2 → **0** | 4 → **1** |
| Avanzada (2 juegos) | móvil vertical | 12 → **6** | 5 → **1** | 3 → **0** | 2 → **1** |
| Avanzada (2 juegos) | móvil horizontal | 15 → **6** | 3 → **1** | 3 → **0** | 1 → 1 |
| Avanzada (2 juegos) | ordenador | 15 → **9** ⚠ | 1 → 1 | 3 → **0** | 3 → **≤1** |

### 6.2 Ventanas (palabras · pantallas de desplazamiento con los apartados cerrados)

| Ventana | Palabras | Móvil vertical | Móvil horizontal | Ordenador |
|---|---|---|---|---|
| Proyecto | 89 → 55 | 1,28 → **1,00** | 1,35 → **1,14** | 1,00 → 1,00 |
| Equipo | 346 → 90 | 3,35 → **1,26** | 4,93 → **1,65** ⚠ | 3,44 → 1,68 |
| Finanzas | 390 → 60 | 2,79 → **1,00** | 3,93 → **1,09** | 1,84 → 1,00 |
| Tecnología (Investigación) | 507 → 62 | 4,57 → **1,00** | 5,05 → **1,16** | 2,13 → 1,00 |
| Juegos (catálogo) | 59 → 64 | 1,00 → 1,00 | 1,00 → 1,38 | 1,00 → 1,00 |
| Diario | 289 → 79 | 2,04 → **1,04** | 2,65 → **1,40** | 2,04 → 1,15 |
| Avisos (bandeja) | 365 → 67 | 4,86 → **1,00** | 7,09 → **1,41** | 4,40 → 1,00 |
| Mascotas | 379 → 77 | 2,63 → **1,38** | 3,62 → **1,48** | 2,56 → 1,59 |
| Ficha de un Empirian | 228 → 51 | 1,83 → **1,00** | 2,92 → **1,46** | 1,85 → 1,00 |
| Menú | 56 → 49 | 1,00 → 1,00 | 1,60 → **1,42** | 1,00 → 1,00 |
| Resultados de un juego (prueba `uxgoals`) | 274 → 184 | — → **1,42** | — → **1,45** | — → 1,00 |

### 6.3 Objetivos

| Objetivo | Resultado | Cómo se comprueba |
|---|---|---|
| Móvil ≤ 6 controles, una fila | ✅ 5–6, una fila (vertical y horizontal, también con dos juegos) | `uxgoals.cjs` |
| Ordenador ≤ 8 controles | ⚠ 7–8; **9** cuando el 2.º equipo tiene su botón (libre u ocupado) | `uxgoals.cjs` lo admite como excepción explícita |
| Un aviso flotante a la vez | ✅ | `uxgoals.cjs`, `tests/render/toastQueue.test.ts` |
| Ventanas ≤ 1,5 pantallas en móvil | ✅ en vertical; ✅ en horizontal en la partida de `uxgoals`; ⚠ Equipo horizontal 1,65 en la partida más cargada (5 personas, dos juegos, peticiones) | `uxgoals.cjs` (vertical y horizontal) + `measure.cjs` |
| Acciones comunes ≤ 2 toques | ⚠ todas salvo contratar en móvil (3: Menú › Equipo › Contratar; el aviso de candidatos lleva directo) | tabla 3.7 y `uxgoals.cjs` |
| Ninguna acción más lejos sin motivo | ⚠ velocidad en ordenador 1 → 2 clics; decorar, diario, avisos e investigar +1 en móvil — motivos en 3.7 | tabla 3.7 |
| 44 px, sin cortes ni tapados, también al 130 % | ✅ en la barra y en todas las ventanas medidas (móvil); el plan del juego corregido en el recorrido | `uxgoals.cjs`, `ui045.cjs`, auditoría |

### 6.4 Recorrido del jugador nuevo (repetido al final)

Sin desbloqueos forzados, tocando solo lo que hay en pantalla, hasta leer los resultados del primer
juego: **11 toques** en los tres tamaños (Empezar, Primer juego, 2 × Siguiente, ¡A trabajar!, menú de
velocidad, 8x, 3 decisiones, cerrar resultados), sin errores de página, sin textos cortados y con
todos los controles táctiles ≥ 44 px. Lo que destapó y se corrigió: pasos del plan y «Cambiar» por
debajo de 44 px; resultados a 1,96 pantallas en móvil horizontal (ahora en dos columnas, 1,48); una
nota del tutorial que tapaba el botón de cerrar los resultados.

### 6.5 Qué no se ha podido comprobar

- Móviles reales (iPhone/Android) y Safari/Firefox: solo Chromium emulado (WebKit/Firefox de
  Playwright siguen sin instalar, pendiente de autorización).
- Lectores de pantalla reales: se comprueban roles, nombres y foco por código, no con VoiceOver/TalkBack.
