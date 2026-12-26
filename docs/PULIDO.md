# Pulido — partidas reales, hallazgos y mejoras (2026-12)

> Pasada de pulido sobre la rama `claude/friendly-ptolemy-klybh8`, después de la simplificación
> de la interfaz (`docs/UX_SIMPLIFICACION.md`). Todo está en commits locales, sin publicar.
> Decisiones nuevas: D-177 a D-182 [PROPUESTA] en `docs/DECISIONS.md`.

## 1. Cómo se jugó

Se usó la interfaz real (clics y toques de Playwright sobre la compilación de producción),
sin desbloqueos ni dinero regalado. Solo se aceleró el tiempo (4x–8x). Un bot sigue tres
estilos de juego, anota cada aviso y ventana y saca una captura de la primera de cada tipo.
El bot está en el bloc de la sesión y no forma parte del repositorio. La partida larga se
generó con el simulador y se abrió en la interfaz con «Menú › Archivos › Importar».

| # | Jugador | Pantalla | Objetivo | Resultado |
|---|---|---|---|---|
| 1 | Nuevo, no lee nada (elige la primera opción, toca lo que parpadea) | Móvil vertical 390×844 | Publicar 2 juegos | 2 juegos en 105 días (76 s reales a 8x). 9 decisiones. 0 errores. Memoria 18 MB. Carga en unos 2 s |
| 2 | Normal (lee, contrata, decora) | Portátil 1280×800 | Tener equipo y mudarse | Mudanza el día 393 (6,2 min). 8 juegos con notas de 7,3 a 8,4. Plantilla de 3. 38 decisiones, 87 avisos. 0 errores. 25 MB |
| 3 | Malas decisiones (ritmo intenso, publicar pronto, contratar a cualquiera) | Móvil vertical | 5 juegos | Notas 4,1 / 2,8 / 3,2 / 4,8 / 3,8. Dinero: 14 k el día 108. En otra partida de prueba entró en números rojos el día 211 |
| 4 | Partida larga: 4 años, dos equipos, mascotas | Portátil y móvil | Revisar ventanas, guardar y recargar | 49 juegos, 2,4 M €, sede «campus». 0 errores. 53–95 MB. Recarga en el mismo día |

Herramientas complementarias, todas en el repositorio:
- `tools/sim-runner/pulido.report.ts`: frecuencia de decisiones en 8 semillas, y la partida de 4 años como archivo de guardado.
- `longgame.report.ts`: economía a 10 años.
- `decisions.report.ts`: decisiones huecas o dominantes.

## 2. Hallazgos comprobados

Están ordenados por tipo: errores, confusión, ritmo y acabado.
Impacto: alto, medio o bajo. Esfuerzo: S (horas), M (un día) o L (varios días).

### 2.1 Errores

| ID | Qué pasa | Cómo reproducirlo | Prueba | A quién afecta | Impacto | Esfuerzo | Estado |
|---|---|---|---|---|---|---|---|
| PL-01 | El tutorial se queda en «Toca a Alex» durante toda la partida, y la guía de pasos posteriores (contratar, decorar) no llega nunca | Jugar sin tocar al personaje. Partida 2: seguía en ese paso el día 393 | Línea de tiempo del bot (`p2.out`). Prueba unitaria en `tests/sim/tutorial.test.ts` | Quien no toca el personaje en el primer minuto, probablemente muchos | Alto | S | **Corregido** (D-177) |
| PL-02 | Un aviso de progreso del juego («Mitad del camino») aparece cuando la producción ya ha terminado | Partida 1 a 8x: con la cola de avisos ocupada, los hitos se quedaban esperando | `toasts.json` de la partida 1. 3 pruebas en `tests/render/toastQueue.test.ts` | Todos, sobre todo a velocidad alta | Medio | S | **Corregido** (D-178) |
| PL-03 | «Comprar un escritorio» (ventana Equipo, sin sitio libre) abre otra estantería (la última usada o «Estilo»), no la de escritorios | Equipo › sin puestos libres › «Ir a decorar» | Captura de la partida 2. Prueba nueva en `tools/e2e/team.cjs` | Quien quiere contratar a su segunda persona | Medio | S | **Corregido** (D-179) |
| PL-04 | Los créditos de un juego ponen «—» en lugar del nombre de alguien que dimitió o fue despedido | Despedir a alguien después de que haya trabajado en un juego | Probado en el juego con «Despedir»: ahora pone «Créditos: Alex · 233 h · Brais · 116 h». Prueba en `tests/sim/crew.test.ts` | Estudios con rotación | Bajo | S | **Corregido** (D-180) |

**Sin errores encontrados en:** consola (0 errores en las 4 partidas); guardar y recargar
(mismo día tras 4 años y tras importar); elementos cortados (la auditoría de medidas da 0
recortes en las 10 ventanas principales, en portátil y en móvil); personajes atascados (no
se vio ninguno en las capturas ni en la línea de tiempo).

### 2.2 Confusión y fricción

| ID | Qué pasa | Cómo reproducirlo | Prueba | A quién afecta | Impacto | Esfuerzo | Estado |
|---|---|---|---|---|---|---|---|
| PL-05 | «Tu Empirian está agotado: más bugs y menos avance» no dice quién ni qué hacer | Partida 3 (ritmo intenso): aparece hacia el día 20 | Captura `p3/005-confirm-release-d24.png` | Jugador nuevo y jugador que se equivoca | Alto | S | **Corregido** (D-181): «A Alex no le quedan fuerzas… Con un ritmo tranquilo las recupera». Tocarlo abre el proyecto |
| PL-06 | En una partida larga, «Tus juegos» se vuelve una lista de 28 pantallas (1.672 palabras) | Partida 4: 49 juegos | Medida con la auditoría de la interfaz | Partidas de más de 2 años | Medio | S | **Corregido** (D-182): se ven 6 juegos y el resto queda plegado; quedan 3,6 pantallas |
| PL-07 | La bandeja de avisos se acumula («Avisos (30)» en el lanzador) | Partida 2 al cabo de un año | Captura del lanzador | Jugador normal | Bajo | S | Pendiente: se puede limpiar sola al cerrar el año |
| PL-08 | El tutorial pide «toca a Alex» antes de que haya pasado nada: es la primera instrucción del juego y no tiene recompensa | Partida 1 | Línea de tiempo | Jugador nuevo | Bajo | S | Mitigado por PL-01: ahora cede a los 5 días |

### 2.3 Ritmo y diversión

| ID | Qué pasa | Prueba | Impacto | Estado |
|---|---|---|---|---|
| PL-09 | Una pregunta cada 13,9 días de juego el primer año (unas 26), y casi siempre las mismas en los tres primeros juegos (`deadline`, `scope_idea`, `big_idea`, `polish_plan`) | `pulido.report.ts`, 8 semillas, estrategias H y J | Medio | Pendiente. Es diseño; ver §3 |
| PL-10 | El dinero se dispara a largo plazo: unos 200 k el año 1, 1,9 M el año 3 y 7,6 M a los 10 años (estrategia J) | `longgame.report.ts`, 8 semillas (riesgo R-018) | Alto a partir del año 3 | **Decisión del propietario**: el reescalado global cambia el equilibrio de todo |
| PL-11 | Jugar mal se castiga poco: con notas de 2,8 a 4,8 el estudio sigue con dinero el día 108. Cuando entra en números rojos, la ventana explica bien cómo salir | Partida 3 | Medio | Pendiente de decisión (dificultad); ver §3 |
| PL-12 | El fundador en solitario se agota y acumula bugs (37 en la partida 2) | Partida 2 | Medio | Mejor explicado con PL-05; el equilibrio no se ha tocado |

### 2.4 Acabado visual y sonido

- Celebración de lanzamiento, mascotas (Nico y Lucky se mueven por la oficina «campus» en la
  partida 4) y animaciones: se ven bien en las capturas, sin solapes.
- El sonido no se pudo evaluar: el navegador de pruebas no tiene salida de audio. **No comprobado.**
- Rendimiento con el renderizado por software (sin GPU): unos 14 fps en portátil y unos 19 fps
  en móvil, en la oficina más grande. Con GPU real debería ir mucho mejor, pero **no se ha
  medido en un dispositivo real**.

## 3. Opiniones (sin medir en jugadores reales)

- **El segundo juego propone el mismo tema** (Granja espacial, el primero de la lista).
  Como no hay fatiga de temas, no cambia el resultado. Pero a un jugador que no lee le da a
  entender que «siempre se hace lo mismo». Se podría proponer por defecto un tema distinto
  del último, sin elegir el que está «de moda» para no regalar la decisión.
- **Las primeras preguntas se repiten.** Haría que `scope_idea` y `big_idea` no salieran las
  dos en los dos primeros juegos.
- **Dificultad.** Un modo «exigente» (opcional) o un coste fijo semanal que crezca con la
  oficina haría que las malas notas se notaran. Afecta a la visión: lo decide el propietario.
- **Avisos.** En la partida 2 llegaron 87 avisos en 393 días (unos 80 por año de juego).
  Desde D-170 ya no tapan nada, pero conviene revisar cuáles aportan poco.

## 4. Lo que se ha cambiado (FASE 3)

Hay un commit local por mejora. Cada error corregido llega con una prueba que fallaba antes y pasa después.

| Commit | Mejora | Prueba |
|---|---|---|
| `d088bfd` | «Comprar un escritorio» abre la estantería de escritorios | `tools/e2e/team.cjs` |
| `02119b8` | Los avisos de progreso de un juego sustituyen al anterior del mismo juego (ya no llegan tarde) | `tests/render/toastQueue.test.ts` (3) |
| `df8b76b` | Los créditos nombran a quien se fue del estudio | `tests/sim/crew.test.ts` |
| `6b65816` | Los pasos del tutorial de «mirar alrededor» ceden a los 5 días; «historia» y «contratar» se completan al hacerlo | `tests/sim/tutorial.test.ts` (2) |
| `4965ddc` | El aviso de agotamiento dice quién y qué hacer, y abre el proyecto | `tests/i18n.test.ts` |
| `27df4e8` | El catálogo de juegos pliega lo antiguo | `tools/e2e/catalog.cjs` |

No hay cambios de equilibrio ni del formato de guardado; las partidas existentes abren igual.

## 5. Comprobación final (FASE 4)

Ver la entrada de `docs/DEVELOPMENT_LOG.md` de esta sesión: repetición de las partidas 1 y 3,
compilación, pruebas unitarias, todos los e2e y la auditoría de la interfaz.

## 6. Notas del iPhone (D-203), bloques 1–8

| Commit | Mejora | Prueba |
|---|---|---|
| `da76c19` | Subir el sueldo siempre funciona | `tests/sim/hr.test.ts` |
| `c4d2cc5` | El motivo de un botón que no hace nada aparece debajo de él | `tools/e2e/b1.cjs`, `funds.cjs` |
| `635002f` | Fichas que paran el tiempo; «Año · Día» junto al dinero | `tools/e2e/b1.cjs` |
| `88cb7c3` | Avisos que duran lo que se tarda en leerlos | `tests/render/toastQueue.test.ts` |
| `fdeb828` | Sueldos sin negociar, marchas raras con aviso y arreglo | `tests/sim/hr.test.ts`, `tools/e2e/hr.cjs` |
| `4f01ece` | Un aviso importante que espera ya no bloquea los siguientes | `tools/e2e/b1.cjs` (falla antes) |
| `fc67027` | Zonas listas y «Guardar» para cualquier pieza | `tests/sim/zoneKits.test.ts` |
| `367a55d` | Arrastrar con el dedo, sitios válidos, efectos en palabras, guía que no tapa | `tools/e2e/b3.cjs` (la guía falla antes en 3 de 4 pantallas) |
| `b8346b9` | Una zona cuenta como decorar para la guía | `tests/sim/zoneKits.test.ts` (falla antes) |
| `26db5e8` | Cuidar solo juegos recientes, fin de ventas, ganancia estimada, más efecto medido | `tests/sim/care.test.ts` (fallan las 4 antes) |
| `0414371` | Creación por pantallas sin desplazamiento, «−»/«+», nuevo o secuela, ordenador completo, ventana de cuidar, resumen | `tools/e2e/b4.cjs` (falla en 0.46) |
| `339c348` | La «×» de la creación se puede tocar en iPhone horizontal | `tools/e2e/play.cjs` (fallaba) |
| `47e21c6` | Minijuego, agenda anual, superproducción en el año 5 | `tests/sim/ladder.test.ts` (4 de 5 fallan antes) |
| `00573f6` | Encargos que crecen con el estudio | `tests/sim/contractsGrow.test.ts` (2 de 3 fallan antes) |
| `46232d3` | Escalera de tamaños en el plan, precio aparte, tecnologías presentadas | `tools/e2e/b5.cjs`, `tests/sim/techMoments.test.ts` |
| `1c55429` | La guía regala la primera pieza y vuelve una vez por hito | `tests/sim/guide.test.ts` (fallan las 4 antes) |
| `96518d3` | «Gratis» en la tienda, caja de hito con «Llévame», lista de tareas | `tools/e2e/b6.cjs` |
| `cf7fe7a` | Ventanas que pasan página en vez de desplazarse, 44 px con ratón, «‹ Volver», nada se pierde | `tools/e2e/audit.cjs` (24 ventanas se desplazaban y 88 botones medían menos de 44 px antes), `tools/e2e/b7.cjs` |
| `072874b` | Traje en la ropa y en algunos candidatos; sitio para personajes hechos a mano | `tests/sim/suit.test.ts`, `tests/sim/customCharacters.test.ts` (fallan antes), `tools/e2e/b8.cjs` |
| `5d51b32` | Resultados que caben en un móvil pequeño, Estudio horizontal en una página, candidatos primero, avisos que responden al momento, zonas sin desplazar | `tools/e2e/audit.cjs`, `uxgoals.cjs`, `transfer.cjs`, `b6.cjs`; `tests/render/toastQueue.test.ts` (falla antes) |

