# EMPIRES — Progresión tecnológica e industria del hardware (diseño)

> Gran actualización pedida por el propietario el 2026-12-25.
> Estado: **[PROPUESTA]** hasta que el propietario la pruebe y confirme (D-183 a D-192). Implementada y medida (HW1–HW7, §11 y §12).
> Trabajo en commits locales sobre `claude/friendly-ptolemy-klybh8`: sin push, sin publicar y sin tocar `production-web`.

## 0. Qué existía y qué se reutiliza

Antes de empezar se revisó qué había, para ampliarlo sin duplicar mecánicas.

| Sistema existente | Dónde | Cómo se reutiliza |
|---|---|---|
| Investigación por equipo: actividad con trabajo y dinero, niveles ½, 1 y 2, mantenimiento | `systems/research.ts`, `content/tech.ts` | Se amplía con ramas nuevas y con un nivel 3. Las versiones del motor son un tipo más de investigación, no un sistema aparte |
| Motor propio (`own_engine`: menos trabajo por juego) | `research.ts` | Pasa a tener **versiones**, generación, capacidad gráfica y envejecimiento |
| Plataformas ficticias con vida: Kubo, Pip y Nimbo y sus generaciones; versiones, exclusivas, adaptaciones y licencias | `content/platforms.ts`, `systems/platforms.ts` | Las consolas nuevas, del jugador o de los rivales, **son plataformas** del mismo sistema. Se pueden hacer juegos, adaptaciones y exclusivas para ellas sin código nuevo |
| Fabricantes ficticios: Hanami (Kubo), Pocketeer (Pip), Cumulo (Nimbo) | `content/brands.ts` | Son las primeras compañías de hardware. Al acabar su historia fija, siguen diseñando consolas con la IA nueva |
| Rivales con estrategia (PixelForge, ByteBakery, Nimbus, LoopLab) | `systems/rivals.ts`, `industry.ts` | Dos de ellos pueden **entrar en el hardware** según su situación |
| Eras (garaje, online, mundos) | `industry.ts` | Las generaciones tecnológicas se alinean con ellas y con las de Kubo |
| Desbloqueos progresivos | `systems/progress.ts` | Se añaden «hardware» y «engine», y las etapas del estudio |
| Guardado versionado con migraciones | `save/migrations.ts` | Esquema 16: solo campos opcionales nuevos |

## 1. Generaciones tecnológicas del mercado

El mundo avanza aunque el jugador no haga nada. Cada **generación** (G1 a G6) marca qué componentes
existen y qué se considera «puntero»:

| Generación | Desde el año | Coincide con |
|---|---|---|
| G1 | 1 | Kubo y Pip, garaje |
| G2 | 5 | Kubo 2 |
| G3 | 11 | Kubo 3, era online |
| G4 | 17 | era de mundos |
| G5 | 23 | — |
| G6 | 29 | — |

- **Potencia relativa:** un componente de G*n* rinde en relación con lo mejor de la generación actual. Envejece de forma gradual (unos 15 % por generación de diferencia), no de golpe.
- **Coste decreciente:** el coste de fabricación de un componente baja con los años (unos 8 % al año) hasta un mínimo del 40 %. Lo viejo se vuelve barato, pero no competitivo.
- **Una consola conserva la generación de su diseño** (D-191): si se diseña en G2 y sale en G3, no se fabrica con piezas de G3 (más caras); sus piezas de G2 solo se han abaratado.

## 2. Etapas del estudio (progresión visible)

Las etapas se calculan a partir de hechos, sin un contador artificial. Se anuncian una vez, con
noticia y recuerdo, y se ven en la cabecera de Estudio.

1. **Pequeño estudio:** al empezar.
2. **Estudio en crecimiento:** investigación desbloqueada, o motor propio.
3. **Compañía tecnológica:** una tecnología de hardware o plataforma de nivel 2, o el motor licenciado a otros.
4. **Imperio tecnológico:** una consola propia lanzada y al menos dos líneas de negocio activas (juegos, más motor licenciado u otra consola a la venta).

## 3. Árbol de investigación

Las 8 ramas existentes se mantienen. Las equivalencias con lo que pidió el propietario son:
- **A. Desarrollo de juegos:** IA, diseño, sonido, producción y calidad.
- **B. Motores:** gráficos, herramientas y optimización.

Se añaden cuatro ramas (**C. Hardware**, **D. Plataforma**, **E. Periféricos**, **F. Empresa**) y un nivel 3.

Cada tecnología dice qué desbloquea: un componente, una opción del diseñador o una posibilidad
nueva. Ninguna es solo «+x %». El árbol completo, con costes, está en §11 (generado del contenido
real).

Lo que hace que el dinero no baste:
- requisitos previos entre tecnologías;
- oficina mínima (HQ para el nivel 2 de hardware, campus para el nivel 3);
- juegos publicados;
- el tiempo de investigación del equipo.

## 4. Motores gráficos

- **Sin motor propio:** se usa el motor básico gratis (sin efecto) o se **licencia un motor de terceros**
  (Vértice, de la marca ficticia `vertexa`) al crear el juego.
  - Ventaja: siempre está al día con la generación actual, da algo más de techo de calidad y algo menos de trabajo.
  - Coste: un pago por juego que crece con el tamaño.
- **Motor propio** (`own_engine`): al investigarlo nace la **versión 1** con la generación actual. Su
  capacidad gráfica depende de las tecnologías gráficas del estudio (`shader_lab`, `engine_3d`,
  `lighting_engine`, `physics_engine`, `nextgen_engine`).
  - **Envejece:** por cada generación de retraso pierde techo de calidad, aunque sigue ahorrando trabajo.
  - **Nueva versión:** es una investigación del equipo. Se pone al día y recoge las tecnologías nuevas.
  - Tiene un mantenimiento diario.
- **Licenciar el motor propio** (`engine_licensing`, rama Empresa): los rivales sin motor pueden
  licenciarlo.
  - Ingresos semanales según la calidad del motor frente a Vértice, la reputación y el tamaño del mercado.
  - Coste: los juegos de los rivales que lo usan salen un poco mejores. Ayudas a la competencia.

## 5. Diseñador de consolas

Requisitos:
- `console_architecture`, que a su vez pide hardware básico y un sistema operativo propio;
- oficina HQ;
- reputación mínima;
- dinero para la primera fase.

El proceso tiene cuatro pantallas, con una ficha en vivo (potencia, coste por unidad, fiabilidad,
atractivo por público y precio recomendado):

1. **Identidad:** nombre, posicionamiento (económica, familiar, exigente, portátil, experimental o
   altas prestaciones) y estilo exterior (minimalista, futurista, compacta, retro, industrial,
   familiar o experimental), con su color.
2. **Arquitectura:** procesador, GPU, memoria, almacenamiento y refrigeración, entre los componentes
   desbloqueados. Cada uno tiene potencia, coste, consumo y fiabilidad, y ninguno gana en todo.
   - Si la refrigeración no cubre el consumo, baja la fiabilidad (averías y mala fama).
   - Una portátil limita el consumo.
3. **Formato y mando:**
   - Cartucho: caro por juego, poca capacidad, robusto, gusta a familias y portátiles.
   - Disco: unidad más cara por el lector, juegos baratos, gran capacidad, gusta a jugadores exigentes.
   - Digital: sin lector y más barata, pero exige tienda online. Su público crece con los años.
   - Híbrido: lo más caro, el público más amplio, exige ambas tecnologías.
   - Mando (básico, ergonómico, avanzado, joystick, con sensores) y vibración: coste frente a experiencia.
4. **Precio y lanzamiento:** precio de venta (por debajo del coste es posible, para ganar con las
   regalías); regalía para otros estudios (10–30 %); **lote inicial** (pequeño, mediano o grande; se
   paga al fabricarlo y lo que no se venda es pérdida); marketing.

**Desarrollo:** dura entre 1,5 y 3 años según la complejidad y lo investigado. Se paga cada semana
(ingenieros externos), así que el equipo puede seguir haciendo juegos. Mientras tanto se pueden hacer
**juegos de lanzamiento** para la consola en desarrollo. Se puede cancelar, pero lo gastado no se
recupera.

**Lanzamiento:** se fabrica el lote inicial y se paga el marketing. La consola entra en la industria
como plataforma. Es una celebración: noticia de portada, recuerdo y la consola expuesta en la oficina.

## 6. Mercado de consolas

Cada semana hay compradores de consola repartidos por públicos: económico, familiar, exigente,
portátil y entusiasta. El reparto entre públicos cambia con las eras.

**Atractivo de cada consola para cada público:**
- potencia relativa a la generación;
- precio;
- catálogo de juegos de los dos últimos años (propios, de terceros y exclusivas);
- marca;
- diseño y encaje con el posicionamiento;
- fiabilidad;
- marketing reciente;
- novedad.

La cuota se calcula con un reparto *logit* que incluye la opción «no comprar». Así una consola mala no
vende aunque no tenga rival.

**Ciclo de vida:** lanzamiento → crecimiento → madurez → descenso → retirada.
- **Antigüedad** (D-191): más allá de 4 años a la venta, cada año pierde atractivo (las tiendas y los jugadores la dejan).
- La consola se retira cuando llega su sucesora o cuando las ventas se apagan.
- El parque instalado da el público para los juegos: es la `market` de la plataforma.
- Las consolas fijas (Kubo, Pip, Nimbo) también compiten. Su público para juegos se multiplica por su
  cuota frente a la que tendrían sin las consolas nuevas, con un margen limitado, para que el
  equilibrio actual no cambie si no aparece ninguna consola nueva.

**Dinero de una consola propia:**
- por unidad vendida: precio menos la parte de la tienda (25 %, o 15 % con red de distribución), menos el coste de fabricación (baja un 3 % al año hasta el 75 %, y un 15 % con fabricación propia);
- **coste fijo de la línea** (D-191): 60 000 € por semana mientras esté a la venta (producción, reparaciones, soporte, logística). Una consola que ya no lo paga debe retirarse;
- **sin dinero no se fabrica** (D-191, D-137): en números rojos solo se vende lo que hay en almacén y la ficha lo explica («Sin dinero para fabricar»);
- el **precio recomendado** cubre el coste y la parte de la tienda con un margen pequeño; por debajo se puede vender, perdiendo en cada unidad;
- regalías de los juegos de terceros: el apoyo de los estudios depende del parque, de la facilidad del sistema y de la regalía;
- los juegos propios no pagan licencia en la consola propia;
- **fondo para desarrolladores:** un pago que atrae juegos de terceros durante un año.

## 7. Compañías con hardware

| Compañía | Perfil | Comportamiento |
|---|---|---|
| Hanami | Potencia | Discos, componentes punteros, precio alto. Generaciones dinámicas desde el año 17 |
| Pocketeer | Portátil y familiar | Cartucho, luego digital, barata, poco consumo |
| Cumulo | Digital y experimental | Solo digital, barata, sensores |
| PixelForge (rival de juegos) | Superproducciones | Puede **entrar en el hardware** hacia el año 9–13 si su prestigio y su caja lo permiten. Consola potente |
| Nimbus (rival de juegos) | Innovación | Puede entrar más tarde, con mandos con sensores |

Las decisiones de los rivales salen de su estrategia, su caja (que se nutre de sus éxitos), su
investigación (las generaciones que conocen), sus fracasos (tras un fracaso cambian de rumbo o salen
del hardware) y el mercado (sacan sucesora cuando su cuota cae o la consola envejece). El azar es
determinista (`hashUnit`) y no altera los flujos aleatorios existentes.

## 8. Interfaz

- **Tecnología:** las ramas nuevas aparecen cuando tienen sentido, cada tecnología dice «Desbloquea…»
  y se muestra el motor (versión, generación y estado).
- **Industria** (pestaña de Juegos): consolas a la venta, cuota y por qué gana cada una. Se ve antes de
  poder fabricar.
- **Hardware** (en Estudio, cuando se desbloquea): la consola en desarrollo, las propias a la venta y
  el diseñador.
- En móvil, todo en ventanas compactas con apartados plegados (D-171/D-173).

## 9. Guardados

- Esquema 16. Campos opcionales: `company.engine`, `hardware` y `world.consoles`.
- Una partida antigua abre igual y empieza en la etapa que le corresponde, sin avalancha de noticias.
- Exportar e importar llevan todo.
- El identificador `top.empires` no cambia.

## 10. Economía (Q-015)

Referencia medida antes de los cambios (`longgame.report.ts`, 8 semillas, estrategia J): 216 mil el
año 1, 1,9 millones el año 3 y 7,6 millones el año 10, con unos 800 mil al año de ingresos netos a
partir del año 3.

Objetivo: dar usos con riesgo al dinero de la segunda mitad de la partida.
- El nivel 3 cuesta entre 250 y 600 mil.
- Una consola cuesta entre 3 y 8 millones, y puede devolver más o perderse.

Los resultados medidos antes y después están en §12.

## 11. Árbol completo

Generado del contenido real (`src/content/tech.ts`). Columnas: rama, nivel, tecnología, coste (miles de €) y
trabajo (puntos), requisitos, oficina mínima y qué desbloquea. Las cuatro ramas nuevas aparecen con 8 juegos
propios (o al tener ya una tecnología de ellas); hasta entonces la ventana dice «Más adelante: …».

**Ramas nuevas (C–F):**

| Rama | Nivel | Tecnología | Coste · trabajo | Requiere | Oficina | Desbloquea |
|---|---|---|---|---|---|---|
| hardware | 1 | `chip_design` Diseño de chips | 34 k · 500 | — | studio | procesadores y gráficos propios, básicos y estándar |
| hardware | 1 | `memory_systems` Sistemas de memoria | 30 k · 450 | `chip_design` | — | memoria rápida y procesadores de gama alta |
| hardware | 1 | `storage_tech` Almacenamiento | 26 k · 400 | `chip_design` | — | almacenamiento grande |
| hardware | 1 | `cooling_systems` Refrigeración | 24 k · 380 | `chip_design` | — | refrigeración avanzada |
| hardware | 2 | `graphics_hw` Chips gráficos de gama alta | 110 k · 1100 | `chip_design` | hq | la GPU más potente de cada generación |
| hardware | 2 | `miniaturization` Miniaturización | 90 k · 1000 | `memory_systems`, `cooling_systems` | hq | consolas portátiles |
| hardware | 2 | `power_efficiency` Eficiencia energética | 80 k · 900 | `cooling_systems` | hq | chips que consumen un 30 % menos |
| hardware | 3 | `custom_architecture` Arquitectura a medida | 450 k · 2400 | `graphics_hw`, `memory_systems` | campus | chips a medida, por delante de su generación |
| platform | 1 | `system_os` Sistema operativo propio | 34 k · 600 | `chip_design` | — | un sistema operativo propio para tus consolas |
| platform | 2 | `console_architecture` Arquitectura de consolas | 150 k · 1400 | `chip_design`, `system_os` | hq | diseñar y lanzar tu propia consola |
| platform | 2 | `disc_drive` Lector de discos | 80 k · 900 | `storage_tech` | hq | consolas con lector de discos |
| platform | 2 | `digital_store` Tienda digital | 90 k · 1000 | `online_services`, `storage_tech` | hq | consolas solo digitales y menos comisión en ordenador |
| platform | 2 | `backward_compat` Compatibilidad hacia atrás | 70 k · 800 | `console_architecture` | hq | consolas compatibles con los juegos de la anterior |
| peripherals | 1 | `controller_design` Diseño de mandos | 22 k · 350 | — | studio | mandos ergonómicos y joysticks |
| peripherals | 1 | `haptics` Vibración | 26 k · 380 | `controller_design` | — | mandos con vibración |
| peripherals | 2 | `motion_sensors` Sensores de movimiento | 85 k · 950 | `haptics` | hq | mandos con sensores de movimiento |
| peripherals | 2 | `special_controllers` Mandos avanzados | 60 k · 700 | `controller_design` | hq | mandos avanzados de precisión |
| business | 1 | `tech_marketing` Marketing tecnológico | 22 k · 350 | — | studio | campañas de lanzamiento de consola un 30 % más eficaces |
| business | 2 | `manufacturing` Fabricación propia | 100 k · 900 | `chip_design` | hq | consolas un 15 % más baratas de fabricar |
| business | 2 | `distribution_network` Red de distribución | 90 k · 800 | `manufacturing` | hq | menos margen para las tiendas en cada consola |
| business | 2 | `dev_ecosystem` Ecosistema de desarrolladores | 80 k · 900 | `system_os` | hq | muchos más juegos de otros estudios para tus consolas |
| business | 2 | `engine_licensing` Licencias de motor | 60 k · 700 | `own_engine` | hq | licenciar tu motor a otros estudios |

**Ramas existentes (A–B), con sus desbloqueos:**

| Rama | Nivel | Tecnología | Coste · trabajo | Requiere | Oficina | Desbloquea |
|---|---|---|---|---|---|---|
| quality | 1 | `test_suite` Batería de pruebas automáticas | 8 k · 260 | — | — | — |
| quality | 2 | `qa_automation` Pruebas automatizadas a gran escala | 40 k · 700 | `test_suite` | — | las consolas perdonan el doble de errores al certificar; los parches cuestan la mitad |
| tools | 1 | `netcode` Código de red propio | 10 k · 320 | — | — | — |
| tools | 1 | `build_pipeline` Cadena de compilación | 12 k · 300 | — | — | los parches, las actualizaciones y las ediciones necesitan menos trabajo |
| tools | 2 | `own_engine` Motor propio | 120 k · 1400 | `build_pipeline`, `optimization` | studio | cada juego nuevo necesita menos trabajo; las adaptaciones también |
| optimization | 1 | `optimization` Optimización | 9 k · 280 | — | — | — |
| optimization | 2 | `porting_kit` Kit de adaptación | 35 k · 650 | `optimization` | — | adaptar un juego cuesta la mitad de trabajo y la certificación sale más barata |
| ai | 1 | `ai_toolkit` Herramientas de IA | 12 k · 360 | — | — | — |
| ai | 2 | `simulation_engine` Motor de simulación | 55 k · 900 | `ai_toolkit` | studio | un género nuevo, el constructor de ciudades; y los juegos con IA avanzada o mundo abierto se siguen vendiendo más tiempo |
| design | 1 | `dialogue_system` Sistema narrativo | 9 k · 300 | — | — | — |
| design | 1 | `accessibility` Accesibilidad | 7 k · 240 | — | — | — |
| design | 2 | `story_engine` Motor de historias | 45 k · 800 | `dialogue_system` | studio | un género nuevo, el misterio |
| graphics | 1 | `shader_lab` Laboratorio de sombreadores | 14 k · 320 | — | — | gráficos cuidados también en los juegos medianos |
| graphics | 2 | `lighting_engine` Motor de iluminación | 70 k · 1000 | `shader_lab` | studio | gráficos de escaparate: mucho más trabajo, un techo mucho más alto, y en consola gustan más |
| sound | 1 | `sound_studio` Estudio de sonido | 11 k · 260 | — | — | una banda sonora propia en cada juego que quieras |
| production | 1 | `production_tools` Herramientas de producción | 15 k · 400 | — | — | — |
| production | 2 | `superproduction` Línea de superproducción | 90 k · 1200 | `production_tools` | hq | las superproducciones |
| graphics | 2 | `engine_3d` Motor 3D | 50 k · 800 | `shader_lab` | studio | mundos 3D: más capacidad gráfica para tu motor y el mundo abierto arriesga menos |
| tools | 2 | `physics_engine` Motor de física | 45 k · 750 | `optimization` | studio | física propia: más capacidad para tu motor y menos errores en lo complejo |
| graphics | 3 | `nextgen_engine` Motor de nueva generación | 320 k · 2200 | `lighting_engine`, `engine_3d`, `own_engine` | hq | un motor que tarda una generación más en quedarse viejo |
| ai | 2 | `procedural_gen` Generación procedural | 50 k · 800 | `ai_toolkit` | studio | mundos abiertos y editores de niveles con mucho menos trabajo |
| tools | 2 | `online_services` Servicios online | 60 k · 900 | `netcode` | studio | más ventas para el multijugador en la era online; la base de una tienda digital |

**Componentes del diseñador** (`src/content/hardware.ts`): procesador y gráficos básico/estándar/alta gama/a medida,
memoria justa/estándar/rápida, almacenamiento pequeño/estándar/grande, refrigeración pasiva/ventilador/avanzada;
formatos cartucho, disco, digital e híbrido; mandos básico, ergonómico, avanzado, con joystick y con sensores;
vibración; siete estilos exteriores y ocho colores. Cada pieza tiene potencia, coste, consumo y fiabilidad.

## 12. Medidas (HW7, 2026-12-25)

Herramienta: `EMPIRES_REPORT=1 npx vitest run tools/sim-runner/hardware.report.ts --silent=false`
(estrategias en `tools/sim-runner/careers.ts`: HE motor propio sin árbol gráfico, HG motor propio con árbol gráfico
y licencias, HL motor Vértice, HC fabricante de consolas sensato, HX mala apuesta de hardware; TN y J de referencia).
Semillas 1301–1304 (A: 1200–1207, como la línea base). Valores **después** de la calibración D-191.

### Qué encontró la medición y se corrigió

| Hallazgo (antes) | Corrección |
|---|---|
| Consola diseñada en G2 y lanzada en G3: coste por unidad 164 → 213 € con el precio ya fijado (239 €). Perdía en cada unidad y el estudio llegó a −4,2 M | Conserva la generación del diseño |
| Precio recomendado = coste × 1,12, por debajo del coste tras la tienda (−43 € por unidad en el diseñador) | Coste × 1,08 / (1 − 25 %) |
| Una consola de 8 años seguía vendiendo 2 000 unidades por semana con margen creciente: HC 55–79 M frente a 12–13 M sin consolas (estrategia dominante) | Antigüedad, coste fijo de la línea, coste que baja menos, marca de recién llegado |
| Una consola vendida a pérdidas seguía fabricando con el estudio en números rojos (−25 M) | Sin dinero no se fabrica (solo stock) |

### Resultados

**A. Jugador principiante (J, 8 semillas): el modo normal no cambia.**

| Año | Dinero antes de la actualización | Ahora | Etapa | Ramas de hardware visibles |
|---|---|---|---|---|
| 1 | 216 mil | 216 mil | 1,1 | 0/8 |
| 3 | 1,93 M | 1,93 M | 2,0 | 8/8 (solo como investigación) |
| 5 | 3,55 M | 3,56 M | 2,0 | 8/8 |
| 10 | 7,64 M | 7,68 M | 2,0 | 8/8 |

**B. Jugador tecnológico (20 años, dinero final por semilla).**

| Estrategia | Dinero | Nota media | Licencias de motor |
|---|---|---|---|
| TN sin motor (referencia) | 12,95 / 12,43 / 11,61 / 11,53 M (media 12,1) | 8,56 | — |
| HE motor propio sin árbol gráfico | 10,73 / 11,38 / 9,47 / 9,92 M (media 10,4) | 8,72 | 0 (no supera a Vértice) |
| HG motor propio con árbol gráfico | 19,21 / 19,33 / 17,49 / 18,93 M (media 18,7) | 9,18 | 3 licenciatarios, 6,2 M |
| HL Vértice en cada juego | 14,08 / 12,62 / 12,82 / 11,75 M (media 12,8) | 8,70 | — |

Un motor propio solo compensa con la investigación gráfica detrás; sin ella es peor que licenciar.

**C. Primera consola (HC, 20 años)** y **D. ¿quién llega antes?**

| Semilla | Dinero final | Mínimo | Consolas del estudio (año, unidades, balance, veredicto del 1.er año) | 1.ª consola propia de un rival |
|---|---|---|---|---|
| 1301 | 25,05 M | −0,08 M | año 11: 190 770 u, −2,81 M · año 15: 800 006 u, +18,74 M, éxito | año 10 |
| 1302 | 25,89 M | −0,02 M | año 10: 218 955 u, −1,65 M, éxito · año 14: 713 867 u, +18,48 M, fracaso | año 12 |
| 1303 | 6,40 M | −0,01 M | año 13: 124 884 u, −4,34 M · año 20: 116 493 u, −0,43 M | año 11 |
| 1304 | 25,17 M | −0,01 M | año 11: 219 690 u, −2,48 M · año 15: 778 865 u, +18,33 M, éxito | año 14 |

- La primera consola suele perder dinero: la marca aún no existe. La segunda, ya con marca, gana.
- En una de cada cuatro semillas las dos pierden (6,4 M frente a 12 M sin consolas).
- El veredicto es del **primer año** (menos del 8 % de los compradores de ese año = fracaso). Una consola de arranque lento puede acabar ganando.
- Antes que cualquier consola del estudio ya hay consolas rivales: Kubo, Pip y sus sucesoras de Hanami y Pocketeer desde el año 1. La primera consola *diseñada* por un rival llega entre los años 10 y 14. Un estudio muy rápido puede adelantarse (semillas 1302 y 1304).

**E. Generaciones (30 años, consolas rivales por generación G1–G6):** 0/1/1/5/4/1 y 0/0/2/5/3/0. Las compañías
siguen sacando consolas hasta el año 30; alguna sale del negocio (Nimbus o PixelForge según la semilla).

**F. Mala apuesta (HX: piezas punteras, refrigeración insuficiente, precio por debajo del coste, campaña grande,
sin colchón), 20 años:** las cuatro semillas acaban en números rojos (−5,85 a −6,51 M), con su consola en
fracaso (unos 40 000 unidades, balance −15,7 a −16,7 M). La simulación sigue sin errores hasta el día 7 300.

**G. Partida larga (30 años, 2 semillas).**

| Estrategia | Dinero | Etapa | Tiempo de simulación | Tamaño del guardado |
|---|---|---|---|---|
| J | 27,12 / 27,43 M | 2 | 12,3 / 12,8 s | 516 / 514 KB |
| TN | 20,18 / 19,06 M | 2 | 22,5 / 20,4 s | 543 / 549 KB |
| HC | 90,29 / 94,90 M | 4 | 21,9 / 17,5 s | 588 / 590 KB |

### Lectura

- **Varias estrategias viables:** juegos (J, TN), motor con árbol gráfico (HG) y consolas (HC) llevan a sitios distintos.
- **Las consolas son la apuesta de alto riesgo y alta recompensa:**
  - a 20 años, HC rinde unas 2 veces lo que TN en tres de cuatro semillas, y la mitad en la cuarta;
  - a 30 años, el «imperio tecnológico» rinde unas 4,5 veces lo que TN.
- **Riesgo R-020:** a 30 años la recompensa de las consolas es muy superior. Si el propietario la considera dominante, la palanca medida más directa es el coste de la línea (`HW.console.lineWeekly`) o la antigüedad (`HW.market.ageW`).
- El **«modo exigente»** opcional (Q-016) no se ha implementado: queda como propuesta.
- **Rendimiento:**
  - 30 años de simulación sin interfaz tardan entre 12 y 23 s en el contenedor;
  - el guardado de una partida de 30 años pasa de unos 515 KB a unos 590 KB con consolas (comprimido en el dispositivo, D-160).
