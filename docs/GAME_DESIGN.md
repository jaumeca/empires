# EMPIRES — Documento maestro de diseño (GDD)

> **EMPIRES — Little People. Big Ideas.**
> Versión del documento: 0.1 (Fase 0 — Fundación) · Fecha: 2026-11-14

## Leyenda de estados

| Marcador | Significado |
|---|---|
| `[CONFIRMADO]` | Decidido por el propietario. Ver `DECISIONS.md`. |
| `[PROPUESTA]` | Propuesta de diseño o técnica pendiente de aprobación. |
| `[FUTURO]` | Funcionalidad que se conserva para fases posteriores al MVP. No se descarta. |
| `[PREGUNTA]` | Pregunta abierta que hay que resolver. |
| `[IMPLEMENTADO]` | Sistema ya presente en el código (hoy: ninguno). |

**Sistemas implementados `[IMPLEMENTADO]` (2026-11-14, v0.1 en desarrollo):**
- Reloj continuo con pausa y velocidades 1x/2x/4x/8x, independiente de los FPS; pausa automática en acontecimientos decisivos (§10).
- Simulación determinista con semilla y guardado versionado; pausa y guardado al pasar a segundo plano (§10, §18).
- Oficina viva: habitación voxel, Empirian fundador personalizable, animaciones y burbujas ligadas a la simulación (§3, §4).
- Primer proyecto de videojuego: tema, tamaño, enfoque, presupuesto, plazo, precio; fases concepto/producción/pulido; ritmo de trabajo (tranquilo/normal/crunch) y peso de las pruebas; ajuste de fecha y presupuesto durante el desarrollo (§6, §9).
- Consecuencias: calidad con rendimientos decrecientes, bugs ocultos y conocidos, energía, interés del público que se desvanece con los retrasos; registro causal y "¿Por qué esta nota?" (§8).
- Momentos Decisivos: "gran idea" a mitad de producción y "fecha de lanzamiento" (§7).
- Lanzamiento con celebración, cuatro críticas, ventas semanales durante 10 semanas, reputación (§13).
- Caja coleccionable del producto en la estantería (§15, versión mínima).

- Momentos Decisivos contextuales (F3.1): agotamiento, retraso previsto y plan de pulido, además de la gran idea (ahora una apuesta) y la fecha de lanzamiento (§7, §16).
- Interfaz traducible (español; inglés en borrador) (§18).
- Historial compactado para partidas largas y guardado con copias de seguridad y recuperación (§8, §18).

Detalle técnico y pruebas: `ARCHITECTURE.md` §13 y `ROADMAP.md` (F1–F2). Revisión del gameplay: `GAMEPLAY_REVIEW.md`.

---

## 1. Visión general

`[CONFIRMADO]` EMPIRES es un videojuego **premium** de simulación, gestión empresarial, estrategia y desarrollo de software. El jugador empieza como desarrollador independiente en una pequeña habitación y puede llegar a construir un imperio tecnológico.

- Referencia principal de gameplay: el género "tycoon de desarrollo de software" (p. ej. Game Dev Tycoon). EMPIRES debe ser **original**, más profundo, dinámico, personalizable y con **consecuencias persistentes**. No se copian mecánicas distintivas, textos, nombres, interfaz ni recursos de ningún juego existente.
- El jugador podrá desarrollar: videojuegos, aplicaciones móviles, aplicaciones de escritorio, software empresarial, SaaS, redes sociales, inteligencia artificial, motores gráficos, herramientas de desarrollo, sistemas operativos, plataformas digitales, servicios en la nube y otros tipos de software.
- Combina gestión, estrategia, simulación, creatividad, progresión, personalización y narrativa emergente.

### 1.1 Principios fundamentales `[CONFIRMADO]`

1. **Es un VIDEOJUEGO, no una aplicación de gestión.** La complejidad vive en el motor; la experiencia es divertida, accesible y llena de vida.
2. **Consecuencias coherentes** a corto, medio y largo plazo para cada decisión significativa.
3. **Personalización** de prácticamente todos los aspectos de la empresa y los proyectos.
4. **No existe una única estrategia correcta** ni una única forma de tener éxito.
5. **Entretenido y educativo**: se aprenden conceptos reales de desarrollo de software, gestión de proyectos, economía y emprendimiento a través de las consecuencias. **No** es un curso ni un simulador profesional serio.

### 1.2 Pilares de diseño (síntesis) `[PROPUESTA]`

Para evaluar cualquier funcionalidad futura propongo estos cinco pilares. Si una funcionalidad no refuerza al menos uno, se cuestiona:

1. **Un mundo pequeño y vivo** — la oficina y los Empirians son la pantalla principal.
2. **Decisiones con causa y efecto** — el jugador entiende por qué pasa lo que pasa.
3. **Tu empresa, tu historia** — personalización y narrativa emergente; cada partida es distinta.
4. **Profundidad opcional** — fácil de empezar, profundo para quien quiere controlarlo todo.
5. **El imperio se ve** — los logros se convierten en objetos visibles (museo, trofeos, cajas).

---

## 2. Identidad visual: los Empirians

`[CONFIRMADO]` Los personajes se llaman **Empirians**. Estética **voxel isométrica**, como maquetas construidas con bloques. Nombre provisional del estilo: **Cozy Voxel Tech Tycoon**. Lema provisional: **EMPIRES — Little People. Big Ideas.**

Resumen (detalle completo en `ART_DIRECTION.md`):

- Cabezas cúbicas ligeramente grandes, cuerpos pequeños y compactos, extremidades geométricas sencillas.
- Peinados voxel de pequeños bloques; caras minimalistas pero expresivas.
- Diversidad de tonos de piel; gafas, barbas, accesorios y prendas personalizables.
- Ropa informal, profesional, creativa y tecnológica.
- Animaciones simpáticas; siluetas reconocibles a tamaño pequeño; aspecto de figuras coleccionables.
- **No** muñecos redondeados de vinilo como dirección principal.
- Oficinas como maquetas isométricas con paredes abiertas o parcialmente visibles: escritorios, ordenadores, plantas, estanterías, libros, pizarras, ventanas, sillas, lámparas, cafeteras, consolas, sofás, decoración, trofeos, salas de reuniones, laboratorios y servidores.
- Paleta cálida, pastel, madera, iluminación suave. Acogedor, tecnológico y colorido.

### 2.1 Originalidad y propiedad intelectual `[CONFIRMADO]`

- Todos los recursos serán originales o con licencias adecuadas, con procedencia documentada (`ASSET_REGISTRY.md`).
- **No** copiar personajes, proporciones distintivas, texturas, diseños, logotipos ni recursos de Minecraft, LEGO, Playmobil, Game Dev Tycoon u otras marcas.
- La imagen de referencia del propietario es inspiración artística, **no** un recurso autorizado para incorporar.

---

## 3. La oficina como corazón del videojuego

`[CONFIRMADO]` La pantalla principal es una **oficina viva**, no un dashboard. El jugador observa un pequeño mundo tecnológico.

### 3.1 Qué hacen los Empirians en pantalla

Programar, diseñar, investigar, caminar, reunirse, tomar café, descansar, probar productos, hablar con compañeros, frustrarse ante problemas, celebrar éxitos, recibir nuevos empleados y reaccionar a las decisiones del jugador.

`[IMPLEMENTADO]` (0.18.0, D-065) **Gestos con personalidad:** estirarse, bostezar, inspiración, concentración, rascarse la cabeza, frustración, puño arriba, saludo, asentir, hombros caídos y mirar, con ritmo propio de cada Empirian y pesos según rasgo, energía y ánimo; reacciones escalonadas a los compañeros; objeto personal en cada escritorio, vapor de la taza por la mañana y luz del ordenador. Respeta la regla de oro: todo sale del estado real (actividad, energía, rasgo, hora, acontecimientos).

### 3.2 Burbujas, partículas e iconos

Sobre sus cabezas: código, diseño, creatividad, investigación, ideas, bugs, pruebas, calidad, problemas, motivación, cansancio y progreso.

`[CONFIRMADO]` **Regla de oro:** toda representación visual se deriva del estado real de la simulación. No hay animaciones desconectadas del gameplay. (Implementación propuesta en `ARCHITECTURE.md` §6: la simulación emite *actividades* y *eventos*; la representación los traduce en animaciones y burbujas).

`[PROPUESTA]` Las burbujas son **información jugable de bajo coste**: un jugador atento puede detectar problemas antes que en cualquier panel (p. ej. muchas burbujas de bug en un Empirian cansado = señal de que conviene descansar o reforzar pruebas).

### 3.3 Evolución de las instalaciones

1. Pequeña habitación. 2. Garaje. 3. Estudio independiente. 4. Oficina profesional. 5. Edificio tecnológico. 6. Campus empresarial.

El jugador personaliza progresivamente: escritorios, ordenadores, muebles, plantas, decoración, salas de reuniones, zonas de descanso y laboratorios. Algunos objetos tienen efecto jugable, otros son decorativos.

Ejemplos de efectos: mejores ordenadores → productividad; sala de descanso → recuperación de energía; pizarra → sesiones creativas; mala distribución → peor comunicación; infraestructura insuficiente → limita ciertos proyectos.

`[PREGUNTA]` Q-001: **Oficinas prediseñadas personalizables vs. construcción libre por cuadrícula.**
`[PROPUESTA]` Enfoque intermedio por etapas: (a) MVP: habitación fija con *ranuras* (slots) predefinidas donde colocar objetos; (b) Fase 4: plantillas de oficina con colocación libre de muebles sobre cuadrícula dentro de habitaciones fijas; (c) futuro: construcción de paredes/salas en cuadrícula en edificio y campus. El modelo de datos usará **cuadrícula desde el principio** (cada objeto tiene huella en celdas) para no cerrar ninguna opción.

---

## 4. Personalización del fundador y los Empirians

Al empezar, el jugador crea su **Empirian fundador**, eligiendo progresivamente: nombre, apariencia, peinado, color de pelo, tono de piel, ropa, accesorios, personalidad, experiencia inicial, especialización e historia de origen.

Orígenes de ejemplo, cada uno con ventajas, limitaciones y oportunidades:

| Origen | Ventaja (propuesta) | Limitación (propuesta) |
|---|---|---|
| Programador autodidacta | Tecnología alta, aprende rápido | Diseño y negocio bajos, sin contactos |
| Diseñador creativo | Diseño/creatividad altos | Calidad técnica y bugs |
| Emprendedor | Dinero inicial, marketing, contactos | Habilidad técnica baja |
| Desarrollador sénior | Habilidades altas, menos bugs | Menos ahorros (deja un empleo), menos energía |
| Investigador | Descubrimientos y tecnologías | Lento en producción, poco comercial |
| Equipo de amigos | Varios Empirians desde el inicio | Gastos altos, relaciones y conflictos |

Los empleados también tienen apariencia única y personalidad reconocible. Objetivo: que el jugador reconozca visualmente a sus Empirians y se encariñe con ellos.

`[PROPUESTA]` MVP (primera versión jugable): nombre, tono de piel, peinado, color de pelo, color de ropa y un accesorio. Origen y personalidad llegan en fases posteriores.

`[IMPLEMENTADO]` (Prerelease 1, D-131) Menú principal sobre la oficina viva y flujo de partida nueva: intro → fundador → nombre del estudio → «Día 1» → oficina. Tres ranuras de guardado manuales además de la automática.

`[IMPLEMENTADO]` (Prerelease 1, D-130) Aspecto ampliado: 14 peinados (incluido calvo y entradas), barbas cortas, medias, largas y completas, perilla y bigote con color propio, cejas, gafas, accesorios y 8 prendas, en un editor con pestañas Pelo / Cara / Ropa. Se conserva al guardar y cargar; las partidas antiguas se ven igual. Origen e historia de origen siguen `[FUTURO]`.

---

## 5. Gameplay central

### 5.1 Tres niveles conectados `[CONFIRMADO]`

- **Táctico — los proyectos:** crear productos, definir funcionalidades, presupuestos, tecnologías, equipos y decisiones durante el desarrollo.
- **Estratégico — la empresa:** contratar, mejorar instalaciones, gestionar recursos, investigar, mantener productos, proyectos simultáneos.
- **Global — el imperio:** divisiones, adquisiciones, licencias, plataformas y ecosistemas, liderazgo de la industria.

### 5.2 Bucle principal `[CONFIRMADO]`

1. Descubrir oportunidades. 2. Crear un proyecto. 3. Personalizar el producto. 4. Presupuesto, alcance y cronograma. 5. Organizar el equipo. 6. Observar a los Empirians trabajando. 7. Tomar decisiones durante el desarrollo. 8. Resolver problemas y aprovechar oportunidades. 9. Probar y pulir. 10. Publicar. 11. Críticas, ventas y reacciones. 12. Mantener, actualizar o crear nuevos productos. 13. Reinvertir y ampliar la empresa.

Cada partida genera historias diferentes. El jugador siempre tiene objetivos atractivos: publicar un producto, contratar al primer empleado, comprar una oficina, desarrollar una tecnología, competir contra un rival.

`[PROPUESTA]` **Sistema de objetivos visibles**: siempre hay 1–3 objetivos sugeridos en pantalla (no obligatorios), generados a partir del estado de la partida ("Publica tu primer juego", "Ahorra para el garaje", "Supera a PixelForge en críticas").

`[IMPLEMENTADO]` (0.17.0, D-063) Versión discreta: **un solo** objetivo cercano en una línea del HUD, leído del estado real (`systems/goals.ts`), sin recompensas ni lista de misiones; nunca apunta a algo bloqueado y al tocarlo abre lo que corresponde. Los objetivos múltiples y los rivales concretos siguen como propuesta.

---

## 6. Personalización profunda de los proyectos

`[CONFIRMADO]` Pilar principal. El jugador puede modificar casi cualquier aspecto **antes y durante** el desarrollo. Se amplía progresivamente; no todo entra en la primera versión.

| Área | Elementos |
|---|---|
| Identidad | Nombre, marca, logotipo, descripción, tipo de software, género/categoría, temática, público objetivo, plataformas, idiomas |
| Alcance | Funcionalidades, contenido, tamaño, complejidad, características opcionales, compatibilidad, integraciones, prioridades |
| Presupuesto | Inicial, restante, límite de gasto, reserva para imprevistos, inversión en desarrollo/pruebas/investigación/marketing, servicios externos, contratación, infraestructura |
| Cronograma | Fecha objetivo, duración, hitos, fases, sprints, demo, beta, lanzamiento, actualizaciones |
| Equipo | Empleados asignados, roles, responsables, especialistas, dedicación, formación, contratistas, distribución del trabajo |
| Tecnología | Lenguajes, frameworks, motores, arquitectura, bibliotecas, dependencias, herramientas, tecnologías propias, servicios de terceros |
| Calidad | Estabilidad, rendimiento, seguridad, UX, diseño, accesibilidad, mantenibilidad, calidad del código, compatibilidad, pruebas |
| Riesgos | Riesgo aceptado, técnicos, financieros, comerciales, de planificación, dependencias externas, reservas, mitigación |
| Metodología | Agile, Scrum, Kanban, Cascada, sistemas personalizados, niveles de planificación y documentación |
| Comercialización | Precio, modelo de negocio, marketing, distribución, acceso anticipado, betas, demos, suscripciones, licencias |
| Mantenimiento | Actualizaciones, correcciones, soporte, infraestructura, nuevas funcionalidades, expansiones, fin del soporte |

`[PROPUESTA]` **Desbloqueo progresivo de la complejidad**: cada área aparece en la interfaz cuando el jugador la necesita o la desbloquea (p. ej. "Metodología" aparece al tener 3+ empleados; "Riesgos" detallados al tener proyectos medianos). Así se reconcilia "personalizar todo" con "accesible".

`[PREGUNTA]` Q-002: ¿Tecnologías, plataformas y empresas del mundo del juego son **reales** (Unity, iOS, Python) o **ficticias** inspiradas en ellas? `[PROPUESTA]` Ficticias con parodia amable, por riesgo de marcas registradas y para controlar el equilibrio; el valor educativo se conserva usando conceptos reales (motor, framework, nube, base de datos).

---

## 7. Presentación de decisiones al jugador

`[CONFIRMADO]` No presentar veinte paneles a la vez. Usar: ventanas visuales, tarjetas ilustradas, conversaciones con Empirians, burbujas de diálogo, pequeñas reuniones, controles sencillos, iconos, animaciones, avisos contextuales y decisiones narrativas.

Ejemplo: un Empirian levanta la mano: «¡Jefe! Si dedicamos dos semanas más al sistema de combate, podríamos mejorar muchísimo el juego». Opciones: aprobar la ampliación; mantener el plan; aumentar el presupuesto; reducir otras funcionalidades; pedir una solución más sencilla; posponer para una actualización.

- Las opciones se adaptan al estado real del proyecto (solo aparecen las viables; las demás pueden mostrarse bloqueadas con motivo).
- El jugador puede abrir voluntariamente el proyecto y modificar presupuesto, cronograma, calidad, alcance, equipo y riesgos. **No se depende solo de eventos aleatorios.**
- Opciones avanzadas para quien quiera gestionar cada detalle, nunca obligatorias.

`[PROPUESTA]` Cada opción de una decisión muestra **estimaciones** (no certezas) con iconos de tendencia y un nivel de confianza que depende de la experiencia del equipo: "Calidad ↑ (probable)", "Coste ↑↑ (seguro)", "Riesgo de retraso ↑ (incierto)".

---

## 8. Sistema de consecuencias

`[CONFIRMADO]` Pilar fundamental. Las decisiones no son simples modificadores arbitrarios de estadísticas.

Ejemplos que el motor debe poder producir:

- Más presupuesto no garantiza más calidad.
- Más tiempo no garantiza un producto mejor.
- Más personas = más capacidad, pero más costes y coordinación.
- Reducir funcionalidades puede mejorar el enfoque.
- Trabajar demasiado → agotamiento y errores.
- Invertir en arquitectura facilita proyectos futuros.
- Retrasar un lanzamiento mejora la calidad pero puede perder una oportunidad comercial.
- Reducir pruebas acelera y provoca problemas posteriores.
- Cambiar de tecnología a mitad → retrabajo.
- Formar a un empleado → menos productividad hoy, más mañana.
- Eliminar una funcionalidad puede decepcionar a usuarios que la esperaban.
- Reutilizar código ahorra tiempo pero propaga problemas existentes.

**Tipos de consecuencias:** inmediatas, diferidas, indirectas y emergentes.

**Historial causal** `[CONFIRMADO]`: el motor conserva un historial de decisiones y acontecimientos relevantes. Ante un problema, el jugador puede comprender sus causas.

> Ejemplo: una aplicación pierde usuarios porque su última actualización introdujo problemas de rendimiento. El módulo afectado acumulaba deuda técnica desde hacía meses y el equipo redujo las pruebas para cumplir una fecha de lanzamiento.

El jugador aprende mediante consecuencias, no castigos arbitrarios.

`[PROPUESTA]` Implementación: **registro causal** (*causal ledger*). Cada decisión y evento recibe un identificador; cada efecto relevante guarda referencias a sus causas. La interfaz ofrece "¿Por qué ha pasado esto?" en noticias, críticas y crisis, mostrando la cadena como una pequeña historia ilustrada (no un árbol técnico). Detalle en `ARCHITECTURE.md` §5.4.

### 8.1 Rendimientos decrecientes `[CONFIRMADO]`

Más dinero, empleados y tiempo no siempre producen mejores resultados. Un producto puede llegar a un punto en el que invertir más apenas mejora su calidad. Cambian el mercado, los competidores y las tecnologías.

### 8.2 Información e incertidumbre `[CONFIRMADO]`

La simulación distingue entre: **objetivos**, **estimaciones**, **resultados reales**, **información conocida por el jugador** y **riesgos/incertidumbre**. El jugador no conoce necesariamente los resultados futuros con exactitud.

`[PROPUESTA]` Cada magnitud importante tiene un **valor real oculto** y un **valor percibido** con margen de error. El margen se reduce con experiencia, pruebas, prototipos, betas e investigación de mercado. Ej.: "bugs conocidos: 12 · estimación de bugs ocultos: 5–20".

---

## 9. Motor de desarrollo de software

### 9.1 Fases del proyecto `[CONFIRMADO]` (inicialmente tres)

1. **Concepto y prototipo:** investigación, ideas, diseño inicial, selección tecnológica, prototipos, validación del concepto.
2. **Producción:** desarrollo, diseño, integración, funcionalidades, gestión de problemas, cambios de alcance.
3. **Pulido y lanzamiento:** pruebas, corrección de errores, optimización, mejoras de UX, marketing, preparación comercial, publicación.

### 9.2 Estructura interna

Cada proyecto se compone de **módulos, funcionalidades, dependencias y tareas**. El jugador no gestiona manualmente cada tarea pequeña.

`[FUTURO]` **Mapa visual de desarrollo**: módulos conectados entre sí para explorar dependencias, bloqueos, prioridades y rutas alternativas hacia el lanzamiento.

### 9.3 Magnitudes que el motor contemplará progresivamente

Progreso, complejidad, calidad técnica, calidad de diseño, rendimiento, seguridad, errores conocidos y ocultos, deuda técnica, mantenibilidad, dependencias, reutilización de tecnologías, habilidades, productividad, motivación, riesgos, costes y coordinación.

- Un módulo terminado no significa que esté bien construido.
- El código y las tecnologías reutilizables pueden convertirse en **patrimonio de la empresa**.

### 9.4 Modelo propuesto para el primer prototipo `[PROPUESTA]`

Modelo mínimo pero ya con las propiedades que exige §8 (detalle de fórmulas en `ARCHITECTURE.md` §5.5):

- **Trabajo**: cada día, el Empirian genera *puntos de trabajo* según habilidad, energía y motivación, repartidos entre diseño, código y pruebas según la fase y el foco elegido.
- **Calidad con rendimientos decrecientes**: la calidad se acerca asintóticamente a un techo que depende de la habilidad y el alcance. Las primeras semanas mejoran mucho; las últimas, poco.
- **Bugs**: se generan al programar (más con cansancio, prisa o alcance excesivo). Parte son **ocultos**; las pruebas los descubren y la corrección los elimina.
- **Energía**: trabajar baja la energía; el *crunch* la baja más deprisa y aumenta los errores.
- **Mercado**: la expectativa (hype) y la ventana de oportunidad decaen con el tiempo; retrasar el lanzamiento cuesta dinero y oportunidad.
- **Resultado**: críticas = f(calidad percibida, bugs que llegan al público, encaje tema/público, expectativas). Ventas = f(críticas, precio, tamaño del mercado, momento, marketing, reputación).

Con este modelo, "más tiempo" mejora la calidad pero con retorno decreciente, y cuesta dinero y oportunidad: **dedicar más tiempo no garantiza mejores resultados**.

---

## 10. Sistema de tiempo

`[CONFIRMADO]` Tiempo continuo con pausa. Velocidades: **Pausa, 1x, 2x, 4x, 8x**. El mundo evoluciona mientras el tiempo está activo.

Clasificación de acontecimientos:

- **Informativos**: no detienen el juego.
- **Importantes**: generan avisos.
- **Decisivos**: pueden pausar automáticamente la simulación.

El jugador podrá ajustar sus preferencias de notificación y delegar decisiones.

`[CONFIRMADO]` La simulación es **independiente de la velocidad de renderizado**: una caída de FPS no cambia los resultados.

`[PROPUESTA]` Al cerrar la aplicación o pasar a segundo plano, la simulación **se pausa** y se guarda automáticamente. No hay progreso ni pérdidas en tiempo real fuera del juego. (Pendiente de confirmación: D-013).

`[PROPUESTA]` Escala temporal inicial (ajustable tras pruebas): 1 tick de simulación = 1 hora de juego; a 1x, 1 día laborable ≈ 3 segundos reales (≈ 1 semana en 15 s, un juego pequeño en 2–4 minutos reales a 1x). Calendario: días, semanas, meses y años de juego.

---

## 11. Empleados y personalidades

Los Empirians no son simples estadísticas. Cada empleado tendrá progresivamente: nombre, apariencia, edad, habilidades técnicas y creativas, experiencia, especializaciones, personalidad, motivación, energía, ambición, relaciones profesionales, preferencias e historial laboral.

Personalidades de ejemplo: creativo, perfeccionista, veterano, ambicioso, bromista, investigador, organizado, impulsivo, mentor.

Pueden: aprender, especializarse, ascender, formar a compañeros, desarrollar relaciones, cambiar de empresa, convertirse en directores, crear nuevas tecnologías y **fundar empresas rivales**.

La empresa desarrolla una **cultura propia** según las decisiones del jugador. Motivación, ambiente, salarios, carga de trabajo y relaciones influyen en productividad y permanencia.

`[PROPUESTA]` Los rasgos de personalidad tienen expresión **visual** (forma de moverse, burbujas, frases, objetos personales en su escritorio) además de efecto jugable.

---

## 12. Mercado y competidores

Los productos no desaparecen tras el lanzamiento. Generan: ventas, suscripciones, usuarios, críticas, reputación, gastos de mantenimiento, necesidades de soporte, actualizaciones y oportunidades comerciales.

`[IMPLEMENTADO]` (0.19.0, D-067) **Juegos con identidad y recuerdos físicos:** caja y portada propias de cada juego (temática, nota, tamaño, actualizaciones), expuestas solas en estanterías y vitrinas en orden de lanzamiento; portada enmarcada del primer juego, cartucho de oro (diez juegos) y tablón de fans (primera actualización); versión, ventas y aniversarios en «Tus juegos».

`[IMPLEMENTADO]` (0.19.0, D-068) **Ideas del equipo:** surgen de lanzamientos, charlas entre amigos, curiosidad y comunidad; opcionales al planear (+techo, +trabajo; no dominante).

`[IMPLEMENTADO]` (0.17.0, D-064, `docs/PRODUCTS.md`) **Productos persistentes para videojuegos:** catálogo «Tus juegos», parches (arreglan bugs sin cambiar la nota), actualizaciones de contenido (pequeño relanzamiento con rendimientos decrecientes, máx. 2) y vida posterior contada con notas tranquilas (crítica tardía, comunidad, pocos pero fieles, despedida, abandonado). Suscripciones, usuarios, expansiones y secuelas siguen como `[FUTURO]`.

| Tipo | Factores propios |
|---|---|
| Videojuegos | Diversión, diseño, arte, rendimiento, comunidad, críticas, expansiones, secuelas |
| Aplicaciones | Utilidad, UX, compatibilidad, descubrimiento, retención |
| SaaS | Clientes, ingresos recurrentes, seguridad, soporte, escalabilidad, cancelaciones |
| Inteligencia artificial | Investigación, datos, precisión, costes computacionales, utilidad |
| Plataformas y redes sociales | Usuarios, comunidades, efectos de red, infraestructura, moderación |
| Herramientas y motores | Rendimiento, compatibilidad, documentación, licencias, ecosistema de desarrolladores |

Empresas rivales que evolucionan, lanzan productos, contratan talento, investigan y compiten. `[PROPUESTA]` Simulación **agregada** de competidores (estadísticas por empresa y segmento, no simulación individual de empleados rivales), con "personajes" visibles solo para rivales destacados.

Queremos un mundo que parezca vivo y cambie durante la partida.

`[PREGUNTA]` Q-003: ¿Línea temporal **histórica** (p. ej. empezar en los 80 y vivir la evolución de la industria) o **contemporánea/ficticia**? Afecta a contenido, tecnologías y la mecánica "evolución histórica de la industria".

---

## 13. Lanzamientos y recompensas

El lanzamiento es uno de los momentos más emocionantes. Los Empirians se reúnen y celebran. El jugador recibe: primeras críticas, ventas, usuarios, reacciones, noticias, resultados económicos, opiniones de clientes y propuestas de actualización.

El éxito no depende solo de una puntuación global de calidad: influyen mercado, precio, competencia, público objetivo, marketing y reputación.

`[IMPLEMENTADO]` (0.17.0, D-063) **Lanzamientos memorables:** banner «¡A la venta!», titular según el nivel del lanzamiento (fracaso, correcto, sorpresa, éxito; `systems/launch.ts`), nota que sube contando y, en un fracaso, la lección principal y «Aprender y seguir». Una decisión que llega al lanzar va primero; los resultados esperan.

Tras el lanzamiento: mantener, actualizar, expansiones, secuela, cambiar modelo de negocio, vender o licenciar, abandonar el mantenimiento.

`[PROPUESTA]` Secuencia de lanzamiento del MVP: botón grande "¡Publicar!" → los Empirians se reúnen alrededor del ordenador → cuenta atrás → primeras críticas aparecen una a una como tarjetas → contador de ventas → celebración (o decepción) acorde al resultado → objeto conmemorativo (caja del producto) aparece en la estantería.

---

## 14. Investigación y tecnologías reutilizables

Descubrir tecnologías, herramientas y capacidades. La investigación **no es solo un árbol de desbloqueos**: también surgen descubrimientos durante proyectos reales.

> Ejemplo: desarrollar un juego de estrategia permite crear un motor de simulación propio, reutilizable en otros juegos, licenciable a rivales o vendible como producto independiente.

Las tecnologías tienen: nivel de madurez, calidad, costes de mantenimiento, compatibilidad, potencial de reutilización y riesgo de obsolescencia. Cada empresa desarrolla una trayectoria tecnológica diferente.

`[IMPLEMENTADO]` (D-091, D-230) La investigación es un **mapa** de ramas y niveles. El **laboratorio** investiga solo: cuesta dinero, no tiempo del equipo, y sigue mientras se hacen juegos (una investigación cada vez).

---

## 15. El imperio como colección de recuerdos

`[CONFIRMADO]` (se conserva en el roadmap aunque no se implemente al principio).

Los logros se convierten en objetos visuales en la oficina: cajas coleccionables de cada juego publicado; iconos o piezas de exposición para aplicaciones; trofeos por premios; objetos conmemorativos de tecnologías importantes; fotografías del equipo en aniversarios; museo de la empresa con productos históricos.

Tras veinte años de partida, la oficina cuenta visualmente la historia del imperio.

`[PROPUESTA]` Incluir una versión mínima en la primera versión jugable: la caja del primer producto aparece en una estantería. Coste bajo, gran valor emocional, y valida la idea pronto.

---

## 16. Mecánicas especiales para el futuro `[FUTURO]`

No se descartan por quedar fuera del MVP:

- Momentos Decisivos contextualizados (surgen de situaciones reales de la simulación siempre que sea posible).
- Crisis jugables con decisiones encadenadas (pueden convertirse en pequeñas secuencias especiales de gameplay). Ej.: una app se vuelve viral, los servidores colapsan y hay que gestionar infraestructura, equipo, costes y comunicación con los usuarios.
- Contratos de clientes.
- Cambios de requisitos.
- Prototipos experimentales.
- Proyectos secretos.
- Productos que puedan probarse mediante pequeñas simulaciones.
- Rivalidades personales.
- Antiguos empleados que fundan empresas.
- Premios y ceremonias.
- Presentaciones de productos.
- Eventos tecnológicos.
- Museo de la empresa.
- Historial de productos.
- Colecciones de objetos.
- Genealogía de tecnologías.
- Evolución histórica de la industria.
- Adquisiciones.
- Fusiones.
- Divisiones empresariales.
- Plataformas y ecosistemas.
- Delegación a directores.
- Investigación avanzada.
- Expansión internacional.
- Diferentes caminos de éxito.
- Mapa visual de desarrollo con módulos y dependencias (§9.2).

---

## 17. Modos de juego

- **Carrera libre** `[FUTURO]` (modo principal): construir una empresa desde cero durante décadas sin final obligatorio. *La primera versión jugable es un fragmento de este modo.*
- **Escenarios** `[FUTURO]`: empresas y problemas predefinidos.
- **Desafíos** `[FUTURO]`: objetivos concretos (sobrevivir con poco presupuesto, producto rentable sin financiación externa…).
- **Sandbox** `[FUTURO]`: condiciones iniciales, dificultad, recursos y mercado personalizables.

`[CONFIRMADO]` Crecer hasta miles de empleados no es la única forma de éxito. Un pequeño estudio especializado puede tener una carrera satisfactoria.

`[PREGUNTA]` Q-004: ¿Existe la **bancarrota** (fin de partida) o se ofrece siempre una salida (préstamo, trabajo freelance, inversor)? `[PROPUESTA]` En carrera libre, la bancarrota existe pero con avisos tempranos y salidas narrativas (contrato de emergencia, préstamo, volver a trabajar para otros); en desafíos puede ser fin de partida.

---

## 18. Plataformas y modelo comercial

`[CONFIRMADO]` Objetivo: **Apple App Store y Google Play como videojuego premium**.

Preferencias iniciales `[CONFIRMADO]`:

- Una única base de código multiplataforma.
- Funcionamiento offline. Partidas guardadas localmente. Exportación e importación de partidas.
- Sin cuentas obligatorias. Sin servidores obligatorios. Sin anuncios. Sin compras integradas en la propuesta inicial.
- Interfaz adaptada a móviles. Posibilidad de versión web y escritorio.

`[PROPUESTA]` Orientación **horizontal** (candidata; validar en Fase 1 con prototipo en móvil real — D-011).

`[CONFIRMADO]` (D-043, 5.ª sesión) **Tres destinos con una sola base de código, una sola simulación y un solo guardado:**
- **Web, pensada primero para ordenador** (pantalla grande, ratón, teclado, sesiones largas) y también jugable en móvil y tableta con controles táctiles. `[IMPLEMENTADO]` v0.4.0: atajos de teclado, colocación con ratón, diálogos laterales que dejan ver la oficina, formularios en dos columnas; despliegue estático en Hostinger desde la rama `production-web` (D-044, `docs/DEPLOY_WEB.md`).
- **iOS y Android** nativas, más adelante, con Capacitor y las adaptaciones de cada plataforma.
- En ordenador la interfaz no debe parecer un móvil estirado; en móvil, la escena se prioriza en horizontal, con zonas seguras y botones grandes.

`[IMPLEMENTADO]` (0.48 candidata, D-212 a D-215, pendiente de confirmar; `docs/INTERFAZ.md`) **Interfaz rehecha, horizontal primero:**
una sola navegación en todos los tamaños (barra de secciones: Estudio, Juegos, Investigar, Industria, Negocio,
Decorar, Menú), secciones como paneles laterales que dejan ver la oficina y se deslizan (sin páginas), **Decorar
rehecho** (panel a la izquierda, catálogo con miniaturas, cambiar un mueble por otro con un toque, vista previa y
barra Girar · Cancelar · Comprar aquí) y un sistema visual más limpio con la misma identidad. En teléfono vertical se
mantiene una disposición compacta y una sugerencia de girar, una vez por sesión (D-213).

`[PREGUNTA]` Q-005: El dominio indicado es **empires.top**. ¿Es correcto o se refiere a **empires.top**? Uso pendiente (web del juego, versión web, presskit).

`[PREGUNTA]` Q-006: "EMPIRES" es un nombre muy genérico y existen títulos con "Empires" en las tiendas. Recomiendo una búsqueda de marcas y de disponibilidad en tiendas antes de invertir en logotipo/marketing (posible nombre comercial ampliado, p. ej. "EMPIRES: Little People, Big Ideas").

`[PREGUNTA]` Q-007: Idiomas de lanzamiento (¿español e inglés?). Precio objetivo. Clasificación por edades.

---

## 19. Arquitectura técnica

Ver `ARCHITECTURE.md`. La elección del motor visual está **pendiente de aprobación** (D-005).

Requisitos comunes `[CONFIRMADO]`: separación estricta simulación/visual; pruebas sin renderizar; estado serializable; guardado versionado; simulación reproducible con semillas (propuesta aceptada como requisito a considerar); sin IA generativa en tiempo real; mantenibilidad y rendimiento móvil; evitar complejidad prematura.

---

## 20. Producción de recursos voxel

Ver `ART_DIRECTION.md` §8–10. Sistema modular de personajes (cabezas, caras, peinados, cuerpos, camisetas, pantalones, calzado, gafas, barbas, accesorios) y catálogo modular de muebles.

---

## 21. Primera versión jugable (v0.1 "Primer Lanzamiento")

`[IMPLEMENTADO]` los 13 puntos son jugables (pendiente: prueba de juego del propietario y validación en móviles). `[CONFIRMADO]` (alcance definido por el propietario). El jugador puede:

1. Ver una habitación voxel.
2. Ver a su Empirian fundador.
3. Personalizar mínimamente su apariencia.
4. Observar animaciones básicas.
5. Pausar y acelerar el tiempo.
6. Crear un pequeño proyecto.
7. Elegir presupuesto y plazo.
8. Observar cómo trabaja el Empirian.
9. Ver burbujas de progreso, código y errores.
10. Tomar al menos una decisión con consecuencias reales.
11. Terminar y publicar el producto.
12. Recibir críticas o resultados comerciales básicos.
13. Guardar y recuperar la partida.

Debe sentirse como un pequeño videojuego, no como un dashboard. Objetivo: demostrar que observar a un Empirian construir software, decidir y publicar resulta divertido.

Especificación detallada y criterios de aceptación: `ROADMAP.md` (fases F1 y F2).

### 21.1 Guion de experiencia propuesto para v0.1 `[PROPUESTA]`

1. **Inicio**: pantalla de título con el Empirian saludando en su habitación.
2. **Creación del fundador** (≤ 60 s): nombre + 5 elecciones visuales con vista previa girando.
3. **La habitación**: el fundador pasea, se sienta, mira el ordenador. Un globo sugiere: "¿Y si hacemos nuestro primer juego?".
4. **Nuevo proyecto** (tarjetas ilustradas): nombre, tema (5–6 temas), tamaño (pequeño / mediano), presupuesto (ahorros disponibles), plazo (4–12 semanas) y foco (diseño ↔ técnica).
5. **Desarrollo**: el Empirian trabaja; burbujas de código, diseño, ideas y bugs. Barra de progreso compacta y fecha. Controles de tiempo.
6. **Momento decisivo** (pausa automática): p. ej. «¡Jefe! Se me ha ocurrido una mecánica genial, pero necesito dos semanas más». Opciones: aprobar (+calidad potencial, +tiempo, +coste), mantener plan, hacer versión sencilla (+bugs leves), posponer a una actualización (registra "promesa").
7. **Fase de pulido**: el jugador elige cuánto tiempo dedicar a pruebas (o publicar ya). Se ve cómo bajan los bugs conocidos.
8. **Lanzamiento**: celebración, críticas en tarjetas, ventas, dinero.
9. **Explicación**: "¿Por qué esta nota?" muestra 2–3 causas reales.
10. **Recuerdo**: la caja del juego aparece en la estantería. Guardado automático.
11. **Siguiente**: invitación a crear otro proyecto (el bucle se repite con el dinero ganado).

---

## 23. "A Living Studio": el estudio como mundo vivo `[CONFIRMADO]` (D-036)

El jugador deja de encadenar juegos: gestiona un estudio que evoluciona. Toda mecánica tiene representación en la oficina. Nada de paneles permanentes.

### 23.1 El fundador aprende `[IMPLEMENTADO]` (D-035, D-037)
- Habilidades: **programación, diseño, creatividad, gestión** y **especialización por tema**.
- Se aprende **haciendo**: programar sube programación, diseñar sube diseño, idear y pulir sube creatividad, planificar y cerrar proyectos o contratos sube gestión, trabajar en un tema da especialización en ese tema.
- Rendimientos decrecientes y techo: cada punto cuesta más que el anterior; no hay crecimiento infinito.
- Se percibe: burbuja de estrella y aviso al subir de nivel; ficha del Empirian con niveles.
- Ampliable a empleados, personalidades y equipos (F4).

### 23.2 Catálogo y personalización de la oficina `[IMPLEMENTADO]` (D-038)
- Catálogo de objetos como **datos**: id, nombre traducible, precio, tamaño en cuadrícula, categoría, requisitos, efectos, coste recurrente, modelo voxel.
- Categorías: ordenadores, escritorios, sillas, plantas, lámparas, cafeteras, pizarras, estanterías, decoración, sofás, tecnología, servidores (más adelante).
- **Comprar, colocar, mover, girar y vender** sobre cuadrícula, respetando colisiones y el acceso del Empirian. Táctil.
- Efectos con **contrapartidas y rendimientos decrecientes** (no apilar lo mismo; lo caro no siempre compensa): la silla ergonómica reduce la fatiga; la cafetera recupera energía pero cuesta dinero cada día; un ordenador potente acelera el trabajo técnico, no el diseño; la pizarra ayuda a diseñar; el sofá permite descansar; las plantas y la decoración mejoran el ambiente.
- Efectos explicados con palabras e iconos, no con estadísticas.
- `[FUTURO]` Garaje, estudio, oficina, edificio y campus (§3.3); servidores; objetos de pared; museo.

### 23.3 Empires Daily: noticias y tendencias `[IMPLEMENTADO]` (D-039)
- El mundo evoluciona solo, con el reloj y la semilla: **tendencias** de temas (empiezan, alcanzan un pico y desaparecen), **competidores ficticios** que publican juegos, **economía** con cambios moderados, **noticias tecnológicas** con efectos temporales, **resurgimientos** de temas antiguos.
- **Cada noticia corresponde a un cambio real** del estado simulado; no hay titulares decorativos.
- Anticiparse a una tendencia puede compensar; llegar tarde enfrenta a más competencia. Perseguir siempre la tendencia no debe ser lo óptimo.
- Se consulta desde el corcho de la oficina (y un pequeño botón); solo los acontecimientos importantes generan aviso.

### 23.4 Eventos dinámicos `[IMPLEMENTADO]` (1.er conjunto de 4 eventos, D-040)
- Disparados por el estado: proyecto, energía, calidad, economía, tendencias, reputación, productos anteriores, oportunidades externas.
- Cada evento: condiciones, frecuencia, opciones con consecuencias distintas y, cuando procede, **efectos diferidos** (programados y registrados en el registro causal). Base preparada para eventos encadenados.
- Ejemplos: creador de contenido que quiere una versión anticipada; competidor que anuncia un juego similar; cliente que descubre un error grave en un juego publicado; oferta de contrato; nueva tecnología; resurgimiento de un juego antiguo.

### 23.5 Actividades además de crear juegos
- `[IMPLEMENTADO]` (D-041) **Contratos externos** (primera actividad alternativa): ingresos previsibles a cambio de tiempo, esfuerzo y compromisos; penalizaciones por retraso; dan experiencia.
- `[FUTURO]` Investigación tecnológica (F6), mantenimiento y actualizaciones, expansiones y secuelas, portabilidad a plataformas, descanso y formación, ferias, gestión de productos antiguos (venta, licencia).

### 23.6 Productos con vida propia
- `[IMPLEMENTADO]` (1.ª parte) Ventas residuales tras el lanzamiento y resurgimientos vinculados a las noticias.
- `[FUTURO]` Comunidad/usuarios, mantenimiento, actualizaciones, expansiones, secuelas, valor comercial, venta o licencia; tocar la caja de la estantería para ver la historia del producto y actuar sobre él.

### 23.7 Economía `[CONFIRMADO]` (D-034)
Primero usos para el dinero (equipamiento, costes recurrentes, formación, investigación, mantenimiento, contratación, expansión) y después equilibrio conjunto. Debe seguir siendo viable un estudio pequeño y rentable; sin cadenas de compras obligatorias.

`[IMPLEMENTADO]` Primera revisión conjunta (LS.9, D-042): sin estrategias dominantes; el dinero se acumula a largo plazo y los grandes usos (contratación, ampliación) llegan con F4 (pregunta Q-011).

## 24. "Growing Together": de desarrollador solitario a estudio `[CONFIRMADO]` (5.ª sesión)

El fundador deja de estar solo. Es la siguiente gran etapa y también la forma de dar **usos con sentido al dinero** (Q-011): sueldos, puestos de trabajo, ampliaciones, equipamiento. No se recortan ingresos de forma arbitraria.

### 24.1 Contratar al primer Empirian `[IMPLEMENTADO]` (D-046)
- Candidatos generados por la semilla, cada uno con nombre, aspecto, habilidades (programación, diseño, creatividad, gestión), un **rasgo de personalidad** y un **sueldo** pedido. Más habilidad, más sueldo.
- Hace falta un **puesto libre** (escritorio con ordenador y silla): la oficina limita el tamaño del estudio y el catálogo cobra sentido.
- La entrevista se ve en la oficina: el candidato entra, saluda y espera. Contratar o no es una decisión con consecuencias; despedir cuesta ánimo y reputación.
- Implementado: tarjeta de candidatos con cara, habilidades, rasgo explicado con palabras y sueldo; si no hay puesto, acceso directo al modo decoración; el contratado aparece en la oficina, celebra y se sienta en su escritorio. `[FUTURO]` El candidato entrando por la puerta para la entrevista.

### 24.2 Empleados vivos `[CONFIRMADO]` (base `[IMPLEMENTADO]`: rasgos, sueldo, energía y ánimo propios)
- Aprenden haciendo con el mismo modelo que el fundador (§23.1), tienen **energía y ánimo propios**, cobran **cada semana** y pueden cansarse, alegrarse o desanimarse.
- Los rasgos tienen efecto y expresión visual (p. ej. *perfeccionista*: menos bugs y más lento; *noctámbulo*: rinde más con crunch y se agota antes; *sociable*: mejora el ánimo de los demás; *curioso*: aprende más rápido). Ningún rasgo es siempre mejor.

### 24.2b Relaciones en el equipo `[IMPLEMENTADO]` (E.3, D-056)
- Cada pareja tiene un **vínculo** (−100…100) que solo cambia por hechos: charlar en los descansos (más con alguien sociable, menos con un perfeccionista; dos curiosos conectan), trabajar juntos (solo hasta "buen equipo"), lanzar juegos juntos (un éxito une; un fracaso distancia, salvo a los amigos), perder una discusión (distancia) o llegar a un acuerdo (acerca), y el crunch (desgasta).
- De ahí surgen **amistad**, **buen equipo**, **respeto** (éxitos compartidos), **mentoría** (alguien claramente mejor en su habilidad principal enseña al otro; cada dos días se sientan juntos y quien aprende progresa más rápido hasta casi alcanzarle), **tensión** y **rivalidad**.
- **Efectos pequeños y con tope:** coordinación del equipo ±5 %, ánimo ±0,3 al día, aprendizaje del aprendiz. Los amigos charlan más; quienes tienen tensión no charlan entre sí; las discusiones salen donde la relación es más débil. La tensión se suaviza sola con el tiempo: nunca hunde el estudio.
- **Se ve:** corazones, nube o libro sobre los dos cuando cambia la relación; sesiones de mentoría; sección "Con el equipo" en la ficha (como mucho 3 líneas) y recuerdos en la Historia con ambos.

### 24.3 Trabajo en equipo `[IMPLEMENTADO]` (coordinación GT.3; reparto D-054)
- Reparto del trabajo (programar, diseñar, probar) entre los Empirians; la coordinación tiene **rendimientos decrecientes**: dos personas no son el doble de rápidas.
- Cada Empirian va a su puesto y se le ve hacer su parte.
- **Papeles** (Equipo → Reparto de tareas): Auto, Diseño, Código o Pruebas. Los especialistas son algo más rápidos, pero el juego necesita su mezcla de diseño y código; el de Pruebas encuentra y arregla bugs mientras se construye y hace que los demás cometan menos, a cambio de construir menos. Compensa en juegos grandes o con plazos ajustados, no en los pequeños y holgados.
- `[FUTURO]` Reparto automático por fases e investigación/mantenimiento como papeles cuando haya equipos grandes y productos persistentes.

### 24.4 Oficinas más grandes y nuevas ubicaciones `[CONFIRMADO]`
- Habitación → garaje → estudio: más espacio, más puestos, más ambiente y más coste mensual. Mudanza visible (cajas, oficina nueva vacía que se amuebla).
- `[IMPLEMENTADO]` (Prerelease 1, D-132) Cuatro etapas — habitación (12×9), estudio, sede y edificio propio — cada una con sus ventanas, acabados y luz. El estudio **propone** mudarse cuando lo necesita y puede pagarlo con holgura; se puede aceptar, aplazar o rechazar sin que insista. Los muebles sueltos se llevan, se guardan (y se colocan gratis después) o se venden; escritorios, premios, museo, equipo y relaciones vienen siempre. `[FUTURO]` el garaje como etapa intermedia y la mudanza con cajas visibles.

### 24.4.1 Editor de mobiliario y puestos personales `[IMPLEMENTADO]` (Prerelease 1, D-133)
- El editor vive **dentro de la oficina**: una barra fina arriba y un panel bajo y plegable abajo; la cámara encuadra la habitación entre ambos, de modo que siempre se ve lo que se está decorando.
- **Deshacer y rehacer** de varios niveles (hasta 50 pasos) con el dinero exacto; **duplicar** muebles con lo que llevan, sin solaparse nunca.
- **Un puesto para cada Empirian**, que se puede reasignar (intercambio) y **personalizar** con dos objetos y una alfombrilla. Un escritorio propio cansa un poco menos (más con el objeto favorito); es un detalle, no una estrategia.
- Las mesas conservan a su dueño al moverse, girarse, cambiar de modelo o mudarse; vender una mesa en uso reubica a su dueño. Nadie queda sin puesto ni con un puesto que no existe.
- Táctil: arrastrar la silueta para moverla, tocarla para girarla. `[FUTURO]` objetos de escritorio que se ganan (regalos, recuerdos de lanzamientos), fotos reales del equipo en el marco.

### 24.4.2 Catálogo de muebles ampliado `[IMPLEMENTADO]` (Prerelease 1, D-134)
- 79 piezas: mesas y sillas de varios estilos, portátil, archivador, taquillas, impresora, papelera, relojes, pósteres y cuadros, corcho y muro de ideas, alfombras, plantas, lámparas, sofás y cápsula de siesta, nevera y barra de espresso, mesa de cocina, futbolín, pinball, consola ficticia, equipo de música y vitrina.
- Algunas mejoran comodidad, productividad, descanso, creatividad, ambiente o **relaciones** (canal «social»: las charlas acercan más). Efectos pequeños, la mejor pieza de cada tipo es la que cuenta, y lo que funciona sin parar cuesta mantenimiento.
- El equipo grande llega con oficinas grandes (estudio, sede). `[FUTURO]` variantes de color de cada pieza, muebles de temporada, piezas ligadas a las marcas ficticias de hardware.

### 24.4.3 «Lo que hemos aprendido» `[IMPLEMENTADO]` (Prerelease 1, D-135)
- El equipo aprende de la experiencia: géneros, funcionalidades y combinaciones que funcionan, compañeros con los que todo sale mejor, lo que la crítica repitió (pruebas, prisas, código) y si la promoción vendió.
- Siempre con los juegos que lo respaldan y con un nivel de confianza (intuición, parece, comprobado); algunas conclusiones son provisionales. Nunca porcentajes ni fórmulas; la información de contratos sigue siendo clara.
- Los Empirians lo comentan tras un lanzamiento y lo recuerdan al planificar el siguiente juego. `[FUTURO]` aprendizajes sobre precio, plataformas y editoras; comentarios en bocadillo dentro de la oficina; ocultar poco a poco las pistas explícitas del plan (encaje de funcionalidades) a medida que el estudio aprende.

### 24.5 Otros tipos de software `[CONFIRMADO]`
- Primero **aplicaciones** y **herramientas**, con factores de éxito propios (utilidad, estabilidad, soporte) distintos de los juegos (diversión, novedad, encaje del tema). Se amplía después con F7.

### 24.6 Productos persistentes `[CONFIRMADO]`
- Mantenimiento, actualizaciones y parches; los usuarios esperan arreglos; abandonar un producto tiene consecuencias. Tocar la **caja de la estantería** abre la historia del producto y sus acciones (se une a §23.6).

### 24.7 Reglas de la etapa
- Todo con representación en la oficina; nada de tablas empresariales.
- Mantener las ideas anteriores (§23, F4–F10); lo que no entre se queda en `[FUTURO]`.
- Reequilibrar la economía con `economy.report.ts` cuando existan sueldos y ampliaciones.

## 25. "More Life, More Fun": un estudio con vida e historia `[CONFIRMADO]` (6.ª sesión)

Diversión, personalidad y claridad por delante de la complejidad. Conservar la estética voxel.

### 25.1 La pausa congela el mundo `[IMPLEMENTADO]` (D-047)
Al pausar, los Empirians, las burbujas, el confeti y las pantallas se quedan exactamente como estaban; la interfaz, la cámara y la decoración siguen funcionando; al reanudar todo continúa sin saltos.

### 25.2 Recuerdos `[IMPLEMENTADO]` (D-048)
El estudio recuerda sus momentos importantes (primer éxito, primer fracaso, contrataciones, grandes decisiones, hitos…), ligados a personas y productos. Se consultan desde la estantería y los trofeos; cada caja de producto cuenta su historia.

### 25.3 Logros y desbloqueos `[IMPLEMENTADO]` (1.er conjunto, D-048; 39 logros en Prerelease 1, D-129)
Logros opcionales que desbloquean decoraciones especiales. Desde Prerelease 1 hay 39 en ocho categorías, seis secretos (se ven como «?») y ninguno exige repetir una acción muchas veces. Nunca bloquean mecánicas básicas; se puede disfrutar siendo pequeño o creciendo. `[FUTURO]` Colecciones, tecnologías, especializaciones y retos.

### 25.4 Personalización de oficina `[CONFIRMADO]`
Colores de paredes y suelo, variantes de muebles, zonas de descanso y ocio con sinergias sencillas, objetos de personalidad. Distinguir lo estético de lo funcional; decorar nunca es obligatorio.

### 25.5 Empirians más personales `[CONFIRMADO]`
Cambiar aspecto, nombre y apodo del fundador y de los empleados; más peinados, ropa y accesorios; la personalidad se ve en la oficina (reacciones, manías) y tiene consecuencias jugables.

### 25.6 Momentos con más vida `[CONFIRMADO]`
Eventos contextuales nuevos (idea experimental, negociar un encargo, conflicto en el equipo, responder a una crítica, aprovechar una tendencia, feria, oportunidad inesperada) que dependen del estado real, con consecuencias diferidas y sin interrumpir en exceso.

## 26. "A World Alive": vida, variedad, tutorial y diversión `[CONFIRMADO]` (7.ª sesión)

Que EMPIRES sea divertido desde el primer minuto, que la oficina parezca viva y que cada partida cuente una historia distinta. Principio: un videojuego con personalidad, no un simulador lleno de números.

### 26.1 Tutorial integrado `[IMPLEMENTADO]` (D-049)
Una bienvenida, no una obligación: guía contextual que acompaña con acciones reales, se puede omitir, se puede repetir desde Ayuda y recuerda el progreso en la partida.

### 26.2 Oficina viva `[IMPLEMENTADO]` (1.ª versión, D-050)
Rutinas con propósito según energía, ánimo, personalidad y muebles: café, descanso, charlas, estiramientos, celebraciones, reacciones a malas noticias. Deterministas, con efectos moderados y congeladas en pausa.

### 26.3 Personalidades que se notan `[IMPLEMENTADO]` (hábitos AW.B, ficha AW.C)
Cada rasgo se expresa con gestos, burbujas y comportamientos reconocibles, sin estereotipos rígidos. La ficha muestra nombre, apodo, aspecto, personalidad, estado, habilidades, tarea y una pequeña biografía, con el personaje visible.

### 26.4 Identidad del estudio y de los personajes `[IMPLEMENTADO]` (D-051)
Colores de paredes y suelos, nuevos muebles, rincón de bebidas; editar aspecto, nombre y apodo sin tocar progresión ni historia.

### 26.5 Variedad en los proyectos y eventos que generan historias `[CONFIRMADO]` (funcionalidades y prototipos `[IMPLEMENTADO]`, D-053; primeros eventos de historia `[IMPLEMENTADO]`, D-055)
Más decisiones durante el desarrollo (funcionalidades, prototipo, alcance, deuda técnica, pruebas, comentarios, tendencias, lanzar o retrasar) y eventos contextuales con consecuencias, reflejados en la Historia del estudio, con límites de frecuencia.
- **Eventos de historia `[IMPLEMENTADO]`:** idea de un empleado, el cliente pide cambios, feria de videojuegos, crítica influyente, discusión en el equipo y petición de formación. Pregunta quien está implicado (su retrato, su mano levantada), cada opción cambia algo medible, y queda en la Historia y en la ficha de las personas implicadas.
- **Deuda técnica `[IMPLEMENTADO]` (F3.4, D-057):** las prisas dejan parches en el código. Se acumula al programar (el crunch la duplica, el ritmo tranquilo la reduce a la mitad; la experiencia, los perfeccionistas y un equipo bien avenido la moderan). Hace la programación más lenta, aumenta los bugs y baja un poco la nota, siempre con tope, y el 40 % pasa al siguiente juego. Se ve en palabras: código sólido, con parches o frágil.
  - **Atajo** (con equipo; lo propone quien mejor programa): menos trabajo ahora y más deuda. Gana cuando el juego no llega a tiempo y pierde a lo largo de varios juegos.
  - **Base sólida:** un poco más de trabajo ahora y un 10 % menos en el siguiente juego.
  - **Revisión del código** cuando hay mucha deuda: reescribir, arreglar lo urgente o seguir así (que pasa la deuda al siguiente juego).
- **Idea de alcance `[IMPLEMENTADO]` (F3.2, D-058):** si quedan huecos de funcionalidad, a mitad de producción la persona más creativa propone añadir la que mejor encaja (o la que llega a más gente si el tema está de moda): añadirla, añadirla con una semana más o seguir con lo planeado. Una sola propuesta de equipo por proyecto (esta o el atajo de código). **`[IMPLEMENTADO]` D-237:** si tras añadirla no queda una cuarta parte del plan para pulir, añadir sin más tiempo es un sprint forzado (más fallos, equipo cansado) y la opción lo avisa; la semana extra cuesta expectación que se nota.
- **Progresión `[IMPLEMENTADO]` (D-062, `docs/PROGRESSION.md`):** el estudio empieza pequeño (tema, enfoque, plazo y decoración sencilla) y va descubriendo herramientas al alcanzar hitos reales, con un aviso breve, una pequeña celebración y un recuerdo.
- **Tipos de proyecto `[IMPLEMENTADO]` (D.4, D-060):** sin modos separados. Un juego pequeño de un equipo pequeño es **indie**: poco riesgo, y si la idea está redonda destaca. Un juego mediano con varias funcionalidades es **ambicioso**: más expectación y más exigencia (fenómeno o decepción). Los **encargos** dan ingresos previsibles, y los clientes bien atendidos vuelven y pagan más; uno defraudado tarda en volver.
- **Decisiones conectadas `[IMPLEMENTADO]` (D-061):** la experiencia reduce el riesgo oculto, un prototipo validado convence, la deuda trae bugs que pesan en la fama, las relaciones mejoran la coordinación y reducen la deuda.
- **Fama del estudio `[IMPLEMENTADO]` (F3.8, D-059):** además del prestigio, jugadores y clientes recuerdan la **calidad**, el **cumplimiento** y la **innovación** del estudio, contados con palabras en la Historia. Pesa lo reciente, se olvida poco a poco y siempre se puede recuperar. Cambia un poco la paciencia de la crítica con los fallos, el interés inicial de un juego nuevo y las condiciones de los clientes.
- `[IMPLEMENTADO]` (0.21.0, D-070) Un juego antiguo vuelve a estar de moda. `[FUTURO]` comentarios de usuarios y recortar funcionalidades por decisión propia (D.3).

### 26.6 Pequeñas satisfacciones `[CONFIRMADO]`
Animaciones discretas para los hitos; audio opcional y silenciable.

`[IMPLEMENTADO]` (0.18.0, D-066) Primera identidad sonora procedural (Web Audio, sin archivos): interfaz, compras, colocación, desbloqueos, publicaciones, celebraciones, teclados y ambiente; volumen general, efectos, ambiente y silencio.

## 27. "Build Your Own Empire": la oficina como identidad (14.ª sesión)

### 27.1 Calidad de vida `[IMPLEMENTADO]` (0.21.0, D-071)
Cámara con zoom suave, desplazamiento, órbita suave, «ver de cerca», «seguir» y «vista general» (también táctil y en pausa); deshacer el último cambio de decoración; avisos agrupados.

### 27.2 Decisiones pendientes `[IMPLEMENTADO]` (0.21.0, D-070)
«Oficina o proyecto» y «un juego antiguo vuelve a estar de moda».

### 27.3 Oficina funcional e identidad `[IMPLEMENTADO]` (0.22.0, D-072)
- **Acabados nuevos:** paredes de ladrillo, hormigón, blanco, bosque y coral; suelos de hormigón pulido, espiga, baldosa blanca, madera oscura y ajedrez. Solo estéticos.
- **Muebles con uso:** mesa de reuniones (las charlas del equipo se hacen a su alrededor, frente a frente), rincón de la tele (descansar viendo algo), lámpara de arco, armario alto. La recreativa y la consola se **juegan**, la estantería se **lee**, la vitrina se **mira**.
- **Interacciones reales:** cada objeto con uso tiene su punto de interacción, con la postura de ese uso (jugar, leer, ver la tele) y orientado al objeto; comprobado con geometría real que ni la cabeza ni el cuerpo atraviesan el mueble. **Reservas:** un punto lo usa una sola persona a la vez.
- **Zonas que surgen de los muebles:** rincón de juegos, zona de reuniones, biblioteca, zona de descanso, office de café, jardín interior, zona de trabajo: aparecen cuando hay cosas relacionadas juntas, con su nombre flotando sobre la oficina en el modo decoración.
- **Estilo de la oficina, combinable:** industrial, acogedor, retro, moderno, minimalista o creativo, a partir de los muebles, las paredes y el suelo («acogedor e industrial»). **Descriptivo, sin efecto económico** (D-072: un «bonus de estilo» se convertiría en la única forma correcta de decorar).
- `[FUTURO]` Iluminación por zonas, muebles especializados por papel (banco de pruebas, escritorios de arte), estilos con sonido ambiente propio.

### 27.4 Secuelas y sagas `[IMPLEMENTADO]` (0.23.0, D-073)
Un juego que gustó puede tener secuela: empieza con fans y algo de trabajo hecho, pero la crítica la compara con el original; cada entrega nueva atrae a menos gente si no mejora. La saga queda en la historia del estudio. `[FUTURO]` Identidad del estudio por sus sagas, recopilatorios y remasterizaciones; estudios rivales con sus propias sagas (bloque 6).

### 27.5 La industria: rivales y premios `[IMPLEMENTADO]` (0.24.0, D-074, D-075)
Cuatro estudios con estilo, prestigio, sagas propias, éxitos y fracasos, en «La industria» del Empires Daily. Cada año, los Empires Awards premian por méritos reales; la estatuilla va a la oficina y el premio aparece en «Tus juegos».

### 27.6 Empleados con historia `[IMPLEMENTADO]` (0.24.0, D-076)
Trayectoria por años y talento, aniversarios celebrados y un sueño personal que el estudio puede cumplir. `[FUTURO]` Proyectos favoritos, preferencias creativas que influyan en el ánimo.

### 27.7 Luz del día `[IMPLEMENTADO]` (0.24.0, D-077)

### 27.8 Identidad, legado y clásicos `[IMPLEMENTADO]` (0.25.0, D-078)
El estudio se define por lo que hace («Quiénes somos»); ocho ambiciones de legado continúan los objetivos del HUD en la partida larga; los grandes juegos que perduran se vuelven clásicos.

### 27.9 La industria madura `[IMPLEMENTADO]` (0.25.0, D-079)
Desde el segundo año la crítica pide más y los rivales mejoran, poco a poco y explicado.

### 27.10 Juego avanzado: destinos para el dinero `[IMPLEMENTADO en parte]` (0.26.0: grandes producciones D-080, sede D-081, instalaciones y prestigio D-082)
Medido: el dinero se acumula sin uso a partir del tercer año. Propuestas, por orden de dependencia: (1) ✅ proyectos de gran alcance («grande», con equipo mínimo, presupuesto alto y plazo largo; solo configuración, UI y equilibrio); (2) ✅ una tercera oficina más grande (la sede; varias salas siguen en `[FUTURO]`); (3) colaboraciones con un rival (proyecto compartido abstracto); (4) proyectos simultáneos (requiere `activeProjectId` → lista y repartir el equipo: cambio de arquitectura y de formato de guardado; hacer el último).

### 27.11 Marketing, promesas y la Empires Expo `[IMPLEMENTADO]` (0.27.0, D-083, D-084)
Anunciar un juego (una vez) con campaña y una promesa que la gente recuerda; o callar y sorprender. Cada año, la Expo: presentarse a lo grande, con un puesto, ir a ver o no ir.

## 28. "The Next Generation" (17.ª sesión)

### 28.1 Primera hora más tranquila `[IMPLEMENTADO]` (0.28.0, D-085)
### 28.2 Identidad creativa y críticas con personalidad `[IMPLEMENTADO]` (0.28.0, D-086)
> **D-231 `[IMPLEMENTADO]`:** el público y la dirección pesan de verdad:
> - cada público es un mercado distinto: familias = muchos compradores que lo quieren más barato; exigentes = pocos, que pagan más y siguen comprando;
> - cada dirección es una apuesta con coste y premio: accesible gana con prisa, profunda con tiempo, experimental es una apuesta;
> - la pantalla de crear juego muestra sus efectos (▲ ▼ ◆) y el resumen, «Lo que os jugáis».
### 28.3 Ediciones especiales `[IMPLEMENTADO]` (0.28.0, D-087)
### 28.4 Juegos favoritos `[IMPLEMENTADO]` (0.28.0, D-088)
### 28.5 Dos equipos: un juego y otra actividad a la vez `[IMPLEMENTADO]` (0.29.0, D-089)
> **D-227 `[IMPLEMENTADO]`:** «Dos equipos» se ve en la ventana del equipo (no plegado), en dos columnas con quién está en cada equipo y qué hace; dice siempre el siguiente paso («Darle un juego», «Darle un encargo»). El panel del proyecto invita a formar el segundo equipo cuando aún no hay nadie.
Prioridades por equipo siguen `[PROPUESTA]`.

## 29. "Beyond Limits" (18.ª sesión)

### 29.1 Dos juegos a la vez `[IMPLEMENTADO]` (0.30.0, D-090)
El segundo equipo puede hacer su propio juego junto al principal: cada uno con su presupuesto, sus decisiones y su lanzamiento; los dos se ven en el HUD. Los juegos del estudio hechos a la vez y lanzados con menos de 60 días de diferencia se reparten a los jugadores (explicado en el historial): espaciar los lanzamientos es una decisión real.

### 29.2 Investigación y tecnología propia `[IMPLEMENTADO]` (0.30.0, D-091)
Siete herramientas propias que resuelven problemas concretos (riesgo de ciertas funcionalidades, errores, coordinación, públicos). Dinero y trabajo reales; a veces salen a medias y se pueden refinar; tienen mantenimiento. Solo rentan si encajan con los juegos que hace el estudio.

### 29.3 Finanzas del estudio `[IMPLEMENTADO]` (0.31.0, D-092)
Libro de cuentas por año y categoría, ventana de finanzas desde el dinero del HUD, cierre anual con impuesto sobre el beneficio y revisión salarial en cada aniversario.

### 29.4 Catálogo grande y ayuda progresiva `[IMPLEMENTADO]` (0.31.0, D-093)

### 29.5 Historia de la industria y línea del tiempo `[IMPLEMENTADO]` (0.32.0, D-094)
Los premios de cada año quedan en la historia de la industria. La ventana de la historia muestra el estudio año a año: juegos, el mejor, beneficio, premios (nuestros y de los rivales) y recuerdos.

### 29.6 Música ambiental procedural `[IMPLEMENTADO]` (0.33.0, D-095)
Música original compuesta en tiempo real que acompaña el ánimo del estudio: tranquila, concentrada, tensa cerca de la fecha, más lenta al final del día. Volumen propio.

### 29.7 Comunidad de jugadores `[IMPLEMENTADO]` (0.33.0, D-096)
Los buenos juegos dejan jugadores fieles que compran los lanzamientos, se alegran o se enfadan con lo que publica el estudio, piden cosas y, una vez al año, pueden reunirse con el equipo.

**Fans `[IMPLEMENTADO]` (D-238).** La comunidad se muestra como los **fans** del estudio: empiezan en 0 y siempre están a la vista, junto al dinero. Llegan con cada juego que se publica. Lo que más cuenta es la calidad y las críticas; después, cuánta gente lo juega (con rendimiento decreciente: son una comunidad, no unidades), el género, el márketing, lo pulido que sale y el ánimo de la comunidad. Un juego malo hace que algunos se vayan, y solo se dispersan si el estudio pasa meses sin publicar. Tienen peso en la partida: compran los lanzamientos, y sus hitos (100, 1 000, 5 000…) hacen que los juegos nuevos empiecen con más interés. Con 300 piden cosas y admiten encuentros. Cuando llegan, el contador cuenta hacia arriba con un «+N», y cada hito se celebra. Está preparado para que otras partes de la progresión dependan de los fans en el futuro.

### 29.8 Editoriales `[IMPLEMENTADO]` (0.33.0, D-097) — retiradas del plan del juego en D-226
> **D-226:** el titular ve que «no tiene sentido»; el plan ya no ofrece editoriales. Los tratos de partidas antiguas se respetan hasta el final. Los encargos de clientes y la recompra de derechos siguen.
Un adelanto y promoción a cambio de una parte de las ventas: liquidez y seguro frente a un fracaso, caro en un éxito.

### 29.9 Pendiente de esta petición `[PROPUESTA]`
Superproducciones (más allá de D-080), museo físico en la oficina, ampliación más allá de la sede. Ver `docs/CONTINUAR_DESARROLLO.md` y §30.

## 30. "Road to Alpha" (19.ª sesión)

> 0.35.0 (D-101): las editoriales de §29.8 ya no ofrecen adelantos de ~0 € tras fracasos: «Ahora no le interesa». `[IMPLEMENTADO]`

### 30.1 Las funcionalidades cuestan de verdad (R-017) `[IMPLEMENTADO]` (0.34.0, D-098)
Alcance según encaje con el tema y con rendimientos decrecientes (**`[IMPLEMENTADO]` D-237:** una función neutra aporta poco y una fuera de lugar resta y la crítica lo nota), integración entre funcionalidades (trabajo y errores), expectativas de una producción ambiciosa relativas al propio estudio.

### 30.2 Plataformas ficticias `[IMPLEMENTADO]` (0.34.0, D-099)
PC, consola de salón, portátil y una plataforma emergente; cada una con sus jugadores (géneros, tamaños), su mercado y su vida. Aparecen con el tercer juego. Al planear un juego se eligen sus plataformas (hasta tres), con palabras: "les encanta", "les interesa", "poco público", su coste y si es juego de lanzamiento.

### 30.3 Multiplataforma, exclusivas y adaptaciones `[IMPLEMENTADO]` (0.34.0, D-099)
Cada plataforma de más es una adaptación (trabajo, errores, kits, certificación, lanzamiento, licencia); los públicos se solapan. Una exclusiva la paga y la destaca el fabricante, a cambio de un año sin otras versiones. Un juego publicado puede adaptarse después a otra plataforma (trabajo de soporte): un lanzamiento nuevo, más pequeño cuanto más viejo es el juego, salvo los clásicos.

### 30.4 Generaciones de plataformas `[IMPLEMENTADO]` (0.34.0, D-099)
Tres generaciones a lo largo de unos 25 años, graduales: cada plataforma crece, se mantiene, decae y se retira; las nuevas llegan anunciadas en Empires Daily. En la Expo todavía no se presentan plataformas `[PROPUESTA]`.

## 31. «v0.36: una economía con sentido» (20.ª sesión)
### 31.1 Árbol de investigación por ramas `[IMPLEMENTADO]` (0.36.0, D-102)
Ocho ramas con herramientas de nivel 1 y 2. Las de nivel 2 abren posibilidades (géneros, aspectos, banda sonora, motor, kit de adaptación, QA automatizado, superproducciones), no solo números.
### 31.2 Especialidad del estudio `[IMPLEMENTADO]` (0.36.0, D-103)
Se ve en el Daily, en los recuerdos, en los juegos que juegan a esa baza y en los candidatos.
### 31.3 Demasiadas manos `[IMPLEMENTADO]` (0.36.0, D-104)
Crecer pide juegos más grandes o un segundo equipo; la producción nunca baja al sumar gente.
### 31.4 Superproducciones `[IMPLEMENTADO]` (0.36.0, D-105)
Gran inversión, equipo y sede, hasta un año, encrucijada estratégica, expectativas relativas al estudio, hito o decepción memorables.
### 31.5 Recuerdos de grandes momentos `[IMPLEMENTADO]` (0.36.0, D-106)
### 31.6 Eras de la industria `[IMPLEMENTADO]` (0.36.0, D-107)
Garaje, online y mundos: cada década premia algo distinto, sin recortar lo anterior.
### 31.7 Pendiente de esta petición `[PROPUESTA]`
- Museo físico con vitrinas por juego que muestren hechos concretos (premios, hitos, decepciones) al pasar el ratón.
- Ediciones especiales y relanzamientos con límite por juego basado en su historia, no infinitos.
- Conexiones con la comunidad (peticiones que abren investigación).
- Eventos visuales de era en la oficina (pósteres, maquetas).
- Financiación de superproducciones con editoriales.

## 32. «Gran ciclo: calidad, profundidad y vida propia» (21.ª sesión, 0.37.0)
### 32.1 Créditos de cada juego `[IMPLEMENTADO]` (0.37.0, D-108)
Cada hora de trabajo se acredita a quien la hizo. Los créditos se ven en los resultados y en la ficha («Sus juegos»).

Dependen de ellos:
- el orgullo o el escozor de cada persona;
- su sueño cumplido;
- su juego favorito;
- su biografía.

Trabajar en el género soñado da algo más de ritmo, explicado en el registro causal.
### 32.2 Explicaciones por causa real `[IMPLEMENTADO]` (0.37.0, D-108)
Cada cambio del techo de calidad se explica por lo que lo causó: visuales, banda sonora, especialidad, presupuesto, pulido o recortes de una superproducción, o una decisión durante el desarrollo. Antes todo se explicaba como «la gran idea».
### 32.3 Sello indie `[IMPLEMENTADO]` (0.37.0, D-109)
Un estudio reconocido recibe propuestas de equipos pequeños y puede financiarlas. Es una apuesta con pérdidas reales: a ciegas se pierde dinero de media; en los géneros que conoce, el estudio sabe leerlas.
### 32.4 Reacciones según la historia de cada Empirian `[IMPLEMENTADO]` (0.37.0, D-110)
Reaccionan a:
- ascensos;
- un juego de su género soñado o la secuela de su favorito;
- el recelo tras un fracaso del mismo género;
- los cambios de equipo, incluidos tres en un mes.

Siempre con gestos y burbujas, nunca con ventanas.
### 32.5 Sonido de los momentos clave `[IMPLEMENTADO]` (0.37.0)
Empezar un proyecto, terminar la producción, un premio, una tecnología, una oficina mayor y un fracaso. Los fracasos tienen un sonido amable, nunca una sirena.
### 32.6 Noticias que no contradicen la partida `[IMPLEMENTADO]` (0.37.0)
El juego del rival anunciado por un acontecimiento entra en su catálogo. Una prueba comprueba cada noticia de tres carreras largas en el momento de publicarse.
### 32.7 Ideas de esta petición sin implementar `[FUTURO]`
- **Acuerdos comerciales:**
  - condiciones de contrato negociables;
  - acuerdos de distribución;
  - derechos de explotación (vender una franquicia antigua);
  - dependencia de una editorial (fidelidad con más adelanto, pero exigencias crecientes);
  - financiación de superproducciones con editoriales.
- Objetos del museo con vitrinas por juego; pósteres de era en la oficina.
- Rivales que reaccionan a nuestros éxitos (copiar un género, fichar a alguien).

## 33. «El negocio, la competencia y el legado» (22.ª sesión, 0.38.0)

Todo provisional hasta que el propietario lo juegue (D-112…D-118).

### 33.1 Juegos por encargo y derechos [IMPLEMENTADO] (D-112)
- **El encargo:** una editorial encarga un juego con género, tamaño, nota pactada y plazo. Paga la producción y una tarifa en dos partes, más un extra si se llega a la nota.
- **Riesgos:** el retraso descuenta, y una entrega floja cuesta reputación y la confianza del cliente.
- **Derechos:** el juego es del cliente: ventas, secuelas, ediciones y adaptaciones.
- **Después:** el cliente puede encargar la secuela de un juego que le fue bien, y a los dos años se pueden recuperar los derechos de un juego con buena nota.
- **Dónde se ve:** en «¿Qué hacemos?» → «Acuerdos», con cada condición y la comparación con lo que dejaría un juego propio de ese tamaño.

### 33.2 Otros territorios [IMPLEMENTADO] (D-113)
- **Los territorios:** Nordia, Solmar y las Islas Coral, cada uno con su tamaño y sus géneros favoritos.
- **Las dos vías:**
  - con distribuidor: adelanto que se recupera, parte de las ventas, promoción, plazo, expectativa y exclusiva;
  - por cuenta propia: costes ahora, todo para el estudio, menos alcance.
- **Coste común:** las dos vías ocupan al equipo con la adaptación.
- **Acogida:** estable donde aman el género; incierta en el resto.

### 33.3 Condiciones de las editoriales [IMPLEMENTADO] (D-114)
- Fecha de entrega: cada semana tarde sube la parte de la editorial.
- Exclusiva de Orbit: 180 días sin adaptaciones.
- [FUTURO] Participación en decisiones (la editorial opina en las encrucijadas) y características obligatorias (pide multijugador, por ejemplo).

### 33.4 Rivales que recuerdan y reaccionan [IMPLEMENTADO] (D-115)
- **Cómo evolucionan:** especialidad, referente de género, rachas y estancamientos, cambio de rumbo tras fracasos y pérdida de brillo.
- **Reacción al jugador:** el grande entra en el terreno del jugador; el pequeño lo evita.
- **Dónde se ve:** en la ventana «Los otros estudios» (desde el Daily), con el motivo de cada cambio.
- **Garantías:** las noticias salen de su catálogo y de su registro, y nunca copian al jugador.
- [FUTURO] Rivales que crecen o encogen en plantilla, compras y fusiones entre estudios, y fichajes de Empirians por rivales.

### 33.5 Museo y legado [IMPLEMENTADO] (D-117, D-118)
- **Las piezas:** salen de hitos reales, con nombre, motivo, origen, fecha y quién estaba. Se exponen en las vitrinas de la sala del museo, y quien participó en un hito se emociona al verlo.
- **Reconocimiento tardío:** un juego modesto puede ser redescubierto, solo con un motivo (se atrevió, su saga triunfó, su género volvió) y como mucho uno al año.
- [FUTURO]
  - Varias salas temáticas.
  - Visitas de fans.
  - Préstamo de piezas a exposiciones.
  - Aniversario de un juego con edición especial automática propuesta.

### 33.6 Finanzas [IMPLEMENTADO]
- Lo que dejó cada juego: ingresos frente a producción y horas del equipo, aproximadas.
- Inversiones: investigación, sello indie y territorios.
- Ambas aparecen plegadas en la ventana de finanzas.

### 33.7 Más público para los juegos grandes [IMPLEMENTADO] (D-116)
- Un juego grande llega a 3,0 veces el público de uno pequeño (antes 2,6): una apuesta que a veces compensa en 5 años.

### 33.8 Personas: lo que ya existía y lo que queda
- **Ya existe:** relaciones por experiencias reales (amistad, buen equipo, respeto, mentor y aprendiz, tensión, rivalidad amistosa), rangos con ascensos celebrados (D-110), biografías y juegos favoritos.
- [FUTURO]
  - Jubilación y despedida de veteranos (el modelo no tiene edad: requiere diseño).
  - Responsables de equipo con efectos propios.
  - Especialistas que enseñan a otros fuera de la relación de mentor.
  - Mods y contenido de la comunidad.

## 34. «Actualización de mejoras y correcciones» (0.41.0)
Encargo del titular tras jugar a Prerelease 1. Todo provisional hasta que lo pruebe (D-137 a D-143).

### 34.1 Fondos al producir, préstamo y números rojos `[IMPLEMENTADO]` (D-137)
Empezar un juego, contratar, investigar o mudarse exige dejar una reserva de dos semanas de gastos; el plan dice cuánto faltaría o cuánto quedará. Ya no hay bancarrota automática: en números rojos el equipo se desanima, una tarjeta explica cuatro salidas (encargos, vender derechos, préstamo, recortar) y un préstamo del banco (cuotas semanales, una vez cada vez) da margen cuando hace falta. Cubre Q-004 de forma provisional.

### 34.2 Lanzamiento sin fecha y botón «Publicar» `[IMPLEMENTADO]` (D-138)
Al llegar la fecha se puede publicar, retrasar o seguir **sin fecha** hasta pulsar «Publicar». Los sueldos siguen corriendo, el interés se enfría y los contratos con fecha mantienen sus penalizaciones.

### 34.3 Reseñas variadas `[IMPLEMENTADO]` (D-139)
Cada medio tiene su carácter (entusiasta, exigente, ensayístico, de diversión) y comenta aspectos concretos del juego (gráficos, sonido, jugabilidad, historia, innovación, contenido) coherentes con su nota, sin repetir las frases del juego anterior.

### 34.4 Veintidós temas nuevos en trece familias `[IMPLEMENTADO]` (D-140)
De 8 a 30 temas, que se abren con la experiencia. Cada uno tiene su encaje con funcionalidades, público, plataformas y territorios, y una lección de familia.

### 34.5 Mudanzas con requisitos visibles `[IMPLEMENTADO]` (D-141)
Botón «Mudanza» en Decorar, con aviso cuando la siguiente oficina está al alcance; requisitos de hito, juegos, dinero y una pausa de 60 días entre mudanzas, siempre alcanzables jugando.

### 34.6 Distribuciones por zonas y edificios más amplios `[IMPLEMENTADO]` (D-142)
Pestaña «Distribución» con tres disposiciones (por zonas, planta abierta, escritorios a la pared) y cinco zonas (trabajo, reuniones, descanso, entretenimiento, exposición); gratis, reversible y sin quitar a nadie su escritorio. Estudio 17×13, sede 23×17, edificio propio 29×19 (ampliados por D-222, §34.6.1). `[FUTURO]` distribuciones guardadas por el jugador y zonas pintadas a mano.

### 34.6.1 Oficinas mucho más grandes y salas con paredes `[IMPLEMENTADO]` (1.ª versión, D-222, `docs/OFICINAS.md`)
> **D-223:** las salas con paredes y puertas salieron del juego a petición del titular (las partidas guardadas recuperan lo que costaron). Siguen los edificios grandes, la capacidad, las zonas listas y las distribuciones. Lo que sigue sobre salas queda como historia y como `[FUTURO]` si vuelven con una función.
- **Edificios:** estudio 20×15 (6 personas), sede 30×22 (12) y edificio propio 40×28 (20); el cuarto sigue igual. Mismos precios y alquileres. Las partidas guardadas crecen al cargar sin mover nada.
- **Oficina llena:** se dice cuántas personas caben y qué edificio viene después.
- **Salas** (Decorar → Zonas → Salas, desde el estudio):
  - 8 tipos: desarrollo, reuniones, dirección, investigación, descanso, servidores, diseño y pruebas, recepción;
  - tres tamaños, y paredes de tabique, de cristal o sin paredes;
  - paredes a media altura con puerta, compartidas entre salas y unidas a las del edificio;
  - suelo del color de su tipo y una lista de lo que tiene y lo que le falta.
- Sin bonificaciones por ahora.
- `[FUTURO]` funciones de cada sala cuando haya sistemas detrás (reuniones, investigación, servidores, prensa), varias plantas y el resumen de la oficina con sus salas.

### 34.7 Crear el juego por pantallas `[IMPLEMENTADO]` (D-143)
El plan se recorre por pasos (juego, producción, contenido, lanzamiento, resumen) con Atrás y Siguiente, la línea del plan y la estimación siempre a la vista y un resumen final con «Cambiar» en cada parte.

## 35. «Oficinas, progresión, equipos y economía» (0.42.0)
Encargo del titular tras jugar a 0.41.0. Todo provisional hasta que lo pruebe (D-144 a D-150).

### 35.1 Ordenadores con estrellas y mejora desde el escritorio `[IMPLEMENTADO]` (D-144)
Veinte modelos de 1 a 5 estrellas, cada uno con su aspecto, que salen a la venta con la experiencia del estudio. Desde un escritorio o desde la ficha de un Empirian se cambia su ordenador; lo viejo se recupera a medias.

### 35.2 Los Empirians trabajan en su sitio `[IMPLEMENTADO]` (D-145)
Caminos que respetan las sillas ajenas, reintentos con espera y paseos (café, descanso, pizarra) con calma: durante el trabajo, la mayoría están sentados en su mesa.

### 35.3 Calendario «Año N — Día D» `[IMPLEMENTADO]` (D-146)
Todas las fechas se leen por año y día del año.

### 35.4 Factura semanal y banco `[IMPLEMENTADO]` (D-147)
Un día de pago por semana con sueldos, oficina, vida y préstamos, desglosado en Finanzas y avisado si no llega. Tres préstamos distintos, hasta tres a la vez, con interés según el historial y devolución anticipada.

### 35.5 Progresión por hitos `[IMPLEMENTADO]` (D-148)
Varios juegos pequeños antes de los medianos, varios medianos (uno bueno) antes de una gran producción; ordenadores, mudanzas, plataformas y dirección también más espaciados. Los requisitos se dicen con cifras concretas, sin mensajes artificiales.

### 35.6 Gestión de equipo y recursos humanos `[IMPLEMENTADO]` (D-149)
Sueldo con deslizador (lo justo según el trato de cada uno), peticiones de subida y de ascenso (aceptar, negociar, rechazar), primas, ascensos a sénior y líder, avisos antes de que alguien se vaya, reuniones mensuales (comida, charlas, repaso), huecos del equipo con el candidato que los cubre, comparación al contratar y al despedir, crecimiento de habilidades e historia de cada persona. Ligero a propósito: cada herramienta cuesta algo y ninguna domina.

### 35.7 Herramientas sin uso `[IMPLEMENTADO]` (D-151)
Una herramienta propia que ninguno de los últimos 3 juegos aprovecha cuesta 30 € al día por persona en licencias, además de su mantenimiento. La investigación solo compensa para las herramientas que el estudio necesita. El panel de Investigación y la factura semanal dicen qué herramienta está sin uso y cuánto cuesta.

## 36. «Mesas, Estatua de Nico y mascotas» (0.43.0)
Encargo del titular. Todo provisional hasta que lo pruebe (D-152 a D-154).

### 36.1 Importar y exportar entre dispositivos `[IMPLEMENTADO]` (D-154)
La partida viaja entera en un archivo `.empires`; en móvil se comparte con la hoja del sistema. Al importarla se abre en pausa.

### 36.2 Mesas con objetos encima `[IMPLEMENTADO]` (D-152)
Mesas con superficie útil y objetos pequeños que se colocan sobre ellas apuntando a la mesa; se mueven con ella y nunca se pierden.

### 36.3 Estatua de Nico `[IMPLEMENTADO]` (D-154)
Decoración de exposición: Nico, el caniche toy caramelo del titular, sentado en su pedestal.

### 36.4 Mascotas `[IMPLEMENTADO]` (D-153)
Nico (activo), Lucky (cariñoso), Bigotes (arisco) y Garfield (bueno) viven en la oficina: pasean, exploran, visitan al equipo, juegan entre ellas, se estiran, descansan y duermen en rincones y sofás, cada una a su manera (los perros trotan y galopan; los gatos andan con la cola alta y saltan). Se las acaricia, se las llama por su nombre, se las sigue con la cámara y se las cuida desde el menú «Mascotas». Contentas alegran el ambiente; cuestan un poco de comida al día.

Juguetes, premios, camas, comederos y persona favorita: implementados en 0.44.0 (§37).

**Funcionalidades futuras de mascotas `[FUTURO]`:** más mascotas; un juguete o una cama favoritos que la mascota lleve consigo; paseos fuera de la oficina.

## 37. «Cuidado de mascotas» (0.44.0)
Encargo del titular. Todo provisional hasta que lo pruebe (D-155, D-156).

### 37.1 Juguetes `[IMPLEMENTADO]` (D-155)
Pelota y cuerda para los perros (dos perros tiran de la cuerda a la vez), ratón para los gatos, ovillo para todos. Las mascotas van a jugar solas; el botón «Jugar» de la ficha las manda a su juguete favorito. El juguete se mueve mientras juegan.

### 37.2 Premios `[IMPLEMENTADO]` (D-155)
Uno por semana: piden, se lo comen y se alegran un rato. No es obligación ni castigo, y no da dinero ni productividad.

### 37.3 Camas `[IMPLEMENTADO]` (D-155)
Pequeña y grande para perros, cama de gato; cada mascota usa la que le cabe y duerme sobre el cojín. Nunca dos en la misma.

### 37.4 Cuencos de comida y agua `[IMPLEMENTADO]` (D-155)
Decorativos y funcionales: comen y beben a su hora (Garfield, encantado). Sin hambre ni sed.

### 37.5 Persona favorita `[IMPLEMENTADO]` (D-155)
El cariño crece poco a poco cuando una mascota pasa tiempo cerca de alguien. Después lo busca, descansa a su lado y aparece en su ficha. Bigotes tarda mucho más y sigue sin venir cuando se le llama.

### 37.6 Caracteres y rutinas `[IMPLEMENTADO]` (D-155)
Nico curioso y juguetón; Lucky muy cariñoso y activo; Bigotes independiente, arisco y observador; Garfield tranquilo, bueno y algo perezoso. Cada uno encadena sus actividades a su manera (Garfield come y se echa la siesta; Bigotes vigila desde una pared).

## 38. «Base sólida» (0.45.0)
Encargo del titular. Consolidación: decisiones con consecuencias, guardados para partidas largas y experiencia móvil. Todo provisional hasta que lo pruebe (D-157 a D-164).

### 38.1 Decisiones con consecuencias `[IMPLEMENTADO]` (D-157, D-158)
Un detector juega cada opción de cada decisión con varias semillas y marca las huecas y las que ganan siempre. Corregidas: guardar la gran idea para el próximo juego (ahora se guarda de verdad), refactorizar a fondo (para al equipo y mueve la fecha), la mesa pequeña de la feria (fans cara a cara) y mantener la visión (mejores críticas, menos alcance). Informe: `docs/balance/decisions-0.45.txt`.

### 38.2 Una sola palabra por nota `[IMPLEMENTADO]` (D-161)
Malo, Flojo, Correcto, Muy bueno, Excelente: la misma palabra para la misma nota en todas las pantallas. La prensa sigue opinando con su voz.

### 38.3 HUD para móviles pequeños `[IMPLEMENTADO]` (D-162)
En 400 px o menos: día dentro del dinero, objetivo como estrella y número, pausa/continuar y menú de velocidad.

### 38.4 Iconos que dicen lo que son `[IMPLEMENTADO]` (D-162)
Nombre bajo cada botón las tres primeras sesiones, al pasar el ratón y con pulsación larga. Investigación es un matraz; las ideas, una bombilla.

### 38.5 Bandeja de avisos `[IMPLEMENTADO]` (D-162)
Campana y Diario: los últimos 30 avisos, sin repetidos, en tres niveles; tocar uno lleva a lo que trata.

### 38.6 Panel del proyecto `[IMPLEMENTADO]` (D-162)
Lo importante arriba (fecha, calidad, bugs y lo que opina quien lo lleva); el interés en palabras con flecha; los detalles, plegados. Publicar un juego sin terminar es una acción secundaria que explica lo que se pierde.

### 38.7 Accesibilidad `[IMPLEMENTADO]` (D-163)
Tres tamaños de texto, movimiento reducido (sigue al sistema) y estados con símbolo además de color.

### 38.9 Interfaz simplificada: la oficina primero `[IMPLEMENTADO]` (D-169 a D-174, [PROPUESTA])
La oficina y los Empirians son los protagonistas; la interfaz acompaña.
- **Barra en una fila:** dinero y día, pausa y velocidad, y abajo el proyecto o la acción principal. En ordenador, cuatro destinos con nombre: **Estudio** (Equipo, Tecnología, Finanzas, Mascotas), **Juegos** (Catálogo, Diario, Competencia, Historia), **Decorar** y **Menú**. En móvil, un solo botón **Menú** con un lanzador de baldosas.
- **Una sola llamada de atención:** un aviso flotante a la vez (los demás esperan o van a la bandeja) y como mucho un punto en la barra.
- **Cada ventana responde primero a «¿cómo voy?»** con una acción principal; lo demás, en apartados plegados que dicen qué contienen (cerrados al principio, recordados en el navegador).
- Ninguna función se ha quitado: el mapa de dónde está cada cosa está en `docs/UX_SIMPLIFICACION.md` §4. Revisa parte de 38.3–38.6 (la campana, los nombres temporales de iconos y el objetivo salen de la barra).

### 38.10 Pulido tras partidas reales `[IMPLEMENTADO]` (D-177 a D-182, [PROPUESTA])
Hallazgos y pruebas en `docs/PULIDO.md`.
- El tutorial ya no se atasca en un paso de «mirar alrededor».
- Los avisos de progreso de un juego se sustituyen en lugar de llegar tarde.
- «Comprar un escritorio» lleva a los escritorios.
- Los créditos recuerdan a quien se fue.
- El aviso de agotamiento dice quién y qué hacer.
- El catálogo pliega los juegos antiguos.

### 38.8 Fuera de 0.45 `[FUTURO]`
Se conservan para versiones futuras, sin dependencias añadidas: D5 ventanas laterales generalizadas; D6 decoración estacional y vistas exteriores; D7 cámara de momentos; F1 dinastía; F2 dioramas de los juegos creados; F3 plataforma tecnológica propia; F4 invención de géneros; F5 campus visible; F6 postal del estudio. Tampoco hay visitantes ni estaciones nuevas: primero hay que medir el rendimiento en móviles reales (`docs/DEVICE_TESTING.md`).

## 39. Progresión tecnológica e industria del hardware `[IMPLEMENTADO]` (D-183 a D-192, [PROPUESTA])
Diseño completo, árbol y medidas en `docs/HARDWARE.md`.

### 39.1 Árbol ampliado y etapas `[IMPLEMENTADO]` (D-183, D-184)
- Cuatro ramas nuevas (Hardware, Plataforma, Periféricos, Empresa) y un nivel 3. Cada tecnología desbloquea algo concreto.
- No basta el dinero: requisitos previos, oficina mínima, 8 juegos propios y tiempo de investigación.
- Cuatro etapas del estudio, anunciadas una vez a partir de hechos (seis desde D-198, §40.3).

### 39.2 Generaciones `[IMPLEMENTADO]` (D-185)
- G1–G6, con envejecimiento gradual y piezas que se abaratan.
- Una consola conserva la generación de su diseño.

### 39.3 Motores `[IMPLEMENTADO]` (D-189)
- Básico, Vértice licenciado, o propio con versiones que envejecen y se actualizan.
- El motor propio se puede licenciar a rivales si supera a Vértice.

### 39.4 Consolas propias `[IMPLEMENTADO]` (D-186, D-190)
- Diseñador en 4 pasos con ficha en vivo y previsión.
- Desarrollo largo pagado cada semana, con juegos de lanzamiento y cancelación posible.
- Lanzamiento con lote y campaña; la primera consola se celebra (pantalla, confeti, museo, laboratorio con el prototipo).
- Regalías, exclusivas, fondo para desarrolladores, precio y retirada.

### 39.5 Mercado y rivales `[IMPLEMENTADO]` (D-187, D-188, D-191)
- Públicos con reparto logit y opción de no comprar; antigüedad; coste de la línea.
- Sin dinero no se fabrica.
- Hanami, Pocketeer, Cumulo, PixelForge y Nimbus diseñan, lanzan, fracasan y salen del negocio por su cuenta.

### 39.6 Interfaz `[IMPLEMENTADO]` (D-192)
- Juegos › Industria y Estudio › Hardware, progresivas.
- Bloque del motor en Tecnología; elección de motor en el asistente.

### 39.7 Fuera de esta actualización `[FUTURO]`
- «Modo exigente» opcional (Q-016).
- Compatibilidad hacia atrás con efecto propio en el catálogo: la tecnología existe y desbloquea la opción, pero su efecto es modesto.
- Periféricos vendidos aparte.
- Que los rivales elijan el motor del estudio por algo más que su calidad.

## 40. Economía, progresión y desbloqueos `[IMPLEMENTADO]` (D-193 a D-199, [PROPUESTA])
Diseño, tablas y medidas en `docs/ECONOMIA.md`.

### 40.1 Economía que importa siempre `[IMPLEMENTADO]` (D-193, D-194, D-196)
- Las ventas dependen de la recepción, en una escala donde un juego no paga un año.
- El mercado madura: lo pequeño rinde menos con las eras y lo grande más.
- La tecnología envejece: el motor cubre la expectativa de cada generación.
- Las finanzas separan gastos fijos y puntuales y dan una previsión del mes.

### 40.2 Conocimiento y especialidad `[IMPLEMENTADO]` (D-197)
- La experiencia de la empresa por familia de juegos y en gráficos, hardware, plataformas, producción y marketing.
- Efectos pequeños y acotados.
- Especialidad por familia; tecnologías y temas que se abren por experiencia.
- Bloque «Conocimiento del estudio» en Tecnología, con lo que da cada nivel y cómo crece.

### 40.3 Seis etapas `[IMPLEMENTADO]` (D-198)
- Pequeño estudio independiente, estudio en crecimiento, empresa profesional, compañía tecnológica, gran empresa e imperio tecnológico.
- Cada una sale de hechos visibles y dice qué falta para la siguiente.

### 40.4 Mascotas `[IMPLEMENTADO]` (D-195)
- Caras de adoptar (2 800–4 500 €) y baratas de mantener (1–2 € al día).

### 40.5 Rivales que progresan `[IMPLEMENTADO]` (D-199)
- Motor propio, licencia, retraso o herramientas sencillas según su estilo.
- Titulares en cada generación; el camino de cada uno en su ficha.

### 40.7 La fama exige y la fórmula cansa; temas avanzados por experiencia `[IMPLEMENTADO]` (D-200, D-201, [PROPUESTA])
- Con mucha fama solo los juegos buenos la mantienen. El listón de la reputación sube de 5 a 8 a partir de reputación 60.
- Repetir tema entre los últimos 5 juegos resta nota desde la segunda generación, y se explica en las reseñas.
- Los temas avanzados piden de 10 a 24 juegos, o experiencia en su familia, que los abre mucho antes.

### 40.6 Fuera de esta revisión `[FUTURO]`
- Objetivos caros a largo plazo contra la saturación tardía (R-021).
- Umbrales de temas más altos, con la experiencia como vía principal (R-022).
- Oficina que cambia de aspecto con el conocimiento y la especialidad. Hoy cambia con las mudanzas de sede (D-132) y con el laboratorio y el museo del hardware (D-186); esta revisión no ha añadido nada visual.

## 41. Notas del titular tras jugar en el iPhone (D-203)
Treinta y tres cambios en ocho bloques, aplicados en orden. Las soluciones concretas están en DECISIONS (D-204 en adelante, [PROPUESTA]).

### 41.1 Fallos `[IMPLEMENTADO]` (D-204)
- Subir el sueldo siempre funciona; solo bajarlo espera una semana.
- Si un botón no puede hacer lo que pides, el motivo aparece debajo de él, con cómo arreglarlo. Vale para cualquier ventana.
- La oficina sigue el tamaño real de la pantalla al girarla, también con ventanas abiertas.
- Las fichas de personaje y de mascota paran el tiempo; al cerrar vuelve la velocidad anterior. Dar un premio o jugar con una mascota deja correr el tiempo para verlo.
- Junto al dinero se lee «Año 4 · Día 212».
- Los avisos duran lo que se tarda en leerlos; los importantes esperan un toque; todos se pueden releer en la bandeja.

### 41.2 Equipo y sueldos `[IMPLEMENTADO]` (D-205)
- Sin negociar: los sueldos suben solos cuando alguien vale claramente más, y cada aniversario con el coste de la vida (3 % al año). Un aviso discreto agrupa las subidas de cada paga y dice el motivo.
- Despedir, subir el sueldo a mano, primas, reuniones y ascensos siguen igual. Un ascenso pedido se responde sí o no.
- Irse es raro y siempre por un motivo que se ve: mal pagado o muy desanimado. Primero avisa, con el motivo, la fecha a partir de la que podría irse y un botón que lo arregla en su ficha. Hay cuatro semanas de margen.

**Trabajadores menos exigentes `[IMPLEMENTADO]` (D-239).** El equipo no pide atención cada pocos días:
- **Lo que sienten que valen** sigue a lo justo poco a poco, a lo largo de semanas. Subir de nivel o que el estudio se haga famoso no los vuelve descontentos de golpe.
- **El estudio paga solo.** Cada aniversario hay una revisión: lo que valen ahora, algo por antigüedad y algo más si han tenido un buen año. Entre revisiones solo hay un ajuste si alguien se siente claramente por debajo. Con poco dinero en el banco, la revisión espera, y lo entienden durante un tiempo.
- **Los problemas van por niveles, con tiempo:**
  - Primero, una pista en su ficha.
  - A las dos semanas, un aviso discreto, que agrupa a todos los que estén igual.
  - A las seis semanas, urgente: podría irse cuatro semanas después.
  - Arreglarlo (pagar lo justo o una charla) lo resuelve al momento.
- **El ánimo baja a la mitad de velocidad de lo que sube.**
- **Un ascenso pedido queda abierto hasta que se responde.** Hay un solo recordatorio y un pequeño peso mientras espera; nunca se vuelve a pedir una y otra vez.
- **El cansancio de varios se avisa en un solo mensaje.**
- **Sigue habiendo profundidad.** Pagar poco a propósito, un mal ambiente o no responder sigue teniendo consecuencias, más tarde y en proporción. Pagar bien sube el ánimo y el rendimiento.

### 41.3 Decoración para el dedo `[IMPLEMENTADO]` (D-206)
- Se arrastra una pieza con el dedo y se suelta donde va; unas baldosas verdes marcan dónde cabe.
- Girar, guardar, vender y deshacer, a mano, para cualquier pieza.
- Al colocar algo, lo que hace sube en palabras desde donde cae (sin números).
- Seis zonas listas de unas cuatro piezas (descanso, reuniones, rincón creativo, juegos, mesa doble, mascotas), con su precio total. Usan lo guardado primero y después cada pieza se mueve por separado.
- La tarjeta de la guía se aparta de lo que pide tocar.

### 41.4 Crear y cuidar juegos `[IMPLEMENTADO]` (D-207)
- La creación va por pantallas que caben enteras en cualquier pantalla, con «−» y «+» en lugar de barras. Las listas largas pasan página con ‹ ›.
- Lo primero: «Juego nuevo» o «Secuela». La secuela rellena mundo y nombre.
- El ordenador enseña todo lo que se puede hacer ahora, con lo recomendado primero y el motivo.
- «Cuidar un juego» (parche, DLC, adaptación, reediciones) dice, para cada juego, lo que aporta, lo que cuesta y lo que tarda.
- Parches, DLC y adaptaciones solo para juegos del último año; los clásicos se reeditan aparte.
- Cuidar los juegos da algo menos de dinero que hacer juegos nuevos, pero mucha más fama.
- Cuando un juego deja de venderse llega un aviso discreto con su resumen: gráfica y beneficio o pérdida. Se puede releer en «Tus juegos».

### 41.5 Progresión de los años 1 a 5 `[IMPLEMENTADO]` (D-208)
- Cada año trae algo nuevo de verdad: plataformas y encargos de editoras en el año 2, otros territorios en el 3, el sello indie en el 4 y la superproducción en el 5 (además de su hito de siempre).
- Cinco tamaños con nombres crecientes: Minijuego, Pequeño, Mediano, Gran producción y Superproducción. El plan explica cada uno. El minijuego es rápido y barato, pero vende poco y cuenta como medio juego para los hitos.
- Los encargos de clientes crecen con el estudio: trabajos y clientes más grandes para equipos grandes, con la misma paga por trabajo.
- Las tecnologías se presentan cuando quedan a tu alcance: «Nueva tecnología: X. Con esto podrás…», y el ordenador también las enseña.

### 41.6 Tutorial y guía `[IMPLEMENTADO]` (D-209)
- La guía regala la primera pieza de decoración (hasta 600 €): basta con elegirla y colocarla. Se puede omitir.
- Cuando acaba, vuelve una vez en cada hito (primera mudanza posible, tecnologías, consolas, segundo equipo) y con «Llévame» te lleva al sitio.
- El Estudio muestra una lista corta de tareas; cada una lleva a lo que pide.

### 41.7 Interfaz sin desplazamiento `[IMPLEMENTADO]` (D-210)
- Ninguna ventana se desplaza: si no cabe, pasa páginas («‹ 2 / 3 ›»), con el título y los botones principales siempre a la vista.
- Ningún botón por debajo de 44 px, también con ratón; el texto no se ha reducido.
- «‹ Volver» a la ventana de la que venías; la × cierra todo. Se conserva la página, la pestaña y el plan de un juego cerrado sin empezar.

### 41.8 Personajes `[IMPLEMENTADO]` (D-211)
- El traje es una prenda más; algunos candidatos con cabeza para la gestión llegan con él.
- Un sitio sencillo para añadir personajes contratables hechos a mano (`docs/PERSONAJES.md`). El juego no trae ninguno.

## 42. Ajustes de interfaz y creación de juegos `[IMPLEMENTADO]` (D-216, [PROPUESTA])
- **Presupuesto:** una barra gruesa que se pulsa o se arrastra desde cualquier punto, con ratón o dedo; la cantidad
  cambia mientras se desliza. − y + en los extremos.
- **Enfoque y plazo, como el presupuesto** `[IMPLEMENTADO]` (D-240): las tres barras son el mismo control. El enfoque va de Diseño (coral) a Tecnología (verde), con la parte de cada uno en los extremos. El plazo lleva un cuadro por semana, coloreado por lo que dice la estimación (muy corto, justo, razonable, de sobra), y rellenos hasta la semana elegida.
- **Barra de secciones:** cada botón en su recuadro.
- **Nombres:** 5 ideas por temática (20 por temática), «Otras ideas», nombre libre. Lo ya usado en la partida no se
  vuelve a proponer. Las secuelas proponen el nombre con número romano (II, III…), editable.
- **Cuadros de pared:** el póster y el corcho son muebles: se mueven por las paredes, pasan a la otra pared, se
  cambian, se guardan o se venden; nunca sobre una ventana. Nueva categoría «Cuadros» con un paisaje enmarcado.
  Decoración pura (sin efectos).
- **Muebles tapados:** tocar otra vez la pieza seleccionada elige la que hay detrás.

## 42.1 Decisiones que se aprenden `[IMPLEMENTADO]` (D-241, [PROPUESTA])
- **El precio, siempre; el resultado, con la experiencia.** La primera vez que pasa algo (un rival anuncia un juego parecido, una gran idea, un atajo técnico…), el estudio solo sabe lo que cuesta cada opción.
- **Con la experiencia:** después aparece qué puede tocar cada opción (calidad, fallos, interés, equipo…), sin decir hacia dónde. Las opciones ya elegidas enseñan uno de sus efectos, o dos con más experiencia; nunca todos.
- **Memoria:** el estudio recuerda la última vez: qué eligió, en qué juego y qué nota sacó. Lo que funcionó en un juego de piratas puede no servir en uno de cocina.
- Se guarda con la partida; las partidas antiguas recuerdan lo que vivieron sus juegos.

## 43. Comprar estudios rivales `[IMPLEMENTADO]` (D-218, [AUTÓNOMA])

Un objetivo caro y con historia para los años tardíos (R-021). Desde el quinto año, cada uno de los cuatro rivales se puede comprar desde Negocio → Competencia.
- El precio depende de cuánto vale: el tipo de estudio, su prestigio, la industria y su momento. Uno que pierde brillo sale barato.
- Solo vende a un estudio más famoso que él.
- Una vez comprado sigue haciendo sus juegos con su personalidad; cada lanzamiento deja una parte de lo pagado, más cuanto mejor sea la nota. Mantenerlo cuesta cada año.
- Ya no se mete en el género estrella del jugador.
- Se puede vender pasados seis meses, nunca por todo lo que vale.
- Es una apuesta: bien elegido, suma un poco a largo plazo; mal elegido, o comprado a costa de otros planes (consolas), pierde dinero. Cifras en `ECONOMIA.md` §5.8.

## 22. Contradicciones y tensiones identificadas

| # | Tensión | Propuesta de resolución |
|---|---|---|
| T1 | "Personalizar prácticamente todo" vs. "no veinte paneles / accesible" | Desbloqueo progresivo de áreas, valores por defecto inteligentes, delegación y modo avanzado opcional. |
| T2 | Simulación profunda y oculta vs. "el jugador debe comprender las causas" | Registro causal + explicaciones narrativas; incertidumbre en estimaciones, no en las explicaciones a posteriori. |
| T3 | Estética voxel con cabeza cúbica vs. originalidad respecto a Minecraft/LEGO | Proporciones propias (cabeza ≈ 45 % de la altura), caras como calcomanías expresivas, rasgos distintivos documentados en `ART_DIRECTION.md` y revisión de originalidad. |
| T4 | Voxel 3D (personalización, ángulos) vs. rendimiento móvil | Escena pequeña, cámara fija, mallas optimizadas, presupuestos de rendimiento y validación en dispositivos en Fase 1. |
| T5 | Tiempo continuo + eventos que pausan vs. ritmo fluido | Clasificación de eventos y preferencias de notificación; límite de pausas automáticas por periodo. |
| T6 | Educativo vs. no ser un curso | Aprender por consecuencias y explicaciones breves opcionales ("¿Sabías que…?"), sin lecciones obligatorias. |
| T7 | Visión de imperio global vs. proyecto de desarrollo incremental con recursos limitados | Roadmap por fases pequeñas; cada fase entrega algo jugable; la visión completa se conserva en `[FUTURO]`. |
| T8 | Mecánicas tipo Game Dev Tycoon vs. originalidad | Evitar replicar sistemas distintivos (p. ej. combinaciones tema/género con puntuación de encaje fija, deslizadores por fase idénticos). Diseñar desde nuestros pilares: consecuencias, módulos, personas. |
| T9 | Tecnologías/empresas reales (valor educativo) vs. riesgo de marcas | Ficción inspirada en lo real (Q-002). |

## 37. Notas del titular del 29-12 (D-223 a D-227)

### 37.1 Ventas a la vista `[IMPLEMENTADO]` (D-224)
Una tarjeta en la esquina de la oficina con los juegos a la venta: lo que dejó cada uno la última semana (con flecha si sube o baja), lo que lleva en total y el total de la semana. Tocar un juego abre sus resultados; se pliega a una línea; se aparta cuando hay una ventana abierta o en Decorar.

### 37.2 Ventas más largas `[IMPLEMENTADO]` (D-225)
Tras el lanzamiento, un juego sigue vendiendo poco a poco mucho más tiempo (cola 0,965 por semana, antes 0,93): de media ~84 semanas. Los resultados lo dicen («sigue vendiendo poco a poco: X € la última semana» y, al final, «Ya no se vende: N semanas en las tiendas»). Medidas en `docs/ECONOMIA.md` §5.10.

### 37.3 Fuera salas, paredes y editoriales `[IMPLEMENTADO]` (D-223, D-226)
Ver §34.6.1 y §29.8.

### 37.4 Segundo equipo claro `[IMPLEMENTADO]` (D-227)
Ver §28.5.

## 38. Pedidos del titular del 31-12: decisiones y actividades durante el desarrollo (D-232 a D-236)

### 38.1 Opciones que no se pueden elegir lo dicen `[IMPLEMENTADO]` (D-232)
Una opción de una decisión que no está disponible ahora (por ejemplo, por falta de dinero) se ve distinta y dice por qué. Si se toca, se hace clic o se pulsa su número, responde con ese motivo, en lugar de ser un botón mudo.

### 38.2 Ventas con tendencias `[IMPLEMENTADO]` (D-233)
El panel de juegos a la venta enseña cada juego con su curva de semanas, flechas de subida y bajada, y lo que lleva en total.

### 38.3 Investigación a pantalla completa `[IMPLEMENTADO]` (D-234)
El mapa de investigación es su propia pantalla: la oficina 3D desaparece (no se dibuja) y vuelve con «‹ Volver a la oficina». El laboratorio investiga solo, con dinero y sin quitar tiempo al equipo. Cada herramienta cuesta ×1,6 respecto a antes; las cifras medidas están en D-234.

### 38.4 Decisiones de reparto según el juego `[IMPLEMENTADO]` (D-235)
Desde el segundo juego, una vez por juego (dos en los grandes):
- **«Dónde ponemos el esfuerzo»:** gráficos o jugabilidad, historia o duración, sonido o arte, optimización o novedades.
- **«Recta final»:** más contenido o cerrarlo ya, probar a fondo o arriesgar.

La pareja depende del tema, su familia, las plataformas, el presupuesto y el tamaño. Cada opción dice lo que gana (▲), lo que cuesta (▼), si importa mucho en este juego (★) y si el resultado es incierto (◆). Afecta al techo de calidad, a lo que ven los críticos, al interés, a los fallos, al trabajo y a la fecha. Ninguna opción gana siempre.

### 38.5 Actividades durante el desarrollo `[IMPLEMENTADO]` (D-236)
Pequeños minijuegos que propone el equipo: un aviso y una línea en la píldora del juego, sin parar el juego ni añadir botones. El jugador la toca para unirse o deja que lo hagan ellos.
- **Lluvia de ideas:** elegir dos ideas entre seis; una es una trampa.
- **Programación y bugs:** ordenar el bucle principal del género y encontrar dos líneas con error.
- **Pruebas con jugadores:** elegir qué dos comentarios arreglar.

Cada puzzle sale del juego que se está haciendo. Jugar bien da una ventaja pequeña; jugar mal cuesta algo de tiempo. Los expertos dan pistas y el equipo solo saca un resultado medio. Son 1, 2 o 3 por juego según su tamaño, separadas y distintas.

**Futuras actividades** `[FUTURO]`: diseño artístico, presentación a la prensa. Se añaden como nuevas definiciones (`ActivityDef`).

#### 38.5.1 Minijuegos con participación obligatoria `[IMPLEMENTADO]` (D-242, [PROPUESTA])
Sustituye la forma de participar de arriba: **nadie juega por el jefe.**
- Cuando el equipo propone una actividad, su ventana se abre sola, como una decisión, y el juego espera. «Luego» la aparta dos días (dos veces); después espera en la píldora del juego. Si el juego sale sin hacerla, se pierde la ocasión, sin castigo.
- Un experto del equipo señala una pieza (una pareja, una gema, una casilla rara, el nivel del medio) y suaviza un mal resultado, pero nunca la resuelve.
- **Seis formas de jugar**, todas con el dedo o el ratón, sin reloj, cada una vestida del mundo del juego (aventura, carreras, espacio, acogedor o misterio):
  - **Lluvia de ideas:** elegir las dos mejores ideas.
  - **Poner sonido:** emparejar cuatro momentos con su sonido; sobra uno.
  - **Diseñar un nivel:** trazar el camino de la casa a la bandera recogiendo gemas, con los menos pasos.
  - **Curva de dificultad:** ordenar cinco niveles de fácil a difícil.
  - **Cazar fallos:** encontrar las tres casillas raras del tablero.
  - **Pruebas con jugadores:** elegir qué dos comentarios arreglar. Al terminar se ve cuánto importaba cada uno.
- La antigua sesión de programación sale de la rotación (se conserva para partidas guardadas).

