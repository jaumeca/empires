# EMPIRES — Registro de decisiones

> Las propuestas técnicas **no** se convierten en decisiones confirmadas sin autorización explícita del propietario.
>
> Estados: **Confirmada** (decidida por el propietario) · **Propuesta** (pendiente de aprobación) · **Rechazada** · **Sustituida** (indicar por cuál).

---

## Decisiones confirmadas

Tomadas por el propietario en el documento fundador (2026-11-14).

### D-001 — Nombre del juego y de sus personajes
- **Fecha:** 2026-11-14 · **Estado:** Confirmada
- **Decisión:** El juego se llama **EMPIRES**; sus personajes, **Empirians**. Lema provisional: *Little People. Big Ideas.*
- **Motivo:** Identidad comercial del proyecto.
- **Alternativas:** —
- **Consecuencias:** Pendiente verificación de marca y disponibilidad en tiendas (Q-006). El lema sigue siendo provisional.

### D-002 — Dirección artística voxel isométrica
- **Fecha:** 2026-11-14 · **Estado:** Confirmada
- **Decisión:** Estética voxel isométrica tipo maqueta ("Cozy Voxel Tech Tycoon"), personajes geométricos de cabeza cúbica; no muñecos redondeados de vinilo como dirección principal.
- **Motivo:** Identidad propia, encanto de figura coleccionable.
- **Alternativas:** Estilo vinilo redondeado; 2D ilustrado.
- **Consecuencias:** Condiciona el motor visual (D-005) y el pipeline de recursos (D-014). Exige vigilancia de originalidad frente a Minecraft/LEGO.

### D-003 — Juego premium, offline, sin cuentas ni monetización invasiva
- **Fecha:** 2026-11-14 · **Estado:** Confirmada
- **Decisión:** Publicación premium en App Store y Google Play; offline; guardado local; exportar/importar; sin cuentas ni servidores obligatorios; sin anuncios; sin compras integradas en la propuesta inicial. Posible versión web/escritorio.
- **Motivo:** Modelo comercial y experiencia deseada.
- **Alternativas:** Free-to-play; suscripción.
- **Consecuencias:** No se necesita backend. El guardado y su robustez son críticos.

### D-004 — Principios de arquitectura y de proyecto
- **Fecha:** 2026-11-14 · **Estado:** Confirmada
- **Decisión:** Una única base de código multiplataforma; simulación estrictamente separada de la representación; pruebas sin renderizar; estado serializable con guardado versionado; simulación independiente de los FPS; sin IA generativa en tiempo real; tiempo continuo con pausa y velocidades Pausa/1x/2x/4x/8x; recursos originales o con licencia documentada; el repositorio como memoria permanente (documentos maestros).
- **Motivo:** Mantenibilidad, testabilidad, rendimiento móvil y propiedad intelectual.
- **Alternativas:** —
- **Consecuencias:** Ver `ARCHITECTURE.md`. La reproducibilidad mediante semillas se adopta como requisito de diseño (el propietario pidió "considerarla"; ver D-018).

---

### D-005 — Motor visual: solución híbrida (voxel 3D, cámara isométrica fija, UI HTML)
- **Fecha:** 2026-11-14 · **Estado:** Confirmada
- **Decisión propuesta:** Opción C con **Three.js** + UI HTML superpuesta. Validación obligatoria de rendimiento en F1 antes de considerarla definitiva.
- **Motivo:** Personalización modular real sin explosión de sprites; animación rígida barata; cámara fija controla rendimiento y composición; HTML para la UI narrativa. Detalle en `ARCHITECTURE.md` §2.
- **Alternativas:** A) 3D con cámara libre (Three.js/Babylon.js); B) 2.5D con sprites prerenderizados (Phaser); Godot 4 (plan B); Babylon.js en lugar de Three.js.
- **Consecuencias:** Necesidad de un pipeline voxel → glTF; riesgo R-001 (WebGL en Android de gama baja).
- **Aprobación:** Aprobada por el propietario (2026-11-14): opción C — Three.js, escena voxel 3D, cámara ortográfica fija, UI HTML superpuesta. **Sujeta a validación de rendimiento en móviles reales** (F1.11). Si hay problemas, no se cambia de motor automáticamente: se documentan resultados y soluciones.

### D-006 — Lenguaje: TypeScript
- **Fecha:** 2026-11-14 · **Estado:** Confirmada
- **Decisión propuesta:** TypeScript en modo estricto para simulación, render, UI y herramientas.
- **Motivo:** Tipado para un modelo de simulación grande; ecosistema web; pruebas rápidas; un solo lenguaje.
- **Alternativas:** GDScript/C# (si Godot); JavaScript sin tipos.
- **Consecuencias:** Herramientas: Vite, Vitest, ESLint (pendiente de aprobar dependencias).
- **Aprobación:** Aprobada (2026-11-14).

### D-007 — Empaquetado móvil: Capacitor
- **Fecha:** 2026-11-14 · **Estado:** Confirmada
- **Decisión propuesta:** Capacitor para iOS y Android; la build web sirve como versión web.
- **Motivo:** Una base de código web con acceso a APIs nativas (archivos, ciclo de vida, háptica).
- **Alternativas:** Cordova (en declive); Tauri Mobile; Godot nativo.
- **Consecuencias:** Rendimiento depende del WebView del sistema; requiere Xcode y Android Studio en fases de pruebas en dispositivo.
- **Aprobación:** Aprobada (2026-11-14) como estrategia para iOS y Android.

### D-008 — Framework de UI
- **Fecha:** 2026-11-14 · **Estado:** Confirmada
- **Opciones:** Preact (+ signals), Svelte, Solid, o DOM sin framework.
- **Recomendación provisional:** Preact o Svelte — ligeros y suficientes. Decidir al iniciar F2 (la UI de F1 es mínima y puede hacerse sin framework).
- **Aprobación:** Delegada en Claude (2026-11-14). **Elección: sin framework** — componentes en TypeScript + DOM con un pequeño helper `h()` propio (`src/ui/dom.ts`). Motivo: la UI de F1–F2 son pocas tarjetas, una barra y diálogos; un framework añadiría dependencia, peso y build sin beneficio claro. Revisable si la UI crece (Preact sería la opción natural de migración).

### D-009 — Cámara isométrica
- **Fecha:** 2026-11-14 · **Estado:** Confirmada
- **Decisión propuesta:** Cámara ortográfica fija; elegir entre isométrica verdadera (~35,26°) y dimétrica (~30°) mediante comparación visual en F1. Rotación en pasos de 90° y zoom: futuro.
- **Alternativas:** Cámara libre; perspectiva.
- **Aprobación:** Aprobada (2026-11-14): cámara ortográfica fija. Probar isométrica y dimétrica y elegir provisionalmente (resultado en DEVELOPMENT_LOG y D-009a).

### D-010 — Escala de tiempo de la simulación
- **Fecha:** 2026-11-14 · **Estado:** Confirmada
- **Decisión propuesta:** 1 tick = 1 hora de juego; a 1x ≈ 3 s reales por día laborable. A ajustar tras pruebas de juego.
- **Aprobación:** Aprobada (2026-11-14): ticks independientes del render. 3 s/día provisional; la escala temporal es **configurable** (`src/sim/config.ts`).

### D-011 — Orientación horizontal
- **Fecha:** 2026-11-14 · **Estado:** Confirmada
- **Decisión propuesta:** Horizontal como orientación principal, validada en F1 en móvil real. Considerar soporte vertical en tabletas en el futuro.
- **Aprobación:** Aprobada (2026-11-14): horizontal como objetivo inicial. Vertical pendiente de evaluar.

### D-012 — Formato y almacenamiento de partidas
- **Fecha:** 2026-11-14 · **Estado:** Confirmada
- **Decisión propuesta:** JSON versionado con migraciones encadenadas; IndexedDB (web) / sistema de archivos Capacitor (móvil); autoguardado rotativo; exportación como archivo `.empires`.
- **Aprobación:** Aprobada (2026-11-14).

### D-013 — Comportamiento al cerrar o pasar a segundo plano
- **Fecha:** 2026-11-14 · **Estado:** Confirmada
- **Decisión propuesta:** Pausar y autoguardar. Sin progreso ni pérdidas en tiempo real fuera del juego. Al volver, el juego sigue en pausa.
- **Aprobación:** Aprobada (2026-11-14).

### D-014 — Herramientas de producción voxel
- **Fecha:** 2026-11-14 · **Estado:** Confirmada
- **Decisión propuesta:** MagicaVoxel (objetos y piezas), Blockbench (esqueleto y animaciones), Blender (opcional). En la primera iteración técnica, modelos definidos en JSON y generados por código.
- **Consecuencias:** Verificar licencias de cada herramienta antes de producir recursos definitivos.
- **Aprobación:** Aprobada (2026-11-14): MagicaVoxel y Blockbench como candidatas; los primeros recursos se generan por código a partir de definiciones voxel.

### D-015 — Dispositivos de referencia y métricas de rendimiento
- **Fecha:** 2026-11-14 · **Estado:** Confirmada
- **Decisión propuesta:** Tabla de `ARCHITECTURE.md` §9 (mínimo iPhone 11 / Android gama media-baja 2021–22; 30 FPS mínimo, 60 FPS en referencia).
- **Aprobación:** Aprobada (2026-11-14). **No se declara validación móvil sin pruebas en dispositivos reales.**

### D-016 — Licencia del código y de los recursos
- **Fecha:** 2026-11-14 · **Estado:** Confirmada
- **Decisión propuesta:** Repositorio privado y "todos los derechos reservados" (sin archivo de licencia abierta), por tratarse de un producto comercial. No añadir ningún archivo LICENSE sin aprobación.
- **Aprobación:** Aprobada (2026-11-14): todos los derechos reservados para código y recursos propios; respetar licencias de dependencias y recursos externos.

### D-017 — Uso de IA generativa en la producción de recursos
- **Fecha:** 2026-11-14 · **Estado:** Confirmada
- **Contexto:** Está prohibida la IA generativa en tiempo real dentro del juego. No está definido si puede usarse durante la **producción** (conceptos, texturas, textos).
- **Decisión propuesta:** No usar IA generativa para recursos finales hasta que el propietario lo apruebe, por incertidumbre sobre derechos de autor y políticas de tiendas. Permitido como apoyo a la documentación y el código.
- **Aprobación:** Aprobada (2026-11-14): autorizados recursos generados mediante código y prototipos visuales. Recursos finales generados mediante IA deben revisarse antes de su aprobación comercial.

### D-018 — Simulación determinista con semilla
- **Fecha:** 2026-11-14 · **Estado:** Confirmada
- **Decisión propuesta:** Paso fijo + PRNG con semilla y flujos separados, estado del RNG guardado en la partida. Permite pruebas de regresión, depuración por *replay* y balance masivo.
- **Aprobación:** Aprobada (2026-11-14).

### D-019 — Oficinas: modelo de cuadrícula con construcción progresiva
- **Fecha:** 2026-11-14 · **Estado:** Confirmada
- **Decisión propuesta:** Modelo de datos en cuadrícula desde el principio; MVP con ranuras fijas; colocación libre de muebles en F4; construcción de salas en etapas avanzadas (GDD §3.3, Q-001).
- **Aprobación:** Aprobada (2026-11-14).

### D-021 — Mundo con empresas y tecnologías ficticias
- **Fecha:** 2026-11-14 · **Estado:** Confirmada
- **Decisión propuesta:** Plataformas, empresas y tecnologías ficticias inspiradas en las reales (Q-002), por riesgo de marcas y control del balance.
- **Aprobación:** Aprobada (2026-11-14): empresas, tecnologías y marcas ficticias.

---

## Propuestas pendientes de aprobación

_(Ninguna abierta tras la 3.ª sesión salvo las marcadas como provisionales más abajo; D-020 se conserva aquí por trazabilidad.)_

### Q-011 — ¿Cómo dar uso al dinero acumulado? — **Respondida** (5.ª sesión): no reducir ingresos de forma arbitraria; dar utilidad al dinero con inversiones, equipamiento, actividades y progresión. Se aplica en Growing Together (GT.1–GT.4, reequilibrio en GT.7).
- **Contexto:** tras un año de juego el estudio acumula 137 000–310 000 €; la oficina absorbe ≤ 3 %.
- **Opciones:** (a) **recomendada:** adelantar de F4 la contratación del primer empleado con salario (el gran uso del dinero y el siguiente paso natural del estudio) y la ampliación de la oficina; reequilibrar ingresos después; (b) recortar ahora los ingresos de los juegos ≈ 30–40 % (más tensión pronto, pero el excedente vuelve en el segundo año); (c) dejarlo así hasta F4 y priorizar F3.2+.
- **Necesita:** decisión del propietario.

### D-020 — Ubicación de los documentos
- **Fecha:** 2026-11-14 · **Estado:** Confirmada (propietario, 2026-11-14 — 3.ª sesión): documentos en `docs/`, `CLAUDE.md` en la raíz.
- **Decisión propuesta:** `CLAUDE.md` en la raíz (lo lee Claude Code automáticamente); el resto de documentos maestros en `docs/`.
- **Nota (2026-11-14):** el propietario indica que no se explicó en el informe; **no está aprobada**. Contenido: `CLAUDE.md` en la raíz (Claude Code lo carga automáticamente) y el resto de documentos maestros en `docs/`. Es una organización de archivos reversible; se mantiene así hasta que el propietario decida.

---

## Decisiones menores y reversibles tomadas por Claude (sesión F1–F2, 2026-11-14)

Autorizadas por el propietario como "decisiones pequeñas, reversibles y coherentes con lo aprobado". Pueden revertirse sin coste relevante.

### D-009a — Cámara dimétrica como predeterminada (provisional)
- **Estado:** Confirmada como provisional por el propietario (3.ª sesión): se mantiene la dimétrica y la alternativa isométrica hasta F1.12.
- **Decisión:** Dimétrica (elevación 30°) por defecto; isométrica (35,26°) disponible en el menú y con `?cam=iso`.
- **Motivo:** Muestra más las paredes (póster, ventana, estantería: personalidad de la habitación), menos suelo vacío y encaja mejor en horizontal. Comparativa: `docs/screenshots/cam-dimetric.png` vs `cam-isometric.png`.

### D-022 — Escala de los Empirians: 0,78 respecto al vóxel del escenario
- **Estado:** Mantener provisionalmente (propietario, 3.ª sesión) hasta su revisión visual (F1.12).
- **Decisión:** El Empirian conserva sus proporciones en vóxeles (cabeza 10×10×9, ≈ 45 % de la altura) pero se dibuja a escala 0,78.
- **Motivo:** A escala 1 el personaje parecía gigante frente a un escritorio de 10 vóxeles de alto. Alternativa descartada por ahora: reducir la resolución del personaje (perdía detalle facial) o agrandar todos los muebles (rehacer la escala de la cuadrícula).
- **Consecuencias:** Los vóxeles del personaje son algo más pequeños que los del escenario. Si se considera un problema estético, la alternativa es rehacer los muebles a mayor tamaño.

### D-023 — Guardado web en localStorage (en lugar de IndexedDB)
- **Estado:** Aceptada para el prototipo (propietario, 3.ª sesión). **Revisar la estrategia de almacenamiento antes de cualquier versión comercial.**
- **Decisión:** `LocalSaveStorage` con autoguardado + copia de seguridad (`auto.bak`). La interfaz `SaveStorage` permite cambiar a IndexedDB o al sistema de archivos de Capacitor sin tocar el juego.
- **Motivo:** Las partidas pesan pocos KB; localStorage es síncrono y más simple. Revisar cuando el registro causal crezca (R-004) o al añadir el adaptador nativo.

### D-024 — Valores de balance iniciales
- **Estado:** Provisional
- **Decisión:** Constantes en `src/sim/config.ts`, ajustadas con `npm run sim` para que: el plazo óptimo sea interior (~8 semanas para un juego pequeño), el presupuesto tenga rendimientos decrecientes (a partir de ~4000 € deja de compensar), el precio tenga un óptimo que sube con la calidad, y el crunch y las pocas pruebas empeoren el resultado en promedio.

### D-025 — Pinchar dependencias de desarrollo a versiones actuales sin vulnerabilidades
- **Estado:** Aplicada; **sustituida en parte por D-028** (ya no hace falta `--legacy-peer-deps`).
- **Decisión:** Vite 8.3.5, Vitest 5.0.5, Three.js 0.170, TypeScript 5.6, Capacitor 8.5.3. Instalación con `npm install --legacy-peer-deps` (fallo interno de npm al resolver *peer dependencies* opcionales de Vitest 5).
- **Licencias:** todas permisivas (MIT, ISC, BlueOak-1.0.0, BSD-3-Clause, Apache-2.0, 0BSD, Unlicense). Ver `ASSET_REGISTRY.md`.

### D-026 — Identificador de aplicación provisional `top.expires.empires` (sustituido por `top.empires`, D-166)
- **Estado:** Provisional (propietario, 3.ª sesión). **No es definitivo para publicación**; decidir antes de F10.
- **Motivo:** Capacitor necesita un identificador; se ha usado el dominio disponible. **Una vez publicada la app no puede cambiarse**, así que debe confirmarse antes de F10.

### D-027 — Límites de arquitectura comprobados por prueba en lugar de ESLint
- **Estado:** Confirmada (propietario, 3.ª sesión).
- **Decisión:** `tests/architecture.test.ts` comprueba que `src/sim/` no importa render/UI/plataforma/Three.js ni usa `Math.random`, `Date.now`, DOM o `localStorage`. Evita añadir ESLint y su árbol de dependencias por ahora.

---

### D-028 — npm ≥ 11 obligatorio; versiones exactas; override de `uuid`
- **Fecha:** 2026-11-14 (3.ª sesión) · **Estado:** Aplicada (reversible)
- **Causa exacta del `--legacy-peer-deps`:** fallo interno de **npm 10.9.x** (`TypeError: Cannot read properties of null (reading 'edgesOut')` en `@npmcli/arborist` → `build-ideal-tree.js #loadPeerSet`). Se reproduce instalando **solo `vitest`** (4.1.12 o 5.0.5) en un directorio vacío con npm 10.9.9; no es un conflicto real entre nuestras dependencias. Las *peer dependencies* opcionales de Vitest (`@vitest/browser-*`, `@vitest/ui`, `@vitest/coverage-*` que a su vez declaran `vitest` como *peer*) forman, probablemente, un ciclo de *peers* que esa versión de npm no resuelve (hipótesis; el síntoma y la solución sí están verificados).
- **Comprobado:** npm 11.21.1 y 12.2.1 instalan el proyecto desde cero sin errores y sin indicadores especiales.
- **Decisión:** `package.json` declara `"engines": {"npm": ">=11.0.0", "node": ">=22.12.0"}` y `"packageManager": "npm@11.21.1"`; lockfile regenerado con npm 11. Con npm 10 instalado, usar `npx npm@11 install`.
- **Versiones exactas** (sin `^`) para evitar que una instalación nueva traiga versiones publicadas hace días: three 0.170.0, @capacitor/* 8.5.3, vite 8.3.5, vitest 5.0.5, typescript 5.9.3, @types/node 22.20.5, @types/three 0.170.0.
- **Override:** `@capacitor/cli 8.5.3 → xcode 3.0.1 → uuid 7.0.3` tiene un aviso moderado (GHSA-w5hq-g745-h8pq, afecta a v3/v5/v6 con `buf`). `xcode` solo usa `uuid.v4()`; se fuerza `uuid 11.1.1` (compatible CJS, `v4` verificado). Herramienta de desarrollo, no se distribuye en el juego. Retirar el override al actualizar a una CLI de Capacitor que ya lo incluya (8.6.2+).
- **Resultado:** `npm audit` 0 vulnerabilidades; 40/40 pruebas; build correcta.

### D-029 — Historial para partidas largas y política de guardado
- **Fecha:** 2026-11-15 · **Estado:** Aplicada (reversible; revisar con D-023 antes de versiones comerciales)
- **Medición:** 60 proyectos (11 años de juego) = 151 kB de partida (2,5 kB por proyecto), 532 entradas de registro, 361 comandos. El crecimiento es lineal y pequeño; los datos de producto (críticas, ventas) pesan más que el registro.
- **Registro causal:** se conserva completo para el proyecto activo y los 5 últimos publicados; en los anteriores se archivan las entradas rutinarias (cambios de ritmo, presupuesto, pruebas) y se conservan siempre los hitos (inicio, decisiones, promesas, lanzamiento) y toda entrada citada por una explicación, de forma transitiva. La compactación forma parte de la simulación determinista. Los datos de producto no se borran nunca (alimentarán el museo, GDD §15).
- **Comandos:** el registro de comandos es solo de sesión (en memoria, con tope de 5 000). **La partida guardada es un punto de control completo** (estado + generador aleatorio): la reproducibilidad se garantiza desde cualquier guardado más los comandos posteriores, sin necesidad de conservar todos los comandos desde el día 1. Alternativa descartada: guardar el historial completo de comandos para repetir la partida entera (crece sin límite y se rompe al cambiar el balance entre versiones).
- **Guardado:** escritura verificada (se serializa, se relee y se compara antes de sustituir nada), dos copias de seguridad rotativas, recuperación automática de la copia más reciente válida con aviso al jugador, y cuarentena de partidas dañadas o de versiones más nuevas (nunca se sobrescriben). Importar y "nueva partida" dejan la partida anterior en copia.
- **Pendiente para versiones comerciales:** almacenamiento nativo (Capacitor Filesystem), varias ranuras visibles para el jugador, y política ante cambios de balance entre versiones.

### D-030 — Ajustes de balance tras la revisión del gameplay
- **Fecha:** 2026-11-15 · **Estado:** Aplicada (provisional hasta F2.12)
- **Motivo:** la simulación de 648 planes mostró tres estrategias dominantes (aprobar siempre la gran idea, ritmo siempre normal, tamaño siempre pequeño). Detalle y tablas antes/después en `GAMEPLAY_REVIEW.md` §1.
- **Cambios:** gran idea como apuesta con semilla (65 % gran salto, 35 % pequeño; +35 % de trabajo; bugs ×1,2); desgaste de energía a ritmo normal 0,7 → 0,85 y crunch ×1,45 con desgaste 1,5; juegos medianos con audiencia ×1,9 y precio aceptado +3 €.
- **Protección:** 6 pruebas de no-dominancia en `tests/sim/consequences.test.ts`.
- **No cambiado a propósito:** la escala económica (sobra dinero). Requiere decisión del propietario tras jugar.

### D-031 — Internacionalización
- **Fecha:** 2026-11-15 · **Estado:** Aplicada
- **Decisión:** sistema propio y mínimo (`src/i18n`): catálogos por idioma como objetos TypeScript, función `t(clave, parámetros)` con formatos (dinero, números, porcentaje, precio, tema) y plurales mediante `Intl`. Español es el idioma base; inglés incluido como **borrador sin revisar**. Sin dependencias nuevas.
- **Regla:** la simulación no contiene texto para el jugador; guarda referencias `{clave, parámetros}` (registro causal, decisiones, críticas) y códigos de error. Así una partida guardada puede mostrarse en cualquier idioma y añadir un idioma no toca la lógica.
- **Consecuencia:** el formato de guardado pasa a la versión 2, con migración desde la 1 probada con partidas reales de la versión anterior.
- **Para añadir un idioma:** crear `src/i18n/<código>.ts` con las mismas claves (una prueba lo exige) y registrarlo en `i18n.ts`.

### D-032 — Dirección artística aprobada como base (F1.12)
- **Fecha:** 2026-11-15 (4.ª sesión) · **Estado:** Confirmada por el propietario
- **Decisión:** se conserva la identidad visual actual (Empirians, paleta, oficina voxel) como base del juego. Cámara dimétrica (D-009a) y escala 0,78 (D-022) quedan como valores actuales. Sin rediseño radical.
- **Consecuencias:** los objetos nuevos (catálogo de oficina, etc.) deben mantener la escala, la paleta maestra y el mallado voxel existentes.

### D-033 — Primera prueba de juego del propietario (F2.12)
- **Fecha:** 2026-11-15 · **Estado:** Registrada
- **Valoración:** muy positiva para una versión temprana. Peticiones principales: más personalización de la oficina, más variedad de actividades, eventos, noticias y tendencias.
- **Importante:** el equilibrio y la diversión definitiva **no** se consideran validados; habrá más pruebas de juego tras *A Living Studio*.

### D-034 — Economía: dar usos al dinero antes de recortar ingresos
- **Fecha:** 2026-11-15 · **Estado:** Confirmada por el propietario
- **Decisión:** no reducir drásticamente los ingresos todavía. Primero introducir usos interesantes del dinero (equipamiento, costes recurrentes, formación, investigación, mantenimiento, contratación, expansión) y después equilibrar ingresos, gastos, inversión y progresión de forma conjunta. Debe seguir siendo viable jugar como estudio pequeño y rentable, sin cadenas de compras obligatorias.

### D-035 — Experiencia del fundador adelantada desde F4
- **Fecha:** 2026-11-15 · **Estado:** Confirmada por el propietario
- **Decisión:** se adelanta a esta actualización una parte pequeña de F4: el fundador aprende de sus actividades reales y se especializa, con rendimientos decrecientes y sin progresión infinita. El sistema se diseña para ampliarse a empleados, personalidades y equipos en F4.

### D-036 — Actualización "A Living Studio" y orden de trabajo
- **Fecha:** 2026-11-15 · **Estado:** Confirmada (visión y orden propuestos por el propietario; reordenación técnica documentada en `ROADMAP.md`)
- **Decisión:** la siguiente actualización convierte la sucesión de juegos en un estudio vivo: experiencia del fundador, catálogo y personalización de la oficina, Empires Daily (noticias y tendencias), eventos dinámicos, una primera actividad alternativa (contratos) y una revisión económica conjunta. Se adelantan partes pequeñas de F4 (oficina, experiencia), F5 (tendencias, competidores, productos persistentes) y F8 (contratos). El resto de esas fases sigue en su sitio.

### D-037 — Modelo de experiencia del fundador y ajustes asociados
- **Fecha:** 2026-11-15 · **Estado:** Aplicada (provisional hasta LS.9 y nuevas pruebas de juego)
- **Modelo:** nivel = base + 3 · (1 − e^(−xp/1800)), techo 9,5. La experiencia se mide en **horas de práctica** de cada actividad (1 tick = 1 hora), no en puntos producidos: así el presupuesto o el equipamiento no "compran" aprendizaje. Programar → programación; diseñar → diseño; concepto y pulido de mejoras → creatividad; días gestionando un proyecto, decisiones y lanzamientos → gestión; horas en un tema → especialización (máx. +0,45 de techo de calidad, escala 1 500 h).
- **Efectos:** programación/diseño afectan a velocidad, techo de calidad y bugs (como antes); creatividad: +0,12 de techo por nivel sobre 5 y +4 % de acierto de la gran idea; gestión: −3 % de cansancio por nivel sobre 5.
- **Medición (10 juegos del mismo tema, 6 semillas):** nota 6,4 → 8,1; sin aprendizaje 6,2 → 6,7. El aprendizaje aporta ≈ +1,3 puntos en 10 juegos; un fundador que programa acaba con programación ≈ 7 y uno que diseña, con diseño ≈ 7.
- **Ajustes colaterales necesarios:**
  - La velocidad por habilidad pasa de proporcional (nivel 7,5 = ×1,5) a suave (`1 + 0,1·(nivel − 5)`, nivel 7,5 = ×1,25): con la anterior el aprendizaje se retroalimentaba (más velocidad → más pulido → más calidad) y la nota subía > 2 puntos.
  - El marketing satura dentro de un proyecto (`hypeSaturation` 4) y el impulso de productividad del presupuesto baja de 0,45 a 0,30: con juegos algo mejores, el presupuesto máximo volvía a ser lo más rentable. La velocidad de trabajo pasará a venir sobre todo del equipamiento de la oficina (LS.4). Ajuste final en LS.9.

### D-038 — Oficina por catálogo: cuadrícula, reglas y efectos
- **Fecha:** 2026-11-15 · **Estado:** Aplicada (provisional hasta LS.9 y pruebas de juego)
- **Cuadrícula:** medias baldosas de 6 vóxeles; la habitación inicial mide 10 × 8. Rotación en pasos de 90° alrededor del centro de la huella.
- **Capas:** muebles sólidos, alfombras (se pisan y admiten muebles encima) y piezas montadas (ordenador y silla van en un escritorio; un escritorio nuevo incluye los básicos).
- **Reglas de colocación** (en la simulación, compartidas con la vista previa): dentro de la habitación; sin solapes; respetar la **zona de acceso** de cada mueble (delante del escritorio, del sofá, de la cafetera…); y que **todo el suelo libre quede conectado** (sin rincones inaccesibles). No se puede vender el último escritorio ni la última estantería (guarda las cajas de los juegos). Vender devuelve el 50 %.
- **Efectos sin acumulación:** ordenador y silla solo cuentan en el puesto del fundador (el escritorio con mejor ordenador); de pizarras, sitios de descanso y cafeteras cuenta solo el mejor; la decoración mejora el ambiente con saturación fuerte (`1 − e^(−x/3)`), que arrastra el ánimo hacia 52–78.
- **Contrapartidas:** la estación de trabajo acelera la programación (+16 %) pero no el diseño (−2 %) y gasta 6 €/día; el equipo creativo, al revés; el ordenador de desarrollo mejora un poco ambos; la cafetera da energía cada mañana a cambio de 5 €/día; la silla ergonómica reduce el cansancio un 15 %.
- **Medido por pruebas:** en un juego técnico la estación de trabajo supera al equipo creativo y en uno de diseño ocurre lo contrario; ningún ordenador se amortiza en un solo juego (inversión a largo plazo); dos pizarras valen lo mismo que una.
- **La habitación de la v0.1 es la oficina inicial** con efectos neutros: el equilibrio anterior no cambia (todas las pruebas previas siguen pasando).

### D-039 — Empires Daily: modelo del mundo y equilibrio de las tendencias
- **Fecha:** 2026-11-15 · **Estado:** Aplicada (provisional hasta LS.9 y pruebas de juego)
- **Demanda de un tema** = deriva semanal × curva de tendencia × economía ÷ (1 + competencia). El mundo usa su propio flujo aleatorio (`world`), así que no altera el resto de tiradas.
- **Tendencias:** como mucho 2 a la vez; suben 35–56 días hasta un pico (+90 % a +140 % de demanda) y se apagan en 42–70 días. **Competidores** (PixelForge, ByteBakery, Nimbus Games, LoopLab): publican con un 10 % semanal; cuando una tendencia ya está en su pico, la mitad se lanzan a ella y la saturan (la competencia decae un 12 % semanal). **Economía:** paseo aleatorio en 0,85–1,15; solo hay noticia al cruzar ±6 %. **Herramientas:** +8 % de velocidad en programar o diseñar durante 42 días. **Resurgimientos:** un tema de un juego tuyo de hace más de 140 días vuelve brevemente y ese juego vuelve a vender.
- **Regla:** cada titular lo escribe un cambio real del estado (prueba automática sobre 1 500 días y 3 semillas). Solo los lanzamientos rivales notables (nota ≥ 7,3) o del tema en el que trabajas salen en el periódico; la saturación siempre se simula y se ve en la etiqueta del tema.
- **Medición (8 juegos, 16 semillas):** perseguir cualquier tendencia en cualquier fase rinde ≈ −37 % frente a quedarse en un tema; anticiparse a tendencias recién anunciadas queda entre −6 % y +3 % según el tema propio (alternativa viable con otro riesgo); evitar temas saturados ≈ igual. Ninguna estrategia domina.
- **Productos con vida propia (1.ª parte):** tras las 10 semanas de lanzamiento, cola de ventas del 5 % de la primera semana con caída del 7 % semanal hasta < 3 copias (en las pruebas, menos del 35 % de las ventas de lanzamiento).

### D-040 — Eventos dinámicos: motor, ritmo y primer conjunto
- **Fecha:** 2026-11-15 · **Estado:** Aplicada (provisional hasta pruebas de juego)
- **Motor:** cada evento tiene condición sobre el estado real, probabilidad diaria (puede depender del estado: la creatividad aumenta las ideas inesperadas), enfriamiento por tipo, opciones y efectos. Los **efectos diferidos** se guardan en `state.scheduled` (día, causa, efecto serializable: reputación, competencia, parche) y al aplicarse dejan una entrada en el registro causal enlazada a la decisión que los provocó. Es la base para eventos encadenados.
- **Ritmo:** como mucho un evento cada 14 días y 2 por proyecto, además de los Momentos Decisivos del proyecto (máx. 3 + gran idea + fecha). Medido: ≈ 0,5 eventos por juego pequeño y ≈ 1,5 por mediano.
- **Eventos:** vista previa para una creadora de contenido (más interés; si el juego sale con ≥ 5 bugs, la crítica lo recuerda: −0,6 de nota y causa en "¿Por qué?"); rival que anuncia un juego similar (su fecha la fija su plan: ~7 días después de la tuya; adelantarse, diferenciarse o ignorarlo); error grave en un juego publicado (parche ahora: +reputación y ventas; parche más tarde: −4 de reputación a los 21 días; ignorarlo: −6 y −30 % de ventas); idea inesperada en el concepto (explorarla ahora o guardarla: el **siguiente** proyecto gana +0,4 de techo).
- **Equilibrio medido (30 semillas):** ante el rival, en un juego pequeño diferenciarse rinde +16 % frente a ignorar y en uno mediano adelantarse y diferenciarse empatan (+22 %); ante la vista previa, dar la versión actual gana con juegos limpios (+15 %) y es la peor opción con juegos llenos de bugs, donde gana la demo pulida. Ninguna opción domina en todos los contextos.
- **Corregido durante la medición:** (1) el rival llegaba según la nueva fecha del jugador, así que adelantarse nunca servía; (2) la idea inesperada mezclaba condición y azar en el disparador; (3) el jugador automático no respondía a eventos surgidos entre proyectos.

### D-041 — Contratos externos: primera actividad alternativa
- **Fecha:** 2026-11-16 · **Estado:** Aplicada (provisional hasta LS.9 y pruebas de juego)
- **Regla:** un solo trabajo a la vez: un juego **o** un encargo. Los encargos llegan cada semana (al menos uno si hay hueco, hasta 3), caducan en 7–14 días y vienen de clientes ficticios (panadería, gimnasio, museo, startup, escuela, floristería) con cuatro tipos (web, app, corrección de errores, prototipo) que piden más programación o más diseño.
- **Pago y plazo:** pago = trabajo × 62 € × (0,85 + reputación/200) × ±10 %. El jugador ve su **estimación honesta** (habilidad real, oficina y una eficiencia media del 85 %) y el plazo del cliente (estimación + 20–60 %); si la estimación se acerca al plazo, la oferta se marca como arriesgada.
- **Consecuencias:** −4 % del pago por día de retraso (máximo −60 %) y −1 a −3 de reputación; +10 % y +2 de reputación si entregas con un cuarto del plazo de margen; cancelar cuesta 4 de reputación y no cobra nada. Dan experiencia de programación/diseño y +8 de gestión.
- **Equilibrio medido (autoplay, varias semillas):** encargos ≈ 377 €/día frente a ≈ 839 €/día haciendo juegos (≈ 45 %), ≈ 9 % de entregas tardías. Son ingresos **seguros** para tapar huecos o reponerse tras un fracaso, no la estrategia dominante (prueba `contracts are a safe alternative, not a dominant strategy`).
- **Representación:** botón "Encargos" con contador en la oficina, tarjeta de ofertas, píldora de progreso abajo y el Empirian trabajando en su escritorio; aviso al entregar.

### D-042 — Revisión económica conjunta tras "A Living Studio" (LS.9)
- **Fecha:** 2026-11-16 · **Estado:** Aplicada (medición); la respuesta al excedente queda como pregunta Q-011
- **Medición:** carreras de un año con 9 estrategias y 20 semillas (`docs/GAMEPLAY_REVIEW.md` §9). Juegos ≈ 239 000 €/año; encargos ≈ 57 % de eso con menos riesgo; oficina sensata +9 %, oficina cara apenas +2 % más; crecer a mediano con oficina +22 %; tendencias −10 % y más riesgo; ninguna estrategia baja de 0 €.
- **Conclusión:** no hay estrategias dominantes ni opciones huecas nuevas; **no se cambian constantes**. Se corrige la estimación de proyecto para incluir la oficina.
- **Problema abierto:** el dinero se acumula (137 000–310 000 € al año; la oficina absorbe ≤ 3 %). Recortar ingresos ahora no lo resuelve.
- **Propuesta `[PROPUESTA]`:** resolverlo con los grandes usos del dinero de F4 (contratar con salarios, ampliar la oficina, formación) y **después** reequilibrar ingresos con el mismo informe (`economy.report.ts`) como referencia. Pendiente de aprobación (Q-011).
- **Observación de diseño:** el ritmo normal no es sostenible en proyectos de más de ~40 días sin silla ni cafetera (gasta 6,8 de energía al día, recupera 5). Se mantiene: da una razón visible para invertir en la oficina y para alternar ritmos.

### D-043 — Plataformas: web para ordenador primero, una sola base de código
- **Fecha:** 2026-11-16 · **Estado:** Confirmada (propietario, 5.ª sesión)
- EMPIRES tendrá tres destinos: **web** (pensada para ordenador, jugable en móvil y tableta), **iOS** y **Android** (más adelante con Capacitor). Una sola base de código, una sola simulación y un solo sistema de guardado; la presentación se adapta al dispositivo sin duplicar lógica.
- **Web para ordenador:** ratón (el objeto fantasma sigue al cursor, un clic coloca), teclado (atajos que solo llaman a las mismas acciones de la interfaz), diálogos al lado en pantallas grandes para que la oficina siga visible, formularios en dos columnas. Los atajos y las pistas de teclado solo aparecen con puntero fino.
- **Móvil/tableta:** se mantienen los controles táctiles y el diseño horizontal existentes.

### D-044 — Ramas y despliegue web
- **Fecha:** 2026-11-16 · **Estado:** Confirmada (propietario, 5.ª sesión)
- `claude/friendly-ptolemy-klybh8` = desarrollo; **`production-web`** = solo versiones estables, actualizadas por Claude Code sin force push tras pruebas, compilación, migraciones y e2e; `main` no se toca. Cada versión se anota en `docs/WEB_RELEASES.md`.
- El propietario despliega desde **Hostinger**; Claude Code no publica ni configura proveedores, DNS ni dominio. Sitio estático en `dist/`, rutas relativas, sin backend (`docs/DEPLOY_WEB.md`).

### D-045 — Guardado a salvo de las direcciones de prueba y versión visible
- **Fecha:** 2026-11-16 · **Estado:** Aplicada (decisión técnica reversible de Claude Code)
- **Problema:** `?fresh` creaba una partida nueva que el autoguardado escribía encima de la real.
- **Solución:** con `?debug` el juego usa ranuras separadas (`empires.debug.save.*`); `?fresh`, `?seed` y `?stress` solo funcionan con `?debug`. Una dirección normal ignora todo salvo `lang` y `cam`.
- La versión (`package.json`), el commit y la fecha de compilación se inyectan al compilar y se ven en el menú. Versión actual: **0.4.0**.

### D-046 — Contratar al primer Empirian (GT.1)
- **Fecha:** 2026-11-16 · **Estado:** Aplicada (provisional hasta GT.7 y pruebas de juego)
- **Candidatos:** se desbloquean al publicar un juego o entregar un encargo; llegan 3 cada 14 días (flujo aleatorio propio `hiring`), duran 14–24 días. Perfiles programador/diseñador/generalista, rasgo y sueldo semanal según habilidad (en la práctica 450–760 €/semana).
- **Puesto:** hace falta un escritorio libre con ordenador y silla (los escritorios nuevos los traen). El empleado se queda ese escritorio (`assignedTo`), que no se puede vender; el fundador usa el mejor de los libres. Máximo 3 empleados (en la habitación actual solo cabe uno más: GT.4).
- **Trabajo en equipo:** todos trabajan en el proyecto o encargo activo con su habilidad, su ordenador, su silla y su energía; coordinación 1/(1 + 0,15·(n−1)) por persona (2 personas ≈ 1,74×). La "gran idea", los momentos y el techo de calidad siguen siendo del fundador.
- **Rasgos (sin almuerzo gratis):** perfeccionista (−35 % bugs, −10 % velocidad), noctámbulo (+20 % en crunch, +25 % de cansancio), sociable (+7 de ánimo objetivo para todo el equipo, −5 % velocidad), curioso (+60 % experiencia, −7 % velocidad).
- **Sueldos y despidos:** sueldo cada semana; despedir cuesta 2 semanas de sueldo, −12 de ánimo al resto y −2 de reputación.
- **Medición (1 año, 20 semillas):** juegos pequeños + 1 contratación ≈ 313 000 € frente a 239 000 € sin contratar (+31 %, sueldos ≈ 21 500 €), nota media 7,1 frente a 6,4 (el tiempo extra se va a pulir); estrategia realista +6 %. Contratar es la inversión principal que pedía Q-011; el excedente de dinero sigue ahí y se reequilibra en GT.7, cuando haya oficinas más grandes y más gastos.

### D-047 — La pausa congela el mundo: reloj de animación separado
- **Fecha:** 2026-11-16 · **Estado:** Aplicada (corrección pedida por el propietario)
- **Causa raíz:** la escena recibía el tiempo real desde el arranque; todas las animaciones (caminar, teclear, parpadeo, burbujas, confeti, pantallas) seguían con él aunque la simulación estuviera parada.
- **Solución:** tres relojes. Simulación: ticks fijos, solo con velocidad > 0 (ya era así). **Mundo** (`render/worldClock.ts`): avanza con el tiempo real solo si la simulación corre; la escena usa únicamente este reloj para todo lo que vive en la oficina. **Tiempo real**: interfaz, cámara, entrada y vista previa de decoración. Al reanudar, el mundo sigue desde el mismo instante (sin saltos). Antes de crear el estudio (pantalla del fundador) el mundo no está en pausa.
- **Carga en pausa:** `scene.settle()` coloca a cada Empirian en su sitio y postura sin avanzar el reloj del mundo.
- **Mientras decides:** las decisiones también pausan; el Empirian queda congelado con la mano levantada.

### D-048 — Recuerdos del estudio y logros con decoraciones (ML.2, ML.3)
- **Fecha:** 2026-11-16 · **Estado:** Aplicada (provisional hasta pruebas de juego)
- **Recuerdos:** se derivan de hechos reales, una sola vez cada uno: fundación, primer lanzamiento, primer éxito (≥ 8), éxitos, primer fracaso (< 5), remontada (≥ 7 tras un < 5), récord del estudio, primera contratación y las siguientes, despedidas, primer encargo, un Empirian que llega a nivel 8, hitos de caja (50 000 €–1 M€), primera compra para la oficina y las grandes decisiones ya escritas en el registro causal (gran idea, rival, error grave, vista previa, idea inesperada). Ligados a Empirians y productos. Máximo 400 (se descartan primero las decisiones antiguas).
- **Acceso en el mundo:** la estantería y los trofeos abren la "Historia del estudio" (también H y el menú); la caja de cada producto muestra su historia y su vida comercial (cierra LS.6).
- **Logros (opcionales, nada básico se bloquea):** Juego de oro → trofeo; Cinco juegos → placa; Ya no estás solo → foto del equipo; Clientes felices (5 encargos) → bonsái; Caja fuerte (100 000 €) → cartel luminoso; Remontada → cactus de la suerte. Son decoraciones bonitas con ambiente pequeño (y el cartel gasta 2 €/día): recuerdan, no obligan a optimizar.
- **Partidas antiguas:** migración 8→9 con el recuerdo de la fundación; al día siguiente se generan los recuerdos de su historia real (lanzamientos, contrataciones…).

### D-049 — Tutorial integrado (AW.A)
- **Fecha:** 2026-11-17 · **Estado:** Aplicada (provisional hasta pruebas de juego)
- **Progreso en la partida** (`state.tutorial`, guardado v10). 11 pasos: fundador → conocer al Empirian → pausa y velocidad → primer juego (el plan se explica dentro del diálogo) → progreso y energía → primera decisión → publicar → críticas y ventas → decorar → historia → cómo se desbloquea contratar (informativo; nunca se fuerza una contratación).
- **Hechos reales:** cada paso se completa por un hecho del juego (proyecto creado, decisión tomada, lanzamiento, compra…) o por una marca de la interfaz para lo puramente visual (abrir la ficha, cambiar la velocidad, abrir la historia…). Lo que el jugador hace por su cuenta cuenta y no se repite. Al reiniciar el tutorial, se toma la partida actual como punto de partida (no cuentan los juegos ya hechos), sin tocar nada más.
- **Presentación:** tarjeta pequeña abajo a la izquierda que no bloquea; con una ventana abierta se integra dentro de ella; resaltado del botón y flecha sobre personajes u objetos; oculta durante las decisiones; el bocadillo del fundador calla mientras guía. Textos distintos para ratón (con atajos) y para dedo.
- **Omitir y repetir:** "Omitir tutorial" desde la primera pantalla; Menú › Ayuda (o tecla ?) tiene una guía por temas y "Repetir el tutorial".
- **Partidas anteriores:** quien ya tenía proyectos no recibe el tutorial (puede iniciarlo desde Ayuda); una partida que aún no había empezado su primer juego sí.

### D-050 — Oficina viva: rutinas con propósito (AW.B) y reajuste de encargos
- **Fecha:** 2026-11-17 · **Estado:** Aplicada (provisional hasta pruebas de juego)
- **Pausas en la simulación (deterministas, sin azar):** como mucho **una por persona y día**, de una hora, solo mientras se trabaja:
  - **Descansar** en un sofá o sillón si la energía baja de 30 (+4 de energía más el descanso del mueble); nunca en crunch.
  - **Beber** a media mañana si la energía baja de 55 y hay cafetera (+4) o fuente de agua (+2, nueva, 120 €, sin gastos); en crunch solo el noctámbulo.
  - **Charlar** después de comer, un día de cada dos, si hay alguien sociable (o dos personas con el ánimo bajo): +3 de ánimo a ambos (+5 con alguien sociable); nunca en crunch.
  - Durante la pausa no se trabaja ni se gasta energía.
- **En la escena (solo visual, con el reloj del mundo, congelado en pausa):** cada pausa en su sitio (fuente o cafetera, sofá, pareja cara a cara), animaciones de beber y charlar, estiramientos en el puesto cuando hay cansancio, bostezos al estar agotado, el noctámbulo animado en crunch, el sociable buscando compañía, el curioso que va a mirar un objeto nuevo, el perfeccionista que se toma a pecho cada bug; el equipo celebra un éxito (≥ 8) y se desanima con un fracaso (< 5), se alegra al contratar y se entristece al despedir. El tiempo libre deja de ser un paseo al azar: cada uno va donde tiene sentido según su energía, ánimo y personalidad.
- **Rutas seguras:** si un destino no es alcanzable, el Empirian se queda donde está (antes atravesaba muebles) y lo vuelve a intentar.
- **Duración visible:** una pausa de una hora son 0,4 s reales a 1x; la vista la muestra 4,5 s del reloj del mundo (congelados en pausa) para que se vea levantarse, ir y volver. La simulación no cambia.
- **Reajuste de encargos (medido):** las pausas evitan que el fundador se hunda de cansancio en los encargos (que no tienen control de ritmo), y los encargos pasaron de ≈ 137 000 € a ≈ 235 000 € al año, casi igual que hacer juegos y con menos riesgo. Para devolverles su papel (opción segura pero menos rentable, D-041): tarifa 62 → 40 €/punto, estimación 0,85 → 0,95 (ya no hay agotamiento oculto) y margen de plazo 20–60 % → 5–50 %. Resultado: encargos ≈ 142 000 € (≈ 58 % de los juegos). Las estrategias de juegos apenas cambian (+1 %).

### D-051 — Identidad: editor, ficha y acabados de la oficina (AW.C)
- **Fecha:** 2026-11-17 · **Estado:** Aplicada
- **Editor de Empirians:** un único editor (el de creación, generalizado) para el fundador y los empleados. El comando `edit_empirian` solo cambia nombre (1–24 caracteres), apodo opcional (≤ 16) y aspecto (valores validados contra los catálogos); habilidades, experiencia, personalidad, sueldo, relaciones y recuerdos no se tocan (prueba). Vista previa voxel: el personaje se coloca solo, de frente, en la casilla libre más cercana a la cámara; los demás se ocultan mientras se edita; al cancelar se restaura.
- **Ficha:** al lado de la oficina (ordenador), con retrato, nombre y apodo, personalidad, energía, ánimo, tarea actual, antigüedad, habilidades, especialidades, sus recuerdos y una **biografía hecha solo de hechos** de la partida (`systems/biography.ts`: fundación o llegada, lanzamientos en los que participó y el mejor, punto fuerte, especialidad, habilidades dominadas, estado actual).
- **Acabados:** 5 colores de pared y 4 suelos, puramente estéticos (150 € pared, 300 € suelo, solo se paga lo que cambia); se prueban en la oficina antes de pagar y salir de Decorar sin aplicar lo deshace.
- **Zona de descanso:** puf (descanso 2, 160 €), alfombra redonda, mesita; **rincón acogedor**: un sillón, sofá o puf con una lámpara o planta a ≤ 2 casillas da +1 de descanso, una sola vez (no se acumula; la oficina inicial no lo tiene).

### D-053 — Funcionalidades y prototipos (AW.D.1/D.2, sobre F3.2)
- **Fecha:** 2026-11-17 · **Estado:** Aplicada (provisional hasta pruebas de juego)
- **Funcionalidades:** historia, personalización, multijugador, IA avanzada, editor de niveles, mundo abierto (solo medianos) y multiplataforma. Huecos: 2 en juegos pequeños, 3 en medianos. Desbloqueos por experiencia real: multijugador tras 1 lanzamiento, editor tras 2, mundo abierto tras 3, IA con programación 6 en el equipo, multiplataforma con reputación 45.
- **Efectos:** cada una suma trabajo y complejidad (bugs) y tiene un riesgo técnico oculto; da atractivo (techo de calidad) según lo bien que encaje con el tema, con rendimientos decrecientes, o **alcance** (más ventas) independiente del tema. Se explican con palabras ("Poco trabajo", "Riesgo alto", "Encaja con el tema", "Más jugadores"). El "¿Por qué?" de la nota las menciona.
- **Riesgo oculto:** decidido al empezar de forma determinista a partir de la semilla (no consume tiradas). Sin prototipo aparece a un 35 % de la producción: sacarla adelante (+80 % de su trabajo), recortarla (se recupera la mitad, pero baja el interés) o dejarla tal cual (−0,6 de techo y más bugs).
- **Prototipo:** +4 % de trabajo y 200 €. Al terminar el concepto revela los problemas cuando arreglarlos cuesta poco (+25 %) o quitarlos no cuesta nada; si no hay problemas, valida la idea (+0,15).
- **Medido (16 semillas, juego pequeño):** sin funcionalidades 166–188 €/día; una que encaja con tiempo para hacerla 234 €/día y +0,8 de nota; dos que encajan con más plazo dan la mejor nota pero menos €/día; una que no encaja o dos de golpe en poco tiempo, peor que nada (119–153 €/día); las de alcance venden más con peor nota. El prototipo compensa con funcionalidades arriesgadas (multijugador 208 frente a 187 €/día) y no con las seguras. Ninguna combinación domina.

### D-052 — Primera ampliación de la oficina (AW.E.1 / GT.4)
- **Fecha:** 2026-11-17 · **Estado:** Aplicada (provisional hasta GT.7)
- **Por qué ahora:** en la habitación inicial solo cabía un empleado; sin más espacio no se podían probar equipos mayores (orden ajustado: E.1 antes que D, como pedía el propietario si era necesario).
- **Estudio:** de 10×8 a 14×10 casillas; la cuadrícula crece hacia el frente del diorama, así que paredes, muebles, decoraciones y equipo se quedan exactamente donde estaban (prueba). Segunda ventana. La cámara encuadra la sala entera y la luz cubre el nuevo espacio.
- **Coste:** 25 000 € una vez + 60 €/día de alquiler (≈ 22 000 € al año: un uso del dinero con sentido, Q-011). Plazas: hasta 6 empleados más el fundador (antes 3, en la práctica 1 por espacio). Medido: caben al menos 4 escritorios más que en la habitación, todo el suelo libre sigue conectado y nadie atraviesa muebles.
- **Momento:** el equipo lo celebra y queda en la Historia del estudio ("estrena un estudio más grande"). Partidas anteriores: sin cambios (siguen en la habitación; sin migración).

### D-054 — Reparto de tareas (AW.E.2, sobre GT.3)
- **Fecha:** 2026-11-17 · **Estado:** Aplicada (provisional hasta pruebas de juego)
- **Papeles:** cada persona puede estar en **Auto** (por defecto: hace lo que pide el proyecto; no se guarda nada, partidas antiguas sin cambios), **Diseño**, **Código** o **Pruebas**. Se elige en la tarjeta del Equipo (solo con 2 o más personas) y hay un botón **Reparto automático** que lo deshace todo. La ficha muestra el papel.
- **Especialistas (diseño o código):** +12 % de velocidad en lo suyo, pero el juego necesita su mezcla: si el reparto real de trabajo se aleja más de 15 puntos del enfoque del juego, baja el techo de calidad (2,5 por unidad de desvío). La tarjeta lo explica con la mezcla actual ("62 % código, el juego pide 45 %").
- **Pruebas:** durante la producción dedica el 65 % de su tiempo a buscar y arreglar bugs y el 35 % a construir; mientras alguien prueba, los demás introducen un 40 % menos de bugs (revisión). En el pulido, prueba en vez de pulir; los especialistas apenas prueban. Si todos son de Pruebas, construyen igualmente (el juego no se queda bloqueado).
- **Medido (6 semillas, 2 personas):** en un juego pequeño con plazo holgado gana el automático (6,8) o un diseñador y un programador si el enfoque es equilibrado (6,9); con enfoque 0,3 todo código cae a 5,2. Con tester: en un juego pequeño y holgado pierde (6,5–6,6, producción más lenta) pero en un mediano ajustado (56 días) gana claramente (6,25 frente a 5,8; con funcionalidades con muchos bugs, 6,2 frente a 4,8). Ningún reparto domina; pruebas de no-dominancia en `tests/sim/roles.test.ts`.
- **Sin automatizar más:** con 2–3 personas basta un selector por persona; la asignación automática por fases es una idea para equipos grandes (Funcionalidades futuras, ROADMAP AW.E).

### D-055 — Primeros eventos de historia (AW.D, "The Next Chapter")
- **Fecha:** 2026-11-17 · **Estado:** Aplicada (provisional hasta pruebas de juego)
- **Motor:** los mismos eventos dinámicos de LS.7 (`systems/events.ts`): disparador sobre el estado real, probabilidad diaria, enfriamiento por tipo, **como mucho 2 por proyecto y 14 días entre dos eventos** (sin cambios). Nuevo: el evento puede tener **portavoz** (el empleado implicado pregunta él mismo y levanta la mano), cada uno ocurre **una vez por proyecto o encargo**, y deja un **recuerdo en la Historia con las personas implicadas** (aparece en su ficha). Contenido nuevo en `systems/storyEvents.ts`, números en `SIM_CONFIG.storyEvents`.
- **Seis eventos:**
  - **Idea de un empleado** (concepto o primera parte de la producción; más probable si es curioso o creativo): adoptarla (+techo según su creatividad, +6 % de trabajo, ánimo ↑↑), guardarla para el próximo juego (ánimo ↑) o rechazarla (ánimo ↓).
  - **El cliente pide cambios** en un encargo a medias: aceptarlos cobrando (+30 % de trabajo, +35 % de pago, +20 % de plazo), hacerlo como favor (+15 % de trabajo, reputación +3) o negarse (reputación −1).
  - **Feria de videojuegos** con el juego en producción o pulido: stand (1 500 €, interés ↑↑, reputación +1, ánimo del equipo ↑, 2 días de trabajo menos), mesa pequeña (300 €, interés ↑) o no ir.
  - **Crítica influyente** de un lanzamiento reciente: mandarle el juego es apostar por su calidad real (nota ≥ 7: ventas ×1,35 cinco semanas; < 5,5: ×0,75 y reputación −2), una entrevista da un empujón seguro (×1,12) a cambio de tiempo, o rechazarla.
  - **Discusión en el equipo** (producción, con empleados): hacerlo bien (+5 % de trabajo, bugs ×0,8), seguir adelante (−5 % de trabajo, bugs ×1,2) o término medio; quien gana se anima y quien pierde se desanima. Es la base de las relaciones de E.3.
  - **Petición de formación** (empleados con ≥ 14 días en el estudio): curso (900 €, +½ nivel aprox. en su habilidad principal, un día fuera), libros (150 €, menos) o "ahora no" (ánimo ↓).
- **Aplazado:** "un juego antiguo vuelve a estar de moda" espera a los productos persistentes (GT.6); ya existe el resurgimiento de un tema (LS.6).
- **Medido:** en carreras de un año todos aparecen en juego normal (con un empleado: formación y discusión en 5–6 de cada 10 partidas). Los eventos cambian la suerte de las semillas: con 6 semillas el escenario "encargos tras un fracaso" pasaba de 1,07× a 0,90× los juegos puros; con 52 semillas queda en 0,94–1,0× (antes ≈ 1,0–1,07×): ferias y críticas premian un poco más publicar juegos. La prueba de economía usa ahora 12 semillas y exige ≥ 0,92× (antes 0,95× con 6).
- **Simulador:** las carreras contestan los eventos como un jugador sensato (adoptar la idea, cobrar los cambios, mesa en la feria, entrevista, término medio, libros); `autoplay` usa opciones neutras.

### D-056 — Relaciones en el equipo (E.3)
- **Fecha:** 2026-11-22 · **Estado:** Aplicada (provisional hasta pruebas de juego)
- **Compromisos de diseño:** ligeras y basadas en hechos (nada aleatorio: no hay "química" por sorteo, solo rasgos), explicables en una línea, efectos moderados con tope y una tensión que siempre se suaviza. Ninguna relación mala puede hundir el estudio.
- **Modelo:** `state.relations` (opcional; partidas antiguas empiezan sin relaciones, sin migración). Por pareja: vínculo −100…100, días trabajados juntos, lanzamientos y éxitos compartidos, mentoría. Los tipos (amistad ≥ 45, buen equipo, respeto, mentoría, tensión ≤ −15, rivalidad ≤ −40) se derivan, no se guardan.
- **Hechos:** charla +3 (×1,25 por cada sociable, ×0,8 por cada perfeccionista, ×1,2 si ambos curiosos); día trabajando juntos +0,4 solo mientras el vínculo < 20; crunch −0,6 al día; lanzamiento +2, éxito (≥ 7) +6, fracaso (< 5) −4 (o +3 entre amigos); perder una discusión −14, acuerdo +5; la tensión se recupera +0,3 al día. Las ganancias se reducen al acercarse a ±100.
- **Efectos:** coordinación × (1 ± hasta 5 %) según el vínculo medio; ánimo ±0,3/día como máximo; mentoría: +3 de experiencia diaria al aprendiz y +1 de gestión al mentor, se cierra al quedar a 0,5 niveles (+10 de vínculo). Los amigos también tienen días de charla; nadie charla con quien tiene tensión; las discusiones (`team_debate`) surgen entre la pareja con peor vínculo.
- **Medido (carreras de un año con un empleado):** según la semilla aparece respeto (2 éxitos compartidos), amistad (con un compañero sociable) o mentoría; sin crunch ni discusiones no aparecen tensiones. Una primera versión hacía amigos a todos (trabajar juntos sumaba sin límite): corregido con el tope.
- **Pendiente:** más reacciones visibles (p. ej. el mentor en el puesto del aprendiz en vez de cara a cara) y relaciones como causa de eventos (oferta de otra empresa, cambio de especialización).

### D-057 — Deuda técnica (F3.4)
- **Fecha:** 2026-11-23 · **Estado:** Aplicada (provisional hasta pruebas de juego)
- **Sistemas reutilizados:** el motor de momentos de F3.1 (con portavoz, como los eventos de D-055), el registro causal y el "¿Por qué?", la Historia, la herencia entre proyectos (como las ideas guardadas), el ritmo de trabajo y las relaciones (D-056). No se ha creado ningún panel nuevo: solo una etiqueta en la tarjeta del proyecto y otra en la del juego nuevo.
- **Modelo:** `Project.debt` 0…100 y `company.techDebt` (opcionales; sin migración). Programar en producción suma 0,1 por punto técnico × ritmo (tranquilo 0,5, normal 1, crunch 2) × persona (habilidad ±8 % por nivel, perfeccionista ×0,7) × equipo (relaciones: hasta ∓20 %).
- **Costes (con tope):** programación −0,4 % por punto (máx. −20 %), bugs +1 % por punto, techo −0,015 por punto por encima de 10 (máx. −0,6). Palabras: sólido < 12 ≤ con parches < 35 ≤ frágil.
- **Herencia:** al publicar, el 40 % pasa al estudio (lo anterior se reduce a la mitad; máx. 40) y el siguiente juego empieza con ello (registrado y explicado).
- **Momentos:** *atajo* (solo con equipo, 20–50 % de la producción): −12 % del trabajo restante y +12 de deuda; *hacerlo bien*; *base sólida*: +4 % de trabajo, −8 de deuda y −10 % de trabajo en el siguiente juego. *Revisión del código* (deuda ≥ 20): reescribir el 75 % (0,8 puntos de trabajo por punto de deuda), arreglar el 40 % o seguir así.
- **Medido (6–8 semillas):** juego normal −2 % €/día y tranquilo +1 % respecto a 0.11.0; crunch todo el proyecto −11 % (primera versión −24 %: se redujo el multiplicador de 3 a 2). Atajo: +2 % a +17 % en un juego que no llega a tiempo (14–18 días), −3 % a −7 % en dos juegos seguidos. Base sólida: −6 % en un solo juego ajustado, +1 % en dos holgados. Reescribir, arreglar o seguir así quedan a ±3 % en dos juegos con crunch; la diferencia está en lo que hereda el tercero. Juegos pequeños en solitario: deuda 8–12, sin revisión.
- **Detectado al probar:** la primera versión del atajo nunca compensaba y la base sólida tampoco; además, los momentos nuevos iban primero y desplazaban a "vas con retraso" (máx. 3 por proyecto). Se corrigió el equilibrio, se pusieron al final de la lista y el atajo solo se ofrece con equipo.

### D-058 — Cambiar el alcance a mitad de producción (F3.2) y corrección del tester (D-054)
- **Fecha:** 2026-11-23 · **Estado:** Aplicada (provisional hasta pruebas de juego)
- **Idea de alcance:** entre el 15 y el 45 % de la producción, si queda un hueco de funcionalidad libre, la persona más creativa propone añadir la funcionalidad que mejor encaja con el tema (o, si el tema está de moda, una que llegue a más jugadores). Opciones: **añadirla** (cuesta un 30 % más de trabajo que si se hubiera planeado, con su riesgo oculto de siempre), **añadirla y retrasar 7 días** (interés ×0,9) o **mantener lo planeado**. Queda en la Historia con quien la propuso, que se alegra (+5) o se desanima un poco (−2).
- **Ritmo:** como mucho **una propuesta de equipo por proyecto** (atajo de código o idea de alcance, elegida por proyecto a partir de la semilla). En solitario solo hay ideas de alcance. Se mantienen 3 momentos por proyecto y 4 días entre ellos.
- **Medido (8 semillas, juego pequeño sin funcionalidades):** con 42 días, añadir 384 €/día frente a 302 manteniendo (con más plazo, 367); con 30 días, añadir sin más plazo empeora (179 frente a 210) y añadir con más plazo es lo mejor (327, frente a 291 de mantener y retrasar gratis desde el panel). Mantener lo planeado es la opción segura cuando no se puede mover la fecha. Aparece solo si el jugador dejó huecos libres: un plan completo nunca recibe la propuesta.
- **Corrección de D-054 (tester):** la ventaja medida del tester en juegos medianos ajustados dependía de que el simulador contestara el plan de pulido con "todo mejoras, sin pruebas". Con el plan equilibrado, el tester no ganaba nunca (opción hueca). Ahora construye la mitad del tiempo (antes 35 %), los demás cometen la mitad de bugs (antes 60 %) y, como revisa el código, **el equipo deja la mitad de deuda técnica**. Medido con plan equilibrado: gana en mediano ajustado (49 días: 6,27 frente a 6,03), empata en mediano holgado y pierde en pequeño holgado (6,60 frente a 6,80).

### D-059 — Reputación con memoria (F3.8) y corrección de la pausa (ML.1)
- **Fecha:** 2026-11-23 · **Estado:** Aplicada (provisional hasta pruebas de juego)
- **Pausa (causa real, no parche):** un Empirian que llegaba a un punto intermedio de su ruta justo en el último fotograma antes de pausar no recalculaba su orientación hasta el fotograma siguiente, que ya iba con el tiempo del mundo parado: la orientación objetivo cambiaba en pausa (la rotación visible no, porque se interpola con el tiempo). Capturado con instrumentación en la e2e (1 de cada ~6 ejecuciones a 4x). Corrección: con el tiempo del mundo parado `step()` no cambia ni la ruta ni la orientación, al llegar a un punto ya mira hacia el siguiente tramo, y la postura tampoco cambia en pausa (salvo la vista previa del editor). La foto de la prueba incluye ahora la rotación visible y la postura. Prueba de regresión `tests/render/pause.test.ts` (falla con el código anterior) y e2e de pausa a 1x/2x/4x/8x: 16 ejecuciones seguidas sin fallos. Dos falsos fallos de la propia prueba, demostrados con datos: el renderizador por software a veces no dibuja ningún fotograma durante 400 ms (ni el mundo ni la simulación avanzan), y a 8x una decisión puede aparecer entre contestar y pulsar pausa. La prueba ahora espera a que avance el tiempo del mundo y reintenta tras contestar.
- **Reputación — decisión de diseño:** se mantiene el prestigio general (`company.reputation`, sin cambios) y se añade una **trayectoria** con tres aspectos (calidad, cumplimiento de fechas y promesas, innovación), cada uno de −10 a 10. No hay barras nuevas: se cuenta con palabras ("Famosos por su calidad", "Fama de impuntuales", "Algo repetitivos"…) en la Historia del estudio y en el plan del siguiente juego.
- **Hechos:** lanzamiento (nota respecto a 6 y fallos → calidad; fecha anunciada cumplida o semanas de retraso → cumplimiento; tema nuevo, funcionalidades y prototipo validado → innovación; repetir tema sin nada nuevo → algo repetitivo), encargos (a tiempo, antes o tarde; cancelar), error grave (parchear ya, más tarde o ignorarlo). Cada hecho lleva el aspecto hacia su valor (35 %), pero **solo en su dirección**: un pequeño fallo no "mejora" una mala fama ni un buen encargo estropea una buena. Cada semana todo se olvida un 1,5 %: nada es permanente y siempre se puede recuperar.
- **Efectos (moderados, con tope):** críticas más o menos pacientes con los fallos (±15 % de la penalización, explicado en "¿Por qué?"); interés inicial de un juego nuevo (±0,4 por calidad, ±0,3 por innovación si trae funcionalidades); clientes que pagan ±8 % y dan ±10 % de plazo. Sin doble castigo: los fallos ya restan en la nota, la fama solo cambia la paciencia con ellos.
- **Historia:** llegar a "famosos"/"mala fama" en un aspecto, y **salir** de una mala fama, quedan como recuerdos (repetibles tras recuperarse), con reacción del equipo en la oficina.
- **Medido (3 semillas, 4 juegos):** con juegos de 6–7 la calidad queda en "juegos cuidados"; un fracaso inicial (nota 3, 25–41 fallos) la hunde a "calidad irregular" y tres juegos normales la devuelven a neutral; cuatro juegos del mismo tema dan "algo repetitivos", cuatro temas distintos no. Los hitos de fama solo llegan con éxitos sostenidos (≥ 7,7 sin fallos) o fracasos repetidos.

### D-060 — Proyectos diferentes sobre el mismo sistema (D.4)
- **Fecha:** 2026-11-23 · **Estado:** Aplicada (provisional hasta pruebas de juego)
- **Sin modos separados:** el tipo de proyecto sale del plan y se fija al empezar; se ve como una etiqueta en el mismo diálogo de "Nuevo videojuego".
  - **Indie** (juego pequeño, fundador y como mucho una persona): barato y de poco riesgo; si la idea está **redonda** (enfoque adecuado al tema, al menos una funcionalidad que encante a los jugadores de ese tema y ninguna fuera de lugar) gana +0,25 de techo, explicado en "¿Por qué?". La primera versión lo daba a cualquier juego pequeño con buen enfoque y hacía dominante lo pequeño (1,59× frente a mediano en la prueba de viabilidad): ahora exige una elección.
  - **Ambicioso** (juego mediano con ≥ 2 funcionalidades): +0,5 de interés inicial; se le juzga con expectativas altas: nota ≥ 8 → fenómeno (ventas ×1,35 seis semanas), nota < 7 → decepción (×0,75); cada funcionalidad extra cuesta un 3 % de coordinación por persona extra (máx. −15 %). Todo queda en la Historia.
  - **Encargos:** el mismo sistema de contratos, con **relación por cliente** (confianza −10…10 y trabajos): a tiempo +3, antes +4, tarde −3 por cada 3 días, cancelar −6. Los clientes con confianza pagan hasta +15 %; tras 3 trabajos bien hechos se vuelven **habituales** (recuerdo) y vuelven a pedir con frecuencia; uno defraudado (≤ −3) deja de pedir y perdona poco a poco (+0,5 por semana).
- **Medido (8 semillas, con 70 días de ventas):** indie en solitario sin funcionalidad 221 €/día (6,4), con la funcionalidad que encaja 364 €/día (7,7); mediano con equipo y 1 funcionalidad 520 €/día; ambicioso bien planeado 533 €/día (7,5), con plazo corto 571 €/día pero rozando la decepción (mín. 6,5); **ambicioso con funcionalidades que no encajan 460 €/día frente a 605 del mediano normal (−24 %)**. Año completo (12 semillas): solo juegos 235 000 € (190–298 k), solo encargos 163 000 € (157–170 k: menos, pero muy previsible), mixto 228 000 €.

### D-061 — Decisiones conectadas (bloque 3)
- **Fecha:** 2026-11-23 · **Estado:** Aplicada (provisional hasta pruebas de juego)
- **Conexiones que ya existían (documentadas, sin doble castigo):** deuda técnica → más bugs → fama de calidad (la fama solo cambia la paciencia con los fallos, no vuelve a restar la nota); relaciones → coordinación (±5 %) y menos deuda (hasta −20 %); tester → menos deuda; ampliar el alcance retrasando la fecha → la fecha anunciada se mueve → fama de cumplimiento.
- **Nuevas:** **experiencia ↔ riesgo:** el mejor programador del equipo reduce el riesgo oculto de las funcionalidades un 6 % por nivel por encima de 5 (−27 % con la habilidad máxima); la etiqueta de riesgo del plan lo refleja. **Prototipo ↔ confianza:** un prototipo validado aumenta el interés (+0,3), además de su bonificación de techo.

### D-062 — Progresión: de pequeño a imperio (desbloqueos por hitos)
- **Fecha:** 2026-11-23 · **Estado:** Aplicada (provisional hasta que el propietario juegue) · Diseño completo en `docs/PROGRESSION.md`.
- **Problema (prueba del propietario en macOS):** demasiada información y posibilidades desde el principio.
- **Decisión:** no se elimina ninguna mecánica; se presentan cuando el estudio llega a hitos reales: *mejor equipo* (el primer juego entra en producción), *planificar* y *periódico* (primer lanzamiento), *encargos* (primeras ventas semanales), *equipo* (dos lanzamientos, un encargo entregado o un lanzamiento con 15 000 €), *estudio* (dos juegos publicados: medianos, prototipo, estado del código, fama) y *ampliación* (oficina llena o cuatro juegos). Nunca se vuelve a bloquear lo alcanzado ni lo ya usado (evidencia).
- **Simulación:** `systems/progress.ts`; guardado v11 con migración que reconstruye el progreso de las partidas antiguas en silencio. El primer juego es tranquilo (sin eventos del estudio ni ideas de alcance); los encargos no generan ofertas hasta desbloquearse; la revisión del código llega con el estudio. Un aviso de desbloqueo nunca interrumpe una decisión.
- **Interfaz:** lo no desbloqueado no se muestra (sin candados); una sola línea anuncia lo siguiente. Aviso «¡Nuevo! …» con una frase, confeti en la oficina, recuerdo en la Historia y un punto «nuevo» en el botón durante 3 días. Ayuda, menú, guardar, pausa y velocidades siempre disponibles.
- **Medido:** primer juego de 29 a 15 botones, de 164 a 96 palabras, de 5 a 0 bloqueos; tarjeta del proyecto de 7 a 4 indicadores; Decorar de 81 a 38 palabras (capturas antes/después en `docs/screenshots/progression/`). Carrera normal (simulador): mejor equipo día 4, planificar y periódico día 43, encargos día 50, equipo días 50–64, estudio día 90, ampliación días 184–303; nadie se queda bloqueado.
- **Consecuencia de diseño:** ya no se puede empezar solo con encargos (los clientes llegan con las primeras ventas). El simulador anual («C») hace ahora un juego y después encargos. El simulador también contrata durante un proyecto (un jugador puede hacerlo siempre).

### D-063 — El juego cobra vida: objetivo natural, lanzamientos memorables y pantallas expresivas
- **Fecha:** 2026-11-24 · **Estado:** Aplicada (provisional hasta que el propietario juegue)
- **Objetivo siguiente (bloque 1.3):** una sola línea discreta en el HUD con la próxima ambición cercana, leída del estado real (`systems/goals.ts`): crear el primer juego → terminarlo → primeras ventas → mejor equipo → una buena crítica (7) → primer encargo → primera contratación → un juego mediano → una gran crítica (8) → ampliar → un proyecto ambicioso. Nunca señala algo bloqueado; sin recompensas ni lista de misiones; al tocarla abre lo que corresponde; desaparece cuando no queda nada.
- **Lanzamientos (bloque 5):** banner «¡A la venta!» sobre la oficina; la tarjeta de resultados abre con un titular según el **nivel** del lanzamiento (`systems/launch.ts`): *fracaso* (< 5), *correcto*, *sorpresa* (≥ 7 y al menos 0,8 por encima del mejor juego anterior; 6 si es el primero) y *éxito* (≥ 8). La nota sube contando (respeta «reducir movimiento»). Un fracaso muestra la lección (la causa negativa principal) y el botón «Aprender y seguir». Avisos de progreso al 25/50/75 % en el primer juego, solo al 50 % después.
- **Pantallas (bloque 3.1):** cada monitor muestra lo que hace su dueño (código, diseño, pruebas, arreglar bugs, ideas, fiesta, apagado). Una textura por actividad compartida por todos los monitores (no una por monitor); solo se redibujan las que están en uso y con el tiempo del mundo (la pausa las congela).
- **Interfaz robusta (bloque 0.2):** una decisión y los resultados de un lanzamiento ya no se tapan entre sí: la decisión va primero y los resultados esperan. Antes, una decisión que llegaba justo al lanzar quedaba pendiente e invisible con el juego en pausa (bloqueo sin salida hasta recargar).

### D-064 — Productos persistentes (GT.6): catálogo, parches, actualizaciones y vida posterior
- **Fecha:** 2026-11-24 · **Estado:** Aplicada (provisional hasta que el propietario juegue) · Diseño en `docs/PRODUCTS.md`.
- **Decisión:** un juego publicado sigue vivo. Desde «Tus juegos» (botón de la caja, o desde la tarjeta de cada juego) se puede **parchear** (arregla todos los bugs que quedan; la nota no cambia; +1 reputación, algo de fama de calidad y ventas ×1,15 durante 4 semanas si sigue a la venta) o dar **contenido nuevo** (un pequeño relanzamiento: ventas extra proporcionales a la primera semana del juego que decaen durante 8 semanas; vuelve a la venta si se había retirado; fama de innovación). Ambos son un **trabajo de mantenimiento**: la tercera actividad junto a juego y encargo; mientras dura no se avanza en otra cosa.
- **Límites (sin estrategia dominante):** actualizaciones solo con nota ≥ 6,5, como mucho 2 por juego y hasta 300 días tras el lanzamiento; la segunda vale el 60 % y cuesta un 50 % más. El parche requiere bugs (no se puede repetir en bucle).
- **Vida posterior:** como mucho una nota tranquila por juego y una cada 3 semanas en el estudio (crítica tardía, pocos pero fieles, comunidad, despedida, abandonado). El sorteo usa su propio hash (semilla + día) para no alterar la suerte de los demás sistemas. «Abandonado» solo si nadie lo parcheó y el evento de bug crítico no lo trató ya (sin doble castigo).
- **Progresión (D-062):** nuevo desbloqueo *Tus juegos* con dos juegos publicados y uno con su campaña de lanzamiento completa.
- **Medido (12 semillas, simulador de carreras, estrategia «M» = juegos + cuidar productos):** primer año +3,3 % de dinero frente a solo juegos, gana en 8/12 semillas; segundo año, abusar de ello (~14 mantenimientos) −2,5 %, gana en 4/12. Un parche típico cuesta ~1 semana con el fundador solo (20 + 3 puntos por bug). Una actualización da ventas extra positivas pero menores que media campaña de lanzamiento en todas las semillas probadas (grupo de control). Guardado v12 con migración.

### D-065 — Empirians y oficina vivos (gestos con personalidad, detalles ambientales)
- **Fecha:** 2026-11-26 · **Estado:** Aplicada (provisional hasta que el propietario juegue)
- **Gestos** (`src/render/gestures.ts`): estirarse, bostezar, inspiración, concentración, rascarse la cabeza, frustración, puño arriba, saludo, asentir, hombros caídos y mirar. Envolvente suave sobre la pose; sentado o recostado solo se mueven brazos y cabeza (sin nuevas colisiones con sillas y sofás; probado con geometría real orientada).
- **Personalidad:** ritmo propio por Empirian (hash de su id, sin `Math.random`), pesos según rasgo (perfeccionista: más concentración y frustración ante bugs; curioso: más inspiración; sociable: más saludos y reacciones; noctámbulo: bosteza por la mañana, se anima en las últimas horas), energía y ánimo. Hay momentos sin gesto.
- **Reacciones:** a ideas, lanzamientos, fama, logros, contrataciones, decisiones y decoración nueva, cada uno con su retraso y su estilo (antes todos a la vez). Saludos al cruzarse (por pareja, como mucho cada 45 s de mundo).
- **Oficina:** objeto personal en cada escritorio según el rasgo de su dueño, vapor de la taza por la mañana mientras se trabaja, luz del ordenador que parpadea al trabajar. Solo visual: sin efectos en la simulación.
- Todo en tiempo de mundo: la pausa lo congela.

### D-066 — Primera identidad sonora (Web Audio procedural)
- **Fecha:** 2026-11-26 · **Estado:** Aplicada (provisional hasta que el propietario la escuche)
- **Decisión:** sonidos sintetizados en tiempo real (`src/audio/sound.ts`), sin archivos ni dependencias: clic suave, abrir/cerrar, confirmar, error, compra, colocar, desbloqueo, publicación, celebración, decisión, monedas, bug, idea, bug arreglado, teclados y un tono de sala muy bajo.
- **Reglas:** el audio empieza con el primer gesto (norma de los navegadores); volumen general, efectos y ambiente, y silencio, guardados solo en este navegador (no en la partida); intervalo mínimo por sonido, máximo de voces y ±3 % de variación de tono; la pausa silencia los sonidos del mundo (teclados, ambiente, bugs, ideas) pero no los de la interfaz; sin Web Audio (o con `?mute`) el juego funciona igual.

### D-067 — Recuerdos físicos e identidad de cada juego
- **Fecha:** 2026-11-26 · **Estado:** Aplicada en desarrollo (provisional hasta que el propietario juegue)
- **Identidad** (`src/render/productArt.ts`): cada juego tiene su caja y su portada, derivadas solo del propio juego: color y motivo por temática (bandera a cuadros, calavera, olla, robot), sello dorado si fue un éxito (≥ 8) o estrella si fue bueno (≥ 7), caja más ancha para juegos medianos y una pegatina por actualización de contenido. La misma identidad aparece en la tarjeta de resultados y en «Tus juegos».
- **Cajas físicas:** todos los juegos publicados aparecen solos, en orden de lanzamiento, en la estantería (5 huecos) y en la nueva **vitrina de juegos** (12 huecos; se pueden poner varias). Las partidas antiguas recuperan las cajas de todos sus juegos (se derivan del estado). Corrige dos fallos anteriores: las cajas de la estantería atravesaban su lateral y una se apoyaba dentro de una balda.
- **Recuerdos de hitos reales** (logros → objeto en Decorar): portada enmarcada del **primer juego real** (primer lanzamiento), cartucho de oro (diez juegos), tablón de los fans (primera actualización de contenido). Nada aleatorio.
- **Historia del producto:** versión (1.0, +0,1 por parche, +1 por actualización), evolución de ventas en miniatura en el catálogo, aniversarios de los juegos destacados (nota ≥ 7 o grandes ventas) a 1, 5 y 10 años; sin azar. (Con un recuerdo por juego y año, una carrera de 30 juegos superaba el presupuesto de tamaño de guardado y llenaba de avisos: medido y limitado.)
- **Catálogo nuevo:** consola retro (los Empirians van a «investigar» en su tiempo libre), estante de figuras, pila de libros, monstera.

### D-068 — Ideas del equipo (inspiración ligera)
- **Fecha:** 2026-11-26 · **Estado:** Aplicada en desarrollo (provisional)
- **Decisión:** las ideas para el próximo juego surgen de las personas y de la historia del estudio, sin árbol tecnológico ni moneda: secuela tras un éxito, lección tras un fracaso, dos amigos charlando (tema + funcionalidad que encaja), un curioso (un tema poco probado), la comunidad de un juego. Como mucho 3 en espera y una nueva cada 12 días; sorteo propio (semilla + día). Solo con el desbloqueo *planificar*.
- **Uso:** opcionales, en el diálogo de nuevo juego; pulsar una ajusta el plan para seguirla. Un juego que la sigue de verdad gana +0,3 de techo de calidad pero es un 12 % más de trabajo (más ambicioso: más días y salarios); la idea se gasta; un plan que no la sigue no puede usarla. **Medido** (12 semillas, estrategia «N» que siempre sigue la idea): sin el coste de trabajo era dominante (+7–8 % de dinero, gana 11–12/12); con él, −0,7 % el primer año (gana 5/12) y +2 % el segundo (8/12). Prueba de no-dominancia en `economy.test.ts`. **Revisado (0.20.0, ideas de «ensoñación» en producciones largas):** con ideas más frecuentes, seguirlas siempre (planificando +5 días) da mejores juegos (nota 6,61 frente a 6,27 el primer año; 7,23 frente a 6,94 el segundo) y menos dinero (−5 % y −16 %: juegos más largos y lejos del tema más rentable). Es un intercambio calidad/dinero, ni dominante ni trampa; la prueba comprueba ambas cosas. Las ideas de ensoñación eligen el tema con más demanda del momento (al azar eran malas apuestas). El recuerdo se crea cuando un juego sigue la idea (cada idea dejaba un recuerdo y el guardado superaba su presupuesto). Aviso discreto (sin ventana) y bombilla sobre quien la tuvo.

### D-069 — Acontecimientos contextuales: noticias sin ventana y personalidad en las decisiones (1.ª parte)
- **Fecha:** 2026-11-26 · **Estado:** Aplicada (provisional)
- **Revisión:** los eventos existentes (idea del equipo, cambio de encargo, feria, crítica influyente, debate, petición de formación, *streamer*, rival, bug crítico, idea inesperada) ya dependen del estado real (fase, relaciones más débiles, habilidad principal, bugs ocultos…). Se mantienen como decisiones con ventana.
- **Nuevo — recomendación de un cliente (noticia, sin ventana):** un cliente fiel y contento (≥ 3 encargos, confianza positiva) recomienda el estudio **una vez** a un cliente nuevo: aparece una oferta suya un 5 % mejor pagada (sustituye a la que antes caduca), con aviso y recuerdo. **Medido:** con +15 % los encargos llegaban a 0,755 del dinero de solo juegos (límite de diseño 0,75: deben seguir siendo la opción segura de menor rendimiento); con +5 %, 0,744.
- **Personalidad en el debate:** si hay un perfeccionista, es él quien quiere rehacer bien; un noctámbulo prefiere seguir adelante.
- **Ritmo (bloque 9), medido con el simulador** (días seguidos sin nada notable el primer año, 8 semillas): juegos pequeños 18–20; crecimiento con juegos medianos 37–48; equipo y juegos medianos hasta 79 (≈ 4 min a 1x), siempre durante una producción mediana. **Cambio:** si una producción lleva 25 días sin ideas, la persona más creativa empieza a imaginar el siguiente juego (idea de «ensoñación», tema con más demanda del momento). Resultado: 17–18 / 23–31 / 25–30 días; unas 5–8 notas más al año, sin ventanas.
- **Distinción de acontecimientos:** ambientales (gestos, vapor, reacciones), noticias (recomendación, vida posterior de los productos, ideas del equipo: aviso breve), conversaciones (pausas y charlas, recuerdos) y decisiones importantes (ventana).

### D-070 — Decisiones pendientes: oficina o proyecto, y un juego antiguo vuelve a estar de moda
- **Fecha:** 2026-11-27 · **Estado:** Aplicada (provisional)
- **Oficina o proyecto** (con dinero, dos juegos publicados y una oficina sencilla para el tamaño del equipo; como mucho dos veces): *mejorar la oficina* (coste 15 % de la caja, 2 500–8 000 €: ánimo y energía ahora y **+2,5 de ambiente para siempre**), *reservarlo para el lanzamiento* (el dinero se convierte en interés del juego actual o del siguiente) o *ahorrar*. Medido (12 semillas): oficina −0,9 % de dinero el primer año y +1,6 % el segundo; lanzamiento −0,4 % / +0,4 %. Ninguna domina. (Primera versión: la mejora era solo momentánea y no compensaba nunca; ahora es una renovación duradera.)
- **Un juego antiguo vuelve a estar de moda** (un juego real con nota ≥ 6,5, de hace ≥ 150 días, ya fuera de su campaña, cuya temática está en alza; **una vez por juego**): promocionarlo (1 200 €, una ola de ventas limitada), darle contenido nuevo (si el estudio está libre), apuntar una idea de secuela o seguir con los planes. Medido: ocurre en 10 de 12 carreras de dos años; promocionar aporta ≈ +1 %.

### D-071 — Calidad de vida: cámara, deshacer, avisos y móvil
- **Fecha:** 2026-11-27 · **Estado:** Aplicada (provisional)
- **Cámara** (`src/render/cameraRig.ts`, tiempo real: funciona en pausa): zoom suave (rueda, pellizco, +/−), desplazar arrastrando la oficina (con ratón o un dedo) y con las flechas, órbita suave ±22° (Q/E o arrastre con botón derecho/Mayús) que mantiene las paredes detrás, «Ver de cerca» y «Seguir» desde la ficha de cada Empirian, botón «Vista general» que solo aparece cuando la vista no es la de siempre, Esc deja de seguir. Arrastrar no cuenta como toque (no abre ventanas). Rotación de 90°: descartada por ahora (las paredes taparían la oficina sin un sistema de paredes recortables).
- **Deshacer en decoración** (`src/sim/systems/decorUndo.ts`): el último cambio (compra, movimiento, venta o equipo) con el dinero exacto, solo mientras no pase tiempo de juego (decorar pausa el juego); botón y Ctrl+Z/Z. Sin duplicados ni pérdidas (probado).
- **Avisos:** los idénticos se agrupan con un contador; un toque los cierra.
- **Móvil (emulación):** en vertical la barra superior no cabía (la velocidad 1x quedaba fuera): ahora la velocidad va en su propia línea. Menú de sonido, diálogo de nuevo juego con ideas y «Tus juegos» caben y se desplazan en horizontal y vertical. **No probado en dispositivo real.**

### D-072 — Oficina funcional: acabados, muebles con uso, interacciones, zonas y estilo
- **Fecha:** 2026-11-27 · **Estado:** Aplicada (provisional)
- **Acabados** nuevos (5 paredes, 5 suelos), solo estéticos y al mismo precio que los anteriores.
- **Muebles con uso** (`use` en `ItemDef`: jugar, leer, mirar, pizarra, reunión, ver la tele): la representación crea un punto de interacción por uso; los Empirians van en su tiempo libre según su carácter y su energía, con la postura del uso. **Reservas** en la representación (no en la simulación): si alguien ya va o está, el punto no está libre. Con mesa de reuniones, las charlas se hacen en sus extremos, frente a frente. Efectos de los muebles nuevos moderados y sin acumulación (el mejor cuenta), como los demás.
- **Zonas y estilo** (`src/sim/systems/officeZones.ts`): funciones puras y deterministas sobre la oficina; **descriptivas, sin efecto en la economía** (los muebles ya tienen sus efectos; un bono por estilo crearía una estrategia dominante de decoración). Se ven en el modo decoración.
- **Catálogo:** el límite de objetos de la prueba sube de 40 a 48 (sigue siendo un catálogo pequeño y cuidado).
- **Descartado por ahora:** sentarse en la mesa de reuniones (las sillas integradas no admiten la postura sentada sin atravesar la mesa: se charla de pie a su lado).

### D-073 — Secuelas y sagas
- **Fecha:** 2026-11-27 · **Estado:** Aplicada (provisional)
- **Cuándo:** de un juego publicado con nota ≥ 6,5, una sola secuela directa por juego (la saga continúa con la secuela de la secuela), en el mismo mundo (misma temática). Se elige en el diálogo de nuevo juego («O una secuela»); el nombre se numera solo y se puede cambiar.
- **Qué da:** fans esperando (más interés inicial y +15 % de alcance en las semanas de lanzamiento con todos los fans; los fans dependen de la nota y las ventas del original) y un 10 % menos de trabajo (motor, mundo y personajes reutilizados).
- **Qué arriesga:** la crítica la compara con el original: por debajo de su nota, decepción (−0,6 por punto, hasta −1); medio punto por encima, la supera (+0,2). Desde la tercera entrega, cada una atrae al 65 % de los fans de la anterior.
- **Medido** (`tools/sim-runner/sequels.report.ts`, estrategia «S»): primera versión dominante (+9,5 % a dos años frente a repetir temática sin secuela, mejor que todas las estrategias). Tras endurecer la comparación y bajar el alcance: +1,7 % a un año, +3,3 % a dos; **peor en 6 de 16 semillas** (hasta −16,6 %). Prueba de no-dominancia en `tests/sim/sequels.test.ts`.
- **Futuro:** identidad del estudio ligada a sus sagas, recopilatorios, «remasterizar».

### D-074 — Estudios rivales con trayectoria
- **Fecha:** 2026-11-29 · **Estado:** Aplicada (provisional)
- Los cuatro rivales existentes (`world.ts`) recuerdan sus últimos 5 juegos (título de dos palabras, temática, nota), tienen **prestigio** (media móvil de sus notas, que también arrastra su calidad futura) y un **estilo**: PixelForge hace grandes sagas (continúa una temática donde tuvo un éxito, con el mismo título numerado), ByteBakery juegos seguros, Nimbus ideas nuevas (un éxito suyo pone de moda su temática: una tendencia real, anunciada como las demás) y LoopLab es un estudio pequeño (sus éxitos son «sorpresas»).
- Noticias propias: éxito, fracaso, sorpresa, saga que se cansa. Cada titular corresponde a un cambio real del estado (prueba de titulares ampliada).
- Influencia moderada: la misma competencia por temática que ya existía; **sin castigos ocultos**. Medido: el dinero de las carreras cambia < 1 %.
- Azar propio con `hashUnit` (no altera la secuencia aleatoria del mundo). Se ve en una sección «La industria» del Empires Daily (sin panel nuevo).

### D-075 — Empires Awards
- **Fecha:** 2026-11-29 · **Estado:** Aplicada (provisional)
- Cada año (día 350, 715…) se premian los juegos publicados ese año, **por méritos reales**: juego del año (mejor nota, mínimo 7,5, contra los rivales), innovación (juego con 2+ funcionalidades y nota ≥ 7; cuenta probar temáticas nuevas; compite el rival innovador) y mejor estudio pequeño (juego pequeño de un equipo de hasta 3; compite el rival pequeño). Empate: gana el rival.
- Ganar: +2 de reputación, el juego vuelve a los escaparates 4 semanas (el mecanismo de «vuelta» existente, solo si sigue a la venta), recuerdo, titular y **estatuilla** para la oficina (logro `award`). Quedar finalista: titular. Sin participación de pago (la feria ya existe como acontecimiento).
- `[FUTURO]` Ceremonia con ventana propia, categorías por temática, premios a las sagas.

### D-076 — Carreras en el estudio
- **Fecha:** 2026-11-29 · **Estado:** Aplicada (provisional)
- **Trayectoria:** recién llegado → junior → sénior (1 año y habilidad 6) → veterano (3 años) → leyenda (6 años y habilidad 8), en la biografía.
- **Aniversarios** (1, 5, 10… años; también el del estudio): recuerdo y celebración en la oficina.
- **Un sueño** por empleado (una temática, estable por semilla): cuando el estudio publica un juego de ella, se recuerda y gana ánimo (+12). Sin presión ni castigo si nunca ocurre.

### D-077 — Luz según la hora del día
- **Fecha:** 2026-11-29 · **Estado:** Aplicada (provisional)
- Mañana clara y algo fría, mediodía neutra, tarde dorada: solo colores e intensidades (sin sombras móviles: sin parpadeos ni coste). Tiempo del mundo: se congela en pausa.

### D-078 — Identidad del estudio, legado y clásicos
- **Fecha:** 2026-11-29 · **Estado:** Aplicada (provisional)
- **Identidad** (`src/sim/systems/legacy.ts`): lo que el estudio empieza a ser (sagas, calidad, innovación, estudio pequeño con encanto, maestros de una temática, estudio de confianza de los clientes, equipo que se queda, estudio que cuida sus juegos) sale de lo que ha hecho; nada se elige al empezar (es el «sueño del fundador» emergente del bloque 14). Se ve en «Quiénes somos» (Historia) y se recuerda la primera vez.
- **Legado:** 8 ambiciones a largo plazo que **continúan la línea de objetivos del HUD** cuando se acaban los primeros (saga de tres, un premio, equipo de cuatro, obra maestra de 9,3, veinte juegos, tres premios, saga legendaria, diez años). Recompensa: recuerdo y celebración, **sin dinero** (no alimentar el bucle económico). Una al día como mucho (guardados antiguos sin avalancha).
- **Clásicos:** un juego de 8+ con dos años a la venta, o de 8,5+ con uno, es «un clásico» (chip en «Tus juegos», recuerdo).

### D-079 — La industria madura (expectativas de calidad)
- **Fecha:** 2026-11-29 · **Estado:** Aplicada (provisional)
- Desde el segundo año, en unos ocho años la crítica exige hasta 0,6 puntos más y los rivales mejoran hasta 1 punto. El primer año no cambia (D-062). Cuando pesa, se explica en los resultados («La industria ha madurado…»).
- **Motivo (medido, `tools/sim-runner/longgame.report.ts`):** sin esto, a 10 años la nota media llegaba a 8,1–8,9 y se ganaban ~17 premios (casi dos al año): los premios dejaban de ser memorables y el juego, de suponer un reto. Con esto: notas 7,7–8,5 y 5–11 premios en 10 años.
- **Pendiente detectado:** el dinero se acumula sin uso (≈1,4 M a 3 años, ≈6 M a 10). Necesita destinos con sentido (proyectos de gran alcance, nuevas oficinas, colaboraciones): siguiente bloque propuesto, no implementado.

### D-080 — Grandes producciones
- **Fecha:** 2026-11-29 · **Estado:** Aplicada (provisional)
- Tamaño «gran producción» (`large`): se desbloquea con un juego mediano de 7+ y un equipo de tres (hito anunciado, D-062). Exige equipo de 3+, presupuesto mínimo de 15 000 € (hasta 120 000 €) y admite plazos de hasta 210 días; 4 funcionalidades.
- **Plan propio** (`src/sim/systems/bigProduction.ts`): calidad visual muy cuidada (+0,35 de techo, +15 % de trabajo), pruebas especializadas (6 000 €, −25 % de errores generados), campaña de lanzamiento (0 / 10 000 / 35 000 €: interés, pero el público espera al menos 7 / 7,4 / 7,9).
- **Coordinación:** cada persona más cuesta coordinación (hasta −20 %), suavizada por la experiencia en gestión del fundador.
- **Veredicto:** 8,3+ → superproducción memorable (×1,45 ventas 8 semanas, recuerdo); por debajo de lo esperado → decepción (×0,7). Sin castigo a la reputación más allá de la nota (sin doble castigo) y con un coste acotado frente a los ingresos: un fracaso no hunde una partida larga.
- **Medido:** la primera versión (alcance ×3,4) era dominante (+53 % de dinero a 10 años frente al mismo equipo sin ellas). Con alcance ×2,6: −7 % a 3 años, +5,6 % a 5, de −37 % a +29 % según la partida. Prueba de no-dominancia en `tests/sim/bigProduction.test.ts`.

### D-081 — La sede (tercera oficina)
- **Fecha:** 2026-11-29 · **Estado:** Aplicada (provisional)
- 19×13 casillas, hasta 10 personas más el fundador, 150 000 €, alquiler 180 €/día. Se conservan muebles, recuerdos y estilo. Nunca obligatoria: la oficina pequeña sigue siendo válida.

### D-082 — Instalaciones y prestigio
- **Fecha:** 2026-11-29 · **Estado:** Aplicada (provisional)
- Solo a partir de la segunda oficina. Cada instalación hace algo distinto y **cuenta la mejor** (comprar dos no suma): laboratorio de pruebas (las pruebas encuentran y arreglan ×1,35), sala de formación (se aprende ×1,2), cabina de sonido (el pulido avanza ×1,15), museo del estudio (gran vitrina de juegos). Con mantenimiento diario. Los Empirians usan el laboratorio, la sala de formación y el museo (puntos de interacción comprobados con geometría real).
- **Prestigio:** vitrina de trofeos y fuente interior, sin más rentabilidad que el ambiente (con rendimientos decrecientes): dinero gastado por orgullo.

### D-083 — Marketing y promesas
- **Fecha:** 2026-11-29 · **Estado:** Aplicada (provisional)
- Una vez por juego (no el primero, D-062), desde su panel: **anunciarlo**, con una **campaña** (ninguna / moderada / grande, según tamaño: 2 000–12 000 €; la de una gran producción va en su plan) y una **promesa** explícita: fecha, juego muy pulido (7,5+) o todo lo planeado.
- **Sin doble castigo:** la promesa de fecha hace que el efecto ya existente de llegar a tiempo o tarde sobre la fama de fiabilidad cuente ×1,5 (no añade otro); las de pulido y funcionalidades solo tocan la confianza (fiabilidad), nunca la nota. Una gran campaña para un juego de menos de 7 «vendió demasiado»: ventas ×0,85 cuatro semanas.
- **Anunciar poco y sorprender:** un juego no anunciado de 7,8+ (que no sea secuela ni el primero) sorprende: boca a boca, ventas ×1,2 cuatro semanas, aviso.
- **Medido** (`tools/sim-runner/marketing.report.ts`, 12 semillas, 2 años): anunciar siempre con promesa de pulido y campaña moderada +4,5 % (peor en 2 de 12); con fecha y gran campaña +1,6 % (peor en 6 de 12). La primera versión (sin la sorpresa y con más interés por anunciar) era casi dominante (+8,6 %, mejor en las 12).

### D-084 — Empires Expo
- **Fecha:** 2026-11-29 · **Estado:** Aplicada (provisional)
- Una vez al año (días 180–200), a partir del segundo juego: gran presentación (6 000–30 000 € según el tamaño del estudio; 2 días de trabajo; interés, prestigio, el juego se recuerda al salir: ventas ×1,35 cinco semanas), puesto modesto (2 500 €; ×1,22), ir a ver (una idea de la tendencia que viene) o seguir trabajando. Opcional.
- **Acontecimiento de calendario** (`calendar` en los acontecimientos): no consume tiradas aleatorias ni la cuota de acontecimientos del proyecto; ocupa el hueco de un acontecimiento normal (mismo espaciado de 14 días: nunca dos ventanas seguidas).
- **Medido con 48 semillas:** en una primera versión la Expo restaba ≈ 2 % a un estudio de juegos (ocupaba el hueco de acontecimientos que suelen ayudarles y sus opciones no compensaban; la presentación incluso restaba un 5 %). Con el recuerdo al salir, las cuatro respuestas quedan a menos del 1 % entre sí y el estudio de juegos vuelve a su nivel de 0.26.

### D-085 — Auditoría de la primera hora: menos interrupciones, objetivos que no se atascan
- **Fecha:** 2026-12-02 · **Estado:** Aplicada (provisional)
- **Método:** `audit.cjs` (en el scratchpad de la sesión; resultados en DEVELOPMENT_LOG) juega 60 minutos a 1x por la interfaz como un jugador nuevo (diálogo de nuevo juego con valores por defecto, decisiones desde las ventanas) y registra minuto a minuto ventanas, desbloqueos, avisos, botones y objetivo del HUD.
- **Hallazgos y cambios:** (1) el objetivo del HUD se quedaba 56 minutos en «Mejora tu ordenador» si el jugador no lo hacía → si el primer objetivo lleva 60 días esperando, los demás pendientes se turnan (vuelve después); (2) 2–6 ventanas por minuto, casi siempre las mismas → la gran idea sale siempre en los tres primeros juegos y luego en la mitad, y los momentos por juego bajan de 3 a 2 con experiencia; (3) avisos repetidos de currículums cada 14 días y de fase en cada juego → solo cuando se puede contratar (o la primera vez) y solo en los tres primeros juegos; (4) al primer lanzamiento se desbloqueaban 4 cosas a la vez → el equipo ya no llega por «un juego y 15 000 €», sino con el segundo juego, el primer encargo o la primera contratación.

### D-086 — Identidad creativa: público y dirección
- **Fecha:** 2026-12-02 · **Estado:** Aplicada (provisional)
- **Público** (con el estudio consolidado): todos / familias (más alcance; castigan la complejidad y los errores) / exigentes (menos alcance; premian la excelencia ≥ 8, castigan < 7). **Dirección** (a partir del cuarto juego, desbloqueo propio): accesible (−8 % trabajo, techo −0,35, más alcance) / profunda (+20 % trabajo, techo +0,25, menos alcance) / experimental (apuesta sembrada de −1,0 a +0,7 de techo, menos alcance; si sale de 8+, juego de culto con una vida más larga; cuenta como innovación y para el premio).
- Algunas parejas chocan (profunda o experimental para familias, accesible para exigentes) y alguna encaja (exigentes + profunda); se explica en los resultados. Momento propio para proyectos profundos o experimentales: escuchar a los probadores o mantener la visión.
- **Críticas contextuales:** un crítico cita la razón real más fuerte (nunca contra su propia nota).
- **Medido** (12 semillas, 2 años, frente a «sin identidad»): primera versión dominante en las tres (+18 %, +34 %, +32 %). Tras reequilibrar: familias+accesible −7 %; exigentes+profunda −6 % con más nota y premios; experimental +5 % (peor en 4/12) con el doble de premios. La varianza sola ya rentaba (las ventas crecen más que la nota): la apuesta experimental queda algo negativa de media.

### D-087 — Ediciones especiales
- **Fecha:** 2026-12-02 · **Estado:** Aplicada (provisional)
- Remasterización (juego de 7,5+ con dos años; 8 000 € y trabajo; vuelve a las tiendas con fuerza), edición definitiva (tras sus dos actualizaciones), colección de saga (tres entregas; cada una vuelve un poco). Una sola vez cada una; los botones solo aparecen cuando tienen sentido. Medido: un estudio de clásicos hace ≈ 17 ediciones en 5 años y termina un 3,9 % por debajo del de sagas (resultados mixtos): viable, sin bucle de dinero.

### D-088 — Juegos favoritos
- **Fecha:** 2026-12-02 · **Estado:** Aplicada (provisional)
- El favorito de cada Empirian sale de lo vivido (el juego de su sueño o el mejor en que trabajó, 7+): biografía, ilusión cuando se prepara una secuela (empleados; el fundador no, porque premiaría cada secuela: lo detectó la prueba de no-dominancia de las secuelas) y, años después, la propuesta de volver a ese mundo (una idea).

### D-089 — Dos equipos: primeras actividades simultáneas reales
- **Fecha:** 2026-12-02 · **Estado:** Aplicada (provisional)
- **Arquitectura por etapas** (`src/sim/systems/teams.ts`): sin cambiar el proyecto activo único ni el formato de guardado (campo opcional `team: 'side'` en los empleados). Junto a un juego en marcha puede correr **una** actividad más (encargo o trabajo de soporte: parche, actualización, edición especial) con el segundo equipo; sin juego, todos trabajan en la otra actividad como antes. Cada persona trabaja en una sola cosa por hora (comprobado en pruebas y e2e), cada equipo tiene su coordinación, la pausa congela ambas y guardar y cargar las conserva.
- **Responsables (bloque 6.4):** si alguien del segundo equipo tiene gestión 5 o más, lo coordina; si no, ese equipo rinde ×0,85 y el juego ×0,97 (el fundador reparte su atención).
- **Desbloqueo:** tres personas y los encargos disponibles. El fundador dirige siempre el equipo principal.
- **Medido** (6 semillas, mismo equipo de 4): dos equipos +4 % a 3 años y +9 % a 5, con menos nota y menos premios que hacer una cosa cada vez. La primera versión, sin responsables, daba +38 %; con penalizaciones duras, −21 %.
- **Pendiente** (`[PROPUESTA]`): prioridades por equipo y un indicador en los monitores de la escena. Dos juegos a la vez: hecho en D-090 (con dos huecos, sin migración).

### D-090 — Dos juegos a la vez (segundo equipo)
- **Fecha:** 2026-12-04 · **Estado:** Aplicada (provisional)
- **Arquitectura:** dos huecos en lugar de una lista: `activeProjectId` (equipo principal, como siempre) y un campo opcional nuevo `secondProjectId` (segundo equipo). Sin migración: las partidas antiguas no lo tienen y siguen igual. Cada decisión, momento y plazo lleva el `projectId` del juego al que pertenece; lanzar, ajustar y publicar reciben el juego concreto. Cada persona trabaja en una sola cosa por hora; cada juego tiene su presupuesto, sus errores y su equipo (el segundo lo coordina quien tenga gestión 5+, si no rinde ×0,85).
- **Interfaz:** con el segundo equipo libre y un juego en marcha aparece «Juego del segundo equipo» en el HUD; los dos juegos se ven a la vez (barra principal y una segunda pastilla) y cada panel ajusta solo su juego. El segundo juego no se anuncia (la promoción sigue siendo del juego principal).
- **Equilibrio:** la primera versión era una máquina de dinero (+93 % frente al mismo equipo haciendo un juego cada vez: los juegos pequeños de dos personas salen casi igual de bien). Se añade una regla de mercado explicada: **los juegos del estudio hechos a la vez y lanzados con menos de 60 días de diferencia se reparten a los jugadores** (ventas de lanzamiento ÷ (1 + 0,5 por cada otro; ×1,5 si es el mismo tema)), con una línea en el historial. Un juego tras otro nunca se ve afectado. Medido (6 semillas): +11 % a 3 años y +9 % a 6, con el triple de juegos; la variante de encargos (D-089) +1 %/+10 %. Prueba de no-dominancia en `tests/sim/research.test.ts`.

### D-091 — Investigación y tecnología propia
- **Fecha:** 2026-12-04 · **Estado:** Aplicada (provisional)
- Siete herramientas propias (`src/content/tech.ts`), cada una resuelve un problema concreto, nunca «+x % de productividad»: batería de pruebas (las pruebas encuentran más errores), código de red (multijugador y multiplataforma menos arriesgados), herramientas de IA (IA avanzada y mundo abierto), sistema narrativo (techo de los juegos profundos, historias), herramientas de producción (coordinación en grandes producciones), accesibilidad (las familias perdonan la complejidad) y optimización (menos errores por complejidad; prototipos más baratos).
- **Cómo se investiga:** dinero por adelantado y trabajo real; sin juego lo hace todo el estudio; junto a un juego, solo el segundo equipo. Resultado sembrado: a veces sale **a medias** (nivel ½, 25 %), que puede refinarse; un segundo ciclo lleva al nivel 2 (máximo). Cada herramienta tiene un pequeño mantenimiento diario. Se recuerda en la historia del estudio.
- **Desbloqueo (D-062):** estudio fuera de la habitación y cinco juegos publicados.
- **Medido:** con funciones ambiciosas, investigar las herramientas que se usan da +8 % de dinero y +0,2 de nota a 6 años; investigar herramientas que no encajan con los juegos que se hacen cuesta un 7 %. No es obligatoria ni dominante (prueba de no-dominancia).

### D-092 — Libro de cuentas, cierre anual, impuestos y revisión salarial
- **Fecha:** 2026-12-04 · **Estado:** Aplicada (provisional; los dos cambios económicos se pueden desactivar en `SIM_CONFIG.economy`)
- **Libro de cuentas** (`src/sim/systems/finance.ts`): todo cambio de dinero pasa por `book()` con una categoría (ventas, encargos, sueldos, alquiler y mantenimiento, presupuestos, oficina, investigación, marketing, ediciones, acontecimientos, gastos de vida, impuestos). Últimos 25 años en el guardado (campo opcional, sin migración). Ventana de finanzas al pulsar el dinero del HUD: año en curso y anterior por categoría, gastos fijos al mes, cuánto dura la caja sin ingresos, beneficio por año en barras.
- **Diagnóstico (bloque 9, mismas semillas, 10 años):** los costes eran casi nulos frente a las ventas: márgenes del 87–96 % desde el segundo año (un juego pequeño de 42 días deja ~95 000 € con ~2 000 € de gastos; un empleado cuesta ~21 000 € al año y aporta cientos de miles). Por eso se acumulan 7–10 M.
- **Cambios:** (1) **impuesto** del 20 % sobre el beneficio anual que pase de 50 000 €, desde el segundo año (lo invertido en el año no tributa); (2) **revisión salarial anual** en cada aniversario: el sueldo sube a lo que la persona vale hoy (sus habilidades, como al contratar) en un estudio con esta fama (hasta ×1,8 con reputación 100); nunca baja. Ambos explicados en el historial y con aviso.
- **Medido (6 semillas, 10 años):** fundador solo 6,95 → 5,66 M; equipo de 3 (K) 9,70 → 7,23 M; equipo de 4 (Z) 9,29 → 6,43 M; dos juegos (Y2) 10,16 → 7,16 M; imperio (Q) 9,98 → 6,66 M. Márgenes 51–78 %. Primer año idéntico (D-062). No cambia el orden de las estrategias; el fundador solo pasa del 68–72 % al 78–88 % de lo que ganan los equipos. **El dinero sigue acumulándose** (R-018): reducirlo más exige reescalar ingresos o costes de forma global, decisión del propietario.

### D-093 — Catálogo grande, ayuda progresiva, identidad del segundo equipo, rendimiento medible
- **Fecha:** 2026-12-04 · **Estado:** Aplicada (provisional)
- **Catálogo** (con 6 juegos o más): búsqueda por nombre o tema, filtros (a la venta, para cuidar, clásicos y premiados), orden (recientes, nota, ingresos) y «sagas juntas» con un encabezado por saga.
- **Ayuda:** temas nuevos (dinero, encargos, catálogo, anuncios, identidad, dos equipos, investigación, grandes producciones) que aparecen solo cuando la mecánica está desbloqueada (sin destripar la progresión).
- **Segundo equipo:** un banderín lavanda en los escritorios de quien está en él (A-029).
- **Rendimiento:** `tools/perf/scenes.cjs` mide 8 escenas reproducibles (de la habitación vacía a la sede llena con colección y una ventana abierta): tiempo de fotograma, llamadas de dibujo, triángulos, geometrías, texturas y memoria. Línea base en `docs/perf/scenes-0.31.0.json`. En el contenedor la GPU es por software: comparar ejecuciones, no dispositivos. Cada Empirian añade ~19 llamadas de dibujo (24 → 236 en la sede llena): primer candidato si hace falta optimizar (fusionar las piezas de cada personaje).

### D-094 — Muebles en una sola malla, historia de la industria y línea del tiempo del estudio
- **Fecha:** 2026-12-04 · **Estado:** Aplicada (provisional)
- **Rendimiento (bloque 21):** las piezas de cada mueble se fusionan en una sola malla al construir la oficina (`mergeGeometries` de Three.js, ya incluido; sin dependencias nuevas). Mismo aspecto (galería: diferencia media ≈1/255). Llamadas de dibujo en las 8 escenas de `tools/perf/scenes.cjs`: 24→17, 62→44, 128→84, 223→157, 236→164, 233→167 (antes/después en `docs/perf/scenes-0.31.0.json` y `scenes-0.32.0-dev.json`). Los Empirians siguen siendo piezas sueltas (se animan por partes): siguiente candidato.
- **Historia de la industria (bloque 13):** cada ceremonia de los Empires Awards guarda sus ganadores (nuestros o de los rivales) en `world.awardsHistory`, acotada a 25 años (campo opcional, sin migración).
- **Línea del tiempo del estudio (bloque 15):** la ventana de la historia (H) agrupa los recuerdos por año cuando hay más de uno: juegos publicados, el mejor, beneficio del año (del libro de cuentas) y los premios de la industria de ese año. El año en curso, abierto; los anteriores se despliegan al tocarlos. El museo físico queda como propuesta.

### D-095 — Música ambiental procedural
- **Fecha:** 2026-12-04 · **Estado:** Aplicada (provisional)
- **Qué:** música compuesta en tiempo real con Web Audio (sin archivos ni red; original por construcción): un acorde suave por compás, un bajo y una melodía pentatónica escasa (no puede desafinar). Frases de cuatro compases: el tercero repite el primero con un final distinto, para que el oído reconozca algo.
- **Estado de ánimo del estudio** (cambia en el siguiente compás, sin cortes): tranquilo (nadie teclea), concentrado (se trabaja), tenso (faltan 5 días o menos para la fecha del juego), tarde (final de la jornada: más lento, más grave, más escaso).
- **Determinista** (hash del compás, nunca `Math.random`) y fuera de la simulación (`src/audio/music.ts`). Volumen propio «Música» (40 % por defecto; las preferencias antiguas reciben ese valor), sigue en pausa algo más bajo, nada se programa en silencio o a volumen 0 y una pestaña dormida no recibe una ráfaga de compases atrasados.

### D-096 — Comunidad de jugadores
- **Fecha:** 2026-12-04 · **Estado:** Aplicada (provisional; parámetros en `SIM_CONFIG.community`)
- **Qué:** jugadores fieles que llegan con las semanas de lanzamiento de los buenos juegos (nota > 6, más cuanto mejor) y se van poco a poco sin juegos nuevos (≈19 % al año). Su ánimo sigue a los lanzamientos (un gran juego lo sube, uno flojo o con muchos errores lo baja) y vuelve despacio a lo normal.
- **Efecto económico único:** compran en la primera semana de cada juego (miembros × 0,3 × ánimo). Su **apetito se recupera con el tiempo** (pleno a los 120 días sin otro lanzamiento propio) y la alegría de un lanzamiento también: lanzar más a menudo reparte, no multiplica. Sin esa regla, «dos juegos a la vez» (Y2) pasaba de +13 % a +32 % frente a Z; con ella, +11 %.
- **Voz** (a partir de 300 miembros): una petición cada ≥120 días (secuela de su favorito, un tema, un juego de 7,5 o más) durante un año; también aparece como idea al planear. Cumplirla: ánimo +14 y +10 % de miembros (y un recuerdo); dejarla pasar: ánimo −6. **Encuentro con los fans** una vez al año (3 000 € + 0,6 €/miembro): ánimo +12, +4 % de miembros.
- **Medido** (8 semillas, `community.report.ts`): la comunidad vale ≈ +7 % de dinero a 6 años para Z; encuentro anual 0 a +0,9 % de dinero y +11 % de miembros a 10 años; seguir siempre sus peticiones de tema −3 a −7 % de dinero (deja el tema más rentable) con 6 peticiones cumplidas en 10 años. Ninguna opción domina.

### D-097 — Acuerdos con editoriales
- **Fecha:** 2026-12-04 · **Estado:** Aplicada (provisional; editoriales en `src/content/publishers.ts`)
- **Qué:** al empezar un juego (con el desbloqueo del estudio), una de tres editoriales ficticias puede pagar un **adelanto** (llega al empezar y no se devuelve) y **promocionarlo** (interés), a cambio de una **parte de todas sus ventas** (lanzamiento y cola larga; ediciones y remasterizaciones posteriores son solo del estudio). Pebble 15 %, Lumen 30 %, Orbit 45 % (solo juegos medianos o mayores).
- **El adelanto** es un anticipo de la parte que la editorial espera quedarse, con descuento (80/75/70 %: su margen por el riesgo), calculado sobre lo que vendieron los últimos juegos de ese tamaño del estudio (o una cifra prudente si no hay ninguno).
- **Medido** (8 semillas, 3/6/10 años, frente a Z): firmar siempre cuesta dinero (Pebble −5 a −7 %, Lumen −17 a −20 %, Orbit −28 a −31 %); firmar solo cuando falta dinero (<40 000 €) cuesta −1 a −4,5 % y **evita quedarse en números rojos** (caja mínima +1 434 € frente a −9 050 €). Seguro y liquidez, no una máquina de dinero. Primera versión: la diferencia entre editoriales y el descuento se pueden ajustar tras jugar.

### D-098 — Coste real de las funcionalidades (R-017)
- **Fecha:** 2026-12-05 · **Estado:** Aplicada (provisional)
- **Qué:** las funcionalidades dejan de ser dinero casi gratis: (1) su **alcance** depende de su encaje con el tema y tiene **rendimientos decrecientes** (`featureReach = 1 + r/(1+r)`); (2) **integrarlas entre sí** cuesta trabajo y errores (`integrationFactor = 1 + 0,3·(n−1)`, reducible con la herramienta de optimización); (3) el listón del "fenómeno" de una producción ambiciosa es **relativo al estudio** (media de sus 3 últimos juegos + 0,5), no una nota fija.
- **Medido** (6 semillas, 6 años): FN (tres funcionalidades ambiciosas) frente a Z pasa de +104 % a +37 % con peor nota (8,19 frente a 8,28); funcionalidades que no encajan −5 %; dos que encajan +77 %, lo mismo que Z con juegos medianos de 56 días: el exceso de plazo de Z es la causa de fondo (pasa a R-018). Pruebas de regresión en `tests/sim/r017.test.ts` (fallan con el código anterior).

### D-099 — Plataformas ficticias, lanzamientos multiplataforma, exclusivas y adaptaciones
- **Fecha:** 2026-12-05 · **Estado:** Aplicada (provisional; datos en `src/content/platforms.ts`, nombres provisionales pendientes de Q-006)
- **Qué:** PC, una consola de salón (Kubo), una portátil (Pip), una plataforma emergente (Nimbo, año 3) y **dos generaciones más** (Kubo Duo/Pip Plus hacia los años 5–6, Kubo Neo/Pip Air hacia los 11–12). Cada una tiene **jugadores** (géneros y tamaños que prefieren), un **mercado** relativo al PC y una **vida** (llega, crece, se mantiene, decae, se retira), contada en Empires Daily (anuncio 90 días antes, lanzamiento, declive, retirada; sin avalancha de noticias antiguas al descubrirlas).
- **Oculto al principio:** desbloqueo `platforms` con el tercer juego (o si ya se usó); antes, todo es PC (D-062). La funcionalidad antigua "Multiplataforma" deja de ofrecerse entonces (los juegos que la tenían la conservan).
- **Cada plataforma de más es una adaptación:** trabajo (`portShare` del trabajo base; todas menos la más exigente), **errores** (exigencias técnicas), **kits** y **certificación** (según tamaño), **lanzamiento** en su tienda (6 % de lo que suelen ingresar los juegos de ese tamaño del estudio: crece con el estudio) y **licencia** del 25–30 % de cada venta allí. Los públicos **se solapan** (`alcance = M + R/(1+R)`): dos plataformas nunca duplican las ventas.
- **Exclusiva** (una sola plataforma que no es PC): el fabricante **presta los kits**, la **destaca** (×1,5 en su tienda, interés) y **paga** (60 % de lo que suelen ingresar los juegos de ese tamaño × su público para ese juego, a la cuenta de "adelantos"); a cambio, sin PC ni adaptaciones durante un año.
- **Juego de lanzamiento** (sale en los primeros 120 días de una plataforma): ×1,25 allí. **Certificación:** una versión de consola con 10 o más errores espera y vende ×0,6 allí.
- **Adaptación posterior** (trabajo de soporte): kits, certificación y lanzamiento; un lanzamiento nuevo en esa plataforma sin la expectación del original (×0,7), más pequeño cuanto más viejo es el juego (−20 %/año, mínimo 30 %; los clásicos de 8+ conservan el 70 %); una vez por plataforma.
- **Medido** (6 semillas, 3/6/10 años, frente a Z): multiplataforma donde gusta el juego **+7/+15/+16 %**; todas las plataformas siempre −6/+4/+5 %; puzles en consola (mal encaje) +3/−1/−1 %; exclusivas a ciegas −20/−13/−5 %; exclusivas solo cuando la consola adora el juego −0,5/−2/+12 % con mejor nota; adaptar todo lo que parezca rentable −3/+1/−1 %. Ninguna estrategia ciega domina; elegir bien compensa. Prueba de no-dominancia en `tests/sim/platforms.test.ts`.
- **Corrección incluida:** las oleadas de ventas de las actualizaciones de contenido no descontaban la parte de la editorial (D-097); ahora sí (y la licencia de la plataforma).

### D-100 — Publicación reproducible (bloque 26)
- **Fecha:** 2026-12-05 · **Estado:** Aplicada (provisional; `tools/release/release.mjs`, `vite.config.ts`)
- **Qué:** (1) la **fecha de compilación** es la fecha del commit, no la del día (la misma fuente da los mismos bytes cualquier día); (2) la etiqueta lleva **`-dirty`** si hay cambios sin commit (nunca afirma un commit que no corresponde); (3) la candidata se compila **desde un árbol limpio y ya comprometido** (`release.mjs candidate`), con manifiesto SHA-256 de cada archivo y del conjunto; las pruebas usan exactamente ese `dist/`; (4) la rama `production-web` lleva **`release.json`** (versión, commit de origen, fecha, hash del bundle): al compilarla, la etiqueta es el **commit de origen** mientras el código sea idéntico a él (sin dependencia circular con el commit de publicación); (5) `release.mjs verify` recompila la rama de publicación y exige que el bundle sea **byte a byte** el probado; (6) la galería falla si una imagen listada no se generó en esa ejecución (ninguna captura antigua se presenta como nueva) y escribe `MANIFEST.json`; la captura condicional g46 se fuerza de forma determinista.

### D-101 — Las editoriales no ofrecen adelantos huecos
- **Fecha:** 2026-12-05 · **Estado:** Aplicada (provisional; `SIM_CONFIG.deals.minAdvance`, `dealOffer().declined`)
- **Qué:** si lo que la editorial espera ganar (según vuestros últimos juegos de ese tamaño) da un adelanto por debajo de 1.000 € (pequeño), 3.000 € (mediano) u 8.000 € (grande), la editorial **no se interesa**: su opción aparece desactivada con «Ahora no le interesa», y el comando se rechaza (`deal_declined`). Antes ofrecía adelantos de 0 € a cambio de una parte de las ventas: una opción hueca y engañosa.
- **No medido** con el simulador de carreras: solo actúa tras fracasos (un estudio sin historial siempre recibe ofertas reales). Las cifras mínimas son provisionales.

### D-102 — Árbol de investigación por ramas (0.36.0)
- **Fecha:** 2026-12-09 · **Estado:** Aplicada (provisional; `src/content/tech.ts`, `src/sim/systems/research.ts`)
- **Qué:** ocho ramas (gráficos, IA, diseño, sonido, herramientas, optimización, producción, calidad), cada una con herramientas de nivel 1 y de nivel 2. Las de nivel 2 piden herramientas previas y, algunas, una oficina mayor (estudio o sede). No son números: **abren posibilidades**:
  - géneros nuevos: «ciudad» y «misterio»;
  - aspecto «cuidado» en juegos medianos y aspecto «escaparate»;
  - banda sonora propia;
  - motor propio (menos trabajo por juego);
  - kit de adaptación (adaptaciones y certificación más baratas);
  - QA automatizado;
  - flujo de soporte;
  - superproducciones.
- **Detalles:** una investigación a medias (0,5) se completa por el 40 % del coste. La aleatoriedad usa `hashUnit`, así que la secuencia del generador aleatorio del mercado no cambia si no se investiga nada.

### D-103 — La especialidad del estudio se ve en el mundo
- **Fecha:** 2026-12-09 · **Estado:** Aplicada (provisional)
- **Qué:** la rama con más inversión es la especialidad del estudio si cumple dos condiciones: tener al menos una herramienta de nivel 2 y quedar claramente por delante de la segunda rama.
  - Se anuncia en Empires Daily, queda como recuerdo y llena el libro de cuentas causal.
  - Los juegos que juegan a esa baza ganan +0,12 de techo de calidad (con la rama «calidad», ×0,85 de errores en su lugar).
  - Los candidatos tienden al perfil de la especialidad (50 %).
- **Por qué:** el usuario pidió que la especialización se reflejara en decisiones, noticias y resultados.

### D-104 — Demasiadas manos (coste de crecer, R-017 / B)
- **Fecha:** 2026-12-09 · **Estado:** Aplicada (provisional; `crowdingFactor` en `team.ts`)
- **Qué:** un juego pequeño solo aprovecha a unas 3 personas y uno mediano a unas 6. Pasado ese número, cada persona extra aporta el 30 % de lo que aportaría. La producción total **nunca baja** al sumar gente. Los juegos grandes tienen sitio para todos.
- **En el plan:** aparece el aviso «Demasiadas manos» y la estimación de días lo incluye.
- **Por qué:** sin esto, una plantilla grande hacía juegos pequeños gratis (el «plazo sobrado» de R-017). Ahora crecer pide juegos más grandes o un segundo equipo. No es un gasto obligatorio.

### D-105 — Superproducciones
- **Fecha:** 2026-12-09 · **Estado:** Aplicada (provisional; `src/sim/systems/superproduction.ts`, `SIM_CONFIG.superprod`)
- **Requisitos:** la herramienta «superproducción» (rama de producción), la sede, 8 personas o más, un presupuesto de 150.000 € a 1,5 M y hasta 365 días.
- **Lo que cambia:**
  - El juego es ×3 de trabajo y ×1,3 de errores.
  - El presupuesto **sí compra calidad**, con rendimiento logarítmico: +0,15 de techo con 150.000 € y +0,65 con 1,5 M.
  - Llega a ×1,9 más jugadores y se acepta un precio mayor.
  - Se anuncia en el Daily.
- **Expectativas:** el listón es el de una gran producción +1, o la media de los últimos 5 juegos normales del estudio +0,6 si es mayor.
- **Encrucijada a mitad de producción:**
  - pulir (+45 días, +0,2 de techo);
  - recortar (−15 % de trabajo, −0,25 de techo);
  - gran campaña (80.000 €, más interés y +0,3 de listón);
  - mantener el rumbo.
- **Veredicto:**
  - Hito (≥ 9,5): ×1,4 de ventas durante 84 días, +6 de reputación, recuerdo de legado, noticia y objeto «pedestal del hito».
  - Decepción (por debajo del listón): ×0,6 de ventas y −10 de reputación.
  - Cumple: noticia menor.
- **Medido** (6 semillas, 20 años, frente a SN: la misma plantilla de 10 personas con grandes producciones, 8,9 M):
  - SP (300.000 €, pulir en la encrucijada): 11,1 M (+25 %); 40 % hitos y 42 % decepciones.
  - SH (mantener el rumbo): 8,3 M (−7 %).
  - SB (hasta 1,2 M y gran campaña): 6,2 M (−31 %), pero es la que más premios gana (12,2 frente a 8,0).
  - Lectura: apuesta real; la encrucijada importa; ninguna opción domina sin riesgo.
- **Valores intermedios descartados:** con alcance ×2,2 y sin listón relativo, 9,8 de media y 6/6 hitos (dominante); con alcance ×1,6–1,9, −20 a −70 % (un pozo de dinero).

### D-106 — Recuerdos físicos de los grandes momentos
- **Fecha:** 2026-12-09 · **Estado:** Aplicada (provisional)
- **Qué:** dos logros nuevos con objeto en Decorar, ligados a hechos reales de la partida (nada aleatorio):
  - «pedestal del hito», por una superproducción que hace historia;
  - «placa de la especialidad».
- **Prueba de catálogo:** su tope pasa de 48 a 50 objetos, porque estos se ganan y no se compran a ciegas.

### D-107 — Eras de la industria
- **Fecha:** 2026-12-09 · **Estado:** Aplicada (provisional; `eraOf`/`eraReach` en `industry.ts`, `SIM_CONFIG.eras`)
- **Qué:** cada etapa de una carrera larga premia algo distinto. Se anuncian en el Daily y quedan como recuerdo.

  | Era | Años | Qué premia |
  |---|---|---|
  | Garaje | 1–7 | — |
  | Online | 8–14 | Multijugador ×1,2; varias plataformas ×1,1 |
  | Mundos | 15+ | Mundo abierto, IA o ciudad ×1,2; juegos grandes ×1,1 |

- **Por qué:** pedido de partidas de 20 años en las que cada década sea distinta. Las eras **solo suman** (nunca recortan), para no destruir estrategias que funcionan.

### D-108 — Créditos de cada juego y explicaciones por causa real
- **Fecha:** 2026-12-12 · **Estado:** Aplicada (provisional; `crew.ts`, `SIM_CONFIG.crew`, `ceilingFactorKey` en `market.ts`)
- **Qué:**
  - Cada hora de trabajo en un juego se acredita a quien la hizo (`project.crew`).
  - Al salir el juego solo quedan quienes aportaron al menos el 5 % de las horas.
  - Los créditos aparecen en la tarjeta de resultados y en la ficha («Sus juegos»).
  - Las consecuencias personales dependen de esos créditos:
    - orgullo o escozor (moral ±6, recordados la primera vez);
    - el sueño cumplido;
    - el juego favorito;
    - la biografía.
  - Trabajar en el género soñado da +10 % de ritmo, explicado en el registro causal.
  - Las partidas antiguas, sin créditos, usan «publicado mientras estaba».
- **Corrección:** antes, **todo** cambio del techo de calidad se explicaba como «la gran idea», incluidos la banda sonora, la especialidad, los recortes de una superproducción o un momento negativo. Ahora cada cambio se explica por su causa.
- **Por qué:** los empleados reaccionaban a juegos en los que no habían trabajado, y las explicaciones engañaban.

### D-109 — Sello indie (nueva línea de negocio)
- **Fecha:** 2026-12-12 · **Estado:** Aplicada (provisional; `label.ts`, `SIM_CONFIG.label`)
- **Qué:**
  - Con 8 juegos publicados y reputación 55, cada 60 días llegan 2 propuestas de estudios pequeños: nombre, género, si es veterano y cuánto piden.
  - Se financian desde Finanzas: se paga ahora y, a los 90–160 días, vuelve una parte según la nota: <5 → 15 %; <7 → 60 %; <8,5 → 130 %; ≥8,5 → 220 %, más reputación y un recuerdo.
  - Máximo dos a la vez; las propuestas caducan a los 30 días.
  - Con dos juegos propios del género, el equipo «lee» la propuesta (prometedora, con dudas, no convence), con ruido.
- **Medido** (`tests/sim/label.test.ts`, 600 apuestas deterministas):
  - financiar a ciegas devuelve **0,81 por euro**, con un 27 % de fracasos;
  - financiar solo lo «prometedor» devuelve **1,20 por euro**;
  - las pruebas exigen <1 a ciegas y entre 1,05 y 1,6 con ojo experto.
- **Por qué:** se pidieron líneas de negocio nuevas con pros y contras reales y sin dinero gratis. Es un destino para el capital que premia el conocimiento del estudio, no la acumulación.

### D-110 — Reacciones de los Empirians según su historia
- **Fecha:** 2026-12-12 · **Estado:** Aplicada (provisional; `reactions.ts`, `SIM_CONFIG.reactions`)
- **Qué:** reacciones pequeñas (moral de 2 a 5 puntos, gesto y burbuja; nunca una ventana), siempre por hechos propios de cada persona:
  - **Ascensos** a sénior, veterano o leyenda: se celebran una vez y se recuerdan.
  - **Al empezar un juego:**
    - ganas si es del género que sueñan o la secuela de su favorito;
    - recelo si es del género con el que fracasaron.
  - **Cambios de equipo:**
    - alegría si pasan al juego de su género soñado;
    - disgusto si los sacan de él;
    - tres cambios en un mes frustran y se recuerdan.
- **Por qué:** se pidieron Empirians que recuerden éxitos y fracasos y reaccionen a ascensos, cambios de departamento y proyectos nuevos, sin azar ni interrupciones.

### D-111 — Ritmo de interrupciones en un estudio veterano
- **Fecha:** 2026-12-12 · **Estado:** Aplicada (provisional; `MOMENT_RULES` en `moments.ts`, `SIM_CONFIG.events.veteranGames/smallVeteranMax`)
- **Qué:**
  - Con 5 juegos publicados o más, un juego **pequeño** ofrece como máximo 1 momento y 1 acontecimiento.
  - Los momentos que ya salieron en los últimos 2 juegos pasan al final de la cola.
  - Los juegos medianos, grandes y las superproducciones no cambian.
- **Por qué:** la auditoría de partida real (`GAMEPLAY_REVIEW.md` §14) mostró que las interrupciones subían de unas 4 a 8–11 al mes en el año 2, con las mismas preguntas repetidas (plazo 21 veces, gran idea 12).
- **Medido:** decisiones al mes en el año 2 (8 semillas):
  - Z y TN sin cambio (1,9 y 1,8);
  - A (fundador en solitario) pasa de 3,6 a 2,5.
- **Efecto secundario:** A gana dinero a 20 años (13,0 M → 15,7 M; `docs/balance/r019-sizes-0.37.txt`), porque los acontecimientos le costaban en conjunto. No es dominante (K 17,0 M, Q 16,9 M, Y2 16,2 M quedan por encima), pero la distancia entre ir solo y crecer se reduce del −24 % al −8 % frente a K. Queda para que el propietario decida si quiere que crecer pese más.

### D-112 — Juegos por encargo y derechos
- **Fecha:** 2026-12-13 · **Estado:** Aplicada (provisional; `commissions.ts`, `SIM_CONFIG.commissions`)
- **Qué:**
  - Una editorial (Pebble, Lumen, Orbit) encarga un juego con estas condiciones:
    - género y tamaño;
    - nota pactada: la del cliente o la que el estudio ha demostrado en sus últimos juegos, menos un margen;
    - plazo de entrega.
  - **Cobros:** paga la producción y una parte de la tarifa al firmar; el resto, al entregar. Cada día de retraso descuenta un 3 %, hasta un máximo del 60 %. Hay un extra si se llega a la nota.
  - **Entregas fallidas:** una entrega tardía o floja cuesta reputación y la confianza del cliente, que deja de llamar durante un tiempo.
  - **Derechos:** el juego es del cliente: sus ventas, secuelas, ediciones y adaptaciones.
  - **Más adelante:**
    - un encargo que sale bien trae el encargo de su secuela;
    - a los dos años, un juego con buena nota puede recuperarse pagando el 35 % de lo que ganó el cliente.
  - Las ofertas que el jugador no toca no usan el contador común de identificadores (no alteran el resto de la partida).
- **Por qué:** se pidieron contratos de producción para terceros y derechos de propiedad intelectual (ceder, recuperar, negociar secuelas).
- **Medido** (Z frente a CO, 10 años, 3 semillas):
  - Aceptar todos los encargos deja un 26 % menos de dinero: se ceden las ventas.
  - Es dinero seguro, pero no gratis.

### D-113 — Otros territorios (distribución)
- **Fecha:** 2026-12-13 · **Estado:** Aplicada (provisional; `distribution.ts`, `SIM_CONFIG.distribution`)
- **Qué:**
  - Un juego propio que va bien recibe, en sus semanas de lanzamiento, una oferta para llegar a uno de tres territorios ficticios (Nordia, Solmar, Islas Coral), cada uno con su tamaño y sus géneros favoritos.
  - **Con distribuidor:**
    - adelanto, que se recupera de la parte del estudio y no se devuelve si allí se vende poco;
    - parte de las ventas;
    - promoción y plazo;
    - expectativa de ventas: si no se cumple a las 8 semanas, el distribuidor lo retira;
    - exclusiva: mientras dura, no hay ediciones ni adaptaciones.
  - **Por cuenta propia:** se paga la traducción y una campaña, el estudio se queda todo y llega a menos gente (80 %).
  - Las dos vías exigen que el equipo adapte el juego (un trabajo, como una adaptación de plataforma).
  - La acogida es estable donde aman el género y una apuesta en el resto.
- **Por qué:** se pidió distribución con adelanto, porcentaje, duración, territorios, promoción, expectativas y derechos de explotación, comparable con publicar por cuenta propia.
- **Calibración** (10 años, 3 semillas):
  - La primera versión, sin coste de equipo ni incertidumbre, daba +29–36 % y era una decisión hueca. Se corrigió.
  - Después: socio 8,48 M, por cuenta propia 8,33 M, Z 7,40 M.

### D-114 — Condiciones de las editoriales
- **Fecha:** 2026-12-13 · **Estado:** Aplicada (provisional; `publishers.ts`, `deals.ts`)
- **Qué:**
  - Lumen y Orbit fijan una fecha de entrega (plan + 14 días). Cada semana de retraso sube su parte un 3 %, hasta un 15 % más.
  - Orbit pide 180 días sin adaptaciones a otras plataformas tras el lanzamiento.
  - Las condiciones se muestran al elegir la editorial.
- **Por qué:** se pidió que la financiación tuviera contrapartidas: fecha de entrega, exclusividad.
- **Sin implementar:** participación en decisiones y características obligatorias (en `GAME_DESIGN` §33, [FUTURO]).

### D-115 — Rivales con estrategia propia
- **Fecha:** 2026-12-13 · **Estado:** Aplicada (provisional; `rivals.ts`, `SIM_CONFIG.rivals`)
- **Qué:**
  - Cada rival se especializa en el género donde le va bien (lo elige en el 25 % de sus lanzamientos).
  - Se convierte en referente de un género con dos éxitos en él.
  - Tiene rachas y estancamientos, que se anuncian.
  - Cambia de rumbo tras dos fracasos: vuelve a lo seguro durante un año, dentro de sus géneros habituales.
  - Pierde brillo cuando su prestigio cae lejos de su máximo.
  - Reacciona al terreno del jugador (dos éxitos suyos en un género en dos años):
    - el grande entra a competir en él (25 %), solo si no es ya uno de sus géneros;
    - el pequeño lo evita.
  - Nunca copia juegos ni funcionalidades.
  - Todo se apunta en un registro corto con su motivo y se muestra en la ventana de rivales (desde el Daily).
- **Ajustes tras medir:**
  - Se quitó el empujón de calidad por racha: duplicaba la deriva por prestigio que ya existía (0.24.0) y desequilibraba el mercado.
  - Se moderó la especialización (del 40 al 25 %): concentraba la competencia en karts, y «investigar lo que el juego necesita» pasó de +3,8 % a −2,6 %. Tras el ajuste, +3,9 %.
- **Además:** los titulares se numeran con su propio contador, porque antes cada titular nuevo cambiaba los sorteos de los proyectos posteriores.

### D-116 — Más público para los juegos grandes
- **Fecha:** 2026-12-13 · **Estado:** Aplicada (provisional; `SIM_CONFIG.market.sizeAudience.large` 2,6 → 3,0)
- **Qué:** un juego grande llega a 3,0 veces el público de uno pequeño (antes 2,6).
- **Por qué:**
  - Cuesta 2,4 veces el trabajo de uno mediano, pero solo llegaba a 1,37 veces su público.
  - En 5 años casi nunca compensaba frente al mismo equipo haciendo medianos (1 de 12 semillas por encima del +8 %, también en 0.37 con otra suerte).
  - El encargo pide que las empresas grandes tengan ventajas reales.
- **Medido** (P frente a K, 5 años, 12 semillas):
  - 2,6: −19 %, y solo 1 semilla positiva.
  - 3,0: −2 % de media, con 8 semillas negativas y alguna partida en +28 %. Es una apuesta.
  - 3,3: +10 %. Se descartó por dominante.

### D-117 — Museo del estudio
- **Fecha:** 2026-12-13 · **Estado:** Aplicada (provisional; `museum.ts`, `SIM_CONFIG.museum`; modelos en `collection.ts`)
- **Qué:**
  - **Hitos que dan pieza:**
    - primer juego, primer éxito (8 o más), primer premio;
    - juego de culto, primera secuela, primera superproducción;
    - gran fracaso (menos de 4,5);
    - primera herramienta propia de nivel 2;
    - aniversarios (1, 5, 10, 15, 20 y 25 años);
    - primer encargo, primer juego en otro territorio, derechos recuperados, primer millón.
  - Cada pieza guarda nombre, motivo, juego de origen, fecha y quién estaba (con su nombre, aunque se vaya).
  - **Exposición:** se ven en las vitrinas de la sala del museo (8 por sala, dentro de su espacio, sin obstáculos nuevos). Las demás esperan en la ventana del museo (menú o pulsando una pieza).
  - Quien participó en un hito se emociona a veces al verlo (+2 de moral, con burbuja).
- **Por qué:** se pidió un museo físico construido con acontecimientos reales, sin objetos genéricos.

### D-118 — Reconocimiento tardío
- **Fecha:** 2026-12-13 · **Estado:** Aplicada (provisional; `afterlife.ts`, `SIM_CONFIG.afterlife`)
- **Qué:**
  - Un juego modesto (nota de 6 a 8) se examina una sola vez, a los dos años. Puede ser redescubierto si hay un motivo:
    - se atrevió (dirección experimental o dos o más funcionalidades): 25 %;
    - su saga triunfó después: 50 %;
    - su género ha vuelto a estar de moda: 40 %.
  - Como mucho uno al año. Vuelve a las tiendas unas semanas, con algo de reputación, noticia y recuerdo; puede dar la pieza «de culto» del museo.
  - Sin motivo, nunca.
- **Por qué:** se pidió reconocimiento tardío que no fuera automático y sin cadenas interminables de ingresos y avisos.

### D-119 — Fatiga de reediciones
- **Fecha:** 2026-12-13 · **Estado:** Aplicada (provisional; `recentEditions` en `products.ts`, `SIM_CONFIG.products.editionFatigue` = 0,85)
- **Qué:**
  - Cada edición especial (remasterización, definitiva o colección) del último año multiplica por 0,85 el empujón de la siguiente.
  - Una reedición ocasional rinde igual que antes.
- **Por qué:**
  - La estrategia X (fundador en solitario que reedita todo lo que puede) acumulaba 31,6 M a 20 años, el doble que cualquier otra. Era una cadena de ingresos casi gratis, justo lo que el encargo pide evitar.
  - Con 0,75 bajaba a 12,1 M (demasiado duro); con 0,85, a 14,4 M, entre las secuelas (14,3 M) y solo juegos (16,2 M).

### D-120 — Partidas a prueba de pérdidas
- **Fecha:** 2026-12-17 · **Estado:** Aplicada (provisional; `src/platform/durable.ts`, `saveManager.ts`, `main.ts`)
- **Qué:**
  - Además de `localStorage` (partida y dos copias, ya verificadas desde D-029), cada guardado se copia a un **almacenamiento duradero**: IndexedDB en la web y un archivo privado de la app en iOS y Android, escrito aparte y renombrado.
  - Al arrancar, esa copia **solo gana si es la misma partida más avanzada**, o si `localStorage` lo perdió todo. Nunca sustituye otra partida, y se avisa al jugador.
  - **Guardado automático cada minuto** de juego real, además de los guardados por eventos.
  - La web pide **almacenamiento persistente**.
  - El menú dice cuándo se guardó por última vez.
  - Importar pide confirmación con un diálogo propio, no el del navegador.
- **Por qué:**
  - Una partida de 20 años ocupa hasta 0,8 MB, así que tres copias rozan el límite de `localStorage` en Safari (unos 5 MB).
  - `localStorage` es lo primero que borra un navegador.
  - Un cierre brusco podía perder mucho más de un minuto.
- **Medido:** un guardado verificado de 826 KB tarda unos 27 ms en el servidor de desarrollo; en un móvil se estiman unos 100 ms por minuto.

### D-121 — Arquitectura multiplataforma: un núcleo, Capacitor y adaptadores
- **Fecha:** 2026-12-17 · **Estado:** Aplicada (provisional, a la espera de las pruebas en dispositivos)
- **Qué:**
  - El juego web (`dist/`) es el producto en las tres plataformas.
  - **Capacitor 8.5.3:** proyectos `android/` e `ios/`, con estos complementos mínimos:
    - `@capacitor/app`: botón atrás y ciclo de vida;
    - `@capacitor/filesystem`: copia duradera;
    - `@capacitor/haptics`: vibración discreta;
    - `@capacitor/share`: exportar partida con la hoja «Compartir» del sistema, porque un WebView no descarga archivos por sí solo.
  - Todo lo nativo está en `src/platform/native.ts` y se carga bajo demanda solo en la app: la web no depende de complementos nativos.
  - Identificador `top.expires.empires` (ya en D-007).
  - **Una sola versión:** la de `package.json`. versionCode y número de build = mayor·10000 + menor·100 + parche.
  - Icono y pantallas de inicio originales.
  - Botón atrás: cierra ventanas, nunca decisiones; sin nada abierto, guarda y va al inicio.
  - En segundo plano: pausa, guardado y silencio.
- **Por qué:**
  - Capacitor permite un solo código para web, iOS y Android sin reescribir el render (WebGL) ni la interfaz, y ya estaba decidido (D-007).
  - Una PWA sola no entra en la App Store, y TWA solo sirve para Android.
- **Además:** Vite 8.3.5 → 8.3.8 por un aviso de seguridad (crítico) de su servidor de desarrollo.

### D-122 — Web instalable (PWA) con actualizaciones seguras
- **Fecha:** 2026-12-17 · **Estado:** Aplicada (provisional; `src/pwa/sw.template.js`, complemento `empires-sw` en `vite.config.ts`, `public/manifest.webmanifest`, `public/.htaccess`)
- **Qué:**
  - Service worker generado al compilar, con la lista exacta de archivos de la versión y un nombre de caché determinista: `empires-<versión>-<hash>`.
  - Funciona sin conexión tras la primera visita.
  - Navegación con red primero; los archivos con hash, de la caché.
  - **Una versión nueva nunca se impone:** se anuncia con un aviso discreto, y «Actualizar» guarda primero.
  - Manifiesto con iconos (también adaptable), metadatos, Open Graph, 404 propia, `.htaccess` con HTTPS, CSP estricta, cabeceras de seguridad y compresión.
  - No se registra en la app nativa ni en las sesiones de prueba.
- **Por qué:** se pidió una PWA que no pudiera servir archivos viejos incompatibles ni perder partidas. Las partidas no están en las cachés, y cada versión tiene la suya.

### D-123 — Calidad gráfica adaptativa y diagnóstico
- **Fecha:** 2026-12-17 · **Estado:** Aplicada (provisional; `src/app/quality.ts`, `OfficeScene.setQuality`)
- **Qué:**
  - **Niveles:**
    - Alta: resolución ×2, sombras de 1024 y 80 de confeti.
    - Media: ×1,5, sombras de 512 y 50 de confeti.
    - Baja: ×1, sin sombras y 25 de confeti.
  - **Automático:** empieza según el dispositivo (táctil o pantalla pequeña, núcleos, memoria) y baja un nivel si el juego va por debajo de 24 fps durante 6 segundos de juego real. Nunca sube solo.
  - Pantalla de **diagnóstico técnico** local con «Copiar».
- **Medido** (escenas de rendimiento, GPU por software):
  - Alta, igual que 0.38.
  - Baja, entre un 45 y un 63 % menos de tiempo por fotograma.

### D-124 — Interfaz táctil a 44 px y HUD sin solapamientos
- **Fecha:** 2026-12-17 · **Estado:** Aplicada (provisional; `html.touch` en `style.css`, `tools/e2e/audit.cjs`)
- **Qué:**
  - En pantallas táctiles, todos los objetivos miden al menos 44×44 px (antes 32), sin cambiar el escritorio.
  - En móviles horizontales y tabletas, la barra de velocidad pasa a una segunda fila a la derecha.
  - En vertical (móvil y tableta), los avisos van abajo, dos a la vez.
  - La auditoría exige 44 px, comprueba que el HUD no se solape y suma dos tamaños: iPad vertical y Android 20:9. Limpia en los 10 tamaños.
- **Por qué:** se pidieron 44–48 puntos y una experiencia móvil real. La auditoría encontró 137 objetivos pequeños y solapamientos del HUD que antes no detectaba.

### D-125 — Privacidad: ningún dato sale del dispositivo
- **Fecha:** 2026-12-18 · **Estado:** Propuesta para el titular
- **Qué:** se mantiene EMPIRES sin analítica, telemetría, cookies, cuentas, anuncios, compras ni conexiones. Declaraciones de tienda: «no se recopilan datos». Borradores de política de privacidad y términos en `docs/PRIVACY_AND_COMPLIANCE.md`, con los datos del titular por completar.
- **Por qué:** es como está construido el juego (comprobado en el código y con la CSP) y simplifica el RGPD y las declaraciones de las tiendas. No se introduce monetización en este ciclo.

### D-126 — Publicación web: páginas de privacidad y comprobación previa del paquete
- **Fecha:** 2026-12-18 · **Estado:** Propuesta para el titular
- **Qué:**
  - La política de privacidad se publica con el juego, como páginas estáticas: `https://empires.top/privacidad/` (es) y `https://empires.top/privacy/` (en), desde `public/privacidad/index.html` y `public/privacy/index.html`. Mismo texto que el borrador de `docs/PRIVACY_AND_COMPLIANCE.md`, con los datos del titular por completar. Esas son las URL que se darían a Play Console y App Store Connect.
  - En la web, «Créditos y licencias» enlaza la política completa (en una pestaña nueva, para no salir de la partida). En las apps no aparece el enlace: lo muestran las tiendas, y una página local dejaría al jugador fuera del juego.
  - `tools/release/web-preflight.cjs` revisa `dist/` antes de subirlo (archivos, service worker, versión, secretos, sitios externos) y **bloquea el paquete si quedan datos del titular sin rellenar**. Con `--package` genera el ZIP para Hostinger y su SHA-256 en `.release/`.
  - La redirección de `www.empires.top` al dominio sin `www` queda escrita en `.htaccess` pero **comentada**: activarla es decisión del titular (si alguien ya juega en `www`, sus partidas se quedarían en esa dirección).
- **Por qué:** las tiendas exigen una URL pública de privacidad y la web es el sitio natural; la comprobación evita publicar por error un borrador o un paquete incompleto. No se inventa ningún dato legal.

### D-127 — `production-web` contiene solo los archivos compilados
- **Fecha:** 2026-12-19 · **Estado:** Aplicada dentro del lanzamiento web autorizado por el propietario; pendiente de su confirmación
- **Qué:** la rama `production-web` deja de contener el código fuente y pasa a contener solo el contenido de `dist/`, más `release.json` (versión, commit de origen y huella) y un `README.md`. `release.mjs publish` la rellena desde la candidata probada y `release.mjs check` comprueba archivo por archivo que es esa candidata.
- **Por qué:** Hostinger tiene configurado su despliegue Git sobre `production-web` y la copia tal cual en `public_html`, sin compilar. Con el código fuente en la rama, empires.top servía el `index.html` de desarrollo (página en blanco desde el 2026-12-05) y dejaba legible el repositorio entero. Así, además, lo publicado es literalmente lo probado.
- **Consecuencias:**
  - Publicar es un commit normal en `production-web`; volver atrás es `git revert` de ese commit.
  - El historial anterior de la rama se conserva (último commit con código fuente: `c3cf2ef`).
  - `release.mjs stamp` y `verify` siguen sirviendo para comprobar una compilación, pero ya no se ejecutan dentro de `production-web`.

### D-128 — Marcas ficticias de la industria (Prerelease 1)
- **Fecha:** 2026-12-19 · **Estado:** [PROPUESTA] aplicada; pendiente de confirmación del propietario
- **Qué:** diez marcas ficticias con nombre, lema, color y forma de emblema (`src/content/brands.ts`): fabricantes de consolas Hanami (Kubo), Pocketeer (Pip) y Cúmulo (Nimbo); el sistema operativo Paneo OS y la tienda Vapora (PC); la plataforma de directos StreamNest; las redes Glimmer y Chirpy; el buscador Seekr; y periféricos Clickit. Aparecen en noticias de plataformas, acuerdos de exclusividad, descripciones de plataformas, el acontecimiento del streamer y una pestaña «Marcas» en la ventana de rivales; las fichas de plataforma del nuevo proyecto llevan el emblema del fabricante.
- **Por qué no se usan «Playstadium» ni «XTron»:** el propietario los propuso como ejemplo, pero se parecen demasiado a PlayStation y Xbox (mismo arranque, misma sonoridad) y podrían generar la confusión legal que el propio encargo pide evitar; `CLAUDE.md` prohíbe imitar marcas. Se eligieron nombres que evocan el papel (una tienda de vapor, un nido de directos, un panel/ventana) sin calcar ningún nombre real. **[PREGUNTA] Q-012:** ¿acepta el propietario estos nombres o prefiere otros? Siguen sujetos a la revisión de coincidencias comerciales antes del lanzamiento (Q-006): no se afirma que estén libres de registro.
- **Consecuencias:** solo texto e interfaz; la simulación, el azar y el equilibrio no cambian y no hace falta migrar partidas. Una prueba (`tests/content/brands.test.ts`) impide que un texto para el jugador mencione una marca real de la industria.

### D-129 — Treinta y nueve logros, por categorías y con secretos (Prerelease 1)
- **Fecha:** 2026-12-19 · **Estado:** [PROPUESTA] aplicada; pendiente de confirmación del propietario
- **Qué:** de 12 a 39 logros en ocho categorías (comienzos, creatividad, dinero, equipo, decisiones, largo plazo, retos, secretos). Seis son secretos: se ven como «?» hasta conseguirlos. La historia muestra un resumen (cuántos, los tres últimos) y una ventana con pestañas por categoría.
- **Reglas:** ninguno exige repetir una acción muchas veces (nada de «vende 1000 copias 50 veces»); se apoyan en hechos de la partida (primera secuela, diez años, premios, un fracaso del que se aprende…). Los 12 originales conservan identificador y objeto de Decorar, así que las partidas antiguas mantienen lo conseguido y ganan los nuevos al cumplirse la condición en la siguiente evaluación diaria. Sin cambio de formato de guardado.

### D-130 — Aspecto del fundador ampliado, sin migrar partidas (Prerelease 1)
- **Fecha:** 2026-12-19 · **Estado:** [PROPUESTA] aplicada; pendiente de confirmación del propietario
- **Qué:** 14 peinados (nuevos: calvo, media melena, rizos cortos, melena rizada, hacia atrás, entradas), 9 opciones de barba (ninguna, tres días, corta, media, completa, larga, perilla, bigote, bigote y perilla) con color propio o «igual que el pelo», 4 formas de cejas (del color del pelo), 5 de gafas (ninguna, clásicas, redondas, de sol, montura fina), 7 accesorios (nada, auriculares, gorra, gorro de lana, cinta, pendientes, pinza con flor) y 8 prendas (nuevas: cuello alto, peto, chaleco y camisa). El editor (creación y edición) se divide en pestañas Pelo / Cara / Ropa.
- **Compatibilidad:** los campos nuevos (`beard`, `beardColor`, `brows`, `glasses`) son opcionales; no cambia el formato ni la versión de guardado. Los antiguos accesorios «gafas», «barba» y «gafas y barba» se interpretan al dibujar como gafas clásicas y barba completa, idénticas voxel a voxel a las de antes (prueba), y solo se reescriben si el jugador edita a ese Empirian.
- **Sin atravesar el cuerpo:** pruebas automáticas recorren todas las combinaciones de peinado, accesorio y barba: nada cubre los ojos salvo las gafas de sol (y el marco clásico de siempre), las barbas dejan ver la boca, nada se mete en el torso bajo la barbilla y nada asoma por encima de una gorra o un gorro. Revisado además en capturas de frente, de lado y de espaldas.
- **Candidatos:** los aspirantes usan también los peinados y prendas nuevos; barba, gafas y cejas se derivan de lo ya sorteado, sin tiradas extra, así que la secuencia aleatoria y todo lo demás de la partida no cambian.

### D-131 — Menú principal, flujo de partida nueva y ranuras de guardado (Prerelease 1)
- **Fecha:** 2026-12-19 · **Estado:** [PROPUESTA] aplicada; pendiente de confirmación del propietario
- **Qué:** el juego abre en un **menú principal** sobre la oficina viva (la de la partida en curso, o la habitación vacía), en pausa, con luz cálida, la cámara meciéndose despacio y la música del estudio (suena en cuanto el navegador permite audio, tras el primer toque): Continuar (con estudio, fundador, día, año, juegos y hora de guardado) · Nueva partida · Cargar · Opciones · Logros · Créditos. **Partida nueva:** intro → fundador (aspecto y nombre) → nombre del estudio (con sugerencias) → «Día 1» narrativo → oficina y tutorial.
- **Ranuras:** además de la partida automática (y sus copias), tres ranuras manuales con lo que guardan y desde qué versión. Guardar en una ranura ocupada, borrar y cargar sobre una partida en curso **piden confirmación**; cargar o empezar de nuevo deja la partida actual en una copia de seguridad, y lo borrado queda una vez en `deleted.<ranura>`. Las ranuras viven solo en el almacenamiento rápido del dispositivo (no en la copia duradera, que sigue siendo de la partida en curso): para llevarse una partida, «Exportar».
- **Menú del juego:** de una columna de 16 botones a cuatro pestañas (Partida, Ajustes, Estudio, Acerca de); versión y «guardado hace…» siempre visibles. Se añaden «Cargar y guardar en ranuras» y «Menú principal».
- **Corrección incluida:** cargar, importar o empezar de nuevo recargaban la página sin esperar a la copia duradera; como al arrancar gana «la misma partida, más avanzada», podía volver la partida anterior. Ahora la recarga espera a esa escritura (máximo 4 s).
- **Pruebas:** las sesiones `?debug` siguen abriendo directamente en la oficina (las e2e existentes no cambian); `?debug&menu` muestra el menú principal. Nueva e2e `menu.cjs` (escritorio y Pixel 7); `persistence`, `saves`, `webprod` y `site-check` pasan por el menú principal, y `site-check` sigue funcionando contra versiones publicadas sin él.

### D-132 — Primera oficina más grande y mudanzas por etapas (Prerelease 1)
- **Fecha:** 2026-12-19 · **Estado:** [PROPUESTA] aplicada; pendiente de confirmación del propietario
- **Qué:** la habitación inicial pasa de 10×8 a **12×9 casillas** (las partidas anteriores conservan la suya). Cuatro etapas, cada una un edificio distinto con sus propios acabados por defecto, ventanas y luz: **habitación** (una ventana, la luz más cálida) → **estudio** 15×11 (dos ventanas; 25 000 €, 60 €/día) → **sede** 19×13 (ventanales altos y uno lateral; 150 000 €, 180 €/día) → **edificio propio** 24×15, nuevo (cristaleras en las dos paredes, la luz más clara; 420 000 €, 380 €/día, hasta 15 personas). Los acabados por etapa se eligieron para que ningún edificio imponga un estilo de oficina (`officeVibes`).
- **Propuesta de mudanza, sin insistir:** el estudio la propone (una nota y un chip «¿Nos mudamos?», nunca una ventana sola) cuando puede pagarla **con holgura** (precio × 1,4) **y** la necesita: el equipo está completo, o ha lanzado muchos juegos en ese sitio (5 / 12 / 24) **teniendo equipo** (a un fundador que trabaja solo no se le empuja a pagar más alquiler). «Más adelante» vuelve a preguntar a los 45 días; «Estamos bien aquí» no vuelve a proponer esa etapa (se puede seguir mudando a mano desde el Equipo). Sin decisiones pendientes a la vez.
- **Los muebles:** llevarlo todo (todo queda en su sitio: la cuadrícula crece hacia delante), **guardarlo** (los muebles sueltos van a un trastero y se colocan gratis desde la pestaña «Guardado» de Decorar) o **venderlo** (a la mitad, como al vender). Escritorios con su equipo, premios, museo, instalaciones, piezas de prestigio y estanterías de exposición vienen siempre; también el equipo, sus relaciones, los recuerdos y los trofeos. Al llegar, dos personas del equipo comentan el sitio nuevo; la celebración (confeti y alegría) ya existía.
- **Simulador de carreras:** con la habitación más grande, un equipo de tres ya no obligaba a mudarse por falta de sitio, y la investigación (que necesita salir de la habitación) no llegaba nunca. El jugador simulado ahora acepta la propuesta de mudanza (como haría un jugador típico; la opción `declineMoves` la rechaza). Las pruebas de no-dominancia pasan sin cambiar sus umbrales.
- **Guardado:** sin cambio de versión de esquema; campos nuevos opcionales (`moveOffer`, `moveSnoozeUntil`, `moveDeclined`, `storage`) y la etapa `campus`.
- **Pruebas:** `tests/sim/moves.test.ts` (8), `office.test.ts` adaptada a la nueva habitación (mismas reglas, posiciones equivalentes), ventanas por etapa en `render.test.ts`; nueva e2e `moves.cjs` (escritorio y Pixel 7).

### D-133 — Editor de mobiliario integrado y puestos personales (Prerelease 1)
- **Fecha:** 2026-12-19 · **Estado:** [PROPUESTA] aplicada; pendiente de confirmación del propietario
- **Editor integrado en la oficina:** una barra fina arriba (dinero, deshacer, rehacer, cuadrícula, mudanza, «Listo») y un panel bajo abajo que se **pliega a una sola fila** (en pantallas apaisadas bajas empieza plegado). La cámara encuadra la habitación **entre las dos barras** (`scene.setViewInset`): ninguna barra tapa la oficina, ni en el catálogo, ni con un mueble elegido, ni al colocar, ni en el panel del puesto. Las pestañas van en una fila desplazable (la rueda del ratón también la mueve); las fichas del catálogo son compactas (la descripción queda en el título emergente y en «i»). La cuadrícula del suelo se puede ocultar.
- **Historial completo:** hasta **50 pasos** de deshacer y rehacer (botones, Ctrl/Cmd+Z, Ctrl+Y o Ctrl+Mayús+Z) para comprar, mover, girar, duplicar, vender, instalar equipo, cambiar de modelo de mesa, colocar lo guardado, asignar puestos y personalizar escritorios. Cada paso guarda la diferencia exacta (objetos, trastero, puesto del fundador y dinero), así que deshacer devuelve exactamente lo pagado. Un cambio nuevo borra lo que se podía rehacer. El historial vale mientras no pasa tiempo de juego (decorar pausa el juego), se conserva al guardar y cargar en ese mismo momento y se olvida al mudarse. Si algo cambió por otra vía, deshacer se niega (`cannot_undo`) en vez de dejar la oficina en un estado imposible. Sustituye al «deshacer el último cambio» de 0.21.0.
- **Duplicar:** copia un mueble con todo lo que lleva (ordenador, silla y objetos personales de un escritorio), se paga entero y se coloca con las mismas reglas que una compra (nunca encima de otro, ni tapando accesos, ni dejando zonas sin salida). La copia no tiene dueño.
- **Puestos personales:** cada Empirian tiene su escritorio (`assignedTo`; el fundador, `office.founderDesk` o el mejor libre). En el panel «Puesto» se elige de quién es (si ya era de otro, **se intercambian**) y se personaliza con hasta **dos objetos** (cactus, foto, globo, papeles, lata, figurita, auriculares, bonsái, patito de goma, reloj) y una **alfombrilla** de color. Se paga solo lo nuevo. Efecto pequeño y acotado: quien se sienta en un escritorio con cosas propias se cansa un 3 % menos, un 6 % con su objeto favorito (según su rasgo, marcado con ♥). Es un detalle de cariño, no una estrategia.
- **Mesas que cambian:** mover, girar o cambiar de modelo una mesa conserva a su dueño y lo que tiene encima; vender una mesa en uso pasa a su dueño a una libre (si no hay, no se vende: `desk_in_use`). `ensureDesks` repara cualquier incoherencia al cargar, cada día y tras cada cambio: nadie con dos mesas, nadie con una mesa que ya no existe, nadie de fuera con mesa.
- **Mudanzas:** las mesas viajan siempre con su dueño, sus objetos y su posición (la cuadrícula crece hacia delante).
- **Movimiento y colisiones:** los Empirians **reservan su destino**: si otro ya va a un sitio a menos de 4,5 vóxeles, buscan la casilla libre más cercana; al colocar un mueble, quien está de pie dentro de su silueta se aparta. Prueba con 15 personas en el edificio propio: 0 solapes, 0 personas sobre muebles, todos con puesto alcanzable.
- **Táctil:** arrastrar la silueta la mueve (no la cámara); tocarla la gira; botones de 40–44 px. Teclado: R gira, D duplica, M mueve, Supr vende, Esc cierra.
- **Guardado:** sin cambio de versión de esquema; campos nuevos opcionales (`personal`, `founderDesk`, `history`); el antiguo `lastChange` se descarta al cargar.
- **Pruebas:** `tests/sim/desks.test.ts` (22: historial de varios niveles, duplicado, puestos, oficinas pequeñas y grandes, 15 personas, muebles contra las paredes, guardar/cargar, mudanzas, 200 ediciones aleatorias), `tests/render/deskItems.test.ts` (los objetos nunca se solapan con el equipo), nueva e2e `editor.cjs` (portátil, móvil vertical y apaisado, tableta y una multitud de 15).

### D-134 — Catálogo de muebles ampliado con utilidad equilibrada (Prerelease 1)
- **Fecha:** 2026-12-19 · **Estado:** [PROPUESTA] aplicada; pendiente de confirmación del propietario
- **Más variedad:** el catálogo pasa de 49 a **79 piezas**. Nuevas: mesas de roble y blanca, silla gamer, portátil, archivador, taquillas, impresora, papelera, reloj de pie, póster pixelado, cuadro, corcho, muro de ideas, alfombras de pasillo y cuadrada, cactus, planta esbelta, lámpara de globo, sofá de dos plazas, cápsula de siesta, nevera, barra de espresso, mesa de cocina, futbolín, pinball, quiosco de consola ficticia, mando gigante, equipo de música y vitrina de cristal; en los escritorios, un teléfono.
- **Utilidad pequeña y acotada:** cada pieza útil toca un canal que ya existía (velocidad técnica o de diseño, cansancio, inspiración, aprendizaje, pruebas, descanso, café, bebida, ambiente) o el nuevo canal **«social»**: la mesa de cocina (+15 %), la nevera (+8 %) y el futbolín (+25 %) hacen que las charlas acerquen más a la gente. Como los demás multiplicadores, **cuenta solo la mejor pieza** (no se acumulan); el ambiente se suma con rendimientos decrecientes. Ningún multiplicador pasa de ±25 %; la decoración pura solo da ambiente.
- **Precio, mantenimiento y beneficio equilibrados:** las piezas con efecto continuo cuestan mantenimiento diario (impresora 2, nevera 2, cápsula 2, espresso 9…). Una prueba comprueba que **ninguna pieza funcional queda anulada** por otra igual de pequeña, igual de temprana y no más cara, y que en cada canal la mejor pieza es la más cara.
- **Equipo que crece con el estudio:** `minStage` reserva piezas grandes para oficinas mayores (muro de ideas, espresso, futbolín y vitrina desde el estudio; cápsula de siesta desde la sede). En el catálogo se ven con «Con el estudio» / «Con la sede» y el botón desactivado; la simulación las rechaza con `needs_bigger_office` (también al duplicar).
- **Corrección:** comprar una mesa exige ahora tener dinero también para el ordenador y la silla básicos que trae (antes podía dejar la caja en negativo).
- **Guardado:** sin cambio de esquema (solo contenido nuevo).
- **Pruebas:** `tests/sim/catalog.test.ts` (8: tamaño y categorías, efectos acotados, no-dominancia, «más caro = mejor en algo», bloqueo por etapa, dinero de la mesa, montajes de las mesas/silla/portátil nuevas, canal social medible y sin acumulación); las pruebas de geometría existentes cubren las piezas nuevas (asientos, puntos de uso, objetos sobre el portátil). La prueba de tamaño máximo del catálogo de `office.test.ts` sube de 50 a 90 por petición expresa de ampliar el catálogo. e2e `editor.cjs`: la cápsula espera a la sede y la barra de espresso está a la venta en el estudio.

### D-135 — «Lo que hemos aprendido» y comentarios del equipo (Prerelease 1)
- **Fecha:** 2026-12-19 · **Estado:** [PROPUESTA] aplicada; pendiente de confirmación del propietario
- **Qué es:** el estudio saca conclusiones de **sus propios juegos publicados** y las cuenta con palabras, no con cifras. Vive en el diario del estudio (tecla H), en una pestaña propia «Lo que hemos aprendido» (el diario sigue abriéndose en su página de siempre).
- **Solo con respaldo real:** cada aprendizaje enumera los juegos de los que sale («Lo hemos visto en: …»). Tipos: géneros que salen claramente mejor o peor que el resto (desde 3 juegos publicados), funcionalidades y una combinación de dos que gustan (cada una en 2 juegos o más), una persona del equipo con cuyos juegos las cosas salen mejor (nunca una conclusión negativa sobre una persona), lo que la crítica repitió (pocas pruebas, prisas, tiempo de sobra, código frágil, funcionalidades con problemas sin resolver) y si las campañas de promoción vendieron más que juegos parecidos sin campaña (mismo tamaño). Diferencias pequeñas no cuentan (sin ruido).
- **Confianza:** «Intuición» (un juego o resultados mezclados), «Parece», «Comprobado». Si algún juego fue en sentido contrario, baja un nivel y dice «Aunque no siempre ha sido así». Si los juegos nuevos dejan de respaldar algo, se olvida (y puede volver a aprenderse).
- **Sin revelar fórmulas, sin caja negra:** los umbrales están en `LESSONS` (simulación) y nunca se muestran; el jugador ve la conclusión, cómo de seguro está el equipo y en qué juegos se basa. Las explicaciones de cada lanzamiento y la información de contratos y acuerdos (costes, pagos, fechas, derechos, exclusividad) **no cambian**: siguen siendo explícitas antes de aceptar.
- **Comentarios del equipo:** tras un lanzamiento, quien hizo esos juegos (y sigue en el estudio; si no, el fundador) comenta en una nota lo nuevo o lo que ahora está más claro (una nota como máximo; la primera vez aunque sea una intuición). Al planificar un juego, bajo los temas, «El equipo recuerda» lo que sabe de ese género o de esas funcionalidades; si no sabe nada concreto, una lección firme general (probar, plazos, código).
- **Guardado:** sin cambio de versión de esquema; campos opcionales `story.lessons` (lo ya comentado) y `story.lessonsAt`. Los aprendizajes se derivan del estado: no se pueden desincronizar.
- **Pruebas:** `tests/sim/lessons.test.ts` (10: nada sin datos, confianza que crece y baja con resultados mezclados, sin ruido, funcionalidades/combinación/persona, razones de la crítica, campañas comparadas, una nota por conclusión, planificación, textos sin cifras, carrera real determinista y que sobrevive al guardado). e2e `lessons.cjs` (portátil y móvil, 16 comprobaciones).

### D-136 — Interfaz sin saturar y versión 0.40.0 «Prerelease 1» (Prerelease 1)
- **Fecha:** 2026-12-19 · **Estado:** [PROPUESTA] aplicada; pendiente de confirmación del propietario
- **Plan de juego nuevo en pestañas:** en cuanto hay algo que planificar (desbloqueo «planificación»), la ventana se divide en **El juego** (nombre, tema, «El equipo recuerda», tamaño, precio, enfoque), **Producción** (presupuesto, plazo, gran producción, tecnología), **Contenido** (funcionalidades, prototipo, ideas, secuelas) y **Lanzamiento** (público, dirección creativa, plataformas, editoras; solo si hay algo de eso). La estimación (días, veredicto, perfil, deuda) queda siempre a la vista sobre las pestañas y «¡A trabajar!» siempre abajo. Los primeros juegos conservan la página corta de siempre. Nada se ha quitado: cada control sigue con su id y sus condiciones.
- **Diario del estudio en dos pestañas:** «Diario» (como antes) y «Lo que hemos aprendido» (D-135).
- **Editor en móviles de 360 px:** la barra superior cabe entera, con botones táctiles de 44 px («Listo» quedaba cortado; lo detectó la auditoría).
- **Pruebas e2e:** `tools/e2e/np.cjs` hace que los scripts abran la pestaña de un control antes de usarlo, como un jugador (sin cambiar ninguna expectativa). `twogames.cjs` pausa antes de comprobar el panel del segundo juego: una decisión que salía en ese instante tapaba el botón (carrera de la prueba, no del juego).
- **Versión:** 0.40.0 en `package.json` (Android e iOS sincronizados con `sync-version.cjs`); el menú muestra «EMPIRES v0.40.0 · Prerelease 1 · commit · fecha». **No se publica ni se despliega** (rama de desarrollo).
- `[FUTURO]` seguir dividiendo las ventanas largas que quedan (ficha del Empirian, finanzas, panel del proyecto en estudios grandes) con el mismo criterio.

- **Revisión propuesta (2026-12-24, D-169):** la barra pasa a una fila con cuatro destinos (Estudio, Juegos, Decorar, Menú) y un solo botón Menú en móvil; ver `docs/UX_SIMPLIFICACION.md`.

### D-137 — Fondos: reserva antes de gastar, préstamo explícito y números rojos (actualización de mejoras)
- **Fecha:** 2026-12-20 · **Estado:** [PROPUESTA] aplicada; pendiente de confirmación del propietario
- **Problema:** se podía empezar un juego gastando todo el dinero; los sueldos, el alquiler y los gastos de vida seguían corriendo y el dinero caía bajo cero sin aviso ni explicación. No había bancarrota, pero sí una espiral silenciosa.
- **Reserva:** empezar un proyecto que gasta dinero (presupuesto, extras de gran producción, banda sonora, plataformas) exige que, después de pagarlo y de cobrar lo que entra con él (adelanto de editora, pago inicial de un encargo), quede dinero para **14 días de gastos fijos** (vida + oficina + alquiler + mantenimiento de tecnología + sueldos/7 + cuota del préstamo), o para la duración del proyecto si es más corta. Si no, `no_reserve`: la ventana lo dice antes de empezar («Faltan X €») y el botón explica coste, reserva, lo que falta y qué hacer. Un juego **sin gasto** siempre puede empezar, aunque el estudio esté a cero o en negativo: no cuesta más que esperar, y así nunca hay bloqueo.
- **Otros gastos revisados:** contratar exige dos semanas de gastos con el nuevo sueldo incluido (`hire_reserve`); investigación, mudanza/ampliación, financiar una propuesta del sello, recomprar derechos y la distribución propia exigen dejar la misma reserva (`no_reserve`). Muebles, estilos, marketing, adaptaciones y quedadas mantienen su comprobación de siempre (gastos pequeños y opcionales).
- **Préstamo bancario (mecánica explícita de financiación):** solo cuando el dinero escasea (menos de máx(3000 €, 30 días de gastos)), uno a la vez y 30 días de espera tras devolverlo. Importe 4000 € + 1500 € por juego publicado (máx. 25 000 €); se devuelve un 20 % más en 12 cuotas semanales con los sueldos (se cobran aunque haya poco dinero: es una deuda). Se puede devolver entero antes (sin descuento). Las condiciones se muestran antes de firmar (Finanzas → Banco). Nunca es dinero gratis (prueba: con el mismo juego, pedir prestado rinde menos que tener ese dinero propio y más que no tener presupuesto).
- **Números rojos:** con dinero negativo el estudio entra en números rojos: una ventana lo explica la primera vez (qué significa y cuatro salidas: publicar, contratos/encargos, préstamo, reducir gastos), un aviso cada 30 días, la moral baja 0,3 al día y todo lo que cuesta dinero sigue cerrado. Al volver a positivo, aviso de salida. **No hay bancarrota automática** (Q-004: la bancarrota con recuperación sigue como `[FUTURO]`).
- **Guardado:** sin cambio de versión de esquema; campos opcionales `company.loan`, `company.loanFreeDay`, `company.redSince`; categoría de cuentas `loan`.
- **Pruebas:** `tests/sim/funds.test.ts` (14) y e2e `funds.cjs` (portátil y móvil, 16). Dos pruebas antiguas se adaptan a la regla nueva sin perder su intención: `consequences.test.ts` usa como «presupuesto enorme» el máximo que ahora se puede gastar (7400 en vez de 7500) y `expansion.test.ts` comprueba además que pagar solo el precio de la sede se rechaza por la reserva.

### D-138 — Lanzamiento sin fecha y botón «¡Publicar!» (actualización de mejoras)
- **Fecha:** 2026-12-20 · **Estado:** [PROPUESTA] aplicada; pendiente de confirmación del propietario
- **Problema:** al llegar la fecha prevista, la única salida era publicar o pedir 7/14 días más, y la pregunta volvía cada vez: en la práctica el juego empujaba a publicar.
- **Fecha prevista ≠ decisión de publicar:** la pregunta de la fecha añade **«Sin fecha: publicaré cuando esté listo»**. A partir de ahí el juego **nunca se publica solo** ni vuelve a preguntar; se sigue trabajando (producción y pulido) y se publica con el botón **«¡Publicar!»** del HUD (visible siempre que el juego está sin fecha, y con pulso cuando está listo) o desde la ventana del proyecto. Con «+7» en la ventana del proyecto se vuelve a fijar una fecha (y la pregunta volverá ese día).
- **Consecuencias (sin bloqueo permanente):** siguen corriendo sueldos y gastos; el interés se apaga más deprisa pasada la fecha anunciada (regla existente); la fiabilidad del estudio baja por semanas de retraso (con tope, regla existente); las editoras suben su parte por semana de retraso (D-114, con tope) y los encargos recortan su pago (D-112, con tope). La opción lo dice en sus pistas antes de elegirla. Un recordatorio (nota, no ventana) cada 30 días.
- **Planificado y real:** `originalDeadlineDay` guarda lo previsto (para el retraso); `openEndedSince` marca la decisión de esperar. La ventana del proyecto muestra «Sin fecha» y «Estaba previsto para el día X (N días de retraso)».
- **Guardado:** sin cambio de versión; campo opcional `project.openEndedSince`.
- **Pruebas:** `tests/sim/launchWait.test.ts` (7: opción presente, nunca se publica solo ni repregunta, recordatorios, publicar cuenta el retraso, volver a poner fecha, penalización de editora, esperar 90 días rinde menos que publicar, guardado) y e2e `postpone.cjs` (portátil y móvil, 12).

### D-139 — Reseñas con personalidad: seis aspectos y cuatro críticos distintos (actualización de mejoras)
- **Fecha:** 2026-12-20 · **Estado:** [PROPUESTA] aplicada; pendiente de confirmación del propietario
- **Problema:** las cuatro reseñas usaban cinco frases según la nota; con notas parecidas, los cuatro medios decían lo mismo y repetían frase juego tras juego.
- **Aspectos:** cada juego se mide en **gráficos, sonido, jugabilidad, historia, innovación y contenido**, a partir de lo que se hizo de verdad (enfoque, apartado visual y laboratorios, banda sonora y estudio de sonido, encaje con el tema, bugs publicados, funcionalidades como historia, IA, mundo abierto o editor, tema nuevo o repetido, dirección experimental, prototipo, secuela, contenido terminado y tamaño). Cada tema indica qué aspectos importan más a sus jugadores (`stresses`) y esos pesan más.
- **Críticos con personalidad:** PixelPost (entusiasta: gráficos y contenido), Tecla Crítica (técnica y exigente: jugabilidad y solidez), Bitácora Lúdica (reflexiva: historia e innovación), Modo Arcade (directa: diversión, sonido y sorpresa). Cada uno escribe con su voz (3 variantes por tramo de nota), comenta el aspecto que más le llama la atención y, si el juego tiene otra cara clara, añade un matiz («Eso sí…», «Al menos…»).
- **Coherencia:** con nota alta el comentario principal es un elogio; con nota baja, un problema; en medio, lo más destacado. Las notas de cada crítico se inclinan hacia lo que valora (±0,35 por punto de aspecto), pero **la media del juego es exactamente la misma que antes** (se compensa en décimas): no cambia el equilibrio ni ninguna venta. La cita contextual de D-086 se mantiene.
- **Sin repeticiones:** un medio nunca repite frase respecto a su reseña del juego anterior; dentro de un juego, ningún par de críticos comenta el mismo aspecto con el mismo tono. Sin tiradas aleatorias nuevas (variantes por hash): determinista.
- **Guardado:** sin cambio de versión; `review.lines` opcional (claves cortas `rv.*` para no engordar las partidas largas). Las reseñas antiguas se muestran como antes.
- **Textos:** 120 frases nuevas en español e inglés.
- **Pruebas:** `tests/sim/reviews.test.ts` (8: sin repetición consecutiva en dos carreras de 14 juegos, cuatro textos distintos por juego, coherencia nota–tono–tramo, variedad > 85 % y favoritos distintos por medio, misma nota → aspectos distintos, aspectos que salen del juego, media intacta en 300 casos, determinismo y claves en ambos idiomas).

### D-140 — Veintidós temas nuevos en trece familias, integrados en el juego (actualización de mejoras)
- **Fecha:** 2026-12-20 · **Estado:** [PROPUESTA] aplicada; pendiente de confirmación del propietario
- **Temas:** de 8 a 30. Nuevos: vida en la isla, castillos medievales, ruinas en la selva, fútbol, reinos de dragones, fondo marino, bromas de oficina, ciudad de neón, cafetería de mascotas, parque de atracciones, primer contacto, skate, supervivencia en el hielo, tierra de faraones, hotel encantado, un solo botón, escuela de magia, granja zombi, viajes en el tiempo, hospital divertido, estación espacial y lógica de los sueños. Familias (`category`): histórico, futurista, fantasía, ciencia ficción, misterio, exploración, aventura, vida cotidiana, deportes, humor, supervivencia, gestión y experimental (los 8 clásicos también tienen la suya).
- **No son renombres:** cada tema tiene su enfoque ideal, su interés, lo que valoran sus jugadores (aspectos de D-139), cómo encaja cada funcionalidad (tabla propia por tema), qué público lo prefiere (familias/exigentes: ±0,3 de nota por punto, con explicación en el resultado), en qué plataformas funciona (por familia: acción en consolas, juegos tranquilos y raros en portátiles y microconsolas) y qué territorios lo aman. Ninguno tiene la misma combinación (prueba).
- **Apertura progresiva:** un estudio nuevo empieza con los 6 clásicos (más los 2 de investigación). Los nuevos se abren con juegos propios publicados (de 1 a 10) y, los más raros, con reputación; una vez abiertos no se cierran. Se anuncian en una nota. Las partidas antiguas los abren según los juegos que ya tengan.
- **Lecciones:** nueva lección por familia (`family:<familia>`): si dos o más temas de una familia salen claramente mejor o peor, el equipo lo recuerda también al planificar un tema nuevo de esa familia.
- **Mercado:** los temas nuevos tienen sus altibajos (dos ondas suaves calculadas con la semilla y el día, sin guardar nada) y entran en encargos, ideas del equipo y peticiones de la comunidad. **No ocupan los huecos de las grandes modas** de la prensa, que siguen entre los clásicos y los investigados: al probar a incluirlos, diluían las modas de los temas clásicos y movían el equilibrio medido (tres pruebas de no-dominancia al límite). El sello indie elige temas de la lista clásica para no cambiar su secuencia. `[FUTURO]` modas propias para los temas nuevos.
- **Interfaz:** con más de 8 temas, una fila de chips «Tipo de mundo» filtra la lista (se desplaza dentro de su fila en móvil). Las cajas de los temas nuevos llevan el diseño de su familia (A-042).
- **Guardado:** sin cambio de versión; `company.topicsOpened` opcional.
- **Pruebas:** `tests/sim/topics.test.ts` (9) y e2e `topics.cjs` (portátil y móvil, 12). `researchTree.test.ts` se adapta: al empezar solo están los temas base (ahora sin los que se abren con el progreso).

### D-141 — Mudanzas con requisitos visibles, aviso y pausa entre mudanzas (actualización de mejoras)
- **Fecha:** 2026-12-20 · **Estado:** [PROPUESTA] aplicada; pendiente de confirmación del propietario
- **Requisitos** (`moveStatus`), los mismos para la mudanza propuesta y para la elegida a mano: el hito de ampliación; juegos propios publicados (estudio 0, sede 6, edificio propio 15; los encargos no cuentan); el precio más dos semanas de gastos (D-137); y **60 días desde la última mudanza** (no se encadenan). `move_office` responde `move_milestone`, `move_games` o `move_cooldown` antes que el dinero.
- **Nunca un bloqueo permanente:** todos los requisitos se cumplen jugando (más juegos, más dinero o esperar). Rechazar una propuesta no impide mudarse a mano. Mudarse conserva todo como en D-132.
- **Aviso:** cuando la siguiente oficina está al alcance (todos los requisitos cumplidos), una nota una sola vez por etapa (`move_available`, `office.moveHinted`). La propuesta del estudio (D-132) no llega mientras falte un requisito que no sea el dinero.
- **Interfaz:** el menú de Decorar tiene un botón **«Mudanza»** con texto (en móviles estrechos, el texto bajo el icono), visible mientras exista una oficina mayor, con un punto cuando está disponible. La ventana de mudanza muestra la lista de requisitos (✓/✗, juegos x/y, precio con la reserva, días que faltan de pausa) y «nada se bloquea para siempre»; el botón de mudarse se desactiva con el motivo.
- **Equilibrio:** las carreras simuladas (`economy20`) dan exactamente los mismos resultados antes y después: los perfiles que se mudan ya cumplían los requisitos cuando lo hacían.
- **Guardado:** sin cambio de versión; `office.lastMoveDay` y `office.moveHinted` opcionales (las partidas antiguas no tienen pausa pendiente).
- **Pruebas:** `tests/sim/moves.test.ts` (+7: requisitos, encargos que no cuentan, pausa, sin bloqueo permanente, aviso único, propuesta coherente, guardado). Las pruebas de escritorios, catálogo y ampliación que se mudaban en una partida recién creada cumplen ahora los requisitos con `tests/helpers/moves.ts` (`readyToMove`), y `expansion.test.ts` comprueba además el error `move_games`. e2e nuevo `movereq.cjs` (22) y `moves.cjs` adaptado igual (30/30).

### D-142 — Distribuciones de oficina por zonas y edificios más espaciosos (actualización de mejoras)
- **Fecha:** 2026-12-20 · **Estado:** [PROPUESTA] aplicada; pendiente de confirmación del propietario
- **Distribuciones** (`src/sim/systems/layouts.ts`, comando `apply_layout`): tres disposiciones listas para usar con los muebles que ya tiene el estudio — **Por zonas**, **Planta abierta** y **Escritorios a la pared** —, cada una con cinco zonas: trabajo, reuniones, descanso, entretenimiento y exposición. Cada mueble pertenece a una zona (escritorios e instalaciones de trabajo; mesa de reuniones y pizarras; sofás, café y cocina; recreativas, futbolín y tele; vitrinas, trofeos y colección); las plantas, lámparas y adornos van a las paredes y esquinas, y las alfombras debajo del descanso y los juegos.
- **Reglas:** gratis y reversible (entra en el historial de deshacer del editor, D-133); solo cambian posición y giro, nunca la identidad del mueble, así que cada escritorio conserva su dueño, sus cosas y su equipo, y el del fundador sigue siendo suyo. La colocación usa las mismas comprobaciones que el editor (sin solapes, sin bloquear el uso de nada y todo el suelo transitable conectado). Si una distribución no cabe (una sala llena a mano hasta la última casilla), **no se cambia nada** y se dice por qué (`layout_no_fit`: guardar, vender o mudarse). Determinista. Después todo se puede mover a mano (colocación libre, como siempre).
- **Interfaz:** pestaña **«Distribución»** en el editor de Decorar, con un plano pequeño de cada distribución (zonas en color y leyenda), «Actual» en la elegida y «Aplicar». El editor no tapa la oficina: la sala entera queda entre las barras también en el edificio propio (comprobado en portátil, tableta y móvil).
- **Zonas reconocidas:** nueva zona **«Zona de exposición»** (trofeos, premios, vitrinas, museo) en la descripción de la oficina, además de trabajo, reuniones, juegos, descanso, café, biblioteca y jardín.
- **Edificios más espaciosos:** cada etapa tiene ahora más suelo por persona que la anterior. Estudio 15×11 → **17×13**, sede 19×13 → **23×17**, edificio propio 24×15 → **29×19** (la sala inicial sigue en 12×9). Con el equipo completo, el suelo libre por persona crece en cada mudanza (prueba). Precios, alquileres y plazas no cambian.
- **Partidas guardadas:** sin cambio de versión; `office.layout` opcional. Como en D-132, una oficina ya existente conserva el tamaño que tenía; los tamaños nuevos se aplican en la próxima mudanza. `[PREGUNTA]` ¿Ampliar también las oficinas ya existentes al tamaño nuevo? Es seguro (la sala crece hacia delante y nada se mueve), pero cambia una decisión anterior.
- **Pruebas:** `tests/sim/layouts.test.ts` (10: cabe en cada etapa amueblada, cada cosa en su zona, distribuciones distintas, dueños de escritorios, gratis y deshacer y guardado, no cabe sin cambiar nada, determinismo, zonas reconocidas, más espacio por persona). e2e nuevo `layouts.cjs` (portátil, tableta y móvil: 30). e2e con tamaños fijos actualizados (`expansion`, `bigproduction`); los e2e que se mudaban en una partida nueva cumplen los requisitos de D-141 con la ayuda de depuración `readyToMove()`.

### D-143 — Crear el juego por pantallas consecutivas (actualización de mejoras)
- **Fecha:** 2026-12-20 · **Estado:** [PROPUESTA] aplicada; pendiente de confirmación del propietario
- **Pantallas:** las pestañas del plan (Prerelease 1, bloque 9) pasan a ser un recorrido: **El juego → Producción → Contenido → Lanzamiento → Resumen** (Lanzamiento solo cuando hay público, plataformas o editoriales). Los primeros juegos, sin planificación todavía, tienen tres pantallas cortas: El juego → Producción → Resumen. Botones **Atrás** y **Siguiente**; los pasos numerados de arriba llevan directamente a cualquier pantalla («Paso 3 de 5»).
- **Nada se pierde:** todas las opciones siguen en su sitio (el formulario es el mismo, repartido): ir atrás y adelante conserva cada elección. El botón de empezar está en el Resumen, que muestra todo el plan por partes (nombre, juego, producción, contenido, público y mercado), cada una con «Cambiar» para volver a su pantalla.
- **Siempre a la vista:** arriba, fijos al desplazarse, los pasos, una línea con el plan (nombre, tema, tamaño, precio, plazo, presupuesto, funcionalidades) y la estimación (dinero que quedará, producción, plazo, avisos).
- **Corrección encontrada al revisar:** la comprobación de fondos (D-137) no contaba el coste del prototipo; ahora sí (`prototypeCost`, prueba en `funds.test.ts`).
- **Pruebas:** e2e nuevo `wizard.cjs` (portátil, tableta y móvil: 45 — pasos, Atrás/Siguiente, elecciones conservadas, resumen con «Cambiar», empezar con el plan elegido, sin desbordes). Los e2e existentes usan `npAware`, que abre el paso que contiene cada control como haría un jugador. `features.cjs` lee ahora la estimación de producción (`#np-prod`) en vez del primer aviso.

### D-144 — Ordenadores: mejorar desde el escritorio y veinte modelos con estrellas (M1, M3)
- **Fecha:** 2026-12-20 · **Estado:** [PROPUESTA] aplicada; pendiente de confirmación del propietario
- **Fallo corregido (M1):** cambiar el ordenador desde el escritorio no funcionaba en todos los casos. Ahora el escritorio abre su selector de equipo; montar un ordenador comprueba el dinero contando lo que se recupera del viejo (la mitad de su precio) y el escritorio del fundador queda fijo (no se mueve al cambiar el equipo). La ficha de cada Empirian muestra su ordenador con estrellas y un botón «Mejorar ordenador».
- **Catálogo (M3):** 20 modelos con 1 a 5 estrellas, cada uno con su aspecto voxel propio y sus efectos (velocidad de programación y diseño). Se ponen a la venta poco a poco por requisitos naturales (juegos publicados, reputación, años del estudio, etapa de la oficina o éxitos) y se anuncian una vez (`computers_available`, `company.pcSeen`). Comprar uno aún no disponible responde `computer_locked` con el requisito concreto.
- **Guardado:** sin cambio de versión; `company.pcSeen` opcional.
- **Pruebas:** `tests/sim/computers.test.ts`; e2e `computers.cjs` (34).

### D-145 — Los Empirians llegan a su sitio y trabajan sentados (M2)
- **Fecha:** 2026-12-20 · **Estado:** [PROPUESTA] aplicada; pendiente de confirmación del propietario
- **Diagnóstico:** solo entre el 0 y el 42 % de las muestras de «trabajando» estaban sentadas: el paseo al café se disparaba cada día de juego (un día dura 1,5–3 s y la animación 4 s), los descansos se andaban cada día, «pensar» mandaba a la pizarra sin parar y alguien podía ser desviado de su propia silla.
- **Arreglo (solo representación, `src/render/navigation.ts`):** búsqueda de caminos con costes (Dijkstra) que evita las sillas ajenas y puede salir de una casilla bloqueada; el dueño de una silla nunca es redirigido; si una ruta falla se reintenta con espera creciente y, tras 3 fallos, se usa el punto alcanzable más cercano. Café, descansos y pizarra con esperas propias (45–75 s del mundo) y de uno en uno; durante un proyecto o contrato, el descanso tranquilo se hace en la mesa.
- **Resultado medido (e2e `navigation.cjs`, 51):** 46–82 % sentados en la primera ventana, 97 % tras cambiar la distribución, 83 % tras recargar; ninguna ruta atascada. Todas las sillas son alcanzables en todos los edificios y distribuciones (prueba unitaria).

### D-146 — Calendario «Año N — Día D» (M4)
- **Fecha:** 2026-12-20 · **Estado:** [PROPUESTA] aplicada; pendiente de confirmación del propietario
- Todas las fechas para el jugador se escriben «Año 1 — Día 234» (`{x:date}`) o «día 234 del año 1» (`{x:when}`) en lugar de un número de día absoluto. Años de 365 días (`src/sim/core/calendar.ts`); el día 365 sigue siendo del año 1. La simulación no cambia: solo cómo se muestra.

### D-147 — Gastos semanales con desglose y banco con varios préstamos (M5)
- **Fecha:** 2026-12-20 · **Estado:** [PROPUESTA] aplicada; pendiente de confirmación del propietario
- **Día de pago semanal** (días 8, 15, 22…): sueldos, oficina (alquiler, mantenimiento, herramientas), gastos de vida y cuotas de préstamos se cobran juntos, una sola vez; los gastos diarios se acumulan en la factura de la semana (`company.accrued`), así que no hay cobros dobles ni saltados, tampoco al cambiar de año (pruebas). Aviso dos días antes si el dinero no llega (`bills_warning`). Finanzas muestra la próxima factura línea a línea.
- **Banco:** tres productos (micro 12 semanas al 12 %, crecimiento 26 semanas al 10 % con 3 juegos y 20 de reputación, expansión 52 semanas al 8 % con 8 juegos y 45 de reputación), hasta 3 préstamos a la vez, límite por capacidad de pago (35 % de los ingresos de las últimas 12 semanas más una base), interés ajustado por el historial (pagos a tiempo, impagos, reputación). Cuota fija (francés); se puede devolver lo pendiente cuando se quiera. Los intereses van a su propia categoría de gastos.
- **Guardado:** versión de esquema **13**; la migración 12→13 convierte el préstamo único antiguo en uno de la lista nueva.
- **Pruebas:** `funds.test.ts` (22), e2e `funds.cjs` (24).

### D-148 — Progresión más lenta por hitos y requisitos con texto natural (M6)
- **Fecha:** 2026-12-20 · **Estado:** [PROPUESTA] aplicada; pendiente de confirmación del propietario
- **Hitos** (`SIM_CONFIG.milestones`): juegos medianos a los **3** juegos publicados (antes 2); gran producción con **6** juegos, **2 medianos** (uno con nota ≥ 7) y equipo de 3 (antes: un mediano bueno); dirección creativa a los 5 (antes 4); plataformas a los 4 (antes 3); expansión a los 5 (antes 4); mudanza a la sede con **8** juegos y al edificio propio con **18** (antes 6 y 15). Investigación sigue a los 5. Nada depende solo del dinero. El uso previo sigue abriendo cada cosa (las partidas guardadas no pierden nada).
- **Tamaños cerrados:** `start_project` rechaza un tamaño aún no abierto (`size_locked`); el asistente muestra el siguiente tamaño con sus requisitos en cifras («2/3 juegos publicados», «un mediano con nota 7 (mejor: 6,8)», «equipo de 3 (sois 2)»).
- **Textos naturales:** fuera los mensajes artificiales («Nada se bloquea para siempre: todo se consigue jugando», «se desbloquea…»). Las funcionalidades cerradas dicen «Necesitas 4 juegos publicados (tienes 2)». El rack de servidores deja de ser un «Más adelante» que nunca llegaba: banco de pruebas compacto para la sede (pruebas ×1,2; más débil que el laboratorio y ocupa un tercio).
- **Equilibrio** (con el simulador de carreras): con el ritmo nuevo, las grandes producciones ganaban a la estrategia realista en 7 de 8 carreras; ahora un «fenómeno» debe superar en 0,1 la media reciente del estudio (`big.recordMargin`). Las secuelas quedaban huecas (nunca > +3 %); ahora reutilizan el 25 % del trabajo (antes 10 %). Con la investigación a los 6 juegos, la pausa para investigar se pagaba sola; se queda en 5.
- **Pruebas de otros sistemas:** las que comprueban la mecánica de un mediano o una gran producción usan `grantUnlock` en vez de jugar el hito; `history.test.ts` sube el presupuesto de tamaño por producto de 5120 a 5200 B (la carrera de prueba cambió de camino: 5126 → 5148 B; comprobado clave a clave que no hay un campo nuevo por producto).

### D-149 — Gestión de equipo y recursos humanos (M7)
- **Fecha:** 2026-12-20 · **Estado:** [PROPUESTA] aplicada; pendiente de confirmación del propietario
- **Sueldo con deslizador** (60 %–200 % de lo justo, un cambio por semana). «Lo justo» es su valor de mercado por los términos de su **trato**: la proporción sueldo/valor que aceptó al entrar (la revisión anual lo pone en 1). Así un contratado nuevo no se siente mal pagado solo porque el estudio sea famoso; las partidas antiguas toman su proporción actual (tope 1). El sueldo frente a lo justo **mueve el ánimo poco a poco** (zona neutra ±5 %, tope ±12 en el objetivo); bajar duele al momento, subir alegra un poco.
- **Peticiones:** quien vale claramente más (≥ 8 %) pide una subida (a partir de 60 días, como mucho cada 120); quien lleva 90 días pudiendo ascender pide el ascenso. Aceptar, **negociar** (la mitad; contento si queda ≥ 95 % de lo justo) o rechazar (−10 de ánimo y dos meses dolido). Sin respuesta en 14 días caduca y se sienten ignorados.
- **Primas** de media, una o dos semanas de sueldo, una al mes por persona; repetir en menos de 90 días alegra la mitad.
- **Ascensos:** sénior (un año y nivel 6 en algo; +12 % de sueldo) y líder (sénior con gestión 4; +15 %). +10 de ánimo y seis meses sin pensar en irse; un líder dirige el segundo equipo aunque no llegue a gestión 5 (quita la penalización de equipo sin líder).
- **Marcharse:** quien cobra menos del 85 % de lo justo o tiene el ánimo por debajo de 30 **avisa primero** (nota y aviso en el panel); a partir de dos semanas, cada día de pago puede irse (40 %, determinista). Sin indemnización; −4 de ánimo al resto y −1 de reputación.
- **Reuniones de equipo** (una al mes): comida (35 € por persona, +7 a todos), charlas individuales (gratis, +10 a quien está mal, calma avisos y enfados, cansa un poco), repaso del último juego (tras un juego de los últimos 60 días; experiencia en lo que mejor hace cada uno).
- **Panel de equipo:** huecos (nadie prueba, falta programación o diseño frente al enfoque, segundo equipo sin líder, mesa libre, alguien a disgusto, peticiones), peticiones con sus respuestas, reuniones. Candidatos comparados con el equipo y con la nómina semanal, y qué hueco cubrirían (**función extra**). Despedir explica indemnización, ahorro semanal y efecto en ánimo y reputación. **Ficha:** cuánto ha crecido cada habilidad y su historia propia (últimas 24 entradas).
- **No-dominancia** (simulador, 10 carreras de 3 años): pagar 1,4× lo justo pierde en 7 de 10 (media −1,3 %); pagar 0,75× pierde en 8 de 10 (media −5,4 %) por la rotación. Las estrategias automáticas aceptan las peticiones.
- **Fallo encontrado y corregido:** si quien plantea una decisión se iba del estudio, la decisión no se podía responder y la partida se bloqueaba; ahora responde el fundador.
- **Guardado:** sin cambio de versión; `empirian.hr`, `empirian.log` y `company.meetingDay` opcionales.
- **Pruebas:** `tests/sim/hr.test.ts` (17) y e2e `hr.cjs` (41, portátil y móvil).

### D-150 — Versión 0.42.0 (M8)
- **Fecha:** 2026-12-20 · **Estado:** [PROPUESTA] aplicada; pendiente de confirmación del propietario
- `package.json`, iOS y Android a 0.42.0. Sin publicar ni desplegar; `production-web` intacta.
- ~~`[PREGUNTA]` Investigación «equivocada»~~ → **respondida por el propietario (2026-12-21): «Penalizar herramientas»**; ver D-151.

### D-151 — Herramientas sin uso: licencias para todo el equipo
- **Fecha:** 2026-12-21 · **Estado:** [PROPUESTA] aplicada (el propietario eligió «penalizar herramientas» en D-150; el diseño concreto queda pendiente de confirmar tras jugar)
- **Problema medido:** las herramientas de calidad y optimización ayudaban a cualquier juego (+5 % con herramientas ya en propiedad), y su coste (unos 25 000 € + 16 €/día) era menos del 1 % de lo que gana una carrera. Investigar «lo que no hace falta» salía igual o mejor que lo que sí (6 carreras de 6 años: herramientas necesarias +0,6 %, innecesarias +3,7 %).
- **Descartado:** cobrar por persona a **todas** las herramientas castigaba antes a las necesarias (30 €/persona/día: necesarias −7,8 %, innecesarias −1,5 %).
- **Regla:** una herramienta que **ninguno de los últimos 3 juegos** del estudio aprovecha cuesta además **30 € al día por persona** (`tree.idleGames`, `tree.idleSeat`). Conserva sus efectos. «Aprovechar»: el código de red y la IA, si el juego lleva sus funcionalidades; calidad y optimización, si el juego tiene 2 o más funcionalidades, es grande o es una superproducción; diálogos y narrativa, si es profundo; accesibilidad, si es familiar; producción, si es una superproducción. Las herramientas que solo abren posibilidades (motor propio, sonido, gráficos…) nunca cuentan como sin uso. Sin juegos todavía, no hay coste.
- **Medido (6 carreras de 6 años, 3 grupos de semillas):** necesarias +0,7 % / +6,7 % / +6,9 %; innecesarias −1,5 % / −8,3 % / −5,3 %.
- **Visible:** etiqueta «Sin uso: +X €/día» con su explicación en cada herramienta, resumen en Investigación y nota en la factura semanal.
- Partidas guardadas: sin campos nuevos; el coste se calcula con los juegos que ya existen.

### D-152 — Mesas con objetos encima
- **Fecha:** 2026-12-21 · **Estado:** [PROPUESTA] aplicada; pendiente de confirmación del propietario
- Nueva categoría «Mesas y objetos»: tres mesas con superficie útil (expositor 2×1, consola 3×1, mesa baja 2×2) y ocho objetos que solo se colocan encima (trofeo, lámpara, planta, jarrón, figura, marco, libros, globo terráqueo). La superficie se divide en medias casillas; los objetos no se solapan, no flotan ni se hunden.
- Los objetos van con su mesa al moverla, girarla, aplicar una distribución o mudarse; se pueden mover a otra mesa, guardar o vender por separado. Si la mesa desaparece, sus objetos van al almacén (nunca se pierden).
- Dan un poco de ambiente, con los mismos rendimientos decrecientes que el resto de la decoración.
- Expositor 2×1, consola 3×1 y mesa baja 2×2 (0,3–0,4 de ambiente cada una).
- Partidas guardadas: campo opcional `on` (mesa y posición) en el objeto colocado; esquema 14 (ver D-154).

### D-153 — Mascotas funcionales: Nico, Lucky, Bigotes y Garfield
- **Fecha:** 2026-12-22 · **Estado:** [PROPUESTA] aplicada; pendiente de confirmación del propietario
- **Quiénes** (nombres, razas y caracteres del propietario): Nico, caniche toy caramelo, **activo**; Lucky, yorkshire algo más grande que Nico (cabeza dorada, cuerpo gris, arnés verde), **cariñoso**; Bigotes, gato gris, **arisco**; Garfield, gato naranja y blanco de aspecto original (sin rayas), **bueno**. Nico y Lucky siguen las fotos del propietario.
- **Comportamiento:** la simulación elige qué hace cada una (`planPet`: pasear, explorar, visitar a alguien, jugar, descansar, dormir, estirarse) según su carácter, energía y ánimo; la pantalla la lleva hasta allí y la anima. Solo se paran en suelo libre (nunca sobre muebles ni en las casillas que deben quedar libres delante de mesas, sofás o armarios), siempre llegan a donde van y nunca se quedan atrapadas. No son obstáculo para los Empirians. Bigotes evita a personas y perros y se aparta si se le acercan; no acude cuando se le llama.
- **Interacciones:** acariciar (el primer mimo del día cuenta mucho más), llamar por su nombre (viene corriendo hasta el fundador), ver y seguir con la cámara, llevar a casa, adoptar. Reacciones con los Empirians (se alegran cuando una mascota les visita) y entre mascotas (Nico y Lucky juegan; Garfield se apunta con calma).
- **Menú «Mascotas»** (botón en la barra superior cuando vive alguna, también en el menú principal y en Decoración ▸ Mascotas): una ficha por mascota con raza, carácter, lo que le gusta, ánimo, energía, qué hace ahora, desde cuándo vive aquí y caricias; adopción de las que faltan.
- **Equilibrio:** cada mascota contenta (ánimo ≥ 40) suma 0,6 de ambiente (mismos rendimientos decrecientes que la decoración) y cuesta 2–3 €/día de comida; adoptar, 200–250 €. Sin atención el ánimo baja y dejan de sumar. Nunca penalizan ni aceleran el trabajo directamente. Prueba de no-dominancia: ambiente por moneda (con un mes de comida) peor que la mejor decoración.
- **Guardado:** `Office.pets` (posición, actividad, ánimo, energía, caricias). Una por mascota al cargar, posiciones corregidas si el mueble cambió. Independiente de la «Estatua de Nico».

### D-154 — Versión 0.43.0
- **Fecha:** 2026-12-22 · **Estado:** [PROPUESTA] aplicada; pendiente de confirmación del propietario
- **Importar y exportar entre dispositivos:** el selector de archivo no filtra por tipo en móvil (el `.empires` ya no aparece en gris), la exportación usa la hoja de compartir del sistema en navegadores de móvil, descarga corregida en iOS, importación tolerante a la marca BOM, errores claros, rechazar una importación vuelve a la ventana de partidas, la partida importada se abre en pausa, y alternativa si el almacenamiento está lleno.
- **«Estatua de Nico»:** decoración voxel de Nico sentado en su pedestal, con el aspecto de la foto del propietario (caniche toy caramelo, todo rizos, orejas grandes, sin moño).
- Mesas con objetos (D-152) y mascotas (D-153).
- **Esquema de guardado 14** (migración sin cambios de datos): los campos nuevos son opcionales, pero una versión anterior rechaza limpiamente una partida que los tenga, en vez de perderlos.
- `package.json`, iOS y Android a 0.43.0. **Sin publicar ni desplegar; `production-web` intacta.**

### D-155 — Cuidado de mascotas: juguetes, camas, cuencos, premios, favoritos y caracteres
- **Fecha:** 2026-12-22 · **Estado:** [PROPUESTA] aplicada; pendiente de confirmación del propietario
- **Objetos para mascotas** (categoría «Mascotas» de Decoración, capa nueva `pet`: una casilla, se pisan, no cortan ningún camino): pelota (perros, 15 €), cuerda de juego (perros; dos tiran a la vez, 20 €), ratón de juguete (gatos, 15 €), ovillo (todos, 15 €), cama pequeña (perro pequeño, 70 €), cama grande (perros pequeños y medianos, 110 €), cama de gato (90 €), cuenco de comida (25 €) y de agua (20 €). Nunca sobre muebles, sobre casillas que deben quedar libres ni sobre otro objeto de mascota; siempre con una casilla libre al lado para llegar (ninguno queda encajonado por los demás). Tras una distribución, una mudanza o al cargar, el que ya no cabe pasa a la casilla libre más cercana o al almacén, nunca se pierde. Las camas suman un poco de ambiente.
- **Uso por iniciativa propia:** la planificación (`planPet`) elige juguete, cuenco o cama según el carácter, la hora (comida a mediodía, siesta de los gatos por la tarde), la energía, el ánimo, la rutina (qué suele hacer después de cada cosa) y la costumbre (lo que más usa). Las camas son por tamaño (Lucky no cabe en la pequeña), los juguetes por especie; nunca dos en la misma cama ni en el mismo juguete, salvo dos perros con la cuerda. Animaciones nuevas: jugar (saltos y zarpazos, el juguete bota, se mueve o rueda), tirar de la cuerda, comer, pedir, tumbarse sobre el cojín de la cama.
- **Premio** (2 €; uno por semana de juego a lo sumo): pide (los perros se sientan sobre las patas traseras), se lo come y se alegra; Bigotes, sin aspavientos. **Jugar** (gratis; necesita un juguete que le valga): va a su juguete favorito. No son obligación: nada malo pasa sin ellos.
- **Ánimo:** tiende cada día a un nivel cómodo, algo por debajo de «feliz» sin nada (30–36) y por encima con sus cosas y compañía (hasta 60). Las caricias y los premios lo suben un rato. Sustituye la bajada diaria hasta cero de D-153: con días de 3 s reales, aquello exigía atención constante. Prueba de no-dominancia: premios ilimitados no superan lo que dan cuatro mascotas felices (que también se consigue gratis) ni aceleran el trabajo.
- **Persona favorita:** el cariño crece poco a poco (semanas de juego) cuando la mascota pasa tiempo cerca del puesto de alguien; se desvanece despacio con la distancia y desaparece si esa persona se va. Favorita desde 25, «la persona favorita» desde 60. Nunca se asigna ni sale al azar. La mascota la visita más, descansa y duerme cerca de ella. Lucky gana cariño más deprisa; Bigotes, más de dos veces más despacio, y solo deja acercarse a quien le ha ganado la confianza (50); sigue sin acudir cuando se le llama.
- **Caracteres:** Nico curioso, juguetón y cariñoso; Lucky muy cariñoso, activo y cerca de la gente; Bigotes independiente, arisco y observador (vigila desde lejos, junto a las paredes); Garfield tranquilo, bueno y algo perezoso (come y se echa la siesta). Rutinas encadenadas y penalización por repetir, sin movimientos sin sentido; ninguna actividad pasa del 45 %.
- **Ficha del menú «Mascotas»:** qué hace ahora, vínculo (o «aún no tiene favorito»), juguete y cama favoritos (desde 3 usos; si no, lo que le gusta), botones Acariciar, Llamar, Premio, Jugar, Ver, Seguir, Llevar a casa. Sin pantallas nuevas.
- **Equilibrio:** comida 2–3 €/día por mascota; las cuatro con todas sus cosas cuestan menos de 10 €/día y menos de 1500 € en total. Nunca dan dinero ni velocidad de trabajo; su valor es el ambiente, la animación y la interacción.
- **Guardado:** `Pet.bonds`, `uses`, `treats`, `lastTreatDay`, `playAt`, todos opcionales y saneados al cargar (valores rotos se descartan, el cariño se limita a 100).

### D-156 — Versión 0.44.0
- **Fecha:** 2026-12-22 · **Estado:** [PROPUESTA] aplicada; pendiente de confirmación del propietario
- Cuidado de mascotas (D-155). **Esquema de guardado 15** (migración 14→15 sin cambios de datos; los campos nuevos son opcionales). Una partida 0.43 se abre tal cual.
- `package.json`, iOS (4400) y Android (versionCode 4400) a 0.44.0.
- Publicación en la web autorizada expresamente por el propietario para esta versión (copia de seguridad, fusión normal en `production-web`, sin forzar; ver `WEB_RELEASES.md`).

### D-157 — Detector de decisiones huecas o dominantes (A5 + E4)
- **Fecha:** 2026-12-22 · **Estado:** [PROPUESTA] aplicada; pendiente de confirmación del propietario
- Herramienta `tools/sim-runner/decisionAudit.ts` + informe `decisions.report.ts` (`EMPIRES_REPORT=1 npx vitest run tools/sim-runner/decisions.report.ts --silent=false`; variables `EMPIRES_AUDIT_SEEDS`, `EMPIRES_AUDIT_SCENARIOS`, `EMPIRES_AUDIT_KINDS`). Juega 11 situaciones (solo pequeño con prisas, solo, crunch, mediano, equipo de 4, grande, prototipo, dirección profunda y experimental, veterano, superproducción) con varias semillas; en cada decisión que aparece, repite la partida con cada opción **en las mismas semillas** y mide 13 resultados: beneficio, nota, nota del juego siguiente, bugs, energía y ánimo al publicar, reputación, días, deuda técnica, ideas guardadas, comunidad, habilidad media y armonía. Además, el sello indie a dos años (sin sello, apostar a ciegas, apostar leyendo el pitch).
- **Veredictos:** hueca (todas las opciones iguales dentro de la tolerancia de cada medida), dominante (igual o mejor en todo, claramente mejor en algo y mejor en ≥ 70 % de las semillas), duplicada, compensación (bien), insuficiente (menos de 3 semillas: sin veredicto, para no dar falsos positivos), no alcanzada. Resumen por tipo: una opción dominante solo en algunas situaciones es «contextual» (aceptable: elegir bien según el momento es el juego).
- **No cambia el equilibrio por sí mismo:** solo mide. Las pruebas `tests/sim/decisionAudit.test.ts` comprueban el clasificador (incluido que una compensación o una media con suerte no se marquen) y las correcciones.
- Informe completo de 0.45.0: `docs/balance/decisions-0.45.txt`.

### D-158 — Correcciones de decisiones (A5)
- **Fecha:** 2026-12-22 · **Estado:** [PROPUESTA] aplicada; pendiente de confirmación del propietario
- **Gran idea: «Guardarla para el próximo juego»** (antes «posponer», igual a «mantener» con equipo): ahora se guarda de verdad como idea para el próximo juego (`savedIdeas`), cuesta dos días de notas y sube un poco el ánimo. «Mantener el plan» no cambia (es la respuesta de referencia de los simuladores).
- **Deuda técnica: refactorizar** era siempre lo mejor (casi gratis: el equipo lo absorbía). Ahora la refactorización completa para al equipo de verdad: cuesta 5 puntos por punto de deuda y **la fecha se retrasa esos días** (se avisa en la opción). El parche rápido queda como estaba.
- **Feria: mesa pequeña** no hacía nada medible frente a no ir. Ahora conoces a jugadores cara a cara: +30 miembros de comunidad y +3 de ánimo de la comunidad (cantidad fija, sin bola de nieve).
- **Prueba de visión: mantener la visión** ganaba siempre (sus bugs desaparecían con margen). Ahora el juego llega a menos gente (alcance × 0,9): mejores críticas, menos jugadores.
- **Revisadas y aceptadas como contextuales:** plan de pulido (probar domina con un juego pequeño con prisas), bug crítico (parchear ya domina sin otro proyecto en marcha), idea inesperada, reseña influyente (la entrevista domina en 2 de 11 situaciones), formación (libros ≈ no ahora solo en la superproducción).
- **Sin alcanzar en las situaciones auditadas** (no se puede decir que sean huecas ni que no lo sean): `feature_trouble`, `prototype_result`, `streamer_preview`, `contract_change` (los encargos son otra actividad), `team_debate`, `office_or_project`, `old_game_revival`, `expo`. Las antiguas sospechas sobre el retraso (`running_late`), el sello indie y las superproducciones venían de simulaciones de un año donde no aparecían: en el detector son compensaciones.

### D-159 — Guardados compactos y avisos de almacenamiento (E3)
- **Fecha:** 2026-12-22 · **Estado:** [PROPUESTA] aplicada; pendiente de confirmación del propietario
- Las ranuras rápidas de `localStorage` (actual, dos copias, manuales) se guardan **compactas** con un códec LZW propio, síncrono y sin dependencias (`src/platform/saveCodec.ts`, marca `EMPZ1:`); una partida larga ocupa en torno a una sexta parte. **`CompressionStream` descartado** para estas ranuras: es asíncrono (la escritura verificada —escribir, releer y comparar antes de sustituir nada— es síncrona) y solo existe desde Safari 16.4.
- **La copia duradera (IndexedDB / archivo de la app) y los archivos exportados siguen en JSON plano**: cualquier versión anterior puede leerlos, y es la red de seguridad si algo fallara en el formato compacto.
- **Compatibilidad:** se leen ranuras compactas y planas. Al abrir una partida de 0.44, cinco segundos después sus ranuras planas se reescriben compactas **una a una, verificadas** (si la copia compacta no se relee idéntica, la ranura se queda como estaba). Las ranuras en cuarentena no se tocan. El esquema de guardado no cambia (15): es solo el almacenamiento, no el contenido.
- **Sin espacio:** si la partida no cabe, se sacrifica solo la copia más antigua (`auto.bak2`) y se reintenta; si aun así falla, se restaura. Nunca se pierde la partida actual.
- **Sin fallos silenciosos:** si las ranuras rápidas fallan, la partida sigue en la copia duradera y el jugador recibe un aviso (siempre si ha guardado a mano), con un aviso permanente en el menú y qué hacer (exportar). El menú dice cuánto ocupa la partida, si es compacta y el estado de la copia duradera; también aviso si el espacio del sitio pasa del 85 %.
- **Reversibilidad:** volver atrás a 0.44 no pierde la partida: la copia duradera (JSON) gana al arrancar cuando las ranuras rápidas no se entienden. El códec es una función pura con pruebas de ida y vuelta.

### D-160 — Registro local de errores e informe para soporte (E6)
- **Fecha:** 2026-12-22 · **Estado:** [PROPUESTA] aplicada; pendiente de confirmación del propietario
- Últimos 30 errores (excepciones, promesas rechazadas y fallos de guardado) en `localStorage` (`empires.errors`, aparte de las partidas). Repetidos = una entrada con contador; mensajes y pilas recortados; las direcciones de la página se quitan. Sin nombres de estudio, fundador ni juegos.
- **Nada se envía.** Menú → Acerca de → «Informe para soporte»: versión, dispositivo, almacenamiento y errores, para copiar o exportar a mano; botón para borrarlos.

### D-161 — Vocabulario único de notas (D9)
- **Fecha:** 2026-12-22 · **Estado:** [PROPUESTA] aplicada; pendiente de confirmación del propietario
- Una sola escala de palabras por tramo de nota en la interfaz (`src/sim/systems/scoreBand.ts`): < 3,5 Malo · < 5 Flojo · < 6,5 Correcto · < 8 Muy bueno · ≥ 8 Excelente, con frases de veredicto `score.verdict.1–5`. Resultados, fichas y colección usan la misma palabra para la misma nota.
- Las críticas de la prensa conservan su propia voz (sus umbrales están probados en `reviews.test.ts`): son personajes opinando, no la etiqueta del juego.

### D-162 — Interfaz 0.45: HUD compacto, iconos con nombre, bandeja de avisos y panel del proyecto (A8/D1, D2, D3, D4)
- **Fecha:** 2026-12-22 · **Estado:** [PROPUESTA] aplicada; pendiente de confirmación del propietario
- **HUD ≤ 400 px:** el día entra en la pastilla del dinero; el objetivo es una estrella y el número de objetivos pendientes (el texto completo queda para lectores de pantalla y al tocarlo); los cinco botones de velocidad se convierten en pausa/continuar + un menú de velocidad (1x–8x). La columna izquierda se coloca bajo la derecha según su altura real (no un valor fijo) y, en pantallas anchas, nunca pasa por debajo de ella: el texto del objetivo se acorta.
- **Iconos (D2):** cada botón de icono muestra su nombre debajo durante las **3 primeras sesiones** en que aparece (`empires.iconSeen`), al pasar el ratón y con una **pulsación larga** (450 ms, sin abrirlo) en táctil. Investigación usa un **matraz**; las ideas siguen con la bombilla.
- **Bandeja de avisos (D4):** campana en el HUD y botón en el Diario. Últimos **30** avisos (solo en memoria de la sesión, sin tocar el guardado); el mismo aviso repetido es una entrada con contador; tres niveles (importante «!», informativo «i», secundario «·», símbolo + color); tocar uno abre lo que trata (proyecto, equipo, finanzas, mascotas, investigación…). Un corazón no lleva a ningún sitio por defecto (se usa para muchas cosas).
- **Panel del proyecto (D3):** arriba fecha, calidad y bugs con estado en símbolo y palabra (✓ bien / ! atención / ✕ problema) y una frase de quien lleva el juego (el problema más urgente primero); interés en palabras con flecha de tendencia (desde la última vez que se miró); «Más datos» plegable (abierto en pantallas ≥ 900 px) con todo lo de antes. «Publicar ya (incompleto)» pasa a botón secundario y su confirmación enumera las consecuencias (contenido, bugs, crítica, promesa anunciada).
- Lógica pura y probada: `src/ui/notifications.ts`, `iconHints.ts`, `projectSummary.ts`, `a11y.ts` (`tests/render/uiLogic045.test.ts`); e2e `tools/e2e/ui045.cjs` (6 tamaños × 3 escalas de texto, con y sin etiquetas).
- **Revisión propuesta (2026-12-24, D-169–D-171):** la campana y los nombres temporales de iconos salen de la barra; «Más datos» queda cerrado también en ≥ 900 px; los avisos flotantes pasan a uno cada vez.

### D-163 — Accesibilidad básica (D8)
- **Fecha:** 2026-12-22 · **Estado:** [PROPUESTA] aplicada; pendiente de confirmación del propietario
- Menú → Ajustes: **tamaño de texto** en tres niveles (100 %, 115 %, 130 %; todas las fuentes escalan con `--ts`) y **movimiento reducido** (Automático = sigue `prefers-reduced-motion` del sistema, o Reducido). Con movimiento reducido no hay animaciones CSS, balanceo de cámara ni recuento animado de resultados. Preferencia del dispositivo (`empires.a11y`), no de la partida.
- Estados que no dependen solo del color: ✓/!/✕ en chips buenos/regulares/malos, «+»/«−» en las causas, ✓ en requisitos cumplidos, símbolos en los niveles de aviso y en los indicadores del proyecto.
- Con texto al 130 % las ventanas se desplazan en vez de cortarse y el HUD reparte sus filas (comprobado por `ui045.cjs`).

### D-164 — Refactorización progresiva y selector de navegador para e2e (E2, E5)
- **Fecha:** 2026-12-22 · **Estado:** [PROPUESTA] aplicada; pendiente de confirmación del propietario
- **E2, extracciones pequeñas sin cambio de comportamiento:** `EmpirianActor` → `src/render/empirianActor.ts` (reexportado desde `officeScene.ts`); menú de mascotas → `src/ui/panels/petsPanel.ts` con una interfaz mínima `PanelHost` (`src/ui/panels/host.ts`) que es lo único que un panel puede usar de la interfaz. Siguientes candidatos, en este orden: finanzas, equipo, proyecto (en `gameUI.ts`); mascotas y juguetes, cámara y burbujas (en `officeScene.ts`).
- **E5:** `tools/e2e/lib/browser.cjs` elige el motor con `EMPIRES_BROWSER=chromium|webkit|firefox` (por defecto Chromium, idéntico a antes); los 79 guiones lo usan. Si el navegador no está instalado, el guion sale con código 3 y «SKIP» (no instala nada). `tools/e2e/matrix.sh` pasa el subconjunto multiplataforma por cada motor. **WebKit y Firefox no están instalados en este entorno**: instalarlos (`npx playwright install webkit firefox`) requiere autorización del propietario. Un resultado en Chromium no garantiza Safari.

### D-165 — Versión 0.45.0
- **Fecha:** 2026-12-22 · **Estado:** [PROPUESTA] aplicada; pendiente de confirmación del propietario
- «Base sólida» (D-157 a D-164). **Esquema de guardado 15, sin migración nueva**: cambia la envoltura de las ranuras rápidas (compactas), no los datos. Una partida 0.44 se abre tal cual y sus ranuras se compactan solas, verificadas. Volver a 0.44 conserva la partida por la copia duradera (comprobado con `downgrade-web.cjs`); límite conocido: las **ranuras manuales** ya compactadas aparecen como dañadas en 0.44 (no se borran y 0.45 las vuelve a leer).
- `package.json`, iOS (4500) y Android (versionCode calculado, 4500) a 0.45.0. **No publicada**: la publicación necesita autorización expresa del propietario.

### D-166 — Identificador de las apps: `top.empires` (A1, responde Q-013)
- **Fecha:** 2026-12-22 · **Estado:** [CONFIRMADO] por el propietario («empires.top»)
- El identificador es el dominio de la web al revés: **`top.empires`**, sin sufijo inventado (dos segmentos son válidos en Android y en iOS). Sustituye a `top.expires.empires` (D-026), que venía del primer dominio (expires.top) y **nunca se publicó** en ninguna tienda.
- Cambiado en `capacitor.config.ts`, `android/app/build.gradle` (`namespace`, `applicationId`), `strings.xml` (`package_name`, `custom_url_scheme`), `MainActivity.java` (paquete y carpeta `java/top/empires/`) y Xcode (`PRODUCT_BUNDLE_IDENTIFIER`, Debug y Release).
- **Comprobado:** `npx cap sync android` y `./gradlew assembleDebug`: el APK declara `package: name='top.empires' versionCode='4500' versionName='0.45.0'`. iOS no se ha compilado (necesita un Mac con Xcode).
- **Consecuencias:** una instalación de prueba anterior en un móvil (con `top.expires.empires`) queda como otra app: sus partidas no pasan solas (exportarlas allí e importarlas en la nueva). La web no cambia (las partidas web dependen del dominio). **A partir de la primera subida a una tienda, este identificador ya no se puede cambiar.**
- Registrar `top.empires` en Google Play Console y en Apple Developer (App ID) cuando se publique.

### Q-013 — Identificador de las apps (A1) — **Respondida** (D-166)
- Hoy: `top.expires.empires` en `capacitor.config.ts`, `android/app/build.gradle` (`namespace`, `applicationId`, carpeta `java/top/expires/empires/`) y Xcode (`PRODUCT_BUNDLE_IDENTIFIER`, Debug y Release).
- **Origen:** el dominio que se dio primero (expires.top, Q-005). El propietario corrigió después que la web es **empires.top**; el identificador no se cambió a propósito (D-026: decide el propietario antes de la primera subida a una tienda).
- **¿Es seguro cambiarlo ahora?** Técnicamente sí: la app **no se ha subido nunca** a Google Play ni a App Store, y la web (empires.top) guarda las partidas por dominio, no por identificador. Riesgos: (1) una instalación de prueba existente en un móvil se convertiría en otra app y no vería sus partidas (habría que exportarlas antes e importarlas); (2) una vez publicada, ya no se podrá cambiar.
- **No se ha cambiado** porque elegir el nombre definitivo es irreversible tras publicar y no hay un valor justificado sin la decisión del propietario. Lo coherente con el dominio sería `top.empires.<algo>` (p. ej. `top.empires.game` o `top.empires.app`). Plan preparado: cambiar los cuatro sitios + mover `MainActivity.java` a la carpeta nueva, compilar Android y documentar en `ANDROID_RELEASE.md` / `IOS_RELEASE.md`.

### D-167 — Mascotas: «Llamar» sigue al fundador y los toques ignoran lo oculto
- **Fecha:** 2026-12-23 · **Estado:** [PROPUESTA] aplicada (corrección de errores heredados de 0.43–0.44)
- **Causas de los fallos intermitentes de `tools/e2e/pets.cjs`** (reproducidos con una versión instrumentada; ambos ocurren igual en el 0.44.0 publicado):
  - **Toque sobre Nico:** three.js lanza el rayo también contra mallas ocultas, y `pick()` da prioridad a los Empirians. La prueba oculta a las personas, pero el fundador invisible delante de Nico se llevaba el toque y se abría su ficha. En el juego afecta a lo oculto: el modo de edición del fundador y las piezas que se están moviendo. Ahora `pick()` y el doble clic ignoran lo que no se ve.
  - **«Llamar»:** Nico corría a la casilla donde estaba el fundador al llamarlo. Si el fundador seguía andando, Nico llegaba a un sitio vacío. Ahora, durante 10 s de mundo, va adonde está el fundador en cada momento (lo comprueba cada 0,4 s). Bigotes sigue sin hacer caso, como antes.
  - Además, la comprobación de «Llamar» comparaba con la posición **final** del fundador. Ahora compara, cuando Nico ya ha llegado, con la que tenía el fundador en ese momento. No se ha añadido ninguna espera ni se ha ampliado la tolerancia (0,6 casillas).
- **Pruebas nuevas deterministas:** «el fundador se aleja tras llamar» y «un Empirian oculto sobre Nico». Fallan en 0.44.0 (3 de 4 y 1 de 1 pasadas) y pasan en 0.45.0.

### D-168 — `tech_shortcut`: por qué apenas cambia el resultado (análisis; equilibrio sin cambios)
- **Fecha:** 2026-12-23 · **Estado:** [PROPUESTA] análisis; el equilibrio **no** se ha cambiado (ver Q-014)
- **Pruebas:** `docs/balance/tech-shortcut-0.45.txt` (sonda `tools/sim-runner/techShortcut.report.ts`, 32 semillas, 18 casos) y el detector con 16 semillas.
- **El efecto está bien implementado:**
  - el atajo acorta la producción unos 4 días (−9 %) y suma 12 de deuda;
  - la base sólida la alarga unos 2 días y deja el siguiente juego con un 10 % menos de trabajo (220 → 198 puntos, 1,2 días menos de producción).
- **Por qué no se ve en `direction-deep` (y en los demás escenarios con equipo):**
  1. **El plazo no obliga.** La producción termina hacia el día 40 de 105 (60–140 días de margen), y el detector publica siempre en la fecha. Los días ganados o perdidos se convierten en pulido, y los bugs ya llegan a 0 con cualquier opción. Con un plazo que aprieta (40–45 días), el atajo gana entre +0,5 y +1,0 de nota y deja muchos menos bugs, a cambio de deuda. Si el estudio publica en cuanto está listo, el atajo ahorra unos 4 días y la base sólida cuesta 2 a cambio del juego siguiente: un intercambio real.
  2. **La revisión de deuda borra la mayor parte del coste del atajo.** Los +12 de deuda superan el umbral de 20 y la revisión aparece en el 100 % de las partidas. La respuesta neutral (parchear) cuesta tiempo, que aquí sobra. Al final solo quedan +2,5 de deuda y +1 en el juego siguiente.
  3. **El recorte de deuda de «Base sólida» llega cuando casi no hay deuda.** La decisión sale al 20–50 % de la producción, con 1,1 puntos de deuda de media, y `max(0, deuda − 8)` solo puede quitar eso. Al final queda 0,3 por debajo de «Hacerlo bien». **Esta parte de la opción está prácticamente vacía.**
- **Detector:** nuevo escenario `team-ready` (equipo de 3, juego mediano con dirección profunda, publicado una semana después de entrar en pulido), para que el tiempo cuente. Con él `tech_shortcut` sale **intercambio** y sin opciones casi iguales: es el único escenario del detector donde el tiempo ganado o perdido llega a medirse.
- **Probado y descartado sin tu aprobación:** que el código sobre una base sólida acumule menos deuda (−30 % y −15 %). Sí cumple la promesa (deuda final 17 → 12; el juego siguiente hereda 4,9 en vez de 6,8). Pero cuando sobra tiempo, «Base sólida» pasa a **dominar** a «Hacerlo bien» en 3 de 6 escenarios (`team-large`, `direction-deep` y `direction-experimental`, con ambos valores), porque su único coste es tiempo. Se ha revertido.

### D-169 — Barra de juego en una fila con cuatro destinos (UX, cambia parte de D-136 y D-162)
- **Fecha:** 2026-12-24 · **Estado:** [PROPUESTA] aplicada; pendiente de confirmación del propietario
- **Siempre a la vista:** dinero y día en una pastilla (abre Finanzas), pausa + menú de velocidad (1x–8x; teclas Espacio y 1–4 igual), y abajo el proyecto o la acción principal (nuevo proyecto, encargos, Publicar).
- **Ordenador y tableta (≥ 700 px de ancho y > 520 px de alto):** cuatro destinos con icono y nombre completo: **Estudio** (Equipo, Tecnología, Finanzas, Mascotas), **Juegos** (Catálogo, Diario, Competencia, Historia; aparece con el primer juego publicado), **Decorar** y **Menú**.
- **Móvil:** un solo botón **Menú** que abre un lanzador con baldosas grandes (los mismos destinos, Decorar, Avisos, Partida), el objetivo y la propuesta de mudanza.
- Fuera de la barra: el objetivo (lanzador, cabecera de Estudio y un aviso cuando cambia), la campana (Avisos en Estudio y en el lanzador), la propuesta de mudanza (aviso + cabecera de Estudio + lanzador + Decorar › Mudanza) y los nombres temporales de iconos de D-162 (los destinos ya llevan nombre siempre).
- Un único globo: un punto en Estudio (ordenador) o en Menú (móvil) cuando hay un aviso importante sin leer o candidatos esperando con mesa libre. El botón de encargos muestra su número como texto «(n)», no como insignia roja.
- En ordenador, Estudio, Juegos, el proyecto, los avisos y las fichas se abren como panel lateral a la derecha y dejan la oficina a la vista.
- **Excepción medida:** en ordenador, cuando el 2.º equipo tiene su propio botón (libre: «Lo hace el segundo equipo»; ocupado: lo que hace) hay 9 controles (8 + ese botón). En móvil se mantienen 6 contándolo.
- Pasar de una ventana que pausa (Equipo) a una que no (Mascotas, la ficha) reanuda el tiempo solo si fue esa ventana la que lo paró; quien había pausado antes sigue en pausa.

### D-170 — Un solo aviso flotante a la vez (UX, amplía D-162)
- **Fecha:** 2026-12-24 · **Estado:** [PROPUESTA] aplicada; pendiente de confirmación del propietario
- Cola única (`ToastQueue`, probada en `tests/render/toastQueue.test.ts`): se ve un aviso; los siguientes esperan (máximo 3); los secundarios van solo a la bandeja; uno importante se adelanta; el mismo texto se funde. Los desbloqueos y los objetivos usan la misma cola.
- Las voces del equipo (lo aprendido, comentarios tras una mudanza), los temas nuevos y «objetos guardados» al vender una mesa son avisos de nivel *info* (flotan); en una ráfaga con tres esperando van a la bandeja.
- La bandeja muestra los 6 últimos; el resto en «Avisos anteriores».

### D-171 — «Más detalles» cerrados por defecto, también en ordenador (UX, cambia parte de D-162)
- **Fecha:** 2026-12-24 · **Estado:** [PROPUESTA] aplicada; pendiente de confirmación del propietario
- Cada ventana responde primero a «¿cómo voy?» y «¿qué puedo hacer?», con una acción principal. Lo demás va en apartados plegables cuyo título dice qué hay dentro. Cerrados por defecto en todos los tamaños (D-162 abría «Más datos» en ≥ 900 px).
- Si el jugador abre uno, se recuerda **en este navegador** (`localStorage` `empires.ui.more`, preferencia de interfaz; no toca la partida ni el guardado).

### D-172 — Panel del proyecto: solo el ritmo a la vista (UX)
- **Fecha:** 2026-12-24 · **Estado:** [PROPUESTA] aplicada; pendiente de confirmación del propietario
- A la vista: los tres indicadores, la frase de quien lo dirige y el ritmo de trabajo. En «Más opciones»: pruebas, fecha, presupuesto, anunciar, publicar ya y los datos.
- Acción principal fija: «Seguir trabajando» o, con el juego listo, «Publicar» (con «Seguir puliendo»). Ya no hay botones fijos que tapen la fecha.

### D-173 — Ventanas con resumen primero (UX)
- **Fecha:** 2026-12-24 · **Estado:** [PROPUESTA] aplicada; pendiente de confirmación del propietario
- **Equipo:** caras, huecos y peticiones; dos candidatos con su botón Contratar (comparación y resto de candidatos plegados); reuniones, reparto de tareas y dos equipos en «Más».
- **Finanzas:** caja, autonomía, próximo pago y beneficio del año; pagos de la semana, banco (a la vista en números rojos), cuentas por año y sello indie plegados.
- **Tecnología** (antes «Investigación y tecnología propia»): lo que se investiga, licencias sin uso y las 4 herramientas más baratas que se pueden investigar, una línea cada una; el árbol completo plegado.
- **Diario:** 4 noticias (la primera completa); anteriores e industria plegadas. **Mascotas:** ánimo, energía y 4 acciones; el resto plegado. **Ficha del Empirian:** tarea, habilidades, ordenador y lo que pide respuesta; sueldo, historia, juegos y relaciones plegados.
- **Resultados de un juego:** veredicto, nota, reseñas, ventas y las 3 razones principales; todas las razones con sus causas y la vida del juego en «Más». En móvil horizontal, el veredicto y el porqué a la izquierda y las reseñas a la derecha.
- **Objetivo medido:** todas las ventanas principales caben en ≤ 1,5 pantallas en móvil vertical **y horizontal** con los apartados cerrados (`tools/e2e/uxgoals.cjs`).
- Ninguna función se elimina; el mapa completo está en `docs/UX_SIMPLIFICACION.md` §4.

### D-174 — Menú de partida sin datos técnicos a la vista (UX, cambia parte de D-131)
- **Fecha:** 2026-12-24 · **Estado:** [PROPUESTA] aplicada; pendiente de confirmación del propietario
- Guardar, Ranuras y Menú principal a la vista; exportar, importar y el espacio ocupado (KB, copia duradera) en «Archivos». El aviso de poco espacio sigue a la vista si lo hay.
- «Nueva partida» pequeña y discreta al final (sigue pidiendo confirmación). La versión sigue siempre visible (D-131).

### D-175 — El segundo equipo, una línea dentro de la pastilla del proyecto (UX, cambia parte de D-089/D-090) [PROPUESTA]
Con un juego principal en marcha, lo que hace el segundo equipo (su juego, su encargo o «libre») ya no
es un botón aparte abajo: es una línea dentro de la pastilla del proyecto. Al abrir el proyecto, arriba
hay un selector entre los dos juegos, o un botón a lo que hace el 2.º equipo, o «darle un juego». El
botón de publicar el juego del 2.º equipo sigue a un toque cuando está listo. Motivo: el ordenador
quedaba con 9 controles (objetivo ≤ 8). Coste: abrir el juego del 2.º equipo pasa de 1 a 2 toques.

### D-176 — Contratar desde el lanzador del móvil (UX) [PROPUESTA]
Si hay candidatos y un puesto libre, el lanzador (☰) muestra el primer candidato con su botón
«Contratar»: contratar en 2 toques en móvil (antes de la simplificación, 2; después, 3). El resto de
candidatos y la comparación con el equipo siguen en Estudio › Equipo.

### D-177 — Los pasos del tutorial de «mirar alrededor» no bloquean la guía (pulido) [PROPUESTA]
«Toca a Alex» y «Acelera el tiempo» se dan por hechos 5 días después de empezar el primer juego, y
«Historia» y «Contratar» se completan al hacerlo (dos lanzamientos o la primera contratación). Antes, si
el jugador no tocaba al personaje, la guía se quedaba en el primer paso para siempre (PL-01 en
`docs/PULIDO.md`).

### D-178 — Los avisos de progreso de un juego se sustituyen (pulido, amplía D-170) [PROPUESTA]
Los hitos de progreso de un mismo juego (25 %, 50 %, 75 % y «pulido») comparten tema: uno nuevo sustituye al
que esperaba en la cola o al que se está mostrando. Así no llega «Mitad del camino» cuando ya está terminado.

### D-179 — «Comprar un escritorio» abre la estantería de escritorios (pulido) [PROPUESTA]

### D-180 — Los créditos recuerdan a quien se fue (pulido, amplía D-108) [PROPUESTA]
Si alguien dimite o es despedido, los créditos de sus juegos siguen mostrando su nombre (sale del recuerdo
de su despedida), en lugar de «—».

### D-181 — El aviso de agotamiento nombra a la persona y el remedio (pulido) [PROPUESTA]
«A Alex no le quedan fuerzas: más bugs y menos avance. Con un ritmo tranquilo las recupera». Tocarlo abre
el proyecto, donde se cambia el ritmo.

### D-182 — El catálogo pliega los juegos antiguos (pulido, amplía bloque 17) [PROPUESTA]
Sin búsqueda ni filtro, «Tus juegos» muestra los 6 más recientes; el resto queda en «Ver los otros N juegos».
Con 49 juegos se pasa de 28 pantallas a 3,6.

### D-183 — Árbol tecnológico ampliado: cuatro ramas nuevas y nivel 3 (hardware) [PROPUESTA]
Ramas Hardware, Plataforma, Periféricos y Empresa (24 tecnologías, árbol completo en `docs/HARDWARE.md` §11),
y un nivel 3 (arquitectura a medida, campus). Cada tecnología desbloquea algo concreto (un componente, una
opción del diseñador o una posibilidad), no un «+x %». Para que el dinero no baste: requisitos previos,
oficina mínima (HQ para el nivel 2, campus para el 3), **8 juegos propios** para ver las ramas (o tener ya
una tecnología de ellas) y el tiempo del equipo.

### D-184 — Etapas del estudio calculadas a partir de hechos [PROPUESTA]
Pequeño estudio → estudio en crecimiento → compañía tecnológica → imperio tecnológico (`docs/HARDWARE.md` §2).
Se anuncian una vez (noticia, recuerdo, confeti en la oficina). Una partida antigua recibe su etapa en
silencio, sin avalancha de noticias (probado con partidas reales de 0.44 y 0.45).

### D-185 — Generaciones tecnológicas del mercado (G1–G6) [PROPUESTA]
Empiezan en los años 1, 5, 11, 17, 23 y 29, alineadas con Kubo y las eras. Lo antiguo rinde un 15 % menos por
generación de retraso y se abarata con los años. El mundo avanza aunque el jugador no haga nada.

### D-186 — Diseñador de consolas, desarrollo y lanzamiento [PROPUESTA]
Cuatro pasos con ficha en vivo (identidad, arquitectura, formato y mando, precio y lanzamiento), desarrollo de
1,5–3 años pagado cada semana (el equipo sigue con sus juegos), juegos de lanzamiento, cancelación sin
reembolso, lanzamiento con lote inicial y campaña. La primera consola es un acontecimiento: pantalla de
celebración, confeti, noticia de portada, pieza del museo y el prototipo en el laboratorio de hardware (mueble
nuevo, requiere investigar consolas). **La consola conserva la generación de su diseño** aunque salga en la
siguiente (D-191).

### D-187 — Mercado de consolas por públicos (reparto logit con «no comprar») [PROPUESTA]
Cinco públicos que cambian con las eras; atractivo por potencia relativa, precio, catálogo, marca, encaje,
fiabilidad, marketing, novedad y **antigüedad** (D-191). El parque instalado es el público de los juegos de esa
plataforma. Sin consolas nuevas, Kubo, Pip y Nimbo conservan exactamente su público de antes (probado).

### D-188 — Compañías con hardware que no esperan al jugador [PROPUESTA]
Hanami, Pocketeer y Cumulo siguen su línea y, desde el año 17, diseñan consolas propias; PixelForge y Nimbus
pueden entrar en el hardware (años 9–13). Tras un fracaso se vuelven prudentes; un segundo fracaso o la caja
en negativo los saca del negocio. Bajan precio cada dos años sin vender por debajo del coste. Todo es
determinista (`hashUnit`) y visible en Juegos › Industria antes de que el estudio pueda fabricar.

### D-189 — Motores: básico, licenciado (Vértice), propio con versiones y licencias [PROPUESTA]
Básico gratis (calidad 0,55); Vértice al día (0,82), algo más rápido, con un pago por juego (2,5 / 12 / 45 mil);
propio: su calidad depende de la investigación gráfica (0,6 sin ella, hasta 1,45), envejece un 15 % por generación
de retraso y se pone al día con una nueva versión (investigación). Licenciarlo exige que supere a Vértice: con
un árbol gráfico, tres rivales lo licencian (medido, D-191).

### D-190 — Ecosistema: regalías, exclusivas, copias y fondo para desarrolladores [PROPUESTA]
Los juegos propios no pagan regalía en la consola propia (solo el coste de cada copia según el formato); los
de otros estudios llegan según el parque, la facilidad del sistema y la regalía; un fondo para desarrolladores
los atrae durante un año; una exclusiva en consola ajena la paga su fabricante con su caja.

### D-191 — Calibración medida de la economía del hardware (Q-015, parte técnica) [PROPUESTA]
Medido antes de cambiar valores (`tools/sim-runner/hardware.report.ts`). Correcciones: generación del diseño al
lanzar; precio recomendado que cubre coste y tienda; **antigüedad** (−0,45 de atractivo por año más allá de 4);
**coste semanal de la línea** de cada consola a la venta (60 000 €), coste que baja un 3 % al año hasta el 75 %;
marca de la primera consola del estudio por debajo de la de los veteranos (0,35 × reputación + 0,15 por consola
anterior); **en números rojos no se fabrican unidades nuevas** (coherente con D-137). Resultado: el modo normal
no cambia (la estrategia J da lo mismo que antes); hacer consolas es alto riesgo y alta recompensa. La
pregunta de fondo de Q-015 (reescalar toda la economía) sigue pendiente.

### D-192 — Interfaz de la actualización: pestañas progresivas [PROPUESTA]
Juegos › **Industria** (con las plataformas: consolas a la venta, por qué vende cada una, próximos lanzamientos,
compañías). Estudio › **Hardware** (al investigar consolas o tener una). En Tecnología, el bloque del motor y su
nueva versión; en el asistente de juego, la elección de motor cuando el estudio llega a la etapa tecnológica.
En móvil, la ficha del diseñador pasa arriba y todo cabe en una columna (e2e en 390 × 844).

### D-193 — Expectativa técnica por generación, y gastos fijos frente a puntuales [PROPUESTA]
- **Expectativa técnica:** desde G2 el público espera más tecnología, −0,35 puntos de nota por generación. El motor la cubre según su calidad: el básico nada, Vértice un 60 %, un motor propio al día toda. Va en `economy.ts` y la reseña lo explica.
- **Finanzas:** la ventana separa gastos fijos (vida, sueldos, funcionamiento, oficina, préstamos) de puntuales, con una previsión del mes y los meses que dura el dinero a ese ritmo (`financeOutlook`).
- Detalle en `docs/ECONOMIA.md` §2.3 y §2.6.

### D-194 — El mercado madura: el público de cada tamaño cambia con las eras [PROPUESTA]
- Juegos pequeños: público ×1 → 0,8 → 0,62.
- Medianos: ×1,9 → 1,9 → 1,8.
- Grandes: ×3,0 → 3,3 → 3,6.
- Lo pequeño deja de ser la mejor estrategia para siempre (`EC.sizeAudience`).

### D-195 — Mascotas caras de adoptar y baratas de mantener [PROPUESTA]
- **Adoptar:** 2 800–4 500 €.
- **Mantener:** 1–2 € al día.
- **Accesorios:** 50–420 €.
- Las mascotas ya adoptadas no cambian. Tabla en `docs/ECONOMIA.md` §3.

### D-196 — Ventas ligadas a la recepción, en otra escala [PROPUESTA]
- Público base 2000 → 1100.
- Exponente de la nota 2,2 → 2,5: un 7 vende el 53 % de un 9.
- Encargos 40 → 20 por punto de trabajo.
- Adaptaciones tardías `portLaunch` 0,7 → 0,6. Medido en 10 semillas: «adaptar todo» rendía un 8 % más que solo PC, y ahora un 3,5 %.
- Pagar 1,2× a veces compensa y 1,4× nunca (§2.5).

### D-197 — Conocimiento de la empresa, especialidad y desbloqueos por experiencia [PROPUESTA]
- **Conocimiento:** experiencia por familia de juegos y en gráficos, hardware, plataformas, producción y marketing, con 5 niveles. Es una función pura del historial, se queda aunque la gente se vaya y vale en partidas antiguas sin migrar.
- **Efectos:** pequeños y acotados, como máximo un 20 % más barato o +0,2 de nota.
- **Especialidad:** familia de nivel 3 que sea ≥40 % de los últimos 10 juegos; da +6 % de alcance y se anuncia una vez.
- **Desbloqueos por experiencia:** 5 tecnologías la exigen y 7 temas se abren también por ella. La interfaz muestra qué falta.
- Detalle en `docs/ECONOMIA.md` §4.

### D-198 — Seis etapas del estudio [PROPUESTA]
- **Etapas:** pequeño estudio, en crecimiento, empresa profesional, compañía tecnológica, gran empresa e imperio tecnológico. Cada una sale de hechos visibles (equipo, juegos, oficina, tecnología, consola).
- **Partidas antiguas:** el esquema 17 renumera la etapa anunciada (1→1, 2→2, 3→4, 4→6), su recuerdo y su titular.

### D-199 — Rivales con camino tecnológico [PROPUESTA]
- **Caminos:** el innovador tiene motor propio (+0,06 de nota por generación), el superventas licencia (+0,04), el seguro va por detrás (−0,04) y el indie usa herramientas sencillas (−0,06). Hasta 4 generaciones.
- **En conjunto:** centrado en cero.
- **Visibilidad:** titulares en cada generación y el camino de cada uno en su ficha.

### D-200 — La fama exige y la fórmula cansa (R-021) [PROPUESTA]
- **Listón de la fama:** un lanzamiento mueve la reputación en (nota − listón) × 4. El listón es 5 hasta reputación 60 (igual que antes) y sube hasta 8 con reputación 100. Un estudio famoso sigue siéndolo con buenos juegos; con juegos medianos, la fama se desgasta.
- **Cansancio de la fórmula:** cada juego anterior del mismo tema entre los 5 últimos (sin contar encargos) resta 0,12 de nota, hasta un máximo de 0,48. En G1 no se aplica, en G2 se aplica la mitad y a partir de G3 entero. El estudio lo ve como factor de la nota: «Otro juego de X: el público ya lo ha visto muchas veces».
- **Por qué:** desde el año 10 la nota se quedaba en ~8,5 y el dinero crecía de forma lineal. Medido en `docs/ECONOMIA.md` §5.5.
- **Valores:** en `src/sim/ecConfig.ts` (`famePar`, `fameFrom`, `formula*`).

### D-201 — Temas avanzados: tarde por número, antes por experiencia (R-022) [PROPUESTA]
- Los 13 temas avanzados piden ahora de 10 a 24 juegos (antes de 4 a 10). Todos tienen además una vía por experiencia en su familia (nivel 2 o 3), que los abre mucho antes.
- Los temas de 1 a 6 juegos no cambian: el arranque es igual.
- **Por qué:** todos los temas se abrían hacia el año 3. Ahora, en los escenarios, se abren entre 15 y 19 hacia el año 3 y los 22 hacia el año 5.

### D-202 — Dos ramas permanentes: `desarrollo` y `despliegue` [CONFIRMADO por el titular, 2026-12-25]
- `desarrollo`: todo el trabajo. `despliegue`: la última versión validada, en código fuente. Se integra con fast-forward o merge, nunca forzado.
- `production-web` se mantiene **solo como canal técnico** de Hostinger, con archivos compilados desde `despliegue`. Hostinger la copia tal cual sin compilar, así que no puede llevar código fuente. El titular eligió esta opción el 2026-12-25.
- `claude/friendly-ptolemy-klybh8` queda contenida por completo en `desarrollo` y se conserva hasta que el titular autorice borrarla.
- Detalle y flujo en `docs/RAMAS.md`.

### D-203 — Notas del iPhone: 33 cambios en 8 bloques [CONFIRMADO por el titular, 2026-12-26]
Decisiones del titular tras jugar en el iPhone. Se aplican por bloques y en este orden:
1. **Fallos:** subir el sueldo debe funcionar; un botón que no hace nada dice por qué al lado, con la solución; girar la pantalla no achata la oficina; tocar un personaje para el tiempo; junto al dinero, «Año 4 · Día 212»; los avisos duran según lo largo que sea el texto, los importantes esperan un toque y todos se pueden releer.
2. **Equipo y sueldos:** fuera la negociación; los sueldos suben solos de vez en cuando, con un aviso discreto y agrupado que dice el motivo; se mantienen el despido y las subidas voluntarias; las marchas son raras, con causa clara, aviso previo y una forma sencilla de evitarlas; medir antes y después.
3. **Decoración rehecha para el tacto:** la oficina siempre visible, arrastre natural, sitios válidos claros, girar/guardar/vender/deshacer a mano, comprar y colocar en pocos toques; efectos visibles sin números; zonas prefabricadas de unos 4 objetos con precio total, que usan lo guardado y luego se mueven por separado; la ficha del tutorial nunca tapa lo que hay que tocar.
4. **Crear y cuidar juegos:** creación por pasos que caben en pantalla, con botones en vez de deslizadores; primero «Juego nuevo» o «Secuela»; el menú del ordenador muestra todo lo disponible, lo recomendado primero; menú claro de parche/DLC/adaptación (qué juego, qué ganas, coste, tiempo), con más efecto en beneficio y fama sin dominar a un juego nuevo; solo para juegos recientes, las reediciones de clásicos aparte; resumen al dejar de vender, sin interrumpir y releíble.
5. **Progresión:** algo nuevo cada año del 1 al 5 (medido); al menos 5 tamaños de juego con nombres crecientes y diferencias reales, con migración; encargos que crecen con el estudio sin ser dinero fácil; tecnologías presentadas en su momento («con esto podrás…») y en el menú del ordenador.
6. **Tutorial y guía:** se mantienen las cajas de guía; el tutorial hace comprar y colocar algo gratis (se puede saltar); reaparece una vez por hito (primera mudanza posible, tecnologías, consolas, segundo equipo) y lleva al sitio; una lista corta de tareas que lleva a cada una.
7. **Interfaz:** sin scroll (pasos, pestañas o páginas), sin texto más pequeño ni botones de menos de 44 px; navegación pulida: siempre se sabe dónde estás, «atrás» coherente y nunca se pierde lo elegido.
8. **Personajes:** traje en la ropa, que llevan algunos candidatos; un sitio sencillo para personajes contratables personalizados, sin inventar ninguno (solo datos de prueba que no llegan al juego).

### D-204 — Bloque 1: cómo se resolvieron los fallos [PROPUESTA]
- **Sueldo:** una subida pasa siempre; solo **bajar** el sueldo espera una semana desde el último cambio. Una segunda subida en la misma semana no da ánimo extra (para que subir de 10 en 10 no sea un truco). Causa verificada: la pista era cierta (`salary_recent` bloqueaba también las subidas justo después de aceptar una petición, y solo salía un aviso flotante).
- **Motivo junto al botón:** cualquier negativa que llega justo después de tocar un botón (1,5 s) se escribe debajo de ese botón, con un pequeño temblor del botón, y también queda en los avisos. Vale para todas las ventanas sin tocar cada una. Los motivos más frecuentes dicen además cómo arreglarlo.
- **Giro:** la escena sigue el tamaño real de su contenedor (no solo el evento `resize`), lo comprueba cada 20 fotogramas y reencuadra varias veces tras girar. Causa verificada en parte: con `resize` llegaba bien en el emulador; el fallo aparece cuando el tamaño cambia sin evento útil, como en iOS.
- **Pausa:** la ficha de personaje y la de mascotas paran el tiempo como las demás ventanas; al cerrar vuelve la velocidad anterior, y una pausa manual se respeta.
- **Fecha:** formato corto «Año 4 · Día 212» junto al dinero y en la bandeja; en frases, «día 212 del año 4». En móvil vertical, el dinero va encima de la fecha.
- **Avisos:** duran lo que tarda en leerse el texto (≈ 230 palabras por minuto, de 3,5 a 12 s; algo menos si hay cola). Los importantes (alerta, crisis, bugs) se quedan con una × hasta que se tocan. Todos quedan en la bandeja de avisos (ya existía desde 0.45).

### D-205 — Bloque 2: sueldos que suben solos y marchas raras [PROPUESTA]
- **Sin negociación ni peticiones de subida.** Cada día de paga se revisa a quien vale claramente más (≥ 8 %) desde hace tiempo (≥ 60 días en el estudio y ≥ 120 desde su último cambio): su sueldo sube a lo justo, con un poco de ánimo (+3). En cada aniversario, el sueldo sigue al coste de la vida. Todas las subidas de esa paga van en **un solo aviso discreto** (nivel secundario) con el motivo: «ha mejorado y quería cobrar más» o «coste de la vida (aniversario)».
- **Coste de la vida:** los sueldos de mercado y los de los candidatos suben un **3 % al año** (`economy.inflation`). Antes no existía.
- **La revisión anual respeta lo pactado al contratar.** Antes subía al valor de mercado completo (con la fama del estudio). Eso hacía que perder veteranos y contratar gente nueva saliera rentable. Ahora sube a lo que vale según las condiciones de su contrato.
- **Se mantienen** el despido, la subida voluntaria con el deslizador, las primas, las reuniones y los ascensos. Pedir un **ascenso** sigue siendo una petición de sí o no; una partida antigua con una petición de subida pendiente la recibe como subida en la siguiente paga.
- **Marchas:** solo se va quien está a disgusto, por un motivo claro: cobra menos del 85 % de lo justo (mira ofertas) o tiene el ánimo por debajo de 30. Primero avisa, con el motivo y con un botón que lo arregla en su ficha («Subir a lo justo» o «Charla a solas»). Tiene **cuatro semanas** de margen (antes dos). Después, cada paga se va con una probabilidad del 25 % si está desanimado, y del 80 % si está mal pagado (porque ya tiene ofertas). Sin ese 80 %, pagar un 25 % menos a todos salía rentable (lo comprueba la prueba de no-dominancia).
- **Medido** (6 semillas, 5 años, `tools/sim-runner/hr.report.ts`): ver `docs/ECONOMIA.md` §5.6. Con un jefe que escucha no se va nadie; con uno que nunca contesta, de 0,2 a 0,8 personas al año (antes, de 2,4 a 7,9).
- **Riesgo que se mantiene (ya existía):** en el escenario de buena gestión, un jefe que nunca atiende los avisos acaba de media con un 10 % más de dinero, con mucha variación (gana en 4 de 8 semillas). En 0.46 era un 11 %.

### D-206 — Bloque 3: decoración para el dedo, zonas listas y guía que no tapa [PROPUESTA]
- **Arrastrar con el dedo.** La pieza elegida se arrastra al momento. Cualquier otra se coge manteniendo el dedo encima un instante (≈ 0,3 s), para que deslizar rápido sobre los muebles siga moviendo la vista. Al soltar se coloca si cabe (es gratis y se puede deshacer); si no cabe, se queda en rojo con el motivo. Con ratón se arrastra sin esperar.
- **Sitios válidos.** Mientras se coloca algo, unas baldosas verdes marcan las casillas donde un toque lo dejaría bien. Se calculan con las mismas reglas que la vista previa, una vez por pieza y por giro.
- **A mano:** girar, guardar, vender y deshacer para cualquier pieza. «Guardar» ya no es solo para objetos de mesa: vale para todo menos las mesas de trabajo (alguien trabaja ahí) y la última estantería. Guardar y volver a colocar es gratis, así que no cambia la economía.
- **Efectos sin números.** Al colocar algo nuevo, sus efectos suben en palabras («Descanso ↑», «Ambiente ↑») desde donde ha caído durante unos 2,5 s. Son las mismas palabras que el catálogo.
- **Zonas listas.** Seis zonas de unas cuatro piezas: rincón de descanso, sala de reuniones, rincón creativo, zona de juegos, mesa doble y rincón de mascotas. Son la primera pestaña al decorar. Cada una muestra el precio total y se coloca como las demás piezas (vista previa de todas a la vez, tocar para girar). Usa primero lo guardado, que sale gratis. El resto se paga a **precio de catálogo, sin descuento**: una zona ahorra toques, no dinero, así que no es una opción siempre mejor y no hace falta medirla con el simulador. Después cada pieza es normal (se mueve, se vende o se guarda sola) y un deshacer quita la zona entera. La mesa doble llega con el primer fichaje. El rincón de mascotas necesita una mascota y elige cama y juguete según cuáles tengas. Una zona cuenta como «decorar» para la guía y para el recuerdo de la primera compra.
- **La guía nunca tapa lo que pide tocar.** La tarjeta busca un sitio libre. Evita el botón señalado, la flecha sobre la oficina, las barras de decorar y la pieza que se coloca. Prueba primero su esquina de siempre, luego las demás y luego junto a cada cosa. Si no queda sitio, tapa antes la habitación que los botones. Reproducido en 0.46: tapaba el catálogo de decorar en iPhone vertical, iPad y ordenador.
- **Fallo encontrado de paso (del bloque 1):** un aviso importante que espera un toque bloqueaba todos los avisos siguientes. Ahora espera solo mientras no llegue otro; si llega uno, cede el sitio tras el tiempo de lectura y sigue en la bandeja.

### D-207 — Bloque 4: crear un juego por pantallas, secuela primero, el ordenador lo enseña todo y cuidar juegos con números [PROPUESTA]
- **Pantallas que caben (punto 15).** Cada paso de la creación se parte en pantallas que caben sin desplazar en iPhone vertical y horizontal, iPad y ordenador. «Siguiente» y «Atrás» pasan de pantalla en pantalla; el paso muestra «(2/4)» cuando tiene varias. Si una cuadrícula (temas, mejoras, ideas, plataformas, acuerdos, dirección) no cabe, se pagina con ‹ › y «1 de 2» (`src/ui/pager.ts`), abriendo en la página de lo elegido. En pantallas bajas se ocultan el título, las pistas largas y la tira de resumen. Reproducido en 0.46: el paso «El juego» desplazaba 485 px en iPhone vertical y «Lanzamiento» 913 px; en horizontal desplazaban todos.
- **Botones en lugar de barras.** Presupuesto, plazo y enfoque usan «−» y «+» (48 px; 44 en pantallas bajas). Presupuesto en escalones redondos (0, 1000, 1500, 2000, 2500, 3000, 4000…) hasta el máximo del tamaño; plazo de semana en semana hasta el máximo exacto; enfoque de 5 en 5 %. Junto al plazo, «Plazo recomendado».
- **Juego nuevo o secuela, lo primero (punto 16).** Si hay alguna secuela posible, la primera pantalla pregunta «Juego nuevo» o «Secuela». Secuela elige el mejor juego posible y rellena mundo y nombre («Turbo 2»); con secuela, «Siguiente» se salta la elección de tema. Volver a «Juego nuevo» devuelve el nombre propio.
- **El ordenador lo enseña todo (punto 17).** «¿Qué hacemos ahora?» lista solo lo posible ahora: juego nuevo, secuela, parche, contenido nuevo (DLC), adaptación, reediciones de clásicos, encargos, acuerdos y tecnología. Lo recomendado va primero, con su motivo: un juego que aún se vende con 6 o más errores → parche; un juego que gustó y ya pasó su lanzamiento → DLC; menos de 5000 € → encargo; un juego de 8 o más → secuela; si no, juego nuevo. Es una sugerencia, no cambia nada del juego.
- **Ventana «Cuidar un juego» (punto 18).** Pestañas Parche, DLC, Adaptación y Reediciones. Cada juego posible aparece con lo que aporta (≈ ventas extra en euros, calculadas con las mismas fórmulas del mercado), la fama que mueve (calidad o innovación), lo que cuesta, los días y un botón para empezar. Los botones de «Tus juegos» abren esta ventana con ese juego ya elegido. Si el equipo está ocupado o falta dinero, se ve pero el botón no deja.
- **Solo juegos recientes (punto 20).** Parches, DLC y adaptaciones solo para juegos del último año (`products.recentDays` = 365; antes, DLC hasta 300 días y parches y adaptaciones sin límite). La adaptación cuenta desde el fin de una exclusiva. Las reediciones (remasterización, edición definitiva, colección) siguen siendo para clásicos de hace años y van en su pestaña.
- **Más efecto, medido y sin dominar (punto 19).** Parche: ventas ×1,3 durante 6 semanas (antes ×1,15 durante 4) y fama de calidad 0,8 (antes 0,6). DLC: un tercio menos de trabajo (`updateShare` 0,3 → 0,2), un relanzamiento algo más corto (`updateWaveShare` 0,25 → 0,22) y fama de innovación 1,2 (antes 0,8). Las reediciones compensan la ola común para empujar lo mismo que antes (1,3/0,6/0,4 → 1,48/0,68/0,45). Medido con `tools/sim-runner/care.report.ts` (12 semillas, 1 y 2 años): «juegos y cuidarlos» pasa de **−10,8 %** a **−3,9 %** de dinero frente a «solo juegos» a 2 años, con **+51 %** de fama (8,0 frente a 5,3). Gana solo en 3 de 12 semillas, así que no es siempre mejor. Un DLC sigue sin pasar de la mitad de las ventas del lanzamiento (`products.test`).
- **Resumen al acabar las ventas (punto 21).** Cuando un juego deja de venderse, la simulación guarda el día (`endedDay`, opcional, sin migración) y emite `sales_ended`. La interfaz da un aviso discreto que va a la bandeja. Al tocarlo se abre el resumen: gráfica de semanas más la cola posterior, copias, nota, semanas a la venta, e ingresos, producción, horas del equipo y beneficio o pérdida. Nunca abre ventana sola. Se puede releer desde «Tus juegos» («Resumen» en cada juego retirado).
- **Ya estaba en 0.46 (no se rehizo):** las secuelas, los parches, el DLC, las adaptaciones y las reediciones como trabajos; el reparto por pasos (D-170).

### D-208 — Bloque 5: algo nuevo cada año, cinco tamaños, encargos que crecen y tecnologías presentadas [PROPUESTA]
- **Agenda anual (punto 22).** Además de su hito, algunos desbloqueos esperan a un año de la partida (`milestones.minYear`): plataformas y encargos de editoras, año 2; otros territorios, año 3; sello indie, año 4; la superproducción se presenta en el año 5 (con 10 juegos publicados). Las grandes producciones mantienen su ritmo (año 2 aprox.): con año 3 dejaban de compensar frente a hacer medianos (`bigProduction.test`). Lo ya visto sigue abierto (partidas antiguas no pierden nada). Reproducido en 0.46 con `tools/sim-runner/years.report.ts` (6 semillas): en los años 3 a 5 solo había temas y ordenadores nuevos (H realista: año 3 → 2,0 novedades, años 4 y 5 → 1,0). Después, **todas** las semillas tienen al menos una novedad de verdad cada año: año 2 plataformas y encargos, año 3 territorios, año 4 sello, año 5 superproducción.
- **Cinco tamaños (punto 23).** Minijuego (nuevo), Pequeño, Mediano, Gran producción y Superproducción, con nombres crecientes y una explicación de cada uno en el plan. El minijuego: hasta 42 días y 9,99 €, una característica, público ×0,45, nota de contenido algo menor, cuenta como medio juego para los hitos y mueve la reputación a la mitad (para que no se puedan encadenar minijuegos para desbloquear). La superproducción deja de ser una casilla del plan grande y pasa a ser el último peldaño (internamente sigue siendo `size: 'large'` + `big.super`). Medido (8 semillas): «solo minijuegos tras el primero» gana 0/8 a 2 años (−42 %); «un minijuego cuando falta dinero» gana 1/8 (−6 %). Ninguna es siempre mejor. **Guardado:** se añade un valor al tipo del tamaño y un campo opcional (`progress.techs`); no hace falta migración y las partidas actuales se abren igual (las pruebas de guardado siguen en verde).
- **Encargos que crecen (punto 24).** El trabajo de un encargo crece con la velocidad del equipo (×velocidad^0,7, tope ×3); dos tipos nuevos (adaptar un juego, desde 3 personas; el servidor de una app, desde 6) y clientes grandes (banco, aerolínea, festival) desde 4. La paga por punto de trabajo no cambia: son más grandes, no más fáciles. Medido a 2 y 5 años (6 semillas): fundador solo (C) y mixto (D) iguales; equipo con contratos (K) −7 %/−2 %; dos equipos (Y) −3 %/−3 %. `hr.test` (sueldos, no-dominancia) amplía su muestra de 10 a 20 carreras con las mismas reglas: en las semillas 700–709 ninguna carrera de «pagar menos» superaba el +3 % (máximo +2,6 %), en 710–719 sí ocurre 4 veces.
- **Tecnologías en su momento (punto 25).** Cuando una herramienta que abre una posibilidad (nivel 2 o 3) queda a tu alcance, un aviso único: «Nueva tecnología: X. Con esto podrás: …» (una al día como mucho; las partidas antiguas toman lo que ya estaba a su alcance como sabido). El menú del ordenador presenta la última («Tecnología — X: con esto podrás…») y la ventana de investigación la pone primero con «Nuevo». «Abre: …» pasa a decir «Con esto podrás: …».
- **Ya estaba en 0.46 (no se rehizo):** las grandes producciones y la superproducción (D-105); los requisitos visibles del siguiente tamaño (M6); el árbol tecnológico y sus textos.

### D-209 — Bloque 6: la guía regala la primera pieza, vuelve en cada hito y propone tareas [PROPUESTA]
- **Primera pieza gratis (punto 26).** Las cajas de la guía se mantienen. En el paso de decorar, la primera pieza que compres y coloques es un regalo si cuesta hasta 600 € y no es un puesto de trabajo (`tutorial.giftMax`); la tienda la marca «Gratis» (precio tachado) y el botón de colocar no cobra. Solo una vez, solo con la guía activa (si se omite, no hay regalo) y, vendida, no devuelve nada (para que no sea dinero gratis). Coste económico: 600 € como máximo, una vez. Reproducido en 0.46: la guía pedía comprar con el dinero propio y con poco dinero no había nada que elegir.
- **Vuelve una vez por hito (punto 27).** Tras acabar u omitir la guía, reaparece una sola vez con una caja «Guía» al llegar: la primera mudanza posible, la investigación, el hardware (camino de la consola) y el segundo equipo. «Llévame» abre su sitio (mudanza, Tecnología, Tecnología, la sección «Dos equipos» del equipo, desplegada y a la vista); «Ahora no» la guarda para siempre. Nunca con una ventana abierta ni durante una decisión. Las partidas antiguas toman como vistos los hitos ya pasados (no reciben cuatro cajas seguidas). **Guardado:** dos campos opcionales (`tutorial.moments`, `tutorial.gift`) y uno en la pieza (`gift`); sin migración.
- **Lista corta de tareas (punto 28).** En el Estudio, el objetivo siguiente pasa a encabezar una lista de hasta tres tareas («Tareas»), cada una un botón de 44 px que lleva a su sitio. En pantallas bajas (móvil horizontal) van en fila para que el Estudio siga cabiendo.
- **Ya estaba en 0.46 (no se rehizo):** las cajas de la guía y «Omitir tutorial» (D-121); el objetivo siguiente y su botón (D-170); la guía que no tapa lo que pide tocar (D-206).

### D-210 — Bloque 7: ninguna ventana se desplaza, 44 px en todo, «‹ Volver» y nada se pierde [PROPUESTA]
- **Sin desplazamiento (punto 29).** Una ventana que no cabe se parte en páginas que caben (`src/ui/windowPager.ts`): el título, la × y la fila de botones principales se quedan en todas; abajo, una barra «‹ 2 / 3 ›» con botones de 44 px. No se reconstruye nada: las piezas de otras páginas solo se ocultan (lo escrito o elegido sigue ahí); las listas largas se parten elemento a elemento y un título nunca queda solo al final de una página. Abrir un «Más» o un cambio dentro de la ventana la vuelve a partir sin perder la página; girar la pantalla también. Las listas que tenían su propio desplazamiento (juegos, recuerdos) crecen y se parten como el resto. Es una solución general: ninguna ventana necesita código propio. Reproducido en 0.46 con la auditoría ampliada: 24 ventanas se desplazaban en iPhone vertical y horizontal, iPad y ordenador (la Ayuda, hasta 2295 px en horizontal). Después: ninguna, en las 20 ventanas principales y en los 4 aparatos (`b7.cjs`), y en las 12 pantallas de la auditoría.
- **Ningún botón por debajo de 44 px.** Las reglas de 44 px que solo valían para pantallas táctiles valen también con ratón (antes: 88 botones de menos en ordenador). **No se ha reducido ningún texto** (ningún tamaño de letra ha cambiado; la comprobación de texto de menos de 11 px sigue en verde).
- **Siempre se sabe dónde estás (punto 30).** Título de la ventana, pestaña marcada en Estudio y Juegos y, si hay páginas, «2 / 3».
- **«‹ Volver» coherente.** Una ventana abierta desde otra (por ejemplo, Equipo desde el Menú) muestra «‹ Menú» arriba y vuelve a ella, en la página en que estaba y con el contenido actualizado. Las pestañas de un mismo destino (Equipo, Tecnología, Finanzas…; Tus juegos, Diario…) están una al lado de otra: comparten la misma vuelta. La × cierra todo. Sin «Volver» en preguntas que hay que responder, confirmaciones ni la creación de partida.
- **Nunca se pierde lo elegido.** Una ventana reconstruida por algo hecho dentro sigue en la misma página. Al volver, la pestaña elegida (Historia, Rivales) sigue elegida. El plan de un juego cerrado sin empezar se guarda (nombre, tema, tamaño, presupuesto, plazo, precio, mejoras, plataformas… y el paso) y se recupera al volver a abrirlo durante 120 días; lo que ya no sea posible vuelve al valor por defecto y el inicio lo comprueba todo otra vez.
- **El Estudio, siempre a dos toques.** En móvil horizontal el Estudio pasa a dos columnas (tareas a la izquierda, todos los destinos a la derecha) y cabe en una página; en Equipo, los candidatos van antes de la sección de RR. HH. para que contratar siga a dos clics en un portátil (uxgoals). Las zonas listas del panel de decorar son más anchas y caben sin desplazar.
- **Las respuestas no esperan.** Una negativa que responde a un toque, si no cabe bajo el botón, y una importación rechazada salen al momento como aviso, por delante de los que esperaban (antes podían tardar hasta 12 s detrás de un aviso importante).
- **Pruebas e2e:** el «jugador» de las pruebas (`tools/e2e/lib/player.cjs`) pasa de página con «›»/«‹» antes de tocar algo que está en otra página (también antes de abrir un «Más»), como haría una persona; preguntar si algo se ve solo pasa la página, nunca abre un «Más». La auditoría (`audit.cjs`) falla ahora con cualquier ventana que se desplace y con botones de menos de 44 px también con ratón.

### D-211 — Bloque 8: traje y un sitio para personajes hechos a mano [PROPUESTA]
- **Traje (puntos 31 y 32).** Nueva prenda «Traje» (chaqueta con solapas, camisa blanca y corbata) en el editor. Alrededor de la mitad de los candidatos con gestión 4 o más llega con traje; se decide con la prenda ya sorteada, sin gastar números aleatorios nuevos (todo lo demás sale igual). Las partidas antiguas conservan su ropa.
- **Personajes hechos a mano (punto 33).** `src/content/customCharacters.ts` tiene la lista `CUSTOM_CHARACTERS`, **vacía**: no se ha inventado ninguno. Cada personaje que se añada (nombre, aspecto, habilidades 1–8, personalidad y, si se quiere, una frase `custom.<id>.intro` en es/en) aparece de vez en cuando entre los candidatos (25 %), una sola vez por partida, con el sueldo de la regla normal, y se recuerda al contratarlo. Las entradas rotas se descartan con el motivo. Con la lista vacía la partida es exactamente la misma (sin sorteo extra). Guía en `docs/PERSONAJES.md`. Datos de prueba solo en `tests/fixtures/customCharacters.testdata.ts`; una prueba comprueba que nada de `src/` los importa. **Guardado:** campos opcionales (`customId`, `hiring.customSeen`); sin migración.

### D-212 — Una sola navegación: barra de secciones y paneles que se deslizan [PROPUESTA]
Encargo «Rediseño completo de interfaz, menús y navegación» (2026-12-26). Detalle en `docs/INTERFAZ.md` §1–2.
- **Barra de secciones** (`nav.rail`), igual en todos los tamaños: a la izquierda en horizontal y abajo en vertical.
  Siete destinos: Estudio · Juegos · Investigar · Industria (cuando existe) · Negocio · Decorar · Menú. La sección
  abierta se ilumina. La barra superior queda para el estado: dinero y fecha, objetivo, avisos y tiempo.
- **Las secciones son paneles** pegados a la barra (`.card.sheet`): cabecera con título y pestañas, **un único cuerpo
  que se desliza** (`.sheet-body`) y pie fijo. La oficina queda visible al lado; la cámara la encuadra en el espacio
  libre. Cada panel recuerda su pestaña y dónde se había desplazado.
- **Sustituye** la paginación de ventanas de D-210 («‹ 1/3 ›», `windowPager`) y la ventana «Más»/Estudio de D-169
  (`#hub`): sus tareas y su objetivo pasan al Resumen del Estudio. Se mantienen los 44 px y el tamaño de letra.
  Las pestañas son raíces (la barra es el camino entre ellas); «‹ Volver» solo aparece en una ficha abierta desde una
  pestaña (una persona desde Equipo).
- **Diálogos** solo para lo que pide respuesta (decisiones, confirmaciones, resultados, el asistente de nuevo juego).
- **Pruebas e2e adaptadas sin rebajar comprobaciones**: «no se desplaza» pasa a «solo se desplaza el cuerpo del
  panel, nada más dentro»; «dónde estás» se comprueba con la sección iluminada en la barra y la pestaña activa; en la
  medición UX (`tools/e2e/lib/uxmeasure.cjs`) la barra de secciones se cuenta aparte (≤ 7) del resto de controles de las
  barras (≤ 6 en teléfono), y una «pantalla» es la altura de la pantalla.
- **[CONFIRMADO por el titular, 2026-12-27] En móvil horizontal los paneles pueden deslizarse:** el objetivo «cabe en
  1,5 pantallas» de `uxgoals` se mantiene en vertical; en horizontal la medida se imprime como dato (antes Equipo
  2,11, Mascotas 2,18, ficha 2,09, Finanzas 1,86, Diario 1,88, Resultados 1,66, Investigar 1,68, Avisos 1,54).

### D-213 — Horizontal primero; vertical se conserva compacto [PROPUESTA]
- **Horizontal es la referencia** (iPhone, iPad y ordenador). **Vertical se conserva** en la web: Safari no permite
  bloquear la orientación y quitarlo dejaría la web inservible. En teléfono vertical: barra abajo, paneles como hoja
  inferior, barra superior en una fila; el objetivo espera en el Resumen del Estudio.
- Una vez por sesión, en teléfono vertical, una **sugerencia de girar** que no bloquea (`#rotate-tip`).
- **App iOS**: iPhone solo en horizontal (`ios/App/App/Info.plist`, `UISupportedInterfaceOrientations` sin
  `Portrait`); iPad conserva todas las orientaciones (multitarea de iPadOS). Reversible añadiendo de nuevo
  `UIInterfaceOrientationPortrait`. **Pendiente de que el propietario lo confirme antes de publicar la app.** Android no
  se ha tocado.

### D-214 — Decorar rehecho: panel a la izquierda, catálogo visual y cambio directo [PROPUESTA]
Detalle en `docs/INTERFAZ.md` §4.
- Panel cuadrado a la izquierda con cinco grupos (Muebles, Zonas, Estilo, Mascotas, Guardado), fichas de categoría y
  **un único catálogo que se desliza** con miniaturas del propio modelo voxel; estados disponible / caro / bloqueado /
  secreto / regalo / tienes N / colocado. Colocar con vista previa y barra flotante Girar · Cancelar · Comprar aquí.
  Al cerrar, la oficina queda despejada.
- **Comando nuevo `replace_item`** (simulación, con 6 pruebas): cambia un mueble por otro de la misma función en el
  mismo sitio y orientación; vende el viejo al precio de reventa y compra el nuevo. Es **neutro en dinero** respecto a
  vender y comprar a mano (no regala ni cobra nada extra); si el nuevo no cabe o no hay dinero, no cambia nada.
- **Arreglo de un fallo real**: la pieza regalada por la guía se rechazaba con «no hay dinero» cuando costaba más de
  lo que quedaba; ahora el regalo se comprueba antes del dinero (prueba en `tests/sim/guide.test.ts`).
- **Arreglo de un fallo real (táctil)**: tocar la oficina podía «hacer clic» además en el botón que aparecía bajo el
  dedo (por ejemplo, «Llamar» al tocar a Nico). Un escudo de 500 ms absorbe ese clic fantasma.
- El formato de guardado no cambia.

### D-215 — Sistema visual: superficies sin bordes, color por sección y bloques agrupados [PROPUESTA]
Detalle en `docs/INTERFAZ.md` §3. Misma identidad (papel cálido, menta y coral, sombras de juguete), más pulida.
- Un solo nivel de tarjeta; filas con relleno suave sin borde; cada sección con su color (cabecera, pestaña activa,
  barra). La información relacionada se agrupa en bloques (`.grp`) con título; sin cajas innecesarias.
- En pantallas grandes la letra crece un poco (×1,08 desde 1000 × 740, ×1,14 desde 1400 × 900) en vez de dejar
  huecos; multiplica el tamaño elegido por el jugador (los tres niveles se mantienen).
- La tarjeta de la guía y las de los hitos se apartan de lo que hay que tocar, de la barra de secciones, del panel de
  decorar y de la píldora del proyecto y «Publicar».

### D-216 — Ajustes de interfaz y creación de juegos: barra de presupuesto, recuadros, nombres y cuadros de pared [CONFIRMADO]
**Confirmada por el titular el 2026-12-27** (sin esperar a probarla en el iPhone).
Pedido por el titular («Ajustes de interfaz y creación de juegos», 2026-12-27), sin cambiar el estilo visual.
- **Presupuesto con barra (revierte en parte D-207):** vuelve la barra deslizante, pero gruesa (zona táctil de 56 px,
  48 en móvil horizontal bajo) y propia (no `input[type=range]`): se puede pulsar o arrastrar desde cualquier punto,
  con ratón o dedo (`pointer capture`), y la cantidad grande de encima cambia mientras se desliza. Mantiene los
  escalones redondos de D-207, los botones − / + en los extremos y el teclado (flechas, Re Pág/Av Pág, Inicio/Fin).
  El resto del plan sigue con − / +.
- **Recuadro en la barra de secciones:** cada botón va en una caja con borde suave, cuadrada en ordenador y tableta
  (72 px; 96 px de barra en pantallas grandes) y compacta en móvil. Mismos colores y sombras.
- **Nombres de juegos:** 20 nombres por temática (30 temáticas, en español e inglés con el mismo orden), originales
  (se sustituyeron los que recordaban obras existentes). El plan muestra 5 ideas sin repetir; «Otras ideas» enseña
  las 5 siguientes de un mismo orden barajado (no repite hasta agotar la lista); el nombre es libre. **Un nombre ya
  usado en la partida no se vuelve a sugerir**, elegido de las ideas o escrito a mano y en cualquier idioma (cuenta
  la posición en el catálogo). Se lee de los juegos guardados: no hay campo nuevo ni migración. El azar es de la
  interfaz (semilla con el día y el número de juegos), nunca el de la simulación.
- **Secuelas con número romano:** «Piratas del Caribe» → «… II» → «… III», también desde una secuela renombrada y en
  los encargos de secuela; rellenado y editable. Si el nombre ya existe, sube el número.
- **Cuadros de la oficina (fallo real):** el póster del cohete y el corcho estaban **dibujados como parte de las
  paredes** (`officeScene.buildRoom`), no eran muebles: Decorar no podía seleccionarlos, moverlos, cambiarlos ni
  quitarlos. Ahora son muebles de una **capa nueva `wall`** (categoría «Cuadros»: póster del cohete, corcho de notas y
  un paisaje enmarcado nuevo). Se cuelgan en la pared del fondo (giro 0) o en la izquierda (giro 1), ocupan 2 tramos,
  no ocupan suelo, nunca sobre una ventana ni sobre otro cuadro. Se mueven (siguen al dedo o al ratón por la pared),
  «Girar» los pasa a la otra pared, se cambian por otro cuadro, se guardan, se duplican y se venden. El corcho sigue
  abriendo el periódico fuera de Decorar. **Sin efectos ni mantenimiento:** la economía no cambia (es decoración, como
  la pintura de las paredes).
- **Guardado:** esquema **17 → 18**. La migración da a las partidas antiguas sus dos cuadros como muebles propios, donde
  estaban (o en el sitio libre más cercano de las paredes, o al almacén). Al mudarse a un edificio con otras ventanas,
  un cuadro que quedaría sobre una ventana se cuelga en otro sitio o va al almacén; nunca se pierde.
- **Muebles tapados:** una pieza pequeña detrás de otra alta (una papelera tras una estantería) no se podía tocar desde
  la cámara. Ahora, **tocar otra vez la pieza seleccionada elige la de detrás**, con un aviso cuando hay algo detrás.
- Restricciones que se mantienen por la mecánica: la última mesa, la mesa en uso y la última vitrina no se venden; las
  mesas no se guardan; los objetos de mesa van sobre una mesa; los premios y piezas de museo se ganan.

### D-217 — Autonomía para mejoras normales [CONFIRMADO]
Instrucción del titular (2026-12-27): Claude Code actúa como desarrollador principal y responsable de calidad. Detecta,
prioriza e implementa mejoras razonables (técnicas, visuales y de juego) **sin pedir aprobación para cada una**, con
pruebas y documentación. Solo consulta ante riesgo serio de pérdida de datos, decisiones irreversibles, costes, temas
legales o lo que requiera al titular. Límites de Git: solo `desarrollo` (commits y push); nada en `despliegue` ni
`production-web`, nada en Hostinger, sin `main`, sin force push, sin borrar ramas ni worktrees. Las decisiones de
diseño que se tomen así se registran como **[AUTÓNOMA]**: aplicadas, revisables por el titular cuando juegue.

### D-218 — Comprar estudios rivales, avisos que no tapan ventanas y Three.js aparte [AUTÓNOMA]
Decidida por Claude Code bajo D-217 (2026-12-27); revisable por el titular cuando juegue.
- **Comprar estudios rivales (R-021).** El dinero de los estudios buenos crecía en línea recta sin nada en qué invertirlo. Desde el quinto año, cada rival se puede comprar desde Negocio → Competencia:
  - **Precio:** su valor según el tipo de estudio (grande 4 M, seguro 2,5 M, innovador 3 M, pequeño 1,2 M con prestigio 6,5), el prestigio al cuadrado, el crecimiento de la industria (×1,8 como máximo) y su momento (pierde brillo ×0,7, estancado ×0,9, en racha ×1,15).
  - **Condiciones:** solo vende a un estudio con más fama que él (reputación ≥ prestigio × 10) y siempre queda la reserva de seguridad. Comprar y vender piden confirmación.
  - **Qué da:** sigue haciendo sus juegos (las mismas tiradas del mundo: nada más cambia; comprobado en pruebas). Cada lanzamiento paga el 1,4 % de lo que se pagó × ((nota − 6) / 2,5)^1,5: casi nada por debajo de 7 y más del doble con un 9,5. Ya no compite contra la especialidad del jugador.
  - **Qué cuesta:** mantenerlo cuesta el 5 % del precio al año.
  - **Vender:** a partir de los seis meses, por el 80 % de lo que vale entonces. La historia de cada compra se conserva.
  - Periódico, historia del estudio («Compramos…») y libro de cuentas (categoría propia).
  - Sin migración: campos opcionales (`owned`, `formerlyOwned`) en el rival.
- **Medido** (`tools/sim-runner/acquire.report.ts`, 20 años, 3 semillas, patrimonio = dinero − deuda + lo que darían los estudios al venderlos):
  - Buena gestión: no comprar 20,9 M; el más barato +7 %; «mejor relación» +5 %; los que pierden brillo +15 %; todo lo posible desde el año 5–7 +25 % (con una semilla igual que no comprar).
  - Principiante: entre −3 % y +19 %.
  - Fabricante de consolas: comprar le perjudica (compite con el dinero que necesitan las consolas).
  - En todos los casos el dinero en caja baja a la mitad o menos: se convierte en estudios.
  - Descartados: pagos sobre el valor actual (comprar pronto y barato y cobrar sobre el valor que dobla la industria: ×2,4 de patrimonio) y el 1,2 % (comprar con sensatez perdía dinero).
- **Avisos y ventanas centradas.** Un aviso flotante que llegaba con una ventana centrada abierta (resultados del lanzamiento, una decisión, una confirmación) tapaba su contenido en el móvil. Ahora espera oculto, con el reloj parado, y aparece al cerrarla. Si es la respuesta a lo que el jugador acaba de hacer, sale al momento. Los paneles junto a la barra no cambian. Los «Créditos» de los resultados ya no tocan la nota grande.
- **Todo lo que se toca responde.** Chips, pestañas, opciones de decisión, tarjetas, controles segmentados y botones pequeños no reaccionaban al dedo en el móvil (el destello del navegador está apagado). Ahora se hunden un poco al pulsarlos, igual que los botones grandes; con «reducir movimiento», solo se oscurecen.
- **Three.js en un archivo aparte** (`three-*.js`, 123 kB comprimido): una actualización del juego no obliga a descargarlo otra vez. El total no cambia.

## D-219 — Guardar sin tirones en partidas largas [AUTÓNOMA]
**Fecha:** 2026-12-27 · **Estado:** [AUTÓNOMA] (D-217: mejora técnica sin cambio visible de reglas)

**Problema medido:** en una partida del año 9 (guardado de 247 kB), cada guardado automático (cada minuto de juego, al pasar a segundo plano y en los momentos clave) congelaba la pantalla **166–210 ms**. La misma partida se comprimía cuatro veces y se descomprimía otras cuatro: copia temporal, lectura de comprobación, copias de seguridad que rotan, ranura y lectura final.

**Decisión:**
- `CompressedStorage` recuerda los últimos cuatro pares (texto ⇄ texto compacto). Un texto ya compactado no se vuelve a compactar, y una lectura de algo recién escrito no se vuelve a descomprimir. Las copias de seguridad se mueven tal cual.
- Al compactar se comprueba una vez que el texto compacto devuelve exactamente el original; si no, se guarda sin compactar. Antes esta comprobación solo ocurría a través de la lectura final.
- El compresor usa números en lugar de cadenas para su diccionario. El **formato no cambia**: una prueba compara la salida con la del primer compresor en 157 casos, uno de ellos una partida real. No hay migración, y una versión anterior del juego lee los guardados nuevos.
- No se ha quitado ninguna comprobación: copia temporal verificada, lectura final comparada, rotación solo de copias válidas, cuarentena y recuperación siguen igual.

**Resultado:** 29–37 ms por guardado en el navegador (antes 166–210). Una sola compactación por guardado (antes cuatro).

## D-220 — Barra de secciones que cabe siempre en el iPhone horizontal [AUTÓNOMA]
**Fecha:** 2026-12-27 · **Estado:** [AUTÓNOMA] (D-217: corrección de interfaz)

**Problema (captura del titular, iPhone horizontal, nada más entrar):** franja gris arriba y el botón «Menú» saliéndose por abajo. En horizontal, Safari y el juego añadido a la pantalla de inicio reservan una franja arriba de unos 55 px y la declaran zona no segura. El marcador ya la respetaba, pero la barra de secciones se quedaba sin altura: necesitaba 360 px y tenía 295. La franja es gris porque el navegador la tiñe con el color de fondo de la página, y la página solo tenía un degradado.

**Decisión:**
- Después de dibujar la barra se mide (solo en horizontal). Si sus botones no caben, se rehace compacta: «Menú» pasa a la barra de arriba junto a los avisos (46×44 px), «Decorar» se une a las secciones y la barra usa la esquina inferior (el indicador de inicio está en el centro). Los botones reparten la altura y nunca bajan de 40 px.
- Se vuelve a medir al girar o redimensionar. Si hay sitio, todo queda como estaba (ordenador, iPad, móvil vertical, móviles horizontales sin franja).
- La página tiene un color de fondo sólido (`#f6d9c4`, el mismo del `theme-color`) bajo el degradado, para que el navegador tiña su franja con el color del juego y no de gris.

**Límite:** la franja la dibuja el sistema y no se puede quitar desde la página. Sin dispositivo real no he podido comprobar que el tinte se aplique en todas las versiones de iOS. La franja y su altura están simuladas.

## D-221 — Empleados algo más baratos, sin quitar el reto [AUTÓNOMA, pedida por el titular]
**Fecha:** 2026-12-29 · **Estado:** [AUTÓNOMA] (petición del titular «Ajuste del coste de los empleados»; valores revisables cuando juegue)

**Problema:** en el año 5 de su partida, el titular estaba endeudado y apenas podía salir.

Medido con `tools/sim-runner/staffcost.report.ts` (5 tipos de estudio, 8 semillas, 5 años), el sueldo medio por persona pasaba de unos 600 € semanales a 1 300–1 400 € en cinco años. La causa era la fama (+80 %), sumada al coste de la vida y a lo que aprende cada persona. Un estudio mediocre con 5 contratados dedicaba el 91 % de sus ingresos a sueldos en el año 5, y 3 de 8 partidas acababan en rojo.

**Decisión** (solo el coste de mantener a cada persona):
- `team.salaryBase` 320 → **290**.
- `team.salaryPerLevel` 140 → **125**.
- `economy.salaryFame` 0,8 → **0,55**.

Lo que no cambia:
- ingresos, préstamos, gastos de la oficina, coste de la vida, indemnización, banda de sueldos, ascensos y requisitos para contratar;
- la diferencia por nivel: un nivel 7 cuesta 2,7 veces un nivel 3.

**Descartadas:**
- 280/120/0,5: un poco más generosa, sin mejorar ningún caso difícil.
- 280/125/0,6: casi igual que la elegida.
- Rebajar solo el sueldo base: no tocaba la subida con la fama, que es la causa principal.

**Resultado** (antes → ahora):
- **Estudio mediocre con 5 contratados:**
  - acaba en rojo en 0 de 8 partidas (antes 3), con 139 k a los 5 años (antes 14 k);
  - los sueldos se llevan el 74 % de sus ingresos;
  - el mismo equipo bien llevado gana 2,9 M, así que no es rentable automáticamente.
- **Contratar 3 personas nada más poder:** 11 días en rojo (antes 30) y peor momento −2 k (antes −7 k).
- **Una partida con dos años de errores** sigue entrando en rojo y sale al rectificar.
- **Detalle completo:** `docs/ECONOMIA.md` §5.9.
- **Pruebas:** `tests/sim/staffcost.test.ts` (5; 3 fallan con los valores anteriores).

## D-222 — Oficinas mucho más grandes, capacidad por edificio y salas con paredes [AUTÓNOMA, pedida por el titular]
**Fecha:** 2026-12-29 · **Estado:** [AUTÓNOMA] (petición del titular «Oficinas grandes, plantas y salas»; valores y alcance revisables cuando juegue)

**Problema:** mudarse no se notaba (el edificio propio era 29×19), no había paredes interiores y la oficina no podía parecer una empresa real.

**Decisión:**
- **Edificios:**
  - estudio 17×13 → **20×15**;
  - sede 23×17 → **30×22**, de 10 a **12** personas;
  - edificio propio 29×19 → **40×28**, de 14 a **20** personas;
  - el cuarto no cambia (12×9, 3 personas);
  - mismos precios y alquileres.
- **Partidas guardadas:** su edificio crece al cargar (esquema 19, crece hacia delante como en una mudanza; ningún mueble se mueve).
- **Capacidad:** la ventana del equipo y la contratación dicen cuántas personas caben y qué edificio viene después, con su capacidad. Sigue haciendo falta una mesa libre por persona.
- **Salas** (desde el estudio):
  - un tipo (8: desarrollo, reuniones, dirección, investigación, descanso, servidores, diseño y pruebas, recepción) y una caja guardada en `office.rooms`;
  - paredes y puerta como piezas normales (`wall_partition`, `wall_glass`, `door_frame`), colocadas como una zona lista;
  - dos salas pueden compartir pared, y la del edificio cierra la sala;
  - las comprobaciones del editor garantizan que toda sala tiene entrada.
- **Sin bonificaciones:** cada sala dice lo que tiene y lo que le falta, pero no da ninguna ventaja (el titular no quiere bonificaciones artificiales sin un sistema detrás).
- **Rendimiento:** todas las paredes se dibujan en una malla (más una para el cristal).

**Descartadas:**
- Habitaciones como entidad aparte con su propia geometría: un segundo sistema de colisiones y de edición.
- Paredes a altura completa: tapan el interior desde la cámara isométrica.
- Varias plantas: queda como [FUTURO] (segunda cuadrícula, rutas entre plantas y cámara por planta).

**Detalle:** `docs/OFICINAS.md`.

**Pruebas:**
- `tests/sim/rooms.test.ts` (17);
- `tools/e2e/rooms.cjs` (14 comprobaciones, en `run-all.sh`).

> **Actualización (D-223):** el titular pidió quitar las salas con paredes. Siguen los edificios grandes y la capacidad; las salas, las paredes y las puertas salen del juego (`rooms.test.ts` y `rooms.cjs` retiradas con ellas).

## D-223 — Fuera las salas con paredes; las zonas se quedan [AUTÓNOMA, pedida por el titular]
**Fecha:** 2026-12-29 · **Estado:** [AUTÓNOMA] (nota del titular «quitar las paredes y el tema de las zonas»; aclarado con él: **solo salas y paredes**)

**Decisión:**
- Se quitan las salas (D-222), las paredes interiores (`wall_partition`, `wall_glass`) y las puertas (`door_frame`): el catálogo, la pestaña «Salas» de Decorar, el comando `remove_room`, las comprobaciones `room_overlap` y `door_on_wall`, su dibujo y sus textos.
- **Se quedan:** las zonas listas (kits), las distribuciones y las etiquetas de zona; los edificios grandes y la capacidad de D-222.
- **Partidas guardadas** (esquema 19 → **20**): las paredes y puertas que hubiera (colocadas o guardadas) se retiran y **se devuelve lo que costaron** (40, 75 y 60 € cada una), con una línea en el diario y en las cuentas del año. Se borran `office.rooms` y el historial de deshacer de Decorar (podía contener paredes). Una partida sin paredes no cambia.
- Los nombres de las piezas siguen en los textos para que las líneas antiguas del diario se lean bien.

**Pruebas:** `tests/sim/officeCapacity.test.ts` (8: las de capacidad que había en `rooms.test.ts` y las de la migración 19 → 20, con una partida v19 completa que carga y juega).

## D-224 — Los juegos a la venta, siempre a la vista [AUTÓNOMA, pedida por el titular]
**Fecha:** 2026-12-29 · **Estado:** [AUTÓNOMA] (nota del titular: ver en la pantalla de juego los juegos que se están vendiendo y el dinero que dejan)

**Decisión:**
- **Ordenador, tableta y móvil en horizontal amplio:** una tarjeta pequeña en la esquina inferior derecha de la oficina: «A la venta (N)», el total de la semana y los tres juegos que más dejan, con su dinero de la última semana, una flecha si sube o baja y lo que llevan en total. Debajo, «Y N más» si hay otros. Toda la tarjeta es **un solo control** (no suma botones a la barra): tocarla abre la lista de tus juegos.
- **Móvil (vertical, o pantallas bajas):** una sola línea de texto encima de los botones de abajo, por ejemplo «A la venta: Kart Mania, 2238 €/sem. · y 1 más (2420 €/sem. en total)». No es un control. Va abajo porque arriba salen los avisos (en la primera versión, debajo de la barra superior, se pisaba con ellos).
  - **Cambiado el 2026-12-31 (0.52.0, nota del titular con captura del iPhone: «el panel de a la venta está mal»):** la línea era una franja de texto con cifras que cruzaba toda la oficina, sin las líneas ni las tendencias de G2 (D-233). Ahora es una **píldora compacta**, tan ancha como lo que dice: cada juego con su nombre, su línea de ventas y una flecha (dos juegos en horizontal, uno en vertical), luego «y N más» y el total de la semana. Sigue sin ser un control (las barras del móvil mantienen sus 6) y mide como mucho 48 px. Para verla entera, la sección Juegos.
- Cuenta todo el dinero del juego en la semana: ventas en casa, cola, actualizaciones, adaptaciones y ventas en otros países.
- Se aparta mientras hay cualquier ventana abierta y en Decorar. Los textos se parten en líneas, nunca se cortan con «…» (también con el texto al 130 %).
- **Descartado tras medirlo:** la primera versión (plegable, con cada juego como botón) suponía 7 controles en la barra del móvil (el límite es 6), botones de 36 px (mínimo 44) y textos cortados al 130 %. Lo detectaron `uxgoals`, `b7` y la auditoría.
- Simulación: `salesBoard.ts` apunta el dinero de la semana en cada resultado (`weekRevenue`, `prevWeekRevenue`, `weekDay`; campos opcionales, sin migración) y `sellingNow()` lo lee. No cambia la economía (probado: misma semilla, mismo dinero).

**Pruebas:** `tests/sim/salesBoard.test.ts` (5); `tools/e2e/sales.cjs` (15, en `run-all.sh`): un solo control sin botones dentro, posición, que no pise la barra de abajo, que abra tus juegos y que se aparte con ventanas y en Decorar; en el móvil, vertical y horizontal: que sea texto, encima de los botones, sin pisar avisos, sin cortes y de 48 px como mucho.

## D-225 — Los juegos venden y dan dinero durante más tiempo [AUTÓNOMA, pedida por el titular]
**Fecha:** 2026-12-29 · **Estado:** [AUTÓNOMA] (nota del titular; valor revisable cuando juegue)

**Decisión:** la cola de ventas tras las diez semanas de lanzamiento se apaga más despacio: **0,93 → 0,965 por semana** (vida media de 10 a 19 semanas). El lanzamiento no cambia.

**Medido** (`tools/sim-runner/salesLife.report.ts`, 8 semillas × 5 años, 9 estrategias; tabla en `docs/ECONOMIA.md` §5.10):
- un juego vende de media **~84 semanas** (antes ~56); los que terminan, ~100 (antes ~60);
- la cola pasa del 17 % al ~28 % de las unidades;
- dinero por juego +9 % a +18 %; dinero al año 5 **+12 % a +23 %** (el estudio de encargos no cambia);
- primer año casi igual (+3 %); menos carreras en números rojos (estrategia «imperio»: 6 → 4 de 8);
- no-dominancia: grandes producciones, adaptaciones y la «gran idea» quedan igual o mejor que antes.

**Descartadas** (medidas): alargar también el lanzamiento y bajar el público para no subir el total (0,80 / 0,08 × 0,96 / 780 y variantes). Retrasaba el dinero de los juegos grandes: las grandes producciones perdían casi siempre (media −31 % frente a −22 %) y la «gran idea» rozaba su límite de no-dominancia.

**Riesgo:** la economía a largo plazo es algo más generosa (Q-015). Si al jugar sobra dinero, el ajuste natural es la cola (`tailShare`) o los costes fijos de los edificios grandes.

**Pruebas:** `tests/sim/world.test.ts` («venden un poco tras el lanzamiento y luego paran») ahora exige que el juego **siga vendiendo** a las 60 semanas (antes exigía que hubiera parado) y que pare antes de 130; el resto de comprobaciones, igual.

## D-226 — Sin editorial al crear un juego [AUTÓNOMA, pedida por el titular]
**Fecha:** 2026-12-29 · **Estado:** [AUTÓNOMA] (nota del titular «editoriales no tiene sentido»; aclarado con él: **quitar la opción**)

**Decisión:**
- El plan del juego ya no ofrece editoriales (adelanto a cambio de parte de las ventas): se quitan el bloque, sus páginas, la línea del resumen y su ayuda.
- **Se quedan:** los encargos de clientes y la recompra de derechos, que no son la misma idea.
- Los tratos que ya tenía una partida se respetan hasta el final (la simulación conserva `deals.ts`; el simulador de carreras también lo usa).

**Pruebas:** `tools/e2e/deals.cjs` reescrita (7): el plan no ofrece editoriales, ni al principio ni con todo desbloqueado; un trato antiguo sigue pagando el adelanto y los resultados dicen lo que se quedó la editorial.

## D-227 — El segundo equipo, claro [AUTÓNOMA, pedida por el titular]
**Fecha:** 2026-12-29 · **Estado:** [AUTÓNOMA] (nota del titular: «pulir lo del segundo equipo, no lo veo claro»)

**Problema:** los dos equipos estaban plegados bajo «Más: reuniones, quién hace qué, dos equipos»; la explicación solo hablaba de encargos y cuidados (también puede hacer otro juego o investigar); y hasta tener a alguien en el segundo equipo nada decía que existía.

**Decisión:**
- **Ventana del equipo:** «Dos equipos» a la vista (fuera de «Más»), con una frase de cómo funciona y dos columnas: cada equipo, quién está y qué hace ahora («Hace "Kart Uno"», «Encargo de Nubo», «Libre», «Sin gente»). Tocar a una persona la pasa al otro equipo (flecha → / ←).
- **El siguiente paso, siempre dicho:** «Paso 1: pasa al menos a una persona…», «Paso 2: empieza un juego…», o los botones **«Darle un juego»** y **«Darle un encargo (N)»** cuando el segundo equipo está libre.
- **Panel del proyecto:** con los equipos desbloqueados y nadie en el segundo, «¿Hacer dos cosas a la vez? Forma un 2.º equipo» lleva a esa sección.
- **En el móvil vertical** las columnas se pliegan bajo una línea de estado («Principal: 3 · Segundo: 1 (encargo)») que se recuerda abierta o cerrada; el siguiente paso queda siempre fuera del pliegue. Sin pliegue la ventana medía 2,1 pantallas (límite 1,5). En pantallas más anchas se ve abierta.
- Las personas son botones de 44 px.
- Sin cambios en la simulación.

**Pruebas:** `tools/e2e/teams2.cjs` ampliada (15: sección visible sin abrir nada, columnas, primer paso, mover, «Darle un juego»); `twogames.cjs` y `b6.cjs` siguen en verde.

## D-228 — La oficina nueva llega amueblada [AUTÓNOMA, pedida por el titular]
**Fecha:** 2026-12-30 · **Estado:** [AUTÓNOMA] (nota del titular: «al mudarnos de oficina déjala decorada guay, que se muden los muebles pero que ya haya por ejemplo en la segunda 2 mesas, la otra 4»)

**Decisión:**
- Al mudarse, los muebles del estudio vienen como siempre (o se guardan o venden, a elección del jugador). Además, el edificio nuevo trae sus puestos ya montados en el suelo nuevo, gratis:
  - estudio: **2 mesas** más;
  - sede: **4**;
  - edificio propio: **6**.
- Cada mesa viene con ordenador y silla básicos. Se colocan por parejas, enfrentadas.
- No pisan nada de lo que ya había ni bloquean el paso. Mismo resultado con la misma partida.
- La ventana de mudanza lo dice: «Viene amueblada: 2 puestos de trabajo más. Tus muebles vienen contigo». El libro de cuentas lo anota.

**Medido y descartado:**
- **Mesas más un rincón de descanso y una sala de reuniones** (primera versión):
  - un estudio medio acababa el año 5 con un 5–7 % más de dinero;
  - comprar esas zonas justo después de mudarse dejaba de ser una decisión.
- **Una planta y una lámpara por pareja:** daban al edificio un estilo propio, porque dos lámparas ya convertían el estudio de ladrillo en «industrial». El estilo debe seguir siendo cosa del jugador (D-072).
- **Solo mesas:** dentro del ruido del simulador (dinero al año 5 entre −6 % y +1 % según la estrategia, en 6 semillas).

**Pruebas:**
- `tests/sim/welcomeOffice.test.ts` (8): 2/4/6 mesas; lo viejo no se mueve; todo en el suelo nuevo y transitable; gratis; con ordenador y silla; también si se guardan o venden los muebles; determinista; sin estilo propio.
- Cuatro pruebas de mudanza exigían que la oficina no ganara nada al mudarse. Ahora exigen que lo antiguo quede idéntico y que se añadan exactamente las piezas del edificio.
- `officeZones` vacía también las mesas nuevas para probar las zonas sobre suelo libre.
- `tools/e2e/expansion.cjs` +2 comprobaciones.

## D-229 — Las ideas del equipo, donde se elige el juego [AUTÓNOMA, pedida por el titular]
**Fecha:** 2026-12-30 · **Estado:** [AUTÓNOMA] (nota del titular: «en la pantalla de crear juego lo de las ideas no sé si tiene mucho sentido, dale una vuelta y cámbialo»)

**Problema:**
- Las ideas tenían su propia página al final de «Contenido», después de elegir el tema y las funcionalidades.
- Al tocar una, el tema cambiaba en silencio varias páginas atrás.
- No decían qué cambiaban («Alex lleva días dándole vueltas…») ni qué costaba seguirlas.

**Decisión:**
- Las ideas pasan al paso del tema («El juego»), encima de los temas. Cada idea dice primero qué fija («Cocina caótica con Personalización», o «Más tiempo para pulir y probar»), luego quién la tuvo y cómo.
- Tocarla elige su tema y su funcionalidad; tocarla otra vez la deja.
- Una línea dice lo que supone: «Seguir una idea hace el juego más ambicioso: puede salir mejor, pero lleva un 12 % más de trabajo. Si cambias el tema o quitas su funcionalidad, dejáis de seguirla».
- El tema y la funcionalidad de cada idea llevan una bombilla «Idea de Alex», para que se vea al elegirlos.
- El resumen dice «sigue una idea del equipo».
- Sin cambios en la simulación: mismo efecto (+0,3 de techo, +12 % de trabajo) y la misma medición de no-dominancia.

**Pruebas:** `tools/e2e/collection.cjs` +2 comprobaciones (en el paso del tema, con bombilla, y diciendo qué fija y qué cuesta).

## D-230 — Investigación: un mapa, y el laboratorio investiga solo [AUTÓNOMA, pedida por el titular]
**Fecha:** 2026-12-30 · **Estado:** [AUTÓNOMA] (nota del titular: «haz como un mapa de las investigaciones, rollo esquema que vas desbloqueando; que cueste dinero pero no tiempo, que se pueda hacer mientras desarrollas juegos»)

**Antes (D-091):**
- Investigar era trabajo del equipo, como un encargo.
- Con un juego en marcha, solo podía hacerlo el segundo equipo; sin él, había que esperar a terminar.
- La ventana era una lista larga plegada en secciones.

**Decisión:**
- **El laboratorio investiga solo.**
  - El precio se paga al empezar.
  - Avanza 28 puntos de trabajo al día, sea quien sea el equipo: de 9 días las herramientas básicas a 86 la arquitectura propia.
  - No ocupa a nadie: el equipo puede hacer un juego, un encargo o un segundo juego a la vez.
  - Una investigación cada vez.
- Se mantienen el mantenimiento de las herramientas, los requisitos de experiencia, los resultados a medias y las herramientas sin uso (D-151).
- **La ventana es un mapa:**
  - una columna por rama (gráficos, IA, diseño, sonido, herramientas, producción, calidad y pruebas, y las de hardware cuando se abren);
  - cada herramienta es una casilla, en filas por nivel unidas por una línea;
  - colores: se puede investigar, ya es vuestra, bloqueada o en el laboratorio (con los días que faltan);
  - al tocar una casilla se ve qué hace, qué abre, qué necesita, lo que cuesta mantenerla y el botón.
- La barra de abajo ya no se ocupa con «Investigando…».

**Partidas antiguas:** una investigación a medias sigue en el laboratorio con lo hecho. No cambia el formato.

**Medido** (`salesLife.report.ts`, 6 semillas, 5 años; dinero al año 5, antes → después):

| Estrategia | Antes | Después |
|---|---|---|
| RS (investiga lo básico) | 2,41 M | 2,31 M |
| RN (los mismos juegos sin investigar) | 2,71 M | 2,71 M |
| FR | 2,45 M | 2,43 M |
| TG | 1,49 M | 1,58 M |
| TT | 1,01 M | 1,07 M |
| HE | 0,80 M | 0,83 M |
| ECB («buena gestión», investiga mucho) | 2,64 M | **3,81 M** (+44 %, 24,7 → 28,3 juegos) |

- Investigar lo básico sigue sin ser obligatorio: RS no supera a RN.
- Quien investiga mucho gana tiempo: ya no para al equipo.
- No se han tocado los precios: es lo que pide la nota.
- Si el titular lo ve demasiado generoso, la palanca es el precio de las herramientas grandes o los 28 puntos al día.

**Pruebas:**
- `tests/sim/research.test.ts`: la prueba «solo con segundo equipo» se sustituye por la regla nueva (empieza junto a un juego sin segundo equipo, todo el equipo sigue en el juego, mismos días con 1 o 4 personas, una a la vez) y una partida 0.45 con una investigación a medias.
- `tools/sim-runner/careers.ts`: las estrategias investigan cuando el laboratorio está libre.
- e2e: `research.cjs` reescrita (mapa, detalle, empieza junto a un juego, días, la barra queda libre, herramienta sin uso); `tree.cjs`, `b5.cjs` y `economy.cjs` adaptadas al mapa.

## D-231 — Elecciones con peso al crear un juego [AUTÓNOMA, pedida por el titular]
**Fecha:** 2026-12-30 · **Estado:** [AUTÓNOMA] (nota del titular: «más importancia a la hora de hacer elecciones en crear juegos»)

**Medido antes de tocar nada** (`tools/sim-runner/choices.report.ts`, nuevo: la misma partida y el mismo mercado para cada plan, 10 semillas):
- **Con peso real:**
  - el enfoque (desviarse 0,25 del ideal: −0,6 de nota y −16 000 €);
  - una funcionalidad que encaja (+0,6 y +18 000 €);
  - el precio;
  - los días (para un estudio de una persona).
- **El público y la dirección creativa** casi no cambiaban nada, o solo restaban:
  - en una carrera de 2 años frente a no elegir nada: familias + accesible −4 %, exigentes + profunda −31 %, experimental −29 %;
  - «Sin dirección especial» ganaba siempre. Era una decisión hueca.

**Decisión: cada público es un mercado distinto y cada dirección, una apuesta con coste y premio.**

| Elección | Antes | Ahora |
|---|---|---|
| Familias | compradores ×1,06 | **compradores ×1,15**, precio justo ×0,88, ventas largas ×0,8; siguen sin perdonar fallos ni complicaciones |
| Jugadores exigentes | compradores ×0,8 | compradores ×0,75, **precio justo ×1,3**, **ventas largas ×1,3**; premio por el 8: +0,25 → **+0,5** |
| Accesible | trabajo −8 %, techo −0,35, ×1,04 | **trabajo −20 %**, techo −0,3, ×1,08, **fallos ×0,85** |
| Profunda | trabajo +20 %, techo +0,25, ×0,88 | trabajo +25 %, **techo +0,4**, ×0,88, **ventas largas ×1,2**, **fallos ×1,3** |
| Experimental | techo −1,0…+0,7, ×0,8, culto con 8 (×1,4) | **techo −1,2…+1,4**, ×0,92, fallos ×1,1, **culto con 7,5 (×1,8)** |

**Pantalla de crear juego:**
- Cada casilla de público y dirección lleva sus efectos, calculados con los mismos números de la simulación: ▲ lo que ganas, ▼ lo que cuesta, ◆ la apuesta. Por ejemplo, «▲ Precio que aceptan +30 %» o «▼ Trabajo +25 %».
- El resumen final añade «Lo que os jugáis».
- Las descripciones se han reescrito.

**Resultado** (dónde gana cada una, medido):
- **Plazo justo** (una persona, juego pequeño, 35 días): accesible es la mejor (+0,17 de nota y +1900 €); profunda, la peor (−0,6 y −5300 €).
- **Tiempo de sobra** (equipo de 3, juego mediano, 105–120 días): profunda gana a accesible.
- **Exigentes + profunda a 19,99 €** con un equipo capaz: +14 000 € (antes −19 000 €). Para un estudio de una persona con prisas sigue perdiendo.
- **Familias:** a precio completo pierden; con su precio (14,99 o 9,99 €) empatan o ganan. Ganan sobre todo en los temas que gustan a las familias (+0,3 de nota por punto de afinidad).
- **Experimental:** en una carrera, de −21 % a +13 % según la partida (media −3 %). Es una apuesta de verdad.
- **Carreras de 2 años frente a no elegir nada** (prueba existente D-086, sin cambiar sus límites): familias + accesible +1 % (entre −9 % y +8 %), exigentes + profunda en karts a 9,99 € −12 %, experimental −3 %. Ninguna domina y todas pueden salir peor.
- **Las estrategias que no eligen público ni dirección no cambian** (`salesLife`: idénticas al céntimo).

**Pruebas:**
- `tests/sim/choices.test.ts` (6): efectos de cada público; fallos de cada dirección; profunda gana a accesible con tiempo y pierde con prisa; exigentes + profunda gana con equipo y pierde en solitario con prisa; las familias prefieren un precio menor; experimental tiene mucha más dispersión.
- `identity.test.ts` sigue en verde sin cambiar sus límites.
- e2e `creative.cjs` +3 comprobaciones.

## D-232 — Una opción que no se puede elegir dice por qué [AUTÓNOMA, pedida por el titular]
**Fecha:** 2026-12-31 · **Estado:** [AUTÓNOMA] (aviso del titular: «a veces no puedo seleccionar la opción 2»)

**Causa encontrada** (sonda en escritorio 1366×768, iPhone horizontal 844×390, iPad 1180×820 y móvil vertical, con seis decisiones distintas):
- El ratón, el toque y las teclas 1–9 llegan siempre al botón: nada lo tapa y los índices son correctos.
- El fallo era otro: una opción **desactivada sin explicación**. El suceso `old_game_revival` desactiva su segunda opción («actualizar») mientras el estudio está ocupado. La interfaz la dibujaba igual que las demás y el botón desactivado ignoraba el clic y la tecla en silencio.
- El mismo patrón existía en unos 21 botones desactivados de la interfaz general, que solo explicaban su motivo en un `title` (invisible en pantallas táctiles).

**Decisión:**
- **Simulación:** `resolveDecision` rechaza una opción con `disabledReason` (`option_unavailable`), aunque llegue por otra vía. La decisión sigue pendiente.
- **Decisiones:** la opción no disponible se ve distinta (borde discontinuo, más clara), lleva «Ahora no: {motivo}» en lugar de sus pistas, y al pulsarla (ratón, toque o tecla) aparece un aviso con el motivo.
- **Toda la interfaz:** pulsar cualquier botón desactivado muestra su motivo (`data-why` o `title`) en un aviso, como mucho uno cada 0,6 s.

**Pruebas:** `tests/sim/unavailableOption.test.ts`; e2e `interactions.cjs`.
**Límite:** Chromium envía `pointerup` a los botones desactivados (comprobado). En Safari para iOS no se ha comprobado en un dispositivo real.

## D-233 — Ventas a la vista: líneas y tendencias en vez de cifras [AUTÓNOMA, pedida por el titular]
**Fecha:** 2026-12-31 · **Estado:** [AUTÓNOMA]

**Decisión:**
- **Simulación:** cada juego guarda los ingresos de sus últimas 16 semanas (`revenueWeeks`, en euros enteros, opcional: las partidas antiguas usan las dos últimas semanas). `salesTrend` compara la última semana con la media de las dos anteriores:
  - **Sube:** más de un 8 % por encima.
  - **Estable:** dentro de ±8 %.
  - **Baja:** por debajo.
  - **Se apaga:** por debajo de un tercio de su mejor semana.
  - **Recién salido:** sin historia aún.
- **Tarjeta de la pantalla de juego:** cada fila es el nombre, una línea pequeña de sus ventas y una palabra de tendencia con flecha y color. Sin euros por fila; arriba queda el total de la semana. Pulsar la tarjeta abre el panel de ventas.
- **Panel de ventas** (nuevo, en Juegos):
  - una sola cifra: lo ingresado esta semana;
  - un resumen: el más vendido, cuántos suben y cuáles pierden interés;
  - una ficha por juego con portada, tendencia, gráfico de 16 semanas y su parte de los ingresos de la semana;
  - cada ficha abre el resultado completo del juego, y «Todos vuestros juegos» lleva al catálogo, donde están todas las cifras.

**Coste del guardado:** unos +105 B por juego publicado (medido en la carrera de `history.test.ts`; su límite por producto pasa de 5250 a 5400 B, con el motivo anotado).
**Pruebas:** `tests/sim/salesTrend.test.ts` (4); e2e `sales.cjs` (19).

## D-234 — La investigación es una pantalla propia, y cuesta más [AUTÓNOMA, pedida por el titular]
**Fecha:** 2026-12-31 · **Estado:** [AUTÓNOMA]

**Pantalla:**
- Al abrir Investigación, la oficina 3D desaparece del todo: el lienzo se oculta y deja de dibujarse, y ahorra trabajo a la tarjeta gráfica mientras tanto. También se ocultan las barras.
- La pantalla es del mapa:
  - **arriba:** «‹ Volver a la oficina», el título con el laboratorio y el dinero;
  - **en el centro:** el estado del laboratorio («libre» o la investigación en curso con su barra) y el mapa de ramas, con scroll lateral si no caben;
  - **al lado** (debajo en un móvil vertical): la herramienta elegida con su botón, la especialidad, el motor y el conocimiento del estudio.
- Volver a la oficina (el botón, la ✕ o Escape) la enseña y la vuelve a dibujar.
- Los selectores de siempre se conservan, así que las pruebas y accesos existentes siguen funcionando.

**Coste** (lo pedido: que investigar siga siendo una decisión económica importante, sin duplicar costes):
- Desde D-230 el laboratorio trabaja solo y el equipo no pierde días. La mitad del coste de antes (el tiempo del equipo) había desaparecido, y la estrategia que más investiga (ECB, «buena gestión») ganaba un 44 % más.
- Ahora hay un único precio, pagado al empezar, multiplicado por `tree.labCostFactor` = **1,6**. No hay cuota diaria ni otros costes.
- Medido con `salesLife.report.ts`, 6 semillas, 5 años (nueva variable `LAB_COST`):

| Estrategia | ×1 (antes) | ×1,6 (ahora) | ×2,2 |
|---|---|---|---|
| ECB (investiga mucho) | 3,81 M | **3,23 M** | 2,99 M |
| ECD (especialista técnico) | 3,66 M | **2,94 M** | 2,51 M |
| RS (investiga) | 2,31 M | 2,32 M | 2,27 M |
| RN (mismos juegos, sin investigar) | 2,71 M | 2,71 M | 2,71 M |
| ECA (principiante) | 1,89 M | 1,89 M | 1,89 M |

- Con ×1,6, investigar con criterio sigue mereciendo la pena (ECB, +19 % sobre ×2,2), pero ya no es una ventaja absurda.
- Con ×2,2 el especialista técnico se hundía en el año 3 (272 k frente a 912 k).
- Quien no investiga no cambia.

**Pruebas:**
- `research.test.ts` y `researchTree.test.ts` comprueban el precio con el factor.
- e2e `research.cjs` (+3): pantalla completa sin oficina ni barras, botón de volver, la oficina vuelve.
- `tree`, `b5`, `economy`, `hardware`, `b6` y `uxgoals` (158/158, incluidas las medidas en vertical) en verde.

## D-235 — Decisiones de reparto durante el desarrollo, según el juego [AUTÓNOMA, pedida por el titular]
**Fecha:** 2026-12-31 · **Estado:** [AUTÓNOMA]

**Qué había:**
- Al empezar: la gran idea.
- Problemas y oportunidades: funcionalidad con problemas, prototipo, propuesta del equipo, idea a mitad, deuda técnica, retraso.
- Al terminar: el plan de pulido.

Faltaban el **reparto del esfuerzo** y la **recta final** (pulir o terminar), y nada dependía del tipo de juego.

**Decisión** (`src/sim/systems/tradeoffs.ts`): dos momentos nuevos.
- **«Dónde ponemos el esfuerzo»** (`focus_split`, entre el 12 % y el 42 % de la producción): gráficos o jugabilidad, historia o duración, sonido o arte, optimización o novedades. Opciones: un lado, el otro o repartir (un poco de cada, sin perder nada, pero con un 8 % más de trabajo).
- **«Recta final»** (`final_stretch`, entre el 70 % y el 93 %): más contenido o cerrarlo ya, probar a fondo o arriesgar y acabar antes. Opciones: un lado, el otro o seguir el plan.

**Qué pareja se pregunta depende del juego:**
- lo que miran sus jugadores (`stresses` del tema);
- su familia: historia en fantasía, aventura, misterio e historia; controles y rendimiento en deportes; novedades en experimentales y humor;
- sus plataformas: una portátil pide optimización y luce menos los gráficos;
- el presupuesto por día y el dinero del estudio: con poco, terminar antes pesa;
- el tamaño: un juego pequeño no gana con más contenido; uno grande, sí.

Se elige la pareja en la que los dos lados importan (un dilema de verdad). La pregunta del juego anterior se aparta, aunque sea del mismo género.

**Consecuencias reales:**
- **Lo que se gana:** techo de calidad (mucho más si lo pide el género), lo que ven los críticos en ese aspecto (`aspectMods`, que se suma al perfil de las reseñas), interés antes del lanzamiento (unos gráficos que lucen; un juego conocido por algo), menos fallos (optimización y pruebas) o menos trabajo y fecha adelantada (terminar antes).
- **Lo que se pierde** pesa el 55 % de una ganancia completa.
- **Incertidumbre:** la ganancia cae entre ×0,6 y ×1,4 según la partida (fijada por la semilla). La habilidad del mejor del equipo en ese campo la hace más probable y suaviza lo que se pierde. La pista «◆ Resultado incierto» aparece si nadie domina el campo.
- **Pantalla:** cada opción muestra ▲ lo que gana (verde), ▼ lo que cuesta (rojo), ★ «importa mucho en este juego» (amarillo) y ◆ la incertidumbre (morado). Después, el historial cuenta si salió mejor o peor de lo esperado.

**Ritmo** (sin ventanas constantes):
- **Una por juego** (un juego grande puede tener las dos), y la etapa cambia de un juego a otro.
- **Desde el segundo juego.**
- Tienen su propio cupo: no quitan sitio a los problemas reales, que siempre van antes, y respetan 4 días de separación con cualquier otra pregunta.

**Medido con el detector de decisiones** (12 semillas, escenarios nuevos con un juego ya publicado: piratas con 4 personas, robots con 3, una persona con poco presupuesto, veterano):
- `final_stretch`: **compromiso en los cuatro**.
- `focus_split`: **contextual**, es decir, compromiso en tres y una opción dominante en el veterano. En su juego pequeño de cocina gana centrarse en lo que piden los jugadores, y repartir cuesta demasiado trabajo.
- Ninguna opción gana siempre:
  - en piratas gana repartir (historia y contenido importan los dos);
  - con poco presupuesto, un lado concreto;
  - en la recta final, a veces el contenido y a veces terminar antes.

**Guardado:**
- Campos opcionales nuevos en el proyecto: `tradeoffs`, `aspectMods` y `lastTradeoffDay`. Al compactar la historia se borran los dos últimos.
- Las partidas antiguas funcionan sin migración.
- El guardado crece unos 280 B por juego; el límite de `history.test.ts` pasa de 5400 a 5700 B, con la medida anotada.

**Pruebas:**
- `tests/sim/tradeoffs.test.ts` (5): la pareja depende del juego y todas aparecen en algún juego; una vez por juego y desde el segundo; consecuencias distintas por opción; las reseñas lo reflejan; terminar antes adelanta la fecha; azar por semilla; no se repite en el juego siguiente; sobrevive a guardar y cargar.
- Los momentos existentes siguen saliendo (`features`, `debt`, `pacing037` en verde).

**Riesgo:** dos pruebas de carrera quedan justo por debajo de su umbral tras el cambio (ver G5 en el ROADMAP).
- `r017` «funcionalidades mal elegidas pierden dinero». Medido con 36 semillas, antes de G4 la diferencia ya era solo del −1,3 % (dentro del ruido de una carrera, ±10–20 %); después, +0,3 %.
- `staffcost`: 0,598 frente a 0,6.

No se han cambiado sus expectativas.

## D-236 — Actividades (minijuegos) durante el desarrollo [AUTÓNOMA, pedida por el titular]
**Fecha:** 2026-12-31 · **Estado:** [AUTÓNOMA]

**Pedido:** actividades cortas mientras se hace un juego, que cambien según el juego y el equipo, con efectos moderados, sin ventanas constantes, con ratón y táctil, y fáciles de ampliar. Se empieza por tres.

**Decisión** (`src/sim/systems/activities.ts`, pantalla en `gameUI.ts`):

**Cómo llega una actividad.** El mejor del equipo en el campo la propone: sale un aviso («Alex ha juntado al equipo… Toca el juego para unirte.») y la píldora del juego de abajo muestra una línea que late, «Lluvia de ideas · toca para unirte». **No para el juego, no abre ventanas y no añade ningún botón** a las barras (D-212: con un juego en marcha, como mucho 6 controles en el móvil y 8 en el ordenador).
- **Tocar esa línea** abre la actividad y pausa el juego mientras dura.
- **El resto de la píldora** abre el panel del juego como siempre. Arriba del panel aparece la actividad con «Unirme» y «Que lo hagan ellos». Una primera versión llevaba toda la píldora a la actividad: durante cuatro días no se podía abrir el panel del juego, y tres pruebas del navegador lo detectaron.
- **«Que lo hagan ellos»** (en la actividad o en el panel) la deja al equipo.
- Si nadie hace nada, el equipo la hace solo a los 4 días.

Primero se probó una tarjeta con dos botones arriba a la derecha. La prueba de objetivos de interfaz (`uxgoals`) la rechazó: sumaba dos controles a las barras en todos los tamaños. Por eso pasó a la píldora.

**Las tres actividades** (cada puzzle se construye a partir del juego, con la semilla de la partida):

1. **Lluvia de ideas** (creatividad, del 5 % al 40 % de la producción).
   - Seis ideas: las cinco con más valor para *este* juego (lo que piden los jugadores de su tema, su familia, la plataforma, si es secuela o grande) y una trampa («copiar el juego de moda»).
   - Se eligen dos.
   - **Efecto:** techo de calidad (centrado: un resultado medio cambia poco) y los aspectos elegidos se notan en las reseñas.
2. **Programación y bugs** (técnica, del 30 % al 85 %).
   - Ordenar los cuatro pasos del bucle principal de su género (carreras, aventura, puzle, simulación o acción).
   - Encontrar las dos líneas con error entre cinco.
   - **Efecto:** menos fallos nuevos, código más limpio (deuda técnica) y un poco de calidad.
3. **Pruebas con jugadores** (diseño, del 60 % al final).
   - Cinco comentarios sacados del estado real del juego: muchos o pocos fallos, «no sé qué hacer» si se aleja de su público, sus aspectos débiles, la dificultad y una petición sin importancia.
   - Hay tiempo de arreglar dos.
   - **Efecto:** calidad, menos fallos si se eligió el de fallos, y el aspecto arreglado.

**Efectos moderados:**
- **Un buen resultado** es una ventaja pequeña: en las pruebas, como mucho unas décimas de techo de calidad.
- **Un mal resultado** cuesta algo de tiempo (+2 % del trabajo restante) o deja un pequeño problema. La habilidad del equipo suaviza las penalizaciones.
- **El equipo solo** saca un resultado medio para su habilidad (0,40 con habilidad 5, 0,535 con 8), con una suerte fija para cada juego y actividad. Nunca baja de «regular», así que nunca hace perder tiempo por algo que nadie eligió. Está calibrado para ser casi neutro: lo que cuenta es unirse y jugar bien.
- **Un experto** (7 o más en el campo) señala una buena respuesta con una pista.
- La pantalla del resultado lo dice («ganar no asegura el éxito, perder no arruina el juego») y enseña cuál era la mejor respuesta.

**Ritmo:**
- Por juego: 1 en los pequeños, 2 en los medianos, 3 en los grandes, todas distintas.
- Al menos 6 días entre una y otra, y nunca encima de una pregunta abierta.
- Primero las que no se han hecho en este juego, luego las que no se hicieron en el anterior.
- Ninguna mientras la guía enseña el primer juego. Sus consejos posteriores (reseñas, decorar, contratar) no las bloquean.

**Ampliable:** cada actividad es una definición (`ActivityDef`: cuándo encaja, cómo se construye el puzzle, cómo puntúa una respuesta y qué hace la puntuación), más sus textos y su pantalla. El puzzle son datos planos en el estado; la pantalla solo envía la respuesta (`play_activity`, `skip_activity`).

**Guardado:**
- Campos opcionales nuevos: `activity` y `lastActivity` en la partida; `activities` y `lastActivityDay` en el proyecto.
- Las partidas antiguas funcionan sin migración.
- Una actividad abierta sobrevive a guardar y recargar (probado en e2e).

**Medido** (`salesLife.report.ts`, 6 semillas, 5 años, con `NO_ACT=1` para compararlo sin actividades; en las carreras simuladas el equipo las hace solo):
- Dinero al año 5: entre −3 % y +8 % según la estrategia, de media +2 %. Está dentro del ruido de una carrera, y encaja con «un equipo hábil ayuda un poco».
- Solo encargos: sin cambio.
- Se probaron dos calibraciones del equipo más: con la más generosa, +3 % de media; con la más tacaña, −4 %. El ruido entre carreras (±10–20 %) pesa más que la diferencia entre ellas.

**Pruebas:**
- `tests/sim/activities.test.ts` (7): ritmo; nada durante la guía del primer juego; no para el juego; puzzles que dependen del juego; jugar bien o mal tiene un efecto pequeño y medible; pistas; el equipo; guardado y partidas antiguas; registro.
- `tools/e2e/activities.cjs` (57 comprobaciones, escritorio e iPhone horizontal): aviso en la píldora sin ventana ni control nuevo, días que pasan, ratón, toque y teclas, resultado, volver, unirse desde el panel del juego, dejarlo al equipo, recargar.

**Arreglos hechos por el camino:**
- `record()` ya no deja `projectId: undefined` en el registro: el estado queda como JSON plano, igual que al guardarlo.
- Los modificadores redondeados nunca valen `-0`.
- Los campos de actividad se borran al compactar la historia de los juegos antiguos.
- Límites de tamaño del guardado (`history.test.ts`): por juego, 5700 → 6000 B (medido 5863 B; cada actividad deja su línea en el registro y sus modificadores); «industria», 9 → 10 KB (medido 8,6–9,0 KB **sin** actividades y 8,7–9,7 KB con ellas, por algún premio y nota de la comunidad más).

**Riesgo: seis pruebas fallan por poco** tras el cambio. Ninguna prueba de las actividades falla; son pruebas de carrera o de comparación que cambian con cualquier número aleatorio nuevo:

| Prueba | Resultado | Umbral |
|---|---|---|
| `r017` | 1,454 M | < 1,442 M |
| `staffcost` | 0,573 | > 0,6 |
| `roles` | 6,267 | > 6,283 |
| `scope` | 67,7 | < 66,8 |
| `platforms`, ratio multiplataforma | 1,250 | > 1,3 (3 semillas) |
| `platforms`, portar a todo | 1,544 M | < 1,515 M (10 semillas) |

Medido con más semillas, el resultado es el mismo **con y sin actividades**:
- **probador** (24 semillas): +0,13 en los dos casos;
- **añadir con el plan justo** (24 semillas): gana en los dos casos;
- **exclusiva a ciegas** (10 semillas): pierde en los dos casos (0,88 y 0,84);
- **portar a todo:** cada semilla va de 0,73 a 1,35. Con tres calibraciones distintas dio 1,10, 1,14 y 1,03 sin actividades: es ruido, no un efecto de las actividades.

En el juego comparado (multiplataforma frente a PC), ahora las dos versiones tienen la misma suerte y el mismo resultado. Aun así, sus notas se separan 0,2 por el cambio de los demás números aleatorios.

No se han cambiado sus expectativas (ver Q-017).

## D-237 — Añadir con prisa cuesta, y una función que no encaja no paga su trabajo [CONFIRMADO: propuesta A de Q-018]
**Fecha:** 2026-12-31 · **Estado:** [CONFIRMADO] (el titular: «aplica la propuesta A en las dos mecánicas»)

**Por qué:** al medir con 30 semillas (Q-017) dos mecánicas no hacían lo que prometían, ni en 0.51.0 ni en 0.52.0 (Q-018).

**1. Añadir una función a mitad de desarrollo** (`moments.ts`, momento `scope_idea`; `features.ts`):
- **Plan justo.** Se considera justo si, tras añadirla, quedaría menos de una cuarta parte del plan para pulir y arreglar fallos (o ya no se llega a la fecha). Entonces «añadir» es un sprint forzado: fallos ×1,3 durante el resto del proyecto, y todo el equipo −18 de energía y −4 de ánimo. La opción lo dice antes de elegir: «Sin tiempo para pulir: más fallos y cansancio».
- **Con más tiempo.** La semana extra cuesta más expectación: ×0,6 (antes ×0,9).
- **Medido** (30 semillas, juego pequeño de piratas, €/día):

| Plan | No añadir | Añadir | Añadir con una semana más |
|---|---|---|---|
| Justo (30 días) | 63 | **48** (antes 67) | **134** (antes 139) |
| Holgado (42 días) | 110 | **171** | **162** (antes 166; −5,3 % frente a añadir) |

Cada respuesta tiene su caso: con prisa, añadir pide tiempo; con tiempo de sobra, añadir sin más; y no añadir evita el riesgo y la espera.

**2. Funciones que no encajan con el tema** (`features.ts` `fitScale`, `market.ts`, `reviews.ts`):
- **Encaje bueno** (0,5 a 1): aporta igual que antes (del 75 % al 100 % de su atractivo).
- **Encaje neutro** (0): aporta el 20 % de su atractivo (antes el 50 %), y crece hasta el 75 % con encaje 0,5.
- **Fuera de lugar** (encaje negativo): resta un poco (hasta −30 % de su atractivo).
- **La crítica lo nota.** El resultado nombra la función («La crítica nota la historia metida con calzador en un juego de karts»). Un crítico puede citarlo, y la novedad que ven baja (−0,6 en innovación por cada una). Al crear el juego, «No pega con el tema» sale en todas las que restan (antes solo desde −0,3).
- **Medido:** tres funciones a ciegas en carreras de karts de 4 años ya no compensan su trabajo; la prueba con 30 semillas pasa (antes daban 1,01× el dinero). Un juego ambicioso bien planeado (las dos funciones encajan, granja espacial) da 1,11× el juego normal, una apuesta justa. Con una segunda función neutra (personalización en piratas) da 0,88×.

**Pruebas:** `scope` (respuesta según el plan; aviso y sprint forzado), `features` (escala de encaje, función fuera de lugar, la crítica lo nota), `r017` y `ambition`. La prueba de ambición usaba piratas con personalización como plan «bien planeado». Con esta regla esa función es neutra, así que el plan pasa a la granja espacial y se añade una comprobación nueva: la función neutra no compensa. No se ha quitado ninguna comprobación.

## D-238 — Fans: la comunidad del estudio, a la vista y con peso en la progresión [AUTÓNOMA, pedida por el titular]
**Fecha:** 2027-01-01 · **Estado:** [PROPUESTA] implementada, pendiente de que el titular la juegue

**Pedido del titular:** un contador de fans que empiece en 0 y crezca con los juegos según su calidad, ventas, críticas, género, márketing y recepción; que no sea un número decorativo ni las unidades vendidas; visible y con animación; compatible con partidas anteriores.

**Diseño:** los fans **son** la comunidad que ya existía (D-096, `company.community.members`), no un segundo contador que compita con ella. Cambia cómo llegan, cómo se van, lo que hacen y cómo se ven.
- **Cómo llegan** (`community.ts`): cada semana de lanzamiento, `ritmo × compradores^0,8`. El ritmo se fija al publicar, cuando se conocen las críticas: calidad × género × márketing × pulido × ánimo de la comunidad (× banda sonora propia, × 0,25 si el juego es de un cliente).
  - Calidad: `2,2 × ((nota − 4) / 6)²`. Un 6 trae pocos, un 9 unas seis veces más, y por debajo de 4 ninguno.
  - Exponente 0,8: el doble de ventas no es el doble de fans.
  - Género: fantasía 1,3 … deportes 0,85. Márketing: hasta +35 % con mucha expectación. Lanzamiento con muchos fallos: ×0,7.
- **Cómo se van:** un juego malo (nota < 4,5) hace que se marche una parte (hasta el 10 %). Solo se dispersan si el estudio pasa más de 180 días sin publicar (−0,6 % semanal). Antes se perdía un 0,4 % cada semana pasara lo que pasara, y el número se estancaba hacia los 7 500.
- **Lo que hacen** (no decorativo):
  1. Compran en la primera semana, como antes. Los compradores crecen algo menos que la comunidad: `4 000 × (fans / 4 000)^0,85`.
  2. **Hitos** (100, 1 000, 5 000, 25 000, 100 000, 500 000 y 1 000 000), celebrados una vez cada uno. Cada hito alcanzado hace que los juegos propios empiecen con +0,06 de expectación.
  3. Con 300 fans, la comunidad tiene voz: peticiones y encuentros (D-096).
  4. Quedan listos para progresión futura: nivel de hitos (`fanLevel`), fans por juego (`result.fans`) y ritmo por juego (`result.fanRate`).
- **Interfaz:**
  - Los fans son un **segmento de la píldora del dinero**, con un corazón y la cifra abreviada (1,2 k). Tocar el corazón abre la ficha de fans; tocar el resto, las cuentas. No es una píldora aparte: la regla de ≤ 6 controles en la barra del móvil (`uxgoals`) se mantiene.
  - Cuando llegan fans, la cifra cuenta hacia arriba, aparece «+N» debajo y el corazón late. Un hito hace brillar el segmento, con sonido y aviso.
  - La ficha de fans muestra la cifra grande, la barra de hitos, qué hacen tus fans, los juegos que más han traído y la comunidad (peticiones y encuentro).
  - En los resultados, una etiqueta dice qué hará el juego por los fans (pocos / bastantes / muchos / del cliente / decepcionados), con la frase completa al pasar por encima.
  - Con movimiento reducido no hay animaciones.
- **Guardado:** versión 21. Una partida anterior conserva sus miembros como fans, con los hitos que ya había pasado marcados (sin ráfaga de celebraciones al cargar). Todos los campos nuevos son opcionales.

**Economía** (medido, 8 semillas, `tools/sim-runner/fans.report.ts`, antes → ahora):

| Estrategia | 3 años: fans | 3 años: dinero | 10 años: fans | 10 años: dinero |
|---|---|---|---|---|
| Z | 3 969 → 3 813 | −1,0 % | 7 567 → 15 457 | **+5,7 %** |
| H | 2 966 → 2 942 | +0,2 % | 6 018 → 12 200 | +4,8 % |
| K | 3 624 → 3 534 | +0,3 % | 7 565 → 14 861 | +4,2 % |

Sin la curva de compradores, a 10 años la diferencia era del +9,4 %. La diferencia que queda es el premio por tener mucha comunidad, y solo se nota tarde, cuando el dinero ya no aprieta.

**Pruebas:**
- Unitarias: `fans.test.ts` (9 pruebas).
  - Empieza en 0; la calidad es lo que más cuenta; rendimiento decreciente con las ventas.
  - Género, márketing, pulido y ánimo; un juego malo hace que se vayan; solo se dispersan con el estudio parado.
  - Hitos una sola vez y expectación al empezar un juego; evento semanal; determinismo; guardado; migración.
- En `community.test.ts` se adaptan dos pruebas a la regla nueva:
  - La de dispersión ahora hace pasar el tiempo, porque solo se van sin juegos durante meses.
  - La de compras comprueba la curva.
- e2e: `fans.cjs` (27 comprobaciones en escritorio, móvil horizontal y móvil vertical).

## D-239 — Trabajadores menos exigentes: el estudio paga solo, los problemas van por niveles y con tiempo [AUTÓNOMA, pedida por el titular]
**Fecha:** 2027-01-01 · **Estado:** [PROPUESTA] implementada, pendiente de que el titular la juegue

**Pedido del titular:** «No quiero tener que revisar sueldos, necesidades y problemas de los empleados cada tres días». Pide que el comportamiento sea realmente menos exigente, no que se oculten los avisos, manteniendo la profundidad, y estudiar primero cómo funciona todo.

**Estudio previo** (`tools/sim-runner/workers.report.ts`, 6 semillas, 5 años, cinco estudios y dos jefes: uno pasivo, que no mira al equipo, y uno atento, que lo arregla todo al momento). Con el jefe pasivo:
- **Las peticiones de ascenso eran el mayor ruido.** Caducaban a los 14 días con un castigo de ánimo y se repetían cada 120. En un estudio mediano: 8,5 al año, con algo que pedía atención cada 12 días de media (el 18 % de las semanas).
- **La gente se iba estando contenta.** El ánimo medio estaba entre 88 y 95, y aun así se marchaban por sueldo (0,1 a 0,5 personas por persona y año). Subir de nivel (+125 €/semana, cerca de un +30 %) o la fama del estudio cambiaban de golpe lo que era justo. La persona pasaba a estar mal pagada al instante; el aviso llegaba antes que la subida automática (que esperaba 120 días), y cuatro semanas después había un 80 % semanal de que se fuera.
- **Unas 2 subidas por persona y año**, cada una con su aviso, y entre el 28 % y el 38 % del tiempo por debajo de lo justo.
- **El ánimo casi nunca era el problema:** el tiempo por debajo de 30 era del 0 %.

**Cambios** (`hr.ts`, `team.ts`, `step.ts`, `config.hr`, `config.office`):
1. **Lo que sienten que valen** (`expect`) empieza en lo que aceptaron al entrar y sigue a lo justo poco a poco: un 6 % de la diferencia cada semana, así que un salto se nota en dos o tres meses. El ánimo y el descontento se miden contra eso, no contra el mercado de hoy. Un recorte hecho por el jugador sí se nota al momento.
2. **El estudio paga solo:**
   - **Revisión en cada aniversario:** lo que valen ahora, +1 % por año de antigüedad (hasta +3 %) y +1 % si un juego con 7,5 o más salió estando ellos. Los aniversarios están repartidos, así que las subidas no coinciden.
   - **Entre revisiones, un ajuste** solo si alguien se siente claramente por debajo (menos del 90 %), y nunca a menos de 90 días del último cambio.
   - **Si el dinero no llega** (menos de 6 semanas de nóminas en el banco), la revisión espera y lo entienden durante un tiempo; su ficha lo dice. Si la espera se alarga, lo que sienten que valen se aleja de lo que cobran y aparece el problema, con su calendario.
3. **Los problemas van por niveles**, según el tiempo que llevan:
   - **Nivel 1:** una pista en su ficha, sin aviso.
   - **Nivel 2, a las 2 semanas:** una necesidad, con un aviso discreto que agrupa a todos los que estén igual.
   - **Nivel 3, a las 6 semanas:** urgente; podría irse a partir de 4 semanas después.
   - Hay tiempo de sobra: 10 semanas como mínimo antes de una marcha (antes, 4).
   - Se resuelve al arreglarlo: pagar lo justo, o una charla que les levante el ánimo.
   - Irse por sueldo, tras el aviso urgente: 50 % semanal (antes 80 %).
   - Una partida antigua con un aviso ya dado lo conserva como urgente.
4. **El ánimo, por debajo de «contento» (65), baja a la mitad de velocidad** de lo que sube; por encima, como siempre.
   - Primero se probó a que bajara despacio en todos los niveles. El ánimo medio pasó de 91 a 99, porque las alegrías no se gastaban nunca, y la oficina y el ambiente dejaban de notarse. Además movía la prueba de multiplataforma: una semilla pasaba de 1,25 a 1,14, por el cambio de notas.
   - Con el umbral de 65, el ánimo medio vuelve a 91 y esa prueba da los mismos valores que antes.
5. **Un ascenso pedido queda abierto hasta que se responde.** Hay un solo recordatorio a los 60 días y, desde entonces, −4 en su ánimo objetivo. Nunca se vuelve a pedir. Tras un «no», hay un tiempo de decepción y no vuelve a pedirlo hasta pasado un año.
6. **Avisos agrupados:** uno por nivel y paga, y uno para varios cansados en pocos días. Las subidas siguen en un solo aviso discreto por paga.

**Medido** (jefe pasivo, antes → ahora; «semanas» son las semanas con algo que pide atención):

| Estudio | Avisos de descontento/año | Marchas/año | Peticiones de ascenso/año | Semanas | Subidas por persona y año | Dinero a 5 años |
|---|---|---|---|---|---|---|
| Pequeño (1–2) | 0,6 → 0 | 0,4 → 0 | 1,4 → 0,2 | 4 % → 0 % | 1,93 → 1,50 | −2 % |
| Mediano (6) | 1,1 → 0 | 0,4 → 0 | 8,5 → 1,0 | 18 % → 2 % | 1,95 → 1,48 | +1 % |
| Grande (9) | 2,5 → 0 | 0,7 → 0 | 5,8 → 1,6 | 14 % → 3 % | 2,12 → 1,47 | −6 %* |
| Con dificultades | 0,7 → 0 | 0,3 → 0 | 6,7 → 0,8 | 13 % → 2 % | 1,90 → 1,32 | +1 % |
| Rentable y generoso (1,15×) | 0 → 0 | 0 → 0 | 6,5 → 1,5 | 11 % → 3 % | — | +1 % |
| Sin dinero (6 personas, juegos que apenas venden) | 0,9 → 0 | 0,3 → 0 | 9,0 → 1,0 | 17 % → 2 % | 1,93 → 1,46 | −3 % |
| **Mala gestión: paga 0,75×** | 17,3 → 14,6 | 17,0 → 7,0 | — | 33 % → 27 % | — | +7 % |

\* La nómina del estudio grande es casi igual (con jefe atento: 948 k → 953 k; dinero +5 %). La diferencia de dinero viene de dos semillas que siguen caminos distintos: ese estudio empieza grandes producciones según el dinero que tiene.

- Pagar mal sigue teniendo consecuencias, más tarde y en proporción: la gente se marcha (4 por persona y año, antes 10), el ánimo es más bajo (76 frente a 93–97) y hay avisos frecuentes.
- La prueba de no dominancia (ni pagar mucho más ni mucho menos es siempre mejor) sigue pasando.
- Con jefe atento los números son parecidos a antes. La diferencia está en que el jugador ya no necesita serlo.
- Límites de la medición:
  - El ánimo del simulador está casi siempre alto, así que las caídas rápidas no se pueden ver ni antes ni después. Lo cubre una prueba unitaria.
  - El simulador no consigue una falta de dinero larga sin quebrar: el dinero estuvo justo entre el 2 % y el 3 % de los días. La espera de la revisión por falta de dinero también se comprueba con una prueba unitaria.

**Pruebas:**
- `hr.test.ts`: 28 pruebas, 7 de ellas nuevas o rehechas:
  - Un recorte se nota en el siguiente día de paga, y después pasa a necesidad y a urgente.
  - Un salto de valor se nota en semanas y el ajuste llega antes de cualquier problema.
  - El ascenso queda abierto.
  - Primero una pista, luego una necesidad y luego urgente; la marcha llega como mínimo 10 semanas después.
  - Un aviso para varios; una partida antigua conserva la urgencia.
  - Sin dinero, la revisión espera.
  - Antigüedad y buen año.
  - El ánimo baja despacio solo por debajo de «contento».
- Las pruebas anteriores de «avisa el primer día», «la petición caduca» y «sube a la primera paga» describían justo lo que el titular pidió cambiar; se rehicieron con la regla nueva, comprobando lo mismo o más.
- `e2e/hr.cjs`: 49/49. La preparación ahora simula semanas de sueldo bajo, porque los avisos ya no llegan al instante.
- Unitarias: 1220/1220.

## D-240 — Enfoque y plazo son barras, como el presupuesto: un solo sistema para los tres controles del plan [AUTÓNOMA, pedida por el titular]
**Fecha:** 2027-01-01 · **Estado:** [PROPUESTA] implementada, pendiente de que el titular la juegue

**Pedido:** Diseño/Tecnología y Plazo tenían que ser deslizadores coherentes con el presupuesto (D-216). El plazo debía marcar sus niveles con cuadros. Se tenía que poder pulsar y arrastrar con ratón, teclado y dedo, ver el valor al momento y tener una buena zona táctil.

**Cómo queda:**
- **Las tres barras son el mismo componente:**
  - el valor grande encima,
  - la barra gruesa (56 px) con − y + en los extremos,
  - la escala debajo.
- **Cómo se usa:**
  - Se pulsa en cualquier punto o se arrastra, con ratón o dedo, y el valor cambia mientras se mueve.
  - El teclado también la mueve: flechas, Re Pág/Av Pág e Inicio/Fin.
  - Para lectores de pantalla es un `slider` con su valor en texto.
- **Enfoque:** la barra va de coral (Diseño) a verde (Tecnología). Cada extremo dice su parte («Diseño 15 %», «Tecnología 85 %») y encima sigue la palabra (Más diseño / Equilibrado / Más tecnología). Conserva la precisión de antes: pasos del 5 %.
- **Plazo:**
  - Un cuadro por semana en la barra, coloreado por lo que dice la estimación del equipo para ese plazo: rojo (muy corto), amarillo (justo), verde (razonable) y gris (de sobra).
  - Los cuadros hasta la semana elegida se rellenan. Así se ve de un vistazo qué plazos son sensatos sin leer números.
  - Los colores salen de la misma cuenta que el aviso de plazo; si cambia el equipo, el tamaño o el enfoque, los cuadros cambian.
  - «Plazo recomendado» sigue ahí.
- **Sin efectos en la simulación:** los valores, los límites y lo que guardan son los de antes; cambia solo el control.

**Pruebas:**
- Nueva `e2e/plancontrols.cjs`, 57 comprobaciones en portátil, móvil vertical y móvil horizontal:
  - Las tres barras tienen la misma forma y una zona táctil de al menos 44 px.
  - Extremos del enfoque; la mitad, equilibrado; el arrastre real con ratón y con dedo cambia el valor antes de soltar; teclado, y − y +.
  - Cuadros del plazo: uno por semana, en orden de corto a de sobra, rellenos hasta la elegida; al tocar uno, se elige esa semana.
  - Nada se sale por los lados y no hay errores.
- `progression.cjs` cuenta los controles del primer juego como barras (siguen siendo 2). El resto de suites usan los mismos identificadores, sin cambios.

## D-241 — Las decisiones se aprenden viviéndolas: el precio siempre a la vista, el resultado se descubre [AUTÓNOMA, pedida por el titular]
**Fecha:** 2027-01-01 · **Estado:** [PROPUESTA] implementada, pendiente de que el titular la juegue

**Pedido:**
- La primera vez que aparece un tipo de decisión, sin pistas.
- Después, pistas vagas que se concretan con la experiencia, sin revelarlo todo nunca ni dar una «respuesta correcta» automática.
- Los resultados pueden depender del género, el presupuesto, la fase o las funciones.
- El conocimiento se guarda y el sistema se puede ampliar.

**Regla:** lo que una opción **cuesta** (días, dinero, trabajo extra, la fecha) es un dato del plan y se ve siempre. Lo que **produce** (calidad, fallos, interés, ventas, el equipo, la fama, el próximo juego, el riesgo) se descubre. Ocultar el precio sería injusto: el jugador pagaría sin saberlo. Ocultar el resultado es lo que hace que la experiencia cuente.

**Niveles** (por tipo de decisión; los dilemas de G4, uno a uno, porque cada uno enfrenta cosas distintas):

| Experiencia | Qué se ve |
|---|---|
| Nunca vivida | Solo el precio, con la frase «Nunca nos había pasado: sabemos lo que cuesta cada opción, pero no lo que saldrá». |
| Vivida 1–2 veces | Cada opción dice de forma vaga qué puede tocar, sin dirección («¿? Puede tocar: la calidad»). Una opción ya elegida muestra uno de sus efectos reales. |
| Vivida 3 veces o más | Una opción elegida dos veces (o en un estudio con experiencia) muestra hasta dos efectos. |

- **Nunca todo:** una opción con varios efectos siempre se guarda uno; no aparece una «respuesta correcta».
- **Memoria:** «La última vez elegimos X en «Juego» (género), que sacó un 7,5». Es una correlación, no una promesa. Como el resultado de muchas decisiones depende del juego, la memoria dice en qué género fue: los dilemas de G4 dependen del género, del tamaño y del presupuesto (D-235), y la idea inesperada depende del enfoque ideal del tema.
- **La verdad sigue en la simulación:** `DecisionOption.hints` conserva todas las pistas. Lo que se enseña lo calcula `decisionInsight()` (en `src/sim/systems/insight.ts`, una función pura que también usan las pruebas); la interfaz solo lo pinta.
- **Se guarda:** en `company.lore` (campo opcional). La migración v20 → v21 lo calcula a partir del historial de cada juego (`decisionsTaken`), así que una partida antigua recuerda lo que ya vivió.
- **Ampliable:** un tipo de decisión nuevo empieza sin conocer. Una pista nueva que el sistema no reconoce se trata como precio y se ve siempre, así que nunca se oculta algo por error. Para ocultarla, se le da una categoría en `hintCategory`.
- **Sin efecto en el equilibrio:** las consecuencias de cada opción no cambian, solo lo que se sabe de ellas. Las pruebas de no dominancia no se tocan.

**Pruebas:**
- `insight.test.ts` (6): qué es precio y qué es efecto; la primera vez, solo el precio; después vago y luego concreto, sin todos los efectos; responder enseña y se guarda; los dilemas se aprenden uno a uno; el historial de una partida antigua y la migración.
- `e2e/insight.cjs` (16, portátil y móvil): la primera vez, la memoria, los efectos aprendidos frente a los vagos, y que la ventana cabe en pantalla.

## D-242 — Minijuegos con participación obligatoria: nadie juega por el jefe, seis formas de jugar, cada una del género [AUTÓNOMA, pedida por el titular]
**Fecha:** 2027-01-01 · **Estado:** [PROPUESTA] implementada, pendiente de que el titular la juegue. Sustituye en parte a D-236.

**Pedido:**
- Más minijuegos, con participación obligatoria: nada de pulsar un botón para cobrar, y que no se resuelvan solos por tener buenos empleados.
- Para niños y adultos, variados (arrastrar, ordenar, combinar, encontrar, cuadrículas, puzles), con ratón y dedo, sin reflejos y cortos.
- Ligados al género, con efectos moderados. Los empleados pueden dar pistas o suavizar un mal resultado, nunca completar la actividad.
- Poco frecuentes, sin repetirse y ampliables. Se conservan y pulen la lluvia de ideas y las pruebas con jugadores (al titular le gustan mucho).

**Qué cambia respecto a D-236:**

| | D-236 (antes) | D-242 (ahora) |
|---|---|---|
| Al empezar | Un aviso y una línea en la píldora; el juego sigue | La ventana se abre sola, como una decisión (si hay otra ventana abierta, espera a que se cierre). El juego se pausa mientras está abierta |
| Si el jugador no entra | El equipo la hace solo y saca un resultado medio | Nadie la hace. «Luego» la cierra y vuelve sola a los 2 días (dos veces); después espera en la píldora y en el panel del juego |
| Si el juego sale antes | Resultado del equipo | Se pierde la ocasión: ningún efecto, ni bueno ni malo, y una línea en el registro |
| Expertos | Pista + el equipo juega mejor | Señalan una sola pieza (nunca toda la respuesta) y suavizan un mal resultado |
| Tipos | 3 | 6 en rotación (la sesión de programación se retira de la rotación, pero se conserva para partidas guardadas) |

**Las seis actividades** (cada una sale del juego en desarrollo; los textos y dibujos dependen de uno de cinco «mundos» según el tema: aventura, carreras, espacio, acogedor y misterio):

| Actividad | Mecánica | Habilidad | Cuándo | Qué mejora |
|---|---|---|---|---|
| Lluvia de ideas | Elegir 2 de 6 tarjetas (una es una trampa) | Creatividad | Al principio | El techo de calidad |
| Poner sonido | Emparejar 4 momentos del juego con su sonido (sobra uno) | Creatividad | Primera mitad | El techo, y la faceta de sonido con buena nota |
| Diseñar un nivel | Trazar un camino en una cuadrícula de 5×5, de la salida a la bandera, recogiendo gemas y con los menos pasos | Diseño | Primera mitad | El techo, y contenido o jugabilidad según el género |
| Curva de dificultad | Ordenar 5 niveles de fácil a difícil | Diseño | A media producción | El techo, y la jugabilidad con buena nota |
| Cazar fallos | Encontrar en un tablero de 4×4 las 3 casillas raras (color, trozo que falta, casi transparente) | Tecnología | Segunda mitad | Menos fallos y menos deuda técnica |
| Pruebas con jugadores | Elegir 2 de los comentarios de los probadores para arreglar | Diseño | Al final | El techo |

- **Sin reflejos ni tiempo:** todo se juega tocando; no hay cronómetro. El nivel se traza casilla a casilla; tocar el camino vuelve atrás y hay «Deshacer». En el ordenador también valen las teclas (números y flechas).
- **Siempre resoluble:** los tableros de nivel se generan hasta que hay una ruta con las tres gemas que no pisa dos veces la misma casilla y que se desvía para recogerlas. Las curvas de dificultad nunca salen ya ordenadas.
- **Puntuación parcial:** el nivel puntúa por gemas (55 %), por eficiencia (25 %) y por llegar (20 %); los sonidos, por parejas acertadas; la curva, por pares en buen orden; los fallos, por aciertos menos errores. Un camino que no llega a la bandera vale 0.
- **El resultado enseña:** se ve la mejor respuesta, la del jugador y, en la lluvia de ideas y las pruebas con jugadores, cuánto importaba cada opción en ese juego (de «No ayudaba» a «Importaba mucho»). Así se aprende qué buscar la próxima vez.
- **Frecuencia:** igual que en D-236: 1, 2 o 3 por juego según su tamaño, separadas, y sin repetir las de los dos juegos anteriores.
- **Ampliable:** una actividad nueva es una `ActivityDef` con su mecánica (`pick`, `pairs`, `path`, `find`, `order`). Un mundo nuevo, sus textos y dibujos.
- **Equilibrio:** los efectos son del mismo tamaño que los de D-236 (una ventaja pequeña al jugar bien, algo de tiempo perdido al jugar mal). Quitar el resultado del equipo (que era casi neutro) no cambia las cuentas de quien no juega: simplemente no recibe nada.
- **Guardado:** campos nuevos opcionales en `PendingActivity` (tablero, columnas, mundo, aplazamientos). Sin migración: una partida guardada con una actividad abierta de antes la sigue teniendo, y la de programación se sigue pudiendo jugar.

**Pruebas:**
- `activities.test.ts` (8): que salen unas pocas por juego y todas distintas; que nadie juega por el jefe (aplazar, que vuelva sola, que se pierda al publicar sin efectos); que cada tipo sale del juego (mundos, sonidos, niveles, casillas raras, tableros siempre resolubles con la mejor ruta puntuando 1); que jugar bien mejora y mal empeora en los seis tipos; que el experto señala una pieza y no toda la respuesta, y suaviza; respuestas validadas; registro.
- `e2e/activities.cjs` (ordenador, móvil horizontal y vertical): se abre sola, «Luego», vuelve a los 2 días, cada mecánica jugada con ratón o dedo, la mejor respuesta saca un 10, casillas de al menos 36 px, la ventana cabe, recarga, y se pierde si el juego sale antes.

**Añadido en X5 (integración):**
- **Se pierde al publicar, en el acto:** antes se perdía al día siguiente, y si el juego salía dentro de una misma tanda de horas la ventana llegaba a abrirse para un juego ya publicado (lo destapó la batería `launch` y `crew`). Ahora `releaseProject` la da por perdida en el momento, y la interfaz nunca abre una actividad de un juego que no esté en desarrollo.
- **Pruebas del navegador de otras partes del juego:** las que avanzan la producción y después tocan botones se encuentran ahora la ventana de la actividad, igual que una decisión. Se apartan como haría el jugador (la cierran o pulsan «Luego») y siguen con sus mismas comprobaciones: `expansion`, `teams2`, `roles` y `uxgoals`.
- **Dos pruebas de carrera al límite** (procedimiento de Q-017, confirmado por el titular): cambiar el camino de las carreras (ya no se juega ninguna actividad en el simulador) movió dos afirmaciones medidas con pocas semillas. Se midió con más semillas antes y después de X4 (`tools/sim-runner/x5.report.ts`):

| Afirmación | Antes de X4 | Después | Prueba ahora |
|---|---|---|---|
| Multiplataforma donde gusta rinde más que solo PC (PM/Z, 12 semillas) | 1,104 | 1,076 (por semilla 0,96–1,17) | mismos límites (> 1,03 y < 1,3) con 6 semillas en vez de 2 (con 2: 1,074 → 1,000) |
| Adaptarlo todo no rinde más que multiplataforma (PA/PM) | 0,888 | 0,881 | igual |
| Una identidad puede salir peor que ninguna (U, 24 semillas) | 5 de 24 | 2 de 24 (media +6 %) | mismas afirmaciones con 24 semillas en vez de 8 (con 8: 1 → 0) |

  Los límites no cambian. Las dos pruebas tardan unos 3 minutos más.

### Q-017 — ¿Rehacer con más semillas las pruebas de carrera que están al límite? — **Respondida: opción 1** (titular, 31-12)
**Estado:** [CONFIRMADO] · **Fecha:** 2026-12-31

**Aplicada (31-12).** Cada afirmación se midió con 12–30 semillas en 0.52.0 y en 0.51.0 (antes de G4 y G6). Las dos versiones dan lo mismo, así que G4 y G6 no rompieron nada: con 2–6 semillas el azar decidía.

| Prueba | Antes | Medido (0.52.0 / 0.51.0) | Ahora |
|---|---|---|---|
| `roles`: el probador compensa en un juego mediano justo | +0,15 con 6 semillas | +0,08 / +0,10 con 30 (positivo en la mitad) | > +0,03 con 30; y en uno pequeño holgado pierde (−0,20, 30 de 30) |
| `staffcost`: el equipo es el gran gasto del estudio medio | > 0,6 en cada una de 3 | 0,62 / 0,63 de media con 12; por semilla 0,52–0,71 | > 0,5 en cada una de 12 y > 0,58 de media |
| `platforms`: multiplataforma vende más, menos del doble | > 1,2 cada una y > 1,3 de media, 3 semillas | 1,28 / 1,30 con 18; por semilla 1,19–1,44 | > 1,15 y < 2 cada una, > 1,22 de media, 18 semillas |
| `platforms`: adaptarlo todo no es una máquina de dinero | < 1,08 con 10 | 1,02 / 0,98 con 30 (bloques de 10: 1,10, 1,00, 0,96) | < 1,08 con 30 (mismo límite) |
| `scope` y `r017` (resto) | — | se cumplen con 30 | igual, con 30 (`scope`) y 12 (`r017`, «ajustarse vale lo que adelantar») |

**Dos afirmaciones son falsas con 30 semillas** (en 0.51.0 también): se dejan tal cual, aisladas en su propia prueba, y pasan a **Q-018**. Coste: las cinco pruebas tardan unos 2 minutos más.

**Pregunta original:**

Tras G4 y G6 fallan seis pruebas por un margen mínimo: `r017`, `staffcost`, `roles`, `scope` y dos de `platforms` (tabla en D-236). Cualquier sistema nuevo que añade una línea al registro o un número aleatorio cambia el camino de las carreras, y con 2–6 semillas eso basta para cruzar el umbral. Al ir ajustando G6 fueron fallando unas u otras.

Medido con 10–36 semillas, sus afirmaciones dan lo mismo con y sin los cambios nuevos, o ya eran frágiles antes (el probador gana +0,13 y no +0,15; añadir con el plan justo gana).

**Opciones:**
1. Más semillas y afirmaciones del tamaño de lo que se mide (más lento: unos 2–3 minutos más).
2. Reforzar la mecánica que cada prueba defiende (cambiaría el equilibrio, que es decisión del titular).
3. Dejarlas como están y aceptar fallos intermitentes.

Claude recomienda la 1. **No se ha hecho:** cambiar las expectativas de una prueba necesita el visto bueno del titular.

### Q-018 — Dos mecánicas que no hacen lo que prometen (halladas al aplicar Q-017) — **Respondida: propuesta A en las dos** (titular, 31-12; D-237)
**Estado:** [CONFIRMADO] · **Fecha:** 2026-12-31

Con 30 semillas, y lo mismo en 0.51.0, dos pruebas fallan siempre. No es azar: la mecánica no funciona como se pensó. **No se ha tocado el equilibrio** (es decisión del titular); las pruebas siguen en rojo para que se vea.

1. **Añadir una función a mitad de desarrollo con el plan justo (`scope`).** Se pretendía: con prisa, mejor no añadir. Medido: añadir sin más tiempo da +4 €/día respecto a no añadir (gana en 19 de 30). Y «añadir con más tiempo» es casi siempre lo mejor: con el plan justo duplica a las otras dos (30 de 30), y con tiempo de sobra solo pierde un 2,5 % frente a añadir sin más. Es casi una respuesta dominante.
   - **Propuesta A (recomendada):** que añadir sin tiempo con el plan justo traiga más fallos y cansancio, y que el tiempo extra cueste algo que se note (más días o perder parte de la expectación).
   - **Propuesta B:** solo lo primero.
   - **Propuesta C:** dejarlo y cambiar el texto de la pregunta para que no prometa lo que no pasa.
2. **Funciones mal elegidas (`r017`).** Se pretendía: tres funciones que no encajan con el juego cuestan dinero. Medido en carreras de 4 años: 1,01× el dinero (0,99× en 0.51.0), peor solo en 15 de 30. El trabajo de más se compensa con el techo de calidad que dan igualmente.
   - **Propuesta A (recomendada):** que una función que no encaja con el tema suba menos el techo (o nada) y que la crítica lo note («funciones metidas con calzador»).
   - **Propuesta B:** dejarlo: son caras en tiempo, pero no castigan.

### Q-015 — ¿Reescalar la economía a largo plazo? (R-018) — **Respondida por la revisión EC (D-193 a D-199), pendiente de que el propietario la juegue**
El dinero pasa de unos 200 k (año 1) a 1,9 M (año 3) y 7,6 M (año 10) en el simulador. A partir del año 3
casi nada cuesta. **Recomendación:** que los costes fijos de la oficina y los sueldos crezcan con el
tamaño de la sede, y medir con `longgame.report.ts` en 8 semillas antes de decidir. Cambia el
equilibrio de toda la partida; no se ha tocado.
**Revisión EC:** el diagnóstico medido mostró que la causa principal no eran los costes, sino unas ventas
que apenas dependían de la nota y una escala que pagaba un año de gastos con un solo juego. Se reescalaron
las ventas (D-196), el mercado madura (D-194), la tecnología envejece (D-193) y se añadieron conocimiento,
etapas y rivales que progresan (D-197 a D-199). Medidas en `docs/ECONOMIA.md` §5.

### Q-016 — ¿Debe castigarse más el juego malo? — **Pendiente del propietario**
Con notas de 2,8 a 4,8 el estudio sigue con dinero a los 108 días. La ventana de números rojos explica
bien cómo salir. **Recomendación:** no endurecer el modo normal. Si se quiere reto, un modo «exigente»
opcional al crear la partida. Afecta a la visión del juego.

> **Pendientes de confirmar por el propietario:** D-232 a D-236 (31-12: actividades durante el desarrollo; decisiones de reparto según el juego; opción no disponible explicada, ventas visuales, investigación a pantalla completa y más cara). D-228 a D-231 (notas del 30-12: oficina amueblada, ideas, mapa de investigación y elecciones con más peso). D-223 a D-227 (notas del 29-12: salas, ventas a la vista, ventas más largas, editoriales y segundo equipo). D-212 a D-215 (rediseño de interfaz, Decorar y orientación; `docs/INTERFAZ.md`). D-204 a D-211 (notas del iPhone, bloques 1–8). D-193 a D-199 (revisión de economía, progresión y desbloqueos; diseño y medidas en `docs/ECONOMIA.md`). D-183 a D-192 (progresión tecnológica e industria del hardware; diseño y medidas en `docs/HARDWARE.md`). D-169 a D-176 (simplificación de la interfaz; análisis, medidas y mapa de funciones en `docs/UX_SIMPLIFICACION.md`). D-177 a D-182 y las preguntas Q-015 y Q-016 (pulido; hallazgos en `docs/PULIDO.md`).

### Q-014 — ¿Cómo debe funcionar «Base sólida»? — **Pendiente del propietario**
- **Opción A (recomendada):** que el resto del proyecto acumule un 15–30 % menos de deuda, y aceptar `tech_shortcut` como decisión **contextual**: con prisa gana el atajo, con tiempo de sobra gana la base sólida, y la pregunta de fondo es cuánto tiempo tienes. Es como el plan de pulido o el bug crítico (D-158).
- **Opción B:** lo mismo que A, más un coste que se note aunque sobre tiempo (por ejemplo, energía del programador principal o dinero). Habría que medirlo otra vez.
- **Opción C:** dejarlo como está y cambiar el texto de la pista: «menos deuda» pasa a «el próximo juego, más rápido», que es lo único que hace de verdad.

> **Pendientes de confirmar por el propietario tras jugar:** D-157 a D-168 y la pregunta Q-014 (0.45.0: detector de decisiones, correcciones, guardados compactos, registro de errores, vocabulario, interfaz, accesibilidad, refactorización y navegadores); D-166 (identificador `top.empires`) ya está confirmado. D-155 y D-156 (0.44.0: cuidado de mascotas). D-152 a D-154 (0.43.0: mesas con objetos, mascotas, importación entre dispositivos, estatua de Nico). D-151 (herramientas sin uso). D-144 a D-150 (0.42.0: oficinas, progresión, equipos y economía). D-137 en adelante (actualización de mejoras y correcciones). D-128 a D-136 (Prerelease 1: marcas ficticias, logros, aspecto del fundador, menú principal, oficinas y mudanzas, editor de mobiliario y puestos personales, catálogo de muebles ampliado, «Lo que hemos aprendido», interfaz sin saturar y 0.40.0). D-120 a D-127 (0.39.0: partidas duraderas, arquitectura multiplataforma, PWA, calidad gráfica, interfaz táctil, privacidad, publicación web, `production-web` compilada). D-112 a D-119 (0.38.0: encargos y derechos, territorios, condiciones de editoriales, rivales, juegos grandes, museo, reconocimiento tardío, fatiga de reediciones). D-108 a D-111 (0.37.0: créditos, sello indie, reacciones, ritmo de interrupciones). D-102 a D-107 (0.36.0: árbol, especialidad, demasiadas manos, superproducciones, recuerdos, eras). D-101 (editoriales sin adelantos huecos, 0.35.0). D-053, D-054 y D-055 (provisionales). D-056 (relaciones), D-057 (deuda técnica), D-058 (alcance; corrige D-054), D-059 (reputación), D-060 (tipos de proyecto), D-061 (conexiones), D-062 (progresión), D-063 (objetivo, lanzamientos, pantallas), D-064 (productos), D-065 (Empirians y oficina vivos), D-066 (sonido), D-067 (recuerdos físicos), D-068 (ideas del equipo), D-069 (acontecimientos contextuales), D-070 (decisiones nuevas), D-071 (calidad de vida) D-072 (oficina funcional), D-073 (secuelas), D-074 (rivales), D-075 (premios), D-076 (carreras), D-077 (luz del día), D-078 (identidad y legado), D-079 (madurez de la industria), D-080 (grandes producciones), D-081 (sede), D-082 (instalaciones), D-083 (marketing y promesas), D-084 (Expo) D-085 a D-088 (auditoría, identidad creativa, ediciones, favoritos) D-089 (dos equipos), D-090 (dos juegos a la vez), D-091 (investigación), D-092 (cuentas, impuestos, revisión salarial) D-093 (catálogo, ayuda, rendimiento), D-094 (muebles en una malla, historia de la industria, línea del tiempo) D-095 (música procedural), D-096 (comunidad), D-097 (editoriales), D-098 (coste de las funcionalidades, R-017), D-099 (plataformas y adaptaciones) y D-100 (publicación reproducible) también son provisionales.

## Respuestas del propietario a preguntas abiertas (2026-11-14)

- **Q-005 Dominio:** el dominio disponible es **expires.top** (no es errata). El juego se llama EMPIRES. Uso pendiente.
  - **Corrección del propietario (2026-12-19):** «la web es **empires.top**». La web (dirección canónica, imagen al compartir, páginas de privacidad, redirección de `www` y documentación) pasa a `https://empires.top/`. El identificador de las apps (`top.expires.empires`) no se ha cambiado: lo decide el propietario antes de la primera subida a una tienda, porque después ya no se puede cambiar.
- **Q-006 Marca:** EMPIRES y Empirians son nombres de trabajo; revisión comercial antes del lanzamiento.
- **Q-003 Ambientación:** mundo **contemporáneo**. Carreras históricas desde los 80 = funcionalidad futura.
- **Q-004 Bancarrota:** existirá en el futuro con oportunidades de recuperación; el sandbox podrá desactivarla.
- **Q-010 Recursos:** modelos originales mediante código y definiciones voxel modulares; sin artistas ni recursos externos en esta fase.
- **Q-008 Dispositivos:** sin lista definitiva. Se hacen las comprobaciones posibles en el entorno y se documentan las pruebas móviles pendientes.
