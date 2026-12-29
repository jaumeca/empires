# EMPIRES — Revisión del gameplay de la v0.1 (2026-11-15)

> **Qué es esto:** una revisión basada en **simulaciones automáticas** (648 planes × 30 semillas, sin gráficos). Mide dominancia, sensibilidad, variabilidad y ritmo.
> **Qué no es:** una valoración de la diversión. Ninguna simulación sustituye a una persona jugando: eso es **F2.12** y sigue pendiente del propietario. Cada apartado separa lo *medido* de lo que *necesita valoración humana*.
>
> Reproducir: `EMPIRES_REPORT=1 npx vitest run tools/sim-runner/review.report.ts --silent=false`

## Resumen

| Pregunta | Resultado medido | Acción |
|---|---|---|
| ¿Hay una estrategia dominante? | **Sí, había tres** (ver §1). | Corregidas con D-030; protegidas con pruebas. |
| ¿Presupuesto y cronograma generan decisiones interesantes? | Cronograma: sí (óptimo interior). Presupuesto: a medias — con el dinero actual, 4 000 € casi siempre compensa. | Pendiente: escala económica (§2), a decidir tras F2.12. |
| ¿El jugador recibe información suficiente? | Explicación causal tras el lanzamiento: sí. Durante el desarrollo: parcial. | Propuestas para F3 (§3). |
| ¿Resultados demasiado predecibles? | Sí: misma decisión ⇒ nota ± 0,24. | F3: riesgos ocultos (§4). |
| ¿Períodos largos sin interacción? | Sí: ~54 s a 1x sin nada que decidir durante el pulido; solo 2 decisiones por proyecto. | F3: más Momentos Decisivos contextuales (§5). |
| ¿Proyectos demasiado parecidos? | Sí: los 6 temas dan la misma nota (6,3) con su enfoque ideal. | F3: funcionalidades y alcance (§6). |
| ¿Sensación de progresión? | Débil: el dinero se acumula sin destino y el fundador no mejora. | F3/F4 (§7). |

## 1. Estrategias dominantes — corregido (D-030)

**Antes** (v0.1 original, plan por defecto de 42 días):

| Palanca | Resultado (beneficio / nota) | Problema |
|---|---|---|
| Gran idea | aprobar 37 701 € / 7,41 · sencilla 30 532 € / 6,84 · mantener 24 298 € / 6,38 | Aprobar gana siempre (+55 %): no es una decisión. |
| Ritmo | tranquilo 20 053 € · **normal 24 298 €** · crunch 20 787 € (y a 28 días: 5 509 / **14 831** / 8 917) | Normal gana siempre: crunch y tranquilo son trampas. La energía nunca bajaba a ritmo normal. |
| Tamaño | pequeño 26 658 € · mediano 20 704 € | El mediano nunca compensa (2,4× el trabajo, mismo mercado). |

**Cambios y motivo:**

1. **Gran idea como apuesta.** Aprobar pide más trabajo (+35 % en lugar de +25 %), añade complejidad (bugs ×1,2) y puede no cuajar: 65 % de probabilidad de un gran salto (+1,1 de techo de calidad) y 35 % de uno pequeño (+0,2). La tirada usa la semilla de la partida. El texto ya decía "Calidad ↑↑ (probable)"; ahora es verdad.
2. **Energía relevante.** El ritmo normal cansa un poco más (0,85 en vez de 0,7 por hora), de modo que en proyectos largos el cansancio aparece y descansar importa. El crunch rinde algo más (×1,45) y agota algo menos (1,5), para que sirva como *sprint* final.
3. **Juegos medianos con más mercado.** Audiencia ×1,9 y precio aceptado +3 €: un juego mayor llega a más gente y se vende más caro, pero necesita su tiempo.

**Después:**

| Palanca | Resultado | Lectura |
|---|---|---|
| Gran idea (42 d) | aprobar 31 929 € en 53 d (602 €/día) · sencilla 29 706 € en 46 d (646 €/día) · mantener 23 775 € en 43 d (553 €/día) | Ninguna gana por más del 17 % en beneficio por día; aprobar es la de mayor varianza. |
| Gran idea (28 d, plazo corto) | aprobar 19 553 € · sencilla 20 348 € · mantener 14 628 € (pero 10 días antes) | Con poco margen, la versión sencilla iguala a la ambiciosa. |
| Crunch (28 d) | todo el proyecto 12 060 € · normal 14 628 € · **solo los últimos 7 días 15 505 €** · últimos 14 días 14 476 € | El crunch funciona como sprint corto; mantenerlo sale caro. |
| Descanso (mediano, 119 d) | sin descansar 51 486 € · **descansando al cansarse 57 181 €** (+11 %) | Cuidar la energía compensa en proyectos largos. |
| Tamaño | pequeño 42 d: 551 €/día · mediano 119 d: 430–480 €/día · mediano apresurado (84 d): 20 714 € y nota 4,7 | Ambos viables; el mediano exige más plazo y dinero, y castiga las prisas. |

Planes dentro del 5 % del mejor beneficio: de 2 (todos "normal") a 8, repartidos entre tranquilo, normal y crunch.

**Sigue pendiente:** en la tabla completa, los mejores planes siguen usando presupuesto alto y plazos largos (ver §2). **Necesita valoración humana:** si la apuesta de la gran idea se *siente* justa cuando sale mal.

## 2. Presupuesto, cronograma y escala económica

- **Cronograma (medido):** hay un óptimo interior claro (≈ 56 días para un juego pequeño); 28 días rinde un 40 % menos y 112 días, un 7 % menos. Es una decisión real.
- **Presupuesto (medido):** tiene rendimientos decrecientes (4 000 → 7 500 € ya no compensa), pero **4 000 € gana a 1 500 € y a 0 € en casi todos los planes**. La decisión es poco interesante porque el dinero sobra.
- **Escala económica (medido):** se empieza con 8 000 €; el primer juego deja ~15 000 € de beneficio y tras 8 juegos hay más de 300 000 € sin nada en qué gastarlos. No hay presión ni riesgo de quiebra.

**Propuesta (no aplicada):** reducir la audiencia base para que el primer juego deje ~3 000–6 000 € y un mal lanzamiento duela, y dar destino al dinero (F3: funcionalidades y pruebas externas; F4: contratación y oficinas). **No lo he cambiado** porque altera cómo se siente toda la partida y conviene decidirlo después de que el propietario juegue (F2.12).

## 3. Información para comprender las consecuencias

- **Medido / comprobado por pruebas:** cada lanzamiento explica su nota con 2–3 causas enlazadas a decisiones reales; las estimaciones del panel (calidad, bugs ocultos) son rangos derivados del valor real.
- **Carencias detectadas al revisar las pantallas:**
  - El encaje tema ↔ enfoque solo se descubre al publicar; no queda apuntado en ningún sitio para el siguiente proyecto.
  - El panel no avisa de que el plan va tarde ("a este ritmo no terminas") hasta que llega la fecha.
  - El interés del público aparece como un número sin referencia.
- **Propuesta F3:** cuaderno de aprendizajes del estudio (lo descubierto se recuerda), aviso de previsión de plazo dicho por el Empirian, e interés como icono de tendencia.
- **Necesita valoración humana:** si un jugador nuevo entiende por qué obtuvo su nota sin leer documentación.

## 4. Previsibilidad

- **Medido:** con el mismo plan, la nota varía ± 0,24 (5,8–6,8) y el beneficio ± 16 %. Con plazo corto sube a ± 0,39. La varianza viene casi solo del ruido de las críticas y de los bugs.
- **Lectura:** una vez conocido el plan bueno, el resultado es casi seguro. Falta incertidumbre *con causa* (no ruido).
- **Propuesta F3:** riesgos conocidos y ocultos por proyecto (técnicos, de alcance, de mercado) que pueden materializarse y que el jugador puede mitigar pagando tiempo o dinero.

## 5. Ritmo e interacción

- **Medido (plan por defecto, 42 días = 126 s a 1x):** inicio → gran idea: 30 s; gran idea → fin de producción: 42 s; fin de producción → fecha: **54 s sin ninguna decisión obligatoria**. Total: 2 Momentos Decisivos por proyecto, siempre los mismos.
- **Lectura:** a 4x un proyecto dura ~30 s y casi todo es mirar. El segundo proyecto repite exactamente las mismas dos preguntas.
- **Propuesta F3:** 6–8 Momentos Decisivos contextuales (se disparan por el estado real: cansancio, bugs acumulados, deuda técnica, retraso, dinero bajo, fin de producción), con un máximo por proyecto para no interrumpir en exceso.
- **Necesita valoración humana:** si observar al Empirian entretiene durante las esperas, y qué velocidad usa el jugador de forma natural.

## 6. Parecido entre proyectos

- **Medido:** con su enfoque ideal, los seis temas obtienen la misma nota (6,26–6,34); solo cambia el tamaño del mercado (17 000–25 000 €). Con enfoque equivocado la nota baja 0,1–0,6.
- **Lectura:** el tema es casi un cambio de nombre. No hay nada que construir de forma distinta.
- **Propuesta F3:** funcionalidades elegibles por proyecto (cada una con coste, riesgo y atractivo según el tema) y estrategias de calidad distintas.

## 7. Progresión

- **Medido (8 juegos seguidos):** la nota pasa de 7,06 a 7,51 solo por la reputación, que llega a ~100 hacia el sexto juego; las habilidades del fundador no cambian (5/5); el dinero crece sin tope.
- **Lectura:** falta crecimiento del personaje y metas en las que invertir.
- **Propuesta:** experiencia del fundador por proyecto y lecciones aprendidas (F3, pequeña parte adelantada de F4, a aprobar); gasto en mejoras y contratación (F4).
- **Necesita valoración humana:** si publicar el segundo y tercer juego sigue apeteciendo.

## 8. Después de F3.1 (momentos contextuales)

- **Medido:** el plan por defecto pasa de 2 a 3–4 decisiones por proyecto (gran idea, plan de pulido, fecha y, en proyectos largos o con crunch, agotamiento). El hueco de 54 s sin decisiones empieza ahora con una elección (plan de pulido).
- **La mejor respuesta depende del contexto (prueba automática):** con 28 días conviene "probar a fondo"; con 84, "mejorar el juego". Agotado, seguir empujando publica más bugs que descansar. Con retraso previsto, recortar alcance o retrasar la fecha superan a no hacer nada, con resultados distintos entre sí.
- **Efecto lateral medido:** el crunch con descanso al agotarse supera al ritmo normal con plazo corto (17 178 € frente a 14 645 € a 28 días) y es casi igual con plazo cómodo (84 días). El crunch ignorando el agotamiento sigue siendo peor que el ritmo normal.
- **Descartado:** un momento "bugs acumulados" se retiró porque casi nunca se disparaba y ninguna de sus opciones mejoraba el resultado frente a no hacer nada: se retomará con la deuda técnica (F3.4).

## 9. Economía y progresión con los sistemas de "A Living Studio" (LS.9, 2026-11-16)

Carreras completas de **un año (365 días)**, 20 semillas, con políticas sencillas parecidas a las de una persona (descansa a ritmo relajado con energía < 35, 5 días libres entre trabajos, compra entre proyectos solo si le quedan > 12 000 €). Herramienta: `tools/sim-runner/careers.ts` + `economy.report.ts` (`npm run sim`). Invariantes protegidos por `tests/sim/economy.test.ts`.

| Estrategia | Dinero al año (media) | Peor 10 % | Juegos | Nota media | Encargos (tarde) | Gasto oficina | Reputación |
|---|---|---|---|---|---|---|---|
| A Solo juegos pequeños | 238 801 € | 190 165 € | 7,0 | 6,41 | — | 0 € | 79 |
| B Crecer a mediano (98 días) | 230 727 € | 169 589 € | 4,0 | 6,37 | — | 0 € | 58 |
| C Solo encargos | 136 952 € | 130 779 € | — | — | 19,1 (10 %) | 0 € | 49 |
| D Juegos + encargo tras un fracaso o con poca caja | 249 940 € | 197 894 € | 6,6 | 6,47 | 3,4 (0) | 0 € | 85 |
| E Juegos + oficina sensata (ordenador dev, silla, cafetera, pizarra) | 259 939 € | 187 362 € | 7,0 | 6,62 | — | 2 610 € | 84 |
| F Juegos + oficina cara (estación de trabajo, sofá, recreativa…) | 264 913 € | 199 347 € | 7,0 | 6,70 | — | 7 090 € | 87 |
| I Crecer + oficina | 280 558 € | 211 944 € | 4,0 | 6,70 | — | 3 670 € | 62 |
| H Realista: crecer + oficina + encargos tras fracasos | 310 221 € | 264 145 € | 4,0 | 6,83 | 1,6 (0) | 3 670 € | 67 |
| G Anticiparse a tendencias + crecer | 206 886 € | 131 104 € | 4,0 | 6,36 | — | 0 € | 58 |

**Rentabilidad.** Los juegos siguen siendo la fuente principal. Los encargos rinden ≈ 57 % de "solo juegos", con la menor dispersión entre semillas: son la opción segura, no la óptima. Mezclarlos tras un fracaso mejora un 5 % y sube el peor caso.

**Inversión.** Una oficina sensata (2 610 €) devuelve ≈ +21 000 € al año (+9 %); la oficina cara (7 090 €) apenas añade 5 000 € más: rendimientos decrecientes, lo caro no domina. La oficina **importa más en proyectos largos**: sin silla ni cafetera, el ritmo normal agota al fundador (gasta 6,8 de energía al día y recupera 5), así que los juegos medianos sin oficina rinden igual que los pequeños (B ≈ A) y con oficina un 22 % más (I frente a B). Es un uso del dinero con representación visible (el Empirian toma café, se sienta en la silla nueva) y con razón jugable.

**Progresión.** Crecer a juegos medianos compensa **si se planifica**: con 70 días un mediano es una trampa (nota 5,0, 22 bugs); con 98 días rinde +26 % por día frente al pequeño. Las tendencias, anticipándose, rinden −10 % con más riesgo (peor 10 % = 131 000 €): alternativa arriesgada, coherente con D-039. Tras un año, programación ≈ 6,8 y el resto ≈ 5,6–5,8; los encargos desarrollan más el diseño (6,5).

**Riesgo.** Ninguna estrategia baja de 0 € en el primer año; el mínimo típico es ≈ 4 500 € durante el primer juego (la primera decisión de presupuesto sigue importando).

**Tiempo.** 7 juegos pequeños o 4 medianos al año (~52 o ~90 días por juego, incluidos descansos).

**Diversidad.** Siete estrategias distintas quedan dentro de un ±15 % de la mejor razonable (A, B, D, E, F, I, H); ninguna opción aislada domina. La mejor (H) combina varios sistemas, que es lo que se busca.

### Hallazgo principal: el dinero se acumula
Tras un año todas las estrategias terminan con **137 000–310 000 €** partiendo de 8 000 €, y el catálogo completo de la oficina absorbe como mucho ≈ 3 %. Los nuevos usos del dinero existen y funcionan, pero **no son suficientes** para dar tensión económica a largo plazo. Recortar ingresos ahora no lo arreglaría (solo retrasaría el momento del excedente) y el propietario pidió no recortar todavía (D-034). Los usos grandes que faltan son los de F4: **contratar (salarios), oficinas más grandes y formación**. Ver D-042 y Q-011.

### Cambios aplicados en LS.9
- La estimación al crear un proyecto ahora incluye la velocidad de la oficina (antes el ordenador comprado no se reflejaba en "Producción: X–Y días").
- Sin cambios de constantes: las mediciones no muestran estrategias dominantes nuevas ni opciones huecas; el excedente se resuelve con usos del dinero (F4), no con recortes.

## 10. Economía con el libro de cuentas (0.31.0, D-092)
Con las mismas semillas (1300–1305) y diez años, `tools/sim-runner/books.report.ts` (`BK_BEFORE=1` reproduce la economía de 0.30.0):

| Estrategia | Antes (10 a) | Después (10 a) | Margen año 5 antes → después |
|---|---|---|---|
| A fundador solo | 6,95 M | 5,66 M | 96 % → 78 % |
| K equipo de 3 | 9,70 M | 7,23 M | 91 % → 67 % |
| Z equipo de 4 | 9,29 M | 6,43 M | 89 % → 61 % |
| Y2 dos juegos a la vez | 10,16 M | 7,16 M | 88 % → 61 % |
| Q imperio | 9,98 M | 6,66 M | 82 % → 55 % |

Por qué se acumulan millones: ingresos de 0,7–1,6 M al año frente a costes de 30–290 k. Ahora los sueldos crecen con las personas y la fama, y el beneficio tributa. Sigue habiendo millones (R-018).

**Hallazgo (R-017):** las funcionalidades rinden demasiado con equipos que van sobrados (FN +84 % frente a Z a 6 años, semillas 1500–1505). Pendiente de rediseño.


## 11. Comunidad y editoriales (0.33.0, D-096, D-097)
> **D-226:** el plan del juego ya no ofrece editoriales. Las estrategias DP/DL/DO/DE del simulador siguen midiendo los tratos (las partidas antiguas los conservan), pero un jugador nuevo ya no puede elegirlos.
`tools/sim-runner/community.report.ts`, semillas 1500–1507, dinero medio frente a Z (equipo de 4, un juego cada vez):

| Estrategia | 3 años | 6 años | 10 años | Nota |
|---|---|---|---|---|
| CM (encuentro con fans cada año) | +0,4 % | 0,0 % | +0,9 % | +11 % miembros a 10 años |
| CL (hace el tema que pide la comunidad) | −4,7 % | −6,8 % | −2,8 % | 6,1 peticiones cumplidas en 10 años |
| DP (siempre Pebble) | −5,1 % | −7,1 % | −6,9 % | |
| DL (siempre Lumen) | −20,3 % | −18,5 % | −16,7 % | |
| DO (Orbit en juegos medianos) | −30,8 % | −28,7 % | −27,9 % | caja mínima +3 783 € |
| DE (Lumen solo con <40 000 €) | −4,5 % | −2,8 % | −1,0 % | caja mínima +1 434 € (Z: −9 050 €) |

Y2 frente a Z (6 años, 6 semillas): sin comunidad +12,7 %; comunidad sin apetito +31,6 % (dominante); con apetito +11,3 %. El equilibrio a 20 años sigue pendiente (R-018).

## 12. Funcionalidades (R-017) y plataformas (0.34.0, D-098, D-099)
**R-017** (`tools/sim-runner/r017.report.ts`, semillas 1500–1505, 6 años): FN frente a Z +104 % → **+37 %** con peor nota (8,19 frente a 8,28); tres funcionalidades que no encajan −5 %; dos que encajan +77 %, igual que Z con juegos medianos de 56 días en vez de 98 (+77 %): **el plazo sobrado de Z es la causa de fondo** (equipos con holgura absorben trabajo gratis; queda para R-018).

**Plataformas** (`tools/sim-runner/platforms.report.ts`, semillas 1600–1605, dinero medio frente a Z; PB frente a PZ, mismos puzles solo en PC):

| Estrategia | 3 años | 6 años | 10 años | Nota media (10 a.) |
|---|---|---|---|---|
| PM multiplataforma donde gusta el juego | +7,3 % | +15,2 % | +15,7 % | 8,34 (Z 8,44) |
| PA todas las plataformas siempre (3) | −5,7 % | +4,3 % | +4,8 % | 8,19 |
| PX exclusivas a ciegas (también juegos pequeños) | −20,4 % | −12,7 % | −4,7 % | 8,46 |
| PS exclusiva solo si la consola adora el juego | −0,5 % | −2,0 % | +12,2 % | 8,44 |
| PP adaptar cada juego cuando parece rentable | −3,2 % | +1,4 % | −1,4 % | 8,41 (108 adaptaciones) |
| PB puzles en consola (mal encaje), frente a PZ | +2,6 % | −1,3 % | −1,4 % | 8,65 |

Primera calibración (con solapamiento 0,5, sin coste de lanzamiento, licencia 10 %): PM +48 %, PA +54 %, PB +27 %, PP +59 % → dominante; corregido con solapamiento 1, licencia 25–30 %, coste de lanzamiento proporcional a lo que ingresa el estudio, mercados más pequeños, peor encaje para los géneros que no gustan y adaptaciones sin la expectación del lanzamiento. Las exclusivas se volvieron una alternativa (pago del fabricante, ×1,5) en lugar de un error siempre. Prueba de no-dominancia en `tests/sim/platforms.test.ts`.

## 13. Destinos del dinero (R-018, 0.36.0, D-102…D-107)
`tools/sim-runner/invest.report.ts` (`INV_ONLY=…`, `INV_YEARS=20`, semillas 1300–1305). Antes y después en `docs/balance/`.
- **Estrategias existentes:** de −1 % a +8 % (las eras solo suman). Ninguna se destruye.
- **Árbol, a igualdad de juegos:**
  - gráficos +16 % (TG frente a TN);
  - herramientas +7 %;
  - diseño y sonido +13 % (TD frente a TDN);
  - IA y ciudades +17 % (TA frente a TAN).

  Rentable sin ser dominante; la primera calibración daba +40–60 % (escaparate +0,75, especialidad +0,25).
- **Superproducciones frente a SN (8,9 M):**
  - SP +25 % (pulir; 40 % hitos, 42 % decepciones);
  - SH −7 % (mantener rumbo);
  - SB −31 % (todo a una, más premios).

  Valores descartados: dominante con alcance ×2,2 y sin listón relativo (9,8 de media, siempre hitos); un pozo de dinero con alcance ×1,6–1,9.
- **Crecer:** 10 personas con grandes producciones (SN, 8,9 M) ganan menos que 6 con juegos medianos (TN, 13,4 M). La plantilla grande da prestigio y premios, no más dinero, salvo con superproducciones bien llevadas. Vigilar en las pruebas del propietario.

## 14. Auditoría de carrera por la interfaz real (0.37.0)
`tools/e2e/career.cjs` simula a un jugador que juega dos años (720 días, semilla 401) **por la interfaz**:
- responde cada ventana haciendo clic, rotando entre opciones;
- empieza cada juego desde el diálogo y contrata desde la ficha del equipo;
- pasa el tiempo de día en día, sin saltarse ventanas.

Mide interrupciones por mes, ventanas repetidas, rachas sin novedades, objetivos del HUD, desbloqueos y errores de página.

- **Resultado:**
  - 15 juegos y 13 desbloqueos;
  - 0 errores de página;
  - ningún día sin actividad;
  - máximo 31 días seguidos sin novedades.
- **Problemas encontrados y corregidos:**
  1. **Ventanas repetidas:**
     - las interrupciones subían de unas 4 al mes el primer año a 8–11 el segundo, casi siempre las mismas decisiones en cada juego (gran idea 12, revisión de deuda 11, idea del equipo 10, formación 10, atajo técnico 9);
     - la causa: los momentos se probaban siempre en el mismo orden fijo;
     - ahora lo que salió en los dos últimos juegos va al final de la cola, y con 5 juegos publicados un juego pequeño trae como mucho 1 momento y 1 acontecimiento;
     - medido en el año 2 con 8 semillas: juegos pequeños de 3,6 a 2,5 decisiones al mes; las estrategias con juegos medianos (Z, TN) no cambian.
  2. **Plan imposible por defecto:** al elegir «Mediano», el plazo seguía siendo el del juego pequeño (42 días) y el propio diálogo avisaba «no da tiempo a terminar». Ahora el plazo se ajusta al tamaño elegido.
  3. **El rótulo «¡A la venta!»** podía quedar encima del diálogo de nuevo juego y tapar el plazo. Ahora desaparece en cuanto se abre una ventana.
  4. **Explicaciones engañosas:** todo cambio del techo de calidad se explicaba como «la gran idea» (D-108). Las ideas guardadas y las del equipo tienen ahora su propia explicación.
  5. **«!» rojo de alarma** en la historia de cada juego para hechos neutros o buenos (las decisiones). Ahora llevan una bombilla.
  6. **Confeti flotando en el vacío:** salía por los lados abiertos de la habitación. Ahora rebota dentro.
  7. **Notas con punto decimal** («7.5») en textos de superproducciones, sello y créditos. Ahora llevan coma.
  8. **Noticia sin juego:** el acontecimiento «un rival prepara un juego parecido» publicaba un lanzamiento que no entraba en el catálogo del rival. Lo cubre una prueba de veracidad del Daily.
- **Sin cambiar, para que lo decida el propietario:**
  - la decisión de plazo aparece en cada juego (es central);
  - el objetivo «Mejora tu ordenador» vuelve periódicamente si el jugador nunca lo cumple.

## 15. Equilibrio de 0.42.0 (progresión más lenta y recursos humanos)
Medido con el simulador de carreras (`tools/sim-runner/careers.ts`).
- **Grandes producciones (P frente a K, 8 carreras):** con los hitos nuevos, P ganaba en 7 de 8. Causa: el listón de «fenómeno» era fijo y un estudio maduro lo superaba casi siempre. Ahora debe superar la media reciente del estudio en 0,1 (`big.recordMargin`); barrido: 0 → 3 pérdidas, 0,1 → 4 pérdidas y media +2,7 %, 0,2 → 6, 0,3 → 7. Elegido 0,1.
- **Secuelas (S frente a A, semillas 900–909):** quedaron huecas (máximo +1,7 %). Reutilizar el 25 % del trabajo del original: pierden en 7 de 10, media −1,5 %, máximo +5,1 %.
- **Investigación:** a los 6 juegos, la pausa para investigar se pagaba sola (RS ganaba en 5 de 6). Se queda a los 5. Las herramientas innecesarias salían neutras o rentables (+3,7 %); con D-151 (licencias por persona para herramientas sin uso), en 3 grupos de 6 carreras de 6 años: necesarias +0,7 % / +6,7 % / +6,9 %, innecesarias −1,5 % / −8,3 % / −5,3 %.
- **Sueldos (K, KH = 1,4× lo justo, KL = 0,75×; 10 carreras de 3 años):** al principio, pagar poco ganaba en 7 de 8 porque nadie se iba con el ánimo por encima de 50. Ahora quien cobra menos del 85 % de lo justo busca trabajo, y cada marcha resta 1 de reputación: KL pierde en 8 de 10 (media −5,4 %, rota unas 50 personas), KH pierde en 7 de 10 (media −1,3 %). Prueba en `hr.test.ts`.
- **Fallo de bloqueo encontrado por el simulador:** una decisión planteada por alguien que se había ido no se podía responder y la carrera se quedaba parada. Corregido (responde el fundador) y con prueba.

## Datos completos

- Antes de D-030: sección "2026-11-15" de `DEVELOPMENT_LOG.md` y tabla de arriba.
- Después: salida de `review.report.ts` en la misma entrada del registro.
