# EMPIRES — Economía, progresión y desbloqueos (revisión EC)

> Estado: **[PROPUESTA]** hasta que el propietario la juegue y confirme (D-193 a D-199).
> Responde a Q-015 (economía a largo plazo, R-018). Commits locales en `claude/friendly-ptolemy-klybh8`, sin publicar.
> Herramientas de medida:
> - `tools/sim-runner/econdiag.report.ts`: de dónde entra y adónde va el dinero, año a año.
> - `tools/sim-runner/ecscen.report.ts`: escenarios A–G.

## 1. Diagnóstico (medido antes de cambiar nada)

Con la economía de 0.45 más la actualización de hardware, 3 semillas, 10 años
(`econdiag.report.ts`, estrategias de referencia J, TN y Q de `careers.ts`):

| Estrategia | Dinero a 10 años | Ingresos al año (años 3–10) | Plantilla |
|---|---|---|---|
| J: fundador + 1 contratado | 7,6 M | ~1,3 M | 2 |
| TN: equipo de 6 | 5,4 M | ~1,3 M | 6 |
| Q: «imperio» con instalaciones y grandes producciones | 4,6 M | ~1,3 M | 5 |

Por juego (semilla 1200, estrategia J): desde el año 2, todos los juegos medianos sacan 8,5–9, la
reputación llega a 100 hacia el año 3 y cada juego ingresa ~350 000 € con unos gastos de ~120 000 €
al año para dos personas.

**Causas, por orden de peso:**

1. **Las ventas apenas dependen de la recepción.** Un 7 vendía el 58 % que un 9, y cualquier juego mediano vendía mucho. Un estudio con malas decisiones (juegos precipitados de una temática fría, demasiada plantilla, campañas caras) acababa con 4,8 M, lo mismo que uno bien gestionado.
2. **La escala de las ventas frente a los costes.** El primer juego pequeño de un fundador solo ya pagaba más de un año de costes. Ninguna contratación ni mejora era una decisión.
3. **Calidad y reputación se saturan en 2–3 años.** A partir de ahí nada mejora y el dinero solo se acumula.
4. **El tamaño no rinde.** Con más gente la nota sube, pero ya está saturada; la producción no aumenta. El estudio de 2 personas ganaba más que el de 6.
5. **Los gastos no crecen con las ambiciones**, salvo la oficina. El marketing (3 000 € al año) y la investigación (0) apenas pesaban.

## 2. Modelo integrado

El objetivo no es subir precios, sino que el dinero dependa de las decisiones.

### 2.1 Ingresos ligados a la recepción y al tamaño de la ambición (D-196)

- **Público base 2000 → 1100 jugadores** a la semana de lanzamiento, antes de tamaño, temática, nota, visibilidad y precio.
- **Ventas más sensibles a la nota:** exponente 2,2 → 2,5; un 7 vende ahora el 53 % que un 9.
- **Encargos de clientes en la misma proporción** (40 → 20 por punto de trabajo), para que sigan siendo la alternativa segura que rinde menos.
- Las demás fuentes (cola larga, comunidad, territorios, adaptaciones, editoras) se calculan a partir de las ventas y siguen la nueva escala sin tocarlas.

### 2.2 El mercado madura (D-194)

- El público de cada tamaño cambia con las eras: pequeño 1 → 0,8 → 0,62, mediano 1,9 → 1,9 → 1,8, grande 3,0 → 3,3 → 3,6.
- Seguir con juegos pequeños deja de ser la mejor estrategia para siempre. Crecer (equipo, oficina, grandes producciones) es la forma de mantener los ingresos.

### 2.3 Expectativa técnica por generación (D-193)

- Desde G2, cada generación el público espera más tecnología: −0,35 puntos de nota por generación.
- El motor del juego cubre esa expectativa: el básico, nada; Vértice, un 60 %; un motor propio al día con investigación gráfica, toda o algo más.
- Así se conectan el dinero (licencias o investigación), los motores (D-189) y la nota, y la investigación sigue importando en el año 15.
- La reseña lo explica («Tecnología anticuada…»).

### 2.4 Recuperación sin dinero gratis

Los mecanismos ya existían y se mantienen:

- sin bancarrota automática (D-137);
- préstamos (M5);
- encargos de clientes;
- despidos y ajustes de sueldo.

Lo nuevo es que ahora hacen falta, y las simulaciones comprueban que un estudio que rectifica se recupera (escenario C′).

### 2.5 Pagar por encima del mercado

Medido con 10 semillas (`hr.test.ts`): pagar 1,4 veces el sueldo de mercado no compensa nunca
(mejor caso +1,8 %). Pagar 1,2 veces a veces sí (+3,8 %), porque la moral y la fama del estudio
sostienen la productividad. Probé a subir el efecto en la moral (`payMorale` 50, tope 16) y en
la fama (`salaryFame` 0,4), y ninguno cambió el resultado, así que los devolví a sus valores.
La prueba de RR. HH. usa ahora la estrategia KM (1,2×) en lugar de KH (1,4×).

**Conclusión:** pagar algo más es una opción razonable; pagar mucho más es un lujo. Queda
pendiente de juego real.

### 2.6 Fijos frente a puntuales, y previsión (D-193)

La ventana de finanzas separa:

- **Gastos fijos** (`RECURRING_OUT`): vida, sueldos, gastos de funcionamiento, oficina, cuotas e intereses.
- **Gastos puntuales**: presupuestos, marketing, investigación, hardware, ediciones, plataformas, eventos.

Debajo, una previsión del mes:

- ingresos al ritmo de las últimas semanas, menos los fijos;
- si el resultado es negativo, cuántos meses dura el dinero.

Se calcula con `financeOutlook()` en `finance.ts`, una función pura comprobada en `ecProgress.test.ts`.

## 3. Mascotas (D-195)

Caras de adoptar y baratas de mantener:

| | Antes | Ahora |
|---|---|---|
| Nico (perro pequeño) | 250 € + 3 €/día | 3 500 € + 1 €/día |
| Lucky (perro grande) | 250 € + 3 €/día | 4 500 € + 2 €/día |
| Bigotes (gato) | 200 € + 2 €/día | 2 800 € + 1 €/día |
| Garfield (gato grande) | 200 € + 2 €/día | 3 200 € + 2 €/día |
| Juguetes | 15–20 € | 50–75 € |
| Camas | 70–110 € | 280–420 € |
| Cuencos | 20–25 € | 70–90 € |
| Premio | 2 € | 2 € |

Reglas, comprobadas por las pruebas:

- la mascota más barata cuesta al menos 2 000 €;
- un año de las cuatro cuesta menos que adoptar una;
- la familia completa con todas sus cosas cuesta menos de 20 000 €.

Las mascotas ya adoptadas en partidas antiguas no cambian.

## 4. Investigación, conocimiento, desbloqueos y especialización (D-197, D-198)

Cuatro cosas distintas que se complementan:

| | Qué es | Cómo se consigue | Qué da |
|---|---|---|---|
| **Investigación** | Trabajo deliberado para descubrir algo | Dinero y días de trabajo (árbol de tecnologías) | Herramientas y posibilidades concretas |
| **Conocimiento** | Experiencia acumulada haciendo | Publicar juegos, lanzar en consolas, campañas, investigar, consolas propias | Lo mismo, mejor o más barato (efectos pequeños y acotados) |
| **Desbloqueos** | Posibilidades que se abren al cumplir requisitos visibles | Juegos y reputación, investigación **o** conocimiento | Temas, tecnologías, etapas |
| **Especialización** | Por lo que se conoce al estudio | Una familia de nivel 3 que sea ≥40 % de los últimos 10 juegos | +6 % de alcance en esa familia; titular y recuerdo |

### 4.1 Conocimiento

- **Dónde está:** `src/sim/systems/knowhow.ts`.
- **Cómo se calcula:** es una función pura del historial. No guarda nada salvo la especialidad ya anunciada, y una partida antigua tiene desde el primer día el conocimiento que se ganó.
- **Si alguien se va:** se queda en la empresa. No es como la experiencia de cada persona por temática.
- **Niveles:** 5, con 1, 3, 6, 10 y 16 puntos.

| Área | Puntos por | Efecto por nivel (máx. nivel 5) |
|---|---|---|
| Familia de juegos (13) | 0,5 + nota/20 por juego propio publicado (los encargos no cuentan) | +0,04 de nota en sus juegos (máx. +0,2) |
| Gráficos | Juego con gráficos cuidados +1; con motor propio +0,5; tecnología gráfica +1 | −4 % de trabajo en investigación gráfica y versiones del motor |
| Hardware | Tecnología de hardware +1; consola lanzada +3 | −4 % de trabajo en investigación de hardware y desarrollo de consolas |
| Plataformas | +0,5 por consola en la que sale cada juego | −3 % de trabajo en adaptaciones |
| Producción | Mediano +0,5; grande +1,5; superproducción +3 | −4 % de trabajo en juegos grandes |
| Marketing | Campaña +1 (grande +1,5) | +6 % de expectación por euro |

Con todo al máximo, nada es más de un 20 % más barato. Lo comprueba `knowhow.test.ts`.

La primera calibración (nota +0,06 por nivel) subía el dinero de un estudio de una sola familia un
17 % en 4 años y aumentaba el ruido de las pruebas de no-dominancia; se rebajó a 0,04.

### 4.2 Desbloqueos con requisitos visibles

**Tecnologías que piden experiencia** (`needsKnow`, bloqueo `tech_needs_know`). La ventana de
investigación dice qué falta, por ejemplo «Necesita experiencia: Gráficos nivel 2 (tenéis nivel 1)».

| Tecnología | Experiencia |
|---|---|
| Motor 3D | Gráficos 1 |
| Motor de iluminación | Gráficos 2 |
| Línea de superproducción | Producción 2 |
| Sensores de movimiento | Hardware 2 |
| Arquitectura a medida | Hardware 3 |

**Temas que se abren también por experiencia en su familia** (lo que llegue antes). El asistente
de nuevo juego muestra los dos próximos temas y qué los abre.

| Tema | Juegos (y reputación) | o experiencia |
|---|---|---|
| Ciudad de neón | 4 | Futurista 2 |
| Hotel encantado | 6 | Misterio 2 |
| Escuela de magia | 7 | Fantasía 2 |
| Viajes en el tiempo | 8 (rep. 45) | Futurista 3 |
| Hospital divertido | 8 | Gestión 2 |
| Estación espacial | 9 (rep. 50) | Ciencia ficción 3 |
| Lógica de los sueños | 10 (rep. 55) | Experimental 2 |

Así un especialista con poca reputación puede abrir los temas avanzados de su familia.

### 4.3 Seis etapas (D-198)

Cada etapa sale de hechos que el jugador ve. La migración 16 → 17 conserva la etapa ya anunciada
(1→1, 2→2, 3→4, 4→6), su recuerdo y su titular.

| Etapa | Identidad | Paso para llegar |
|---|---|---|
| 1. Pequeño estudio independiente | Fundador y pocas personas; juegos pequeños | — |
| 2. Estudio en crecimiento | Investigación, primer motor o ramas de hardware | Abrir la investigación |
| 3. Empresa profesional | Equipo estable y catálogo | Equipo de 4, ocho juegos propios y oficina de estudio |
| 4. Compañía tecnológica | Tecnología propia | Hardware avanzado, licencias, consola en desarrollo, o motor propio con equipo de 6 |
| 5. Gran empresa de videojuegos | Grandes producciones | Equipo de 9 en una sede, con un juego grande o una consola |
| 6. Imperio tecnológico | Plataforma propia | Consola a la venta, con juegos recientes o motor licenciado, y equipo de 9 |

### 4.4 Rivales que progresan (D-199)

Cada rival sigue un camino tecnológico según su estilo (`rivalTechEdge` en `industry.ts`). Es una
función pura de la generación: nada se guarda y es igual en partidas antiguas.

| Rival | Estilo | Camino | Efecto por generación (desde G2, hasta 4 generaciones) |
|---|---|---|---|
| Nimbus Games | Innovador | Motor propio | +0,06 de nota |
| PixelForge | Superventas | Motor con licencia | +0,04 |
| ByteBakery | Seguro | Una generación por detrás | −0,04 |
| LoopLab | Indie | Herramientas sencillas | −0,06 |

- **En conjunto:** está centrado en cero, así que la industria es igual de fuerte; lo que cambia es quién lidera cuando avanza la tecnología.
- **Noticias:** cada generación hay una nueva («Nimbus Games estrena motor…»; desde G3, «ByteBakery esperará…»).
- **Ficha del rival:** muestra su camino.
- **Ya existía:** los fabricantes de consolas compiten con hardware propio (D-188).

## 5. Resultados de las simulaciones (final, con todo integrado)

Se reproduce con `EMPIRES_REPORT=1 npx vitest run tools/sim-runner/ecscen.report.ts --silent=false`
(semillas 1300+; 4 semillas a 1–10 años, 3 semillas a 20 años). Cifras en euros, medias.

- **Dinero:** al final de cada periodo.
- **Ingresos y gastos:** del último año, sin préstamos.
- **Etapa:** 1–6.
- **Conocimiento ≥3:** áreas con nivel 3 o más.

### 5.1 Escenarios A–F a 1, 3, 5 y 10 años

| Escenario | Año 1 | Año 3 | Año 5 | Año 10 | Último año (ingresos / gastos) | Equipo | Etapa | Conocimiento ≥3 |
|---|---|---|---|---|---|---|---|---|
| **A** Principiante (prudente, juegos pequeños) | 74 k | 776 k | 1,79 M | 3,43 M | 762 k / 290 k | 2 | 2 | 3 |
| **B** Buena gestión (crece, investiga, juegos grandes) | 52 k | 441 k | 1,93 M | 8,57 M | 3,84 M / 1,71 M | 9 | 5 | 6 |
| **C** Mala gestión (contrata pronto, juegos precipitados, campañas caras) | 19 k | 272 k | 477 k | 0,81 M | 970 k / 783 k | 5 | 3 | 4 |
| **C′** C que rectifica al tercer año | 24 k | 778 k | 2,01 M | 5,76 M | 1,63 M / 697 k | 5 | 3 | 4,8 |
| **D** Especialista en tecnología (motor propio, licencias) | 58 k | 405 k | 2,23 M | 8,92 M | 2,63 M / 851 k | 6 | 4 | 4 |
| **E** Fabricante de consolas | 73 k | 92 k | 577 k | 3,74 M | 2,00 M / 1,30 M | 6 | 4 | 6 |
| **F** A con mascotas (4 a los 5 años) | 69 k | 752 k | 1,74 M | 3,35 M | 687 k / 303 k | 2 | 2 | 3 |

Lectura:

- **La gestión importa en todo momento.** A los 10 años, la buena gestión (B) multiplica por 10,6 a la mala (C).
  - Antes de la revisión las dos acababan con lo mismo (4,8 M frente a 4,6–7,6 M, §1).
  - C nunca quiebra: su peor momento es −5 k. Pero apenas crece, porque gana 970 k y gasta 783 k al año.
- **Recuperación sin dinero gratis:** C′ repite los errores de C durante dos años, recorta y cambia de rumbo, y a los 10 años tiene 5,76 M. Más que A, menos que B.
- **El tamaño rinde si se gestiona.**
  - B, con 9 personas, gana más del doble que A, con 2.
  - C, con 5 mal usadas, gana menos que A.
- **Especializarse en tecnología** (D) rinde como crecer (B), por otro camino: menos equipo, más investigación, motor licenciado.
- **Consolas** (E): el año 3 es el valle (92 k), por el desarrollo de la primera; a los 10 años alcanza a A.
- **Mascotas** (F): 4 mascotas cuestan unos 80 k en 10 años, un 2–3 % del dinero de A. Se notan al adoptarlas y apenas después.
- **Etapas diferenciadas:**
  - A se queda en «estudio en crecimiento» (2);
  - C, en «empresa profesional» (3);
  - D y E, en «compañía tecnológica» (4);
  - B llega a «gran empresa» (5).
  - Ninguno llega a «imperio» (6) en 10 años: hace falta consola propia y equipo de 9.
- **Conocimiento:** todos tienen especialidad hacia el año 3 (deportes o aventura). B y E dominan 6 áreas.

### 5.2 Escenario G: 20 años

| Escenario | Año 20 | Último año (ingresos / gastos) | Juegos | Nota media | Etapa |
|---|---|---|---|---|---|
| A Principiante | 6,61 M | 658 k / 296 k | 80 | 8,53 | 2 |
| B Buena gestión | 23,26 M | 3,77 M / 1,84 M | 110 | 8,54 | 5 |
| E Fabricante de consolas | 22,45 M | 38,0 M / 33,1 M | 160 | 7,97 | 4 |

- El fabricante de consolas mueve diez veces más dinero que B, con un margen estrecho (13 %), y a los 20 años alcanza a B. Alto riesgo y alta recompensa, como pedía D-191.
- **Lo que no cambia:** pasado el año 10, el dinero sigue creciendo de forma lineal y la nota media se queda en 8,5. Faltan objetivos caros a largo plazo; queda como riesgo (§6).

### 5.3 Pruebas de no-dominancia afectadas

Dos pruebas antiguas pasaban por la elección de semillas, no por el diseño:

| Prueba | Límite | Antes de esta revisión | Con la revisión |
|---|---|---|---|
| «Adaptar todo» frente a solo PC | 1,08× | 1,145 en 10 semillas | 1,035 |
| La investigación adecuada paga, pero menos del 25 % | 25 % | 27,7 % en 10 semillas | 13,3 % |

- **Adaptar todo:** en el estado anterior, con las 2 semillas de la prueba daba 1,01. Con la revisión: 1,081 con el conocimiento y 1,035 con `portLaunch` 0,6.
- **Investigación adecuada:** en el estado anterior, con las 6 semillas de la prueba daba 23,9 %.
- **Cambio en las pruebas:** las dos usan ahora 10 semillas, con los mismos límites; está documentado en cada prueba.

### 5.4 Rendimiento

ECB a 10 años, una carrera: 8,7 s antes de esta revisión y 9,6 s después (+10 %).

- **Medida aproximada:** las carreras no son idénticas (con el conocimiento cambian los juegos) y se midió con e2e en paralelo.
- **Mitigación:** el conocimiento se calcula unas 2 veces al día de juego y se recuerda mientras no cambia el historial. La especialidad se calcula una vez por semana.

### 5.5 Mitigación de R-021 y R-022 (D-200, D-201)
Medido con los mismos escenarios: 4 semillas hasta 10 años y 3 hasta 20.

| Escenario | 10 años antes | 10 años ahora | 20 años antes | 20 años ahora |
|---|---|---|---|---|
| A Principiante | 3,43 M | 3,05 M | 6,61 M | 5,20 M (ingresos/año: de 701 k a 497 k) |
| B Buena gestión | 8,57 M | 7,60 M | 23,3 M | 20,5 M |
| C Mala gestión | 0,81 M | 0,36 M (una semilla acaba en −94 k, sin deuda) | — | — |
| C′ Rectifica | 5,76 M | 4,99 M | — | — |
| D Especialista | 8,92 M | 8,09 M | — | — |
| E Consolas | 3,74 M | 3,08 M | 22,5 M | 15,3 M |
| F Mascotas | 3,35 M | 2,94 M | — | — |

- La diferencia entre buena y mala gestión pasa de 10,6× a 21×.
- Repetir la misma fórmula ya no da ingresos estables: bajan.
- Temas abiertos en el año 3: de 15 a 19 (antes 22). Todos en el año 5.
- **Sin resolver:** el dinero de B sigue creciendo de forma lineal. Falta un gasto grande opcional a largo plazo (R-021). → Mitigado por D-218 (comprar estudios rivales, §5.8).

### 5.6 Sueldos y marchas (D-205, notas del iPhone, bloque 2)
`tools/sim-runner/hr.report.ts`, 6 semillas, 5 años. «Escucha»: responde a las peticiones (antes) o usa el arreglo del aviso (ahora). Cifras por año.

| Escenario | Peticiones de subida (antes → ahora) | Subidas solas / aniversario (ahora) | Avisos (antes → ahora) | Marchas (antes → ahora) | Sueldos año 5 (antes → ahora) | Dinero a 5 años (antes → ahora) |
|---|---|---|---|---|---|---|
| A cuidadoso, escucha | 0,97 → 0 | 0,50 / 0,40 | 0,57 → 0,03 | 0,33 → **0** | 84 k → 64 k | 1,53 M → 1,56 M |
| A cuidadoso, nunca contesta | 2,70 → 0 | 1,23 / 0,50 | 2,40 → 0,37 | 2,40 → **0,23** | 31 k → 58 k | 1,65 M → 1,57 M |
| B buena gestión, escucha | 5,10 → 0 | 3,17 / 1,37 | 3,17 → 0,27 | 1,70 → **0** | 528 k → 402 k | 1,60 M → 1,93 M |
| B buena gestión, nunca contesta | 8,77 → 0 | 5,87 / 1,80 | 8,53 → 2,73 | 7,90 → **1,03** | 211 k → 356 k | 1,77 M → 2,24 M |
| C mala gestión, escucha | 3,00 → 0 | 1,90 / 1,47 | 1,00 → 0,03 | 0,57 → **0** | 388 k → 252 k | 0,35 M → 0,59 M |
| Paga 0,75× lo justo (a propósito) | — | — | 20,1 → 17,1 | 19,4 → 16,8 | 45 k → 51 k | 1,50 M → 1,58 M |
| Paga 1,4× lo justo | — | — | 0 → 0 | 0 → 0 | 210 k → 184 k | 1,44 M → 1,53 M |

- **Marchas:** con un jefe que atiende los avisos ya no se va nadie. Con uno que no hace nada, de 0,2 a 1 persona al año (antes, de 2,4 a 7,9).
- **Sueldos:** suben solos ~1–6 veces al año en todo el estudio, en un único aviso por paga. Los veteranos ya no saltan al valor de mercado completo en su aniversario, así que la nómina de un estudio que escucha baja (B: 528 k → 402 k en el año 5).
- **Pagar mal o muy bien** sigue sin ser la mejor opción: la prueba de no-dominancia (10 carreras de 3 años) da que pagar 0,75× pierde en 7 de 10 (media −1,9 %) y 1,2× pierde en 8 de 10 (media −2,4 %); los dos ganan alguna vez.
- **A 10 años** (4 semillas, escenarios A–F; antes → ahora): A 3,05 → 3,08 M; B 7,60 → 8,12 M; C 0,36 → 0,29 M; C′ 4,99 → 5,34 M; D 8,09 → 9,09 M; E 3,08 → 3,52 M; F 2,94 → 2,99 M. Los estudios pequeños quedan igual; los grandes, de un 7 a un 14 % más ricos, porque ya no pierden gente. El coste de la vida (3 %) compensa una parte. **Pendiente del titular:** si quiere que siga igual de exigente, la palanca es `economy.inflation` (cada punto, ~2–3 % menos de dinero en B a 10 años).
- **Riesgo que ya existía:** en B, no atender los avisos acaba de media un 10–16 % más rico (gana en 4 de 8 semillas, con mucha variación); en 0.46 era un 11 %. Despedir o perder a alguien y contratar a otro sigue saliendo barato en estudios grandes.

### 5.7 Cuidar los juegos (D-207, notas del iPhone, bloque 4)
`tools/sim-runner/care.report.ts`, 12 semillas. A: solo juegos. M: juegos y cuidarlos (parche con 6 o más errores, DLC con nota de 7 o más tras el lanzamiento). X: clásicos y ediciones especiales. Dinero medio; «gana» = semillas en que supera a A.

| Estrategia | 1 año, antes → ahora | 2 años, antes → ahora | Fama a 2 años, antes → ahora | Gana a A a 2 años, antes → ahora |
|---|---|---|---|---|
| A solo juegos | 131 k → 131 k | 568 k → 568 k | 5,3 → 5,3 | — |
| M juegos y cuidarlos | 132 k → 138 k | 507 k → **546 k** (−10,8 % → **−3,9 %**) | 7,3 → **8,0** | 1/12 → **3/12** |
| X clásicos y ediciones | 148 k → 147 k | 522 k → 530 k | 7,7 → 8,2 | 3/12 → 1/12 |

- Cuidar los juegos deja de ser claramente peor y da un 51 % más de fama, pero no es la opción siempre mejor.
- La reputación llega a 100 en todas las estrategias el segundo año: no distingue.

### 5.8 Progresión de los años 1 a 5 (D-208, notas del iPhone, bloque 5)
**Novedades por año** (`tools/sim-runner/years.report.ts`, 6 semillas; media de novedades: desbloqueos, oficinas, etapa, primer proyecto de cada tamaño, temas y ordenadores nuevos):

| Estrategia | Año 1 | Año 2 | Año 3 | Año 4 | Año 5 |
|---|---|---|---|---|---|
| H realista, antes → ahora | 14,7 → 11,7 | 5,3 → 6,3 | 2,0 → 3,0 | 1,0 → 2,0 | 1,0 → 2,0 |
| K realista + 2 contratados | 16,7 → 13,7 | 7,3 → 8,3 | 2,7 → 3,7 | 1,3 → 2,3 | 2,0 → 3,0 |
| Q imperio | 18,2 → 15,0 | 7,8 → 9,0 | 2,5 → 3,5 | 1,5 → 2,5 | 2,0 → 3,0 |

Antes, de los años 3 a 5 solo llegaban temas y ordenadores. Ahora todas las semillas tienen una novedad de verdad cada año: año 2 plataformas y encargos de editoras, año 3 otros territorios, año 4 sello indie, año 5 superproducción.

**Dinero** (`tools/sim-runner/money5.report.ts`, 6 semillas, antes → ahora):

| Estrategia | 2 años | 5 años |
|---|---|---|
| A solo juegos | 581 k → 582 k | 1,95 M → 1,96 M |
| H realista | 501 k → 501 k | 1,99 M → 2,02 M |
| K realista + 2 contratados (con encargos que crecen) | 491 k → 448 k | 1,68 M → 1,65 M |
| Q imperio | 267 k → 266 k | 822 k → 781 k |
| C solo encargos | 188 k → 188 k | 495 k → 495 k |
| D mixto | 587 k → 580 k | 1,92 M → 1,98 M |
| Y dos equipos | 396 k → 384 k | 1,47 M → 1,42 M |

- La agenda anual mueve poco el dinero (±3 %; Q −5 % a 5 años).
- Los encargos más grandes no son dinero fácil: el equipo que los usa gana algo menos (K −7 % a 2 años).

**Minijuegos** (`care.report.ts`, 8 semillas, 2 años): «solo minijuegos tras el primero» 316 k frente a 549 k de A (0/8); «un minijuego cuando falta dinero» 517 k (1/8). No dominan.

### 5.8 Comprar estudios rivales (D-218, R-021)
`tools/sim-runner/acquire.report.ts`, 20 años, 3 semillas. Patrimonio = dinero − deuda + lo que darían los estudios comprados al venderlos (80 % de su valor).

| Escenario | No comprar | El más barato (colchón ×2) | Mejor relación prestigio/precio | Solo los que pierden brillo | Todo lo posible |
|---|---|---|---|---|---|
| B Buena gestión | 20,9 M | 22,4 M (+7 %) | 21,8 M (+5 %) | 24,0 M (+15 %) | 26,2 M (+25 %; una semilla, igual que no comprar) |
| A Principiante | 5,3 M | 5,3 M (−1 %) | 5,2 M (−3 %) | 5,4 M (0 %) | 6,4 M (+19 %; una semilla, +54 %) |
| E Consolas (2 semillas, 1,2 %) | 22,3 M | 5,0 M | 5,5 M | 9,8 M | 6,2 M |

- El dinero en caja baja a la mitad o menos en todas las compras: R-021 queda mitigado (el dinero tiene un destino caro, opcional y con riesgo).
- Calibraciones descartadas: pagar sobre el valor actual (el 3,5 % daba ×2,4 de patrimonio comprando todo pronto; con el 2 %, +139 %) y el 1,2 % sobre lo pagado (comprar con sensatez perdía un 5–8 %).
- El fabricante de consolas es el caso que más pierde: la compra vacía el colchón que necesitan sus consolas. Es un coste de oportunidad real, no un fallo.

### 5.9 Coste de los empleados (D-221)
**Problema (partida del titular):** en el año 5, endeudado y casi sin salida. Medido con `tools/sim-runner/staffcost.report.ts` (8 semillas, 5 años): el sueldo medio de un empleado pasaba de unos 600 € semanales en el año 1 a 1 300–1 400 € en el año 5, multiplicado por 2,3. La subida venía de tres causas:
- la fama del estudio (+80 % con reputación 100);
- el coste de la vida (+3 % al año);
- lo que aprende cada persona (+140 € por nivel).

Un estudio con resultados normales no duplica sus ingresos en ese tiempo. Con 5 contratados, en el año 5 los sueldos se comían el 91 % de los ingresos, y 3 de 8 partidas acababan en números rojos (la peor en −107 k).

**Valores anteriores → nuevos:**

| Parámetro | Antes | Ahora | Efecto |
|---|---|---|---|
| `team.salaryBase` (sueldo semanal de nivel 3) | 320 € | 290 € | −9 % |
| `team.salaryPerLevel` (por cada nivel de técnica/diseño) | 140 € | 125 € | −11 % |
| `economy.salaryFame` (cuánto más paga un estudio famoso) | +80 % | +55 % | −14 % con reputación 100 |

Se mantienen los demás valores:
- coste de la vida (3 %);
- indemnización (2 semanas);
- banda de sueldos (0,6–2×);
- ascensos (+12 % / +15 %);
- revisión anual;
- requisitos para contratar (puesto libre, sueldo y 14 días de reserva).

Contratar no tiene otros costes que pesen: mesa (150 €) y ordenador. Las diferencias se conservan:
- una persona de nivel 7 cuesta 2,7 veces una de nivel 3 (antes 2,75);
- un estudio famoso sigue pagando más;
- los ascensos siguen subiendo el sueldo.

En resumen, un contratado nuevo cuesta un 9–11 % menos en el año 1 y un 20–25 % menos en el año 5 de un estudio famoso.

**Resultados** (dinero a 5 años, peor momento y parte de los ingresos que se llevan los sueldos en el año 5; medias de 8 semillas, antes → ahora):

| Escenario | Dinero año 5 | Peor momento (media / peor semilla) | Sueldos / ingresos año 5 | Partidas en rojo al final | Días en rojo |
|---|---|---|---|---|---|
| Pequeña (1 contratado, prudente) | 1,66 M → 1,60 M | 4 k / 2 k → igual | 9 % → 8 % | 0 → 0 | 0 → 0 |
| Crece según su dinero (hasta 8) | 1,83 M → 2,14 M | −1 k / −13 k → 0 k / −14 k | 18 % → 16 % | 0 → 0 | 10 → 6 (4/8 → 1/8 semillas) |
| Mediana (5 contratados, prudente) | 2,61 M → 2,88 M | 4 k → 4 k | 22 % → 18 % | 0 → 0 | 0 → 0 |
| Mediocre, 3 contratados (minijuegos y juegos con prisas) | 280 k → 382 k | 6 k → 6 k | 58 % → 48 % | 0 → 0 | 0 → 0 |
| **Mediocre, 5 contratados** | **14 k → 139 k** | **−26 k / −107 k → 6 k / 6 k** | **91 % → 74 %** | **3 → 0** | **472 → 0** |
| Contrata 3 nada más poder, sin recortar | 1,28 M → 1,38 M | −7 k / −12 k → −2 k / −6 k | 34 % → 29 % (año 1: 47 % → 38 %) | 0 → 0 | 30 → 11 |
| Deuda: mala gestión 2 años y luego rectifica | 2,22 M → 2,29 M | −3 k / −8 k → −2 k / −5 k | 18 % → 16 % | 0 → 0 | 25 → 25 |

Lectura:
- **Contratar pronto ya no hunde:** quien contrata 3 personas nada más poder sigue pasando por rojo (6 de 8 semillas), pero menos tiempo y menos hondo.
- **El estudio mediocre con 5 personas se salva, pero no se hace rico:** 139 k en cinco años, frente a 2,9 M del mismo equipo bien llevado. Los sueldos siguen llevándose tres cuartas partes de lo que gana. Contratar sigue siendo la gran decisión económica.
- **Equivocarse sigue costando:** la partida con dos años de errores sigue entrando en rojo (8 de 8 semillas) y sale al rectificar, igual que antes.
- **Los estudios pequeños apenas cambian** (−4 %, ruido de semillas: contratan a otras personas).
- **No se regala dinero:** ingresos, préstamos y gastos no cambian. Solo baja lo que cuesta mantener a cada persona.

**Escenarios A–F a 5 y 10 años** (`ecscen.report.ts`, 4 semillas; antes → ahora):

| Escenario | 5 años | 10 años | Peor momento |
|---|---|---|---|
| A Principiante | 1,84 M → 1,90 M | 3,27 M → 3,34 M | 5 k → 5 k |
| B Buena gestión | 1,81 M → 1,94 M | 7,99 M → 8,49 M | 2 k → 2 k |
| C Mala gestión (nunca recorta) | 182 k → 505 k | 0,50 M → 1,30 M | −168 k → −3 k (una semilla acababa en −1,71 M a los 10 años) |
| C′ C que rectifica | 2,17 M → 2,37 M | 5,70 M → 5,97 M | −7 k → −3 k |
| D Especialista en tecnología | 2,25 M → 2,41 M | 9,18 M → 9,58 M | 5 k → 5 k |
| E Fabricante de consolas | 652 k → 303 k | 3,63 M → 3,83 M | −6 k → −3 k |
| F A con mascotas | 1,88 M → 1,91 M | 3,19 M → 3,29 M | 5 k → 5 k |

- Los estudios bien llevados ganan un 2–6 % más a 10 años.
- La mala gestión sigue siendo, con diferencia, la peor: a 10 años B gana 6,5 veces más (antes, 16 veces). Lo que desaparece es la espiral sin salida: una de sus cuatro partidas caía a −1,7 M sin poder recuperarse.
- En E, el año 5 depende de cuándo sale su primera consola (ruido entre semillas); a 10 años gana algo más.

**Partidas existentes:** los sueldos ya pactados no bajan solos (una rebaja automática sería un recorte de sueldo para el equipo), así que en una partida guardada el alivio llega con las contrataciones nuevas y con revisiones anuales más bajas. Para un recorte inmediato, el jugador puede bajar sueldos a mano en la ficha de cada persona, con su efecto en la moral, como hasta ahora.

**Pruebas:** `tests/sim/staffcost.test.ts`, cinco pruebas que fallan con los valores anteriores (comprobado: 3 de 5 fallan):
- escala de sueldos;
- prima de la fama;
- contratar 3 pronto;
- estudio mediocre de 5 que no se arruina y no es rentable automáticamente;
- recuperación de la deuda.

### 5.10 Ventas más largas (D-225)
**Pedido del titular:** «que los juegos se vendan y den beneficios durante más tiempo».

**Antes:** el lanzamiento (10 semanas, ×0,72 cada semana) dejaba el 83 % del dinero; la cola empezaba en el 5 % de la primera semana y se apagaba al ×0,93 (vida media 10 semanas).

**Cambio:** `market.tailDecay` 0,93 → **0,965** (vida media 19 semanas). El lanzamiento, el público y los precios no cambian.

Medido con `tools/sim-runner/salesLife.report.ts` (semillas 5100–5107, 5 años; `SALES_CURVE=0.72,0.05,0.93,1100` repite la curva anterior). Dinero medio:

| Estrategia | Año 1 antes → ahora | Año 5 antes → ahora | € por juego | Semanas a la venta | Cola (unidades) |
|---|---|---|---|---|---|
| A juegos pequeños | 124,8 k → 129,0 k | 1,91 M → 2,15 M (+12 %) | 62,2 k → 69,6 k | 55 → 84 | 17 → 28 % |
| G1 minijuegos | 87,4 k → 91,3 k | 0,91 M → 1,05 M (+15 %) | 21,2 k → 24,2 k | 52 → 81 | 18 → 28 % |
| B crecimiento | 118,6 k → 123,4 k | 1,87 M → 2,22 M (+19 %) | 126 k → 149 k | 57 → 87 | 18 → 29 % |
| C solo encargos | 83,5 k → 85,3 k | 496 k → 499 k (=) | — | — | — |
| H realista | 101,6 k → 105,6 k | 1,97 M → 2,27 M (+15 %) | 133 k → 153 k | 57 → 87 | 18 → 28 % |
| K realista + 2 | 87,9 k → 92,0 k | 1,63 M → 2,01 M (+23 %) | 152 k → 177 k | 59 → 90 | 18 → 29 % |
| P grandes producciones | 82,1 k → 87,0 k | 1,22 M → 1,45 M (+19 %) | 197 k → 215 k | 57 → 89 | 17 → 27 % |
| Q imperio | 23,8 k → 29,7 k | 0,83 M → 1,12 M (+35 %) | 182 k → 210 k | 58 → 92 | 18 → 28 % |

- En números rojos alguna vez: Q 6 → 4 de 8; el resto, 0.
- No-dominancia (pruebas sin cambios): «gran idea» 1,288 (igual: el lanzamiento no cambia); grandes producciones frente a K, media −0,09 (antes −0,22; siguen perdiendo en 7 de 8, y una gana +51 %); adaptarlo todo frente a solo PC, 0,99 (antes 0,96; límite 1,08).

**Descartadas** (medidas con el mismo informe y las pruebas de no-dominancia): alargar también el lanzamiento (×0,78–0,80) bajando el público (780–950) para no subir el total. El primer año quedaba igual, pero el dinero de los juegos grandes llegaba tarde: las grandes producciones perdían en 8 de 8 semillas y la «gran idea» pasaba de su límite (1,30–1,32).

**Riesgo:** a partir del año 5 hay algo más de dinero (Q-015). Si al jugar sobra, ajustar `tailShare` o los costes fijos de los edificios grandes.

## 6. Riesgos y pendientes

- **R-021 — Saturación tardía:** la nota media se queda en 8,5 y el dinero crece de forma lineal desde el año 10. Faltan objetivos caros a largo plazo. Habría que medir una reputación que se desgasta o expectativas que crezcan con la fama.
- **R-022 — Temas:** todos los temas se abren hacia el año 3 por número de juegos (D-140). La vía del conocimiento solo adelanta los que piden reputación.
- **Pagar por encima del mercado** (§2.5): pendiente de juego real.
- **R-020** (recompensa de las consolas a 30 años) sigue abierto. A 20 años E alcanza a B.
- **Calibración:** sale del simulador con bots, no de partidas reales. Hay que jugarla.
