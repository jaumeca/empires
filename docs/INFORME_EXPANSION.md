# Informe final de la expansión (X1–X6, D-238 a D-242)

> **Estado:** versión 0.54.0 (compilación 5400), integrada en `despliegue` con autorización del titular. No se ha tocado `production-web`: la web no ha cambiado.
> **Fecha:** 2027-01-01.
> Todas las decisiones (D-238 a D-242) están como [PROPUESTA], pendientes de que el titular las juegue y las confirme.

## 1. Qué se ha implementado

| Paso | Qué es | Decisión |
|---|---|---|
| X1 | **Fans**: un contador que empieza en 0, crece con los juegos y tiene efectos en el juego | D-238 |
| X6 | **Trabajadores menos exigentes**: el estudio paga solo y los problemas llegan por niveles y con tiempo | D-239 |
| X2 | **Controles de creación coherentes**: Diseño/Tecnología y Plazo son la misma barra que el presupuesto | D-240 |
| X3 | **Decisiones que se aprenden**: el precio se ve siempre; el resultado se descubre con la experiencia | D-241 |
| X4 | **Minijuegos con participación obligatoria**: seis formas de jugar ligadas al género; nadie juega por el jefe | D-242 |
| X5 | **Integración**: batería completa, un fallo real corregido, móvil de 320 px, pruebas de carrera con más semillas | D-242 (añadido) |

- **Partidas guardadas:** el formato pasa de la versión 20 a la 21, con migración. Una partida antigua conserva a su comunidad como fans, con los hitos ya marcados, y recuerda las decisiones que vivieron sus juegos.
- **Interfaz:** funciona en ordenador y en móvil (horizontal y vertical) y se usa con ratón, teclado o dedo. Los textos están en español e inglés.

## 2. Cómo funcionan los fans

- **Empiezan en 0.** Los fans son la comunidad del estudio, no un segundo número que compita con ella.
- **Llegan con cada juego publicado**, cada semana de ventas. El ritmo se fija al publicar, cuando se conocen las críticas.
  - **La calidad es lo que más cuenta:** un 6 trae pocos, un 9 unas seis veces más, y por debajo de 4 ninguno.
  - **También influyen:** el género (la fantasía atrae más que los deportes), el márketing (hasta +35 %), el pulido (un lanzamiento con muchos fallos trae un 30 % menos) y el ánimo de la comunidad.
  - **Vender el doble no da el doble de fans.**
- **Se van:**
  - Un juego malo (nota por debajo de 4,5) hace que se marche una parte, hasta el 10 %.
  - Se dispersan poco a poco si el estudio pasa más de medio año sin publicar.
- **Lo que hacen:**
  - Compran la primera semana.
  - Tienen hitos (100, 1.000, 5.000, 25.000, 100.000, 500.000 y 1.000.000). Cada uno se celebra una vez, y cada hito alcanzado da a los juegos nuevos algo más de expectación de salida.
  - Con 300 fans, la comunidad empieza a pedir cosas y a organizar encuentros.
- **Dónde se ven:**
  - Un corazón con la cifra en la píldora del dinero. Cuando llegan fans, la cifra sube con una animación, aparece «+N» y el corazón late.
  - Al tocar el corazón se abre la ficha de fans: la cifra grande, la barra de hitos, qué hacen, qué juegos trajeron más y la comunidad.
  - En los resultados de cada juego, una etiqueta dice qué hizo por los fans.
- **Economía:** a 3 años el dinero apenas cambia (entre −1 % y +0,3 %). A 10 años, un estudio con mucha comunidad gana entre un 4 % y un 6 % más. Es un premio tardío, que llega cuando el dinero ya no aprieta.

## 3. Cómo se aprenden las decisiones

- **El precio, siempre; el resultado, con la experiencia.** Lo que cuesta cada opción (días, dinero, trabajo extra, la fecha) se ve siempre, porque sería injusto pagar sin saberlo. Lo que produce (calidad, fallos, interés, ventas, el equipo, la fama, el próximo juego, el riesgo) se descubre.
- **La primera vez que pasa algo** (un rival anuncia un juego parecido, una gran idea, un atajo técnico…), solo se ve el precio y la frase «Nunca nos había pasado».
- **Después**, cada opción dice de forma vaga qué puede tocar («¿? Puede tocar: la calidad»), sin decir hacia dónde.
- **Las opciones ya elegidas** muestran uno de sus efectos reales, y dos si se han elegido dos veces o el estudio tiene experiencia. Nunca se muestran todos: no aparece una «respuesta correcta».
- **Memoria:** «La última vez elegimos X en «Juego» (género), que sacó un 7,5». Es una pista, no una promesa: lo que funcionó en un juego de piratas puede no servir en uno de cocina.
- **Equilibrio:** no cambia. Las consecuencias de cada opción son las mismas que antes; cambia solo lo que se sabe de ellas.

## 4. Los minijuegos nuevos y cómo se juegan

**Reglas comunes:**
- **Cuándo aparecen:** 1, 2 o 3 por juego según su tamaño, separadas en el tiempo y sin repetir las de los dos juegos anteriores.
- **La ventana se abre sola**, como una decisión, y el juego espera. Si hay otra ventana abierta, espera a que se cierre.
- **Nadie juega por el jefe:**
  - «Luego» la aparta 2 días, como mucho dos veces; después espera en la píldora del juego y en su panel.
  - Si el juego sale antes, se pierde la ocasión, sin castigo.
- **Un experto del equipo** señala una sola pieza (una pareja, una gema, una casilla rara, el nivel del medio) y suaviza un mal resultado. Nunca la resuelve.
- **Sin reloj ni reflejos:** todo se toca o se pulsa. En el ordenador también valen las teclas (números, flechas, Intro).
- **Cada una sale del juego que se está haciendo:** textos y dibujos de uno de cinco mundos según el tema (aventura, carreras, espacio, acogedor y misterio).
- **Efectos moderados:** jugar bien da una ventaja pequeña y jugar mal cuesta algo de tiempo. El resultado muestra la mejor respuesta junto a la del jugador.

| Minijuego | Cómo se juega | Qué mejora |
|---|---|---|
| **Lluvia de ideas** (se mantiene) | Elegir las 2 mejores de 6 ideas; una es una trampa. Al terminar se ve cuánto importaba cada una. | La calidad |
| **Poner sonido** (nuevo) | Tocar un momento del juego («Abrir un cofre») y luego el sonido que le va. Son cuatro parejas y sobra un sonido. La pareja comparte número; tocarla otra vez la deshace. | La calidad, y la faceta de sonido si sale bien |
| **Diseñar un nivel** (nuevo) | En un tablero de 5×5, trazar el camino de la casa a la bandera tocando casillas vecinas, recogiendo las 3 gemas y con los menos pasos posibles. Las rocas no se pueden pisar; tocar el camino vuelve atrás y hay «Deshacer». Siempre tiene solución. | La calidad, y el contenido o la jugabilidad según el género |
| **Curva de dificultad** (nuevo) | Tocar 5 niveles en orden, de fácil a difícil. | La calidad, y la jugabilidad si sale bien |
| **Cazar fallos** (nuevo) | En un tablero de 4×4 con dibujos repetidos, encontrar los 3 que están mal: un color raro, un trozo que falta y uno casi transparente. | Menos fallos y menos deuda técnica |
| **Pruebas con jugadores** (se mantiene) | Elegir qué 2 comentarios de los probadores arreglar. Al terminar se ve cuánto importaba cada uno. | La calidad |

- La antigua sesión de programación sale de la rotación, pero se conserva para las partidas que la tengan abierta.
- **Para ampliar:** una actividad nueva es una definición con su mecánica (elegir, emparejar, trazar camino, encontrar u ordenar), y un mundo nuevo son sus textos y dibujos.

## 5. Pruebas ejecutadas y resultados

Todo lo que aparece aquí se ha ejecutado en esta sesión.

**Pruebas unitarias (Vitest, sin dibujar nada):**
- Primera pasada completa, después de X4: **1.225 de 1.227**. Fallaron dos pruebas de carrera, `platforms` (multiplataforma) e `identity` (identidades).
  - Se midieron con más semillas antes y después de X4 (`tools/sim-runner/x5.report.ts`). Las dos afirmaciones se siguen cumpliendo en ambas versiones: multiplataforma rinde 1,104 antes y 1,076 después (12 semillas), y una identidad sale peor que ninguna en 5 y 2 de 24 carreras.
  - Con 2 y 8 semillas, el azar decidía. Siguiendo el procedimiento de Q-017 (confirmado por el titular), ahora usan 6 y 24 semillas con los mismos límites. Detalle en D-242.
- Pasada final completa, con todos los cambios: **148 archivos, 1.227 de 1.227 pruebas**.
- Por paso: `fans` 9/9, `hr` 28/28, `insight` 6/6, `activities` 8/8, `i18n` en verde, guardado y migraciones en verde.

**Navegador (Playwright, ordenador y móvil):**
- **Batería completa, 83 suites:** 73 pasaron a la primera y 10 fallaron.
  - **1 fallo real del juego:** una actividad podía abrirse para un juego ya publicado. Corregido (`launch`, `crew`).
  - **6 suites de otras partes** se encontraban la ventana de la actividad que ahora se abre sola (el comportamiento nuevo): `expansion`, `teams2`, `roles`, `uxgoals`, `launch` y `crew`. La apartan como haría el jugador y mantienen sus comprobaciones.
  - **2 suites** esperaban el formato de guardado 20, que ahora es el 21: `petcare` y `hardware`.
  - **1 suite**, `ui045`: en un móvil de 320 px el control de tiempo se salía de la pantalla. Corregido.
  - **`team`** falló una vez y pasó al repetirla: es intermitente.
- **Repetidas tras las correcciones:** `expansion` 10/10, `launch` 10/10, `roles` 10/10, `teams2` 15/15, `crew` 12/12, `team` 14/14, `petcare` 52/52, `hardware` 46/46, `ui045` 27/27, `activities` 121/121, `uxgoals` 158/158.
  - `uxgoals` necesitó un ajuste más: con dos juegos a 1x, otra decisión podía llegar dos segundos después de responder la primera (el orden de los números al azar cambió con X4). Ahora responde hasta tres preguntas seguidas, como haría el jugador, y sigue con las mismas comprobaciones.
- **Suites propias de la expansión:** `fans` 27/27, `hr` 49/49, `plancontrols` 57/57, `insight` 16/16, `activities` 121/121.
  - `fans`, `plancontrols` e `insight` no estaban en la lista de la batería (`run-all.sh`); ya están.
  - `plancontrols` falló una vez un arrastre con el dedo en horizontal mientras corría a la vez que las pruebas unitarias, y pasó 57/57 sola.
- **Auditoría y web:**
  - Auditoría visual: limpia.
  - Compilación web: `webprod` 13/13.
  - Primeros minutos de partida: sin errores.

**Economía:**
- Fans: dinero entre −1 % y +0,3 % a 3 años, y entre +4 % y +6 % a 10 años.
- Trabajadores: dinero entre −6 % y +1 % a 5 años según el estudio. La diferencia del estudio grande viene de dos semillas que siguen otro camino; con el jefe atento, +5 %.
- Minijuegos: en las carreras del simulador nadie los juega (antes los hacía el equipo con un resultado casi neutro). Las cifras de carrera se movieron dentro del ruido; ver la tabla de D-242.

## 6. Pendiente o por validar a mano

- **Que el titular juegue la expansión y confirme D-238 a D-242.** Sobre todo:
  - si los minijuegos aparecen con la frecuencia justa y se entienden sin explicación;
  - si el tablero del nivel y el de fallos son cómodos en un móvil real (medidos: casillas de al menos 36 px);
  - si la ventana que se abre sola molesta en algún momento;
  - si los fans crecen a un ritmo que se siente bien.
- **Sin probar en dispositivos reales:** todo se ha comprobado en navegadores simulados (Chromium con tamaño de iPhone y táctil).
- **Trabajadores:** en estudios medianos y grandes siguen llegando entre 4 y 6 avisos de subida al año (agrupados y discretos). La falta de dinero larga solo se comprueba con una prueba unitaria, porque el simulador quiebra antes.
- **Pruebas de carrera:** hay 7 decisiones que el detector aún marca como dominantes, pendientes de antes. `npm run sim` completo nunca ha llegado a terminar en este entorno.
- **Preguntas abiertas de antes:** Q-014 y Q-016. Confirmaciones pendientes de D-232 a D-237.
- **Rama `claude/friendly-ptolemy-klybh8`:** se conserva hasta que el titular autorice borrarla.
- **Publicar en la web:** solo con autorización expresa (la integración en `despliegue` ya está hecha).
