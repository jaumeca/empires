# EMPIRES — Oficinas grandes, capacidad y salas (D-222)

> Estado: **[AUTÓNOMA]**, primera versión hecha a petición del titular («Oficinas grandes, plantas y salas», 2026-12-29). Valores y alcance revisables cuando el titular la juegue.

## 1. Cómo funcionaba (análisis, 0.49.0)

| Pieza | Cómo funciona | Dónde |
|---|---|---|
| **Tamaños** | 4 edificios en una cuadrícula de celdas (1 celda = 6 vóxeles): cuarto 12×9 (3 personas), estudio 17×13 (6), sede 23×17 (10), edificio propio 29×19 (14). Precio 0 / 25 k / 150 k / 420 k y alquiler diario 0 / 60 / 180 / 380. | `content/officeSizes.ts` |
| **Mudanzas** | Propuesta cuando hace falta (equipo lleno o éxito) y hay dinero de sobra. Requisitos: hito, juegos, precio + 14 días de reserva y una pausa entre mudanzas. La cuadrícula **crece hacia delante**, así que nada se mueve de sitio. Los muebles decorativos se pueden llevar, guardar o vender. | `sim/systems/moves.ts` |
| **Colocación** | Cada pieza ocupa celdas (`solid`), deja libres las de delante para usarla (`reserve`) o es una alfombra (`floor`), un cuadro (`wall`), un objeto de mesa (`top`) o algo de mascotas (`pet`). Una comprobación de conectividad impide dejar zonas encerradas: toda celda libre debe ser alcanzable. | `sim/systems/office.ts` |
| **Paredes y colisiones** | Solo existen las dos paredes exteriores del diorama (fondo e izquierda); no había paredes interiores. Los Empirians caminan por las celdas no sólidas (búsqueda de ruta con coste por sillas y gente parada). | `render/navigation.ts`, `officeScene.ts` |
| **Capacidad** | `maxEmployees` del edificio y, además, un puesto libre por persona. Con la oficina llena, la ventana del equipo decía «La oficina no da para más gente por ahora». | `sim/systems/team.ts` |
| **Zonas** | Se deducen de los muebles cercanos (juegos, reuniones, descanso…); son descriptivas, sin bonificaciones (D-072). Hay zonas listas para colocar de una vez (kits, D-206) y distribuciones automáticas (D-142). | `officeZones.ts`, `zoneKits.ts`, `layouts.ts` |
| **Rendimiento** | El edificio es una sola malla de vóxeles; cada mueble, una malla fusionada (una llamada de dibujo por mueble, más su sombra). La cámara encuadra la sala según su tamaño, con zoom de 0,85 a 2,6. | `render/officeScene.ts`, `cameraRig.ts` |
| **Guardado** | `state.office` guarda `w`, `d`, `size` e `items`. Esquema 18 con migraciones. | `sim/save/migrations.ts` |

## 2. Diseño

Objetivo: que mudarse se note y que el espacio sirva para organizar la empresa, **sin un sistema de habitaciones complicado**. Todo se apoya en lo que ya existe: celdas, piezas, kits, conectividad y el editor.

### 2.1 Edificios mucho más grandes

| Edificio | Antes | Ahora | Superficie | Personas | Precio / alquiler |
|---|---|---|---|---|---|
| Cuarto | 12×9 | 12×9 | 108 celdas | 3 | gratis |
| Estudio | 17×13 | **20×15** | 300 (+36 %) | 6 | 25 k / 60 al día |
| Sede | 23×17 | **30×22** | 660 (+69 %) | **12** (antes 10) | 150 k / 180 al día |
| Edificio propio | 29×19 | **40×28** | 1 120 (+103 %) | **20** (antes 14) | 420 k / 380 al día |

- **Partidas existentes:** al cargarlas, su edificio crece hasta el tamaño nuevo (migración al esquema 19). Crece hacia delante, como en una mudanza: ningún mueble cambia de sitio y nada se encierra.
- Precios y alquileres no cambian: el edificio es más grande, no más caro. Ampliar no debe provocar una deuda imposible.
- **Capacidad:** 3 / 6 / 12 / 20. Son unos 50–55 celdas por persona en los edificios grandes, contando mesa, paso, salas y decoración. Sigue haciendo falta una mesa libre por persona. Con 20 personas, la nómina pasa de 1 M al año: el límite de dinero llega antes que el de espacio.
- **Cámara:** el zoom máximo crece con el edificio, para que en el edificio propio se pueda acercar tanto como en el cuarto y recorrerlo.

### 2.2 Salas — retiradas en D-223 `[FUTURO]`

> **D-223 (2026-12-29):** el titular pidió quitar las salas con paredes. Salieron del juego las salas, las paredes, las puertas, su pestaña y su dibujo; el esquema 20 devuelve a las partidas guardadas lo que costaron sus paredes y puertas. Lo que sigue describe la primera versión, por si vuelven con una función de verdad.

Una **sala** es una zona rectangular con un tipo y, si se quiere, paredes:

- **Datos:** `office.rooms[] = { id, kind, x, z, w, d }`. Las paredes y la puerta son piezas normales (`wall_partition`, `wall_glass`, `door_frame`). Se compran, mueven, guardan, venden, deshacen y rehacen como cualquier mueble. Las paredes quedan a media altura (estilo diorama), para que la cámara vea dentro.
- **Crear:** Decorar → Zonas → Salas. Se elige el tipo, el tamaño (pequeña, mediana o grande) y las paredes (normales, de cristal o sin paredes). Después se coloca como una zona lista: se ve antes de comprar, se arrastra, se gira (la puerta cambia de lado) y se confirma.
  - Se puede levantar alrededor de muebles que ya están: solo hacen falta libres las celdas del perímetro.
  - No se ponen paredes donde ya están las del edificio ni donde ya hay una pared, así que dos salas pueden compartir pared. Contra la pared del edificio se ponen solo las esquinas, para que las paredes laterales lleguen hasta ella.
- **Reglas** (las mismas comprobaciones del editor):
  - las paredes no pisan muebles ni el espacio para usarlos;
  - la conectividad garantiza que toda sala tiene entrada: una pared que encierre algo no se puede poner;
  - el interior de una sala no puede solaparse con otra;
  - la puerta no puede caer en una pared del edificio.
- **Quitar una sala:** se borra la sala. Sus paredes (las que no comparte con otra sala) van al almacén. El comando también admite dejarlas como paredes sueltas (`walls: 'keep'`), pero la interfaz de esta versión solo ofrece «Quitar» (al almacén); se deshace con «Deshacer».
- **Tipos (8):** desarrollo, reuniones, despacho de dirección, investigación, descanso, servidores, diseño y pruebas, y recepción. Cada uno tiene su color en el suelo y una lista corta de lo que la completa. Por ejemplo, reuniones: mesa de reuniones o pizarra; servidores: un armario de servidores; descanso: un sofá o un sillón y algo de beber.
- **Las salas se piden por etapas:** desde el estudio (en el cuarto no hay sitio).

### 2.3 Función

En esta primera versión las salas **no dan bonificaciones**: el titular no quiere ventajas artificiales sin un sistema detrás. Sí sirven para:

- **organizar:** paredes reales que los Empirians rodean y puertas por las que pasan;
- **diferenciar:** color en el suelo, nombre y lista de lo que tienen y de lo que les falta («Reuniones: lista» / «le falta una mesa de reuniones o una pizarra»);
- **[FUTURO] identidad:** que el resumen de la oficina mencione las salas completas (no está en esta versión).

**[FUTURO]** (cuando haya sistemas detrás, uno por uno y medidos con `npm run sim`):
- reuniones de equipo (M7) celebradas en la sala de reuniones;
- investigación en su sala;
- servidores como requisito de juegos en línea;
- recepción y visitas de prensa;
- despacho de dirección para las decisiones del fundador.

### 2.4 Plantas

Varias plantas por edificio (un ascensor, una vista por planta) quedan como **[FUTURO]**: harían falta una segunda cuadrícula, rutas entre plantas y una cámara por planta. El edificio propio de 40×28 da sitio para unas 6–8 salas en una sola planta.

### 2.5 Riesgos

- **R-024 — Rendimiento en el edificio grande:** más superficie y más piezas. Las paredes interiores se dibujan **juntas en una sola malla** (más otra para el cristal), no una por pieza. Medido en `tools/e2e/rooms.cjs`.
- **Distribuciones automáticas** (D-142): con salas, las paredes y puertas se quedan fijas y el resto se reparte alrededor. Si no cabe, no cambia nada, como hasta ahora.
- **Partidas antiguas en versiones antiguas:** el esquema 19 no se abre en una versión anterior (como siempre).

## 3. Implementación (primera versión, schema 19)

> **D-223:** las filas de piezas, tipos de sala, colocar salas, sala, distribuciones (paredes fijas) y dibujo de paredes ya no están en el juego. Siguen los tamaños, la capacidad, la migración 18 → 19 y la cámara. Migración 19 → 20: retira las paredes y puertas, devuelve su precio (diario y cuentas) y borra `office.rooms` y el historial de deshacer.

| Parte | Qué se hizo | Dónde |
|---|---|---|
| Tamaños y capacidad | Tabla de §2.1. Al llegar al límite, la ventana del equipo dice cuántas personas caben y qué edificio viene después con su capacidad («Esta oficina está llena: caben 7 personas contando contigo. Para crecer necesitáis la sede, donde caben 13.»). En el edificio propio dice que es el máximo. El mismo texto sale si se intenta contratar. La ventana de mudanza añade cuánto crece la superficie y qué salas permite. | `content/officeSizes.ts`, `ui/gameUI.ts` |
| Migración 18 → 19 | Estudio, sede y edificio propio crecen hasta su tamaño nuevo (`max(actual, nuevo)`); el cuarto no cambia; los muebles no se tocan. Las salas no existen en partidas antiguas (`rooms` ausente = ninguna). | `sim/save/migrations.ts` |
| Piezas | `wall_partition` (40 €), `wall_glass` (75 €), `door_frame` (60 €), categoría `partition` («Paredes»), desde el estudio. La puerta es capa `floor` con `door: true`: se pasa por ella y no admite nada encima. | `content/officeItems.ts`, `sim/systems/office.ts` |
| Tipos de sala | 8 tipos con tamaño base, paredes por defecto, color e icono, y la lista de lo que los completa. Tres tamaños (pequeña −2/−1, mediana, grande +2/+2; mínimo 4×4 con paredes). | `content/rooms.ts` |
| Colocar | Cada sala es una zona lista generada (`room:<tipo>:<tamaño>:<paredes>`), con todo lo de las zonas: vista previa, girar, almacén primero, precio de catálogo y deshacer. Comprobaciones nuevas: `room_overlap` y `door_on_wall`. El precio depende del sitio (paredes compartidas o contra el edificio no se compran). | `sim/systems/zoneKits.ts`, `sim/commands.ts` (`place_kit`) |
| Sala | `office.rooms[]`; `remove_room`; `roomStatus` (lo que tiene y lo que le falta, sin bonificación). Deshacer y rehacer incluyen las salas. | `sim/systems/rooms.ts`, `sim/systems/decorHistory.ts` |
| Distribuciones | Paredes y puertas fijas; el resto se reparte alrededor. | `sim/systems/layouts.ts` |
| Dibujo | Todas las paredes de la oficina en **una malla** (más una para el cristal), unidas con sus vecinas y con las paredes del edificio. 12 vóxeles de alto (algo más que una mesa); puerta sin dintel (los Empirians son más altos). Cristal semitransparente con montantes solo en esquinas y cruces. Suelo de cada sala teñido con su color. Tocar una pared la selecciona como cualquier pieza. | `render/models/partitions.ts`, `render/officeScene.ts` |
| Cámara | Zoom máximo = 2,6 × (tamaño del edificio / tamaño de la antigua sede), mínimo 2,6. En el edificio propio, 4. | `render/cameraRig.ts` |
| Interfaz | Decorar → Zonas → **Salas** (primera pestaña desde el estudio): 8 tarjetas de tipo, tamaño, paredes, precio aproximado y «Colocar sala»; debajo, la lista de salas con «Completa» o «Falta: …» y «Quitar». En el cuarto, una nota al final: «Las salas llegan con el estudio». | `ui/decorUI.ts`, `ui/theme.css` |

**Pruebas:** `tests/sim/rooms.test.ts` (17 pruebas: contorno y puerta de cada tipo y tamaño, bloqueo por etapa, precio y paredes compartidas, solapes, puerta contra pared, muebles en medio, estado de la sala, quitar y deshacer, almacén, sala sin paredes, distribuciones, guardado, tamaños y capacidad, contratar con la oficina llena, mudanza sin mover muebles, migración 18 → 19, textos en los dos idiomas). `tools/e2e/rooms.cjs` (14 comprobaciones en el navegador, con capturas). Pruebas existentes actualizadas por el cambio de tamaño: versión de esquema 19 (`pets`, `petCare`, `techgen`), medidas del estudio, la sede y el edificio propio en `expansion.cjs`, `bigproduction.cjs` y `layouts.cjs`, y el tope del catálogo, que ahora cuenta aparte las tres piezas de pared (`office.test.ts`).

**Rendimiento medido** (navegador sin GPU, 1280×800): cuarto vacío 17 llamadas de dibujo; edificio propio vacío 17; con tres salas, un sofá y una cafetera, 23 (paredes 1–2, tintes de suelo 3, muebles 2). No se ha medido en dispositivos reales.
