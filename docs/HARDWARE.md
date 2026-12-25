# EMPIRES — Progresión tecnológica e industria del hardware (diseño)

> Gran actualización pedida por el propietario el 2026-12-25.
> Estado: **[PROPUESTA]** hasta que el propietario la pruebe y confirme (D-183 a D-192).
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
- La consola se retira cuando llega su sucesora o cuando las ventas se apagan.
- El parque instalado da el público para los juegos: es la `market` de la plataforma.
- Las consolas fijas (Kubo, Pip, Nimbo) también compiten. Su público para juegos se multiplica por su
  cuota frente a la que tendrían sin las consolas nuevas, con un margen limitado, para que el
  equilibrio actual no cambie si no aparece ninguna consola nueva.

**Dinero de una consola propia:**
- por unidad vendida: precio menos la parte de la tienda, menos el coste de fabricación (que baja con los años y con `manufacturing`);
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

Se rellena desde el contenido real al terminar (ver el final del documento).

## 12. Medidas

Se rellena con los resultados reales.
