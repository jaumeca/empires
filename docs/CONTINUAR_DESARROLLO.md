# Continuar el desarrollo de EMPIRES

Actualizado: 2026-12-04, sesión «Beyond Limits» (0.30.0).

## Estado
- **Rama de desarrollo:** `claude/friendly-ptolemy-klybh8`.
- **production-web:** ver la última fila de `docs/WEB_RELEASES.md`. `main` sin tocar.
- **Guardado:** esquema v12 (carga v0–v12); 0.19.0 añade campos opcionales (`company.inspirations`, `company.lastIdeaDay`, `result.anniversaries`, `project.inspired`).
- **Verificación al cerrar:** 451 pruebas; 34 suites e2e en serie; galería 58.

## Hecho en la última sesión
- 0.18.0: gestos y personalidad (D-065), oficina viva, sonido (D-066), shaders validados.
- 0.19.0: identidad de cada juego y recuerdos físicos (D-067: `src/render/productArt.ts`, `src/render/models/collection.ts`), ideas del equipo (D-068: `src/sim/systems/inspiration.ts`; estrategia «N» en `tools/sim-runner/careers.ts`).
- 0.20.0: recomendación de clientes y personalidad en el debate (D-069); ritmo medido con el simulador (`notable` en `tools/sim-runner/careers.ts`) y acortado con ideas de «ensoñación».
- 0.21.0 («Build Your Own Empire», bloques 1 y 9): cámara (`src/render/cameraRig.ts`), deshacer en decoración (`src/sim/systems/decorUndo.ts`), avisos agrupados, HUD vertical, decisiones «oficina o proyecto» y «un juego antiguo vuelve» (D-070, D-071).
- 0.22.0 (bloques 2 y 3): oficina funcional (D-072): acabados, muebles con uso, interacciones con reservas, zonas y estilo (`src/sim/systems/officeZones.ts`, e2e `interactions.cjs`).
- 0.23.0 (bloque 7): secuelas y sagas (D-073, `src/sim/systems/sequels.ts`, informe `tools/sim-runner/sequels.report.ts`, ejecutar con `EMPIRES_REPORT=1 npx vitest run tools/sim-runner/sequels.report.ts`).
- 0.24.0: industria (D-074 rivales, D-075 Empires Awards: `src/sim/systems/industry.ts`), carreras (D-076: `careerPath.ts`), luz del día (D-077).
- 0.25.0: identidad, legado y clásicos (D-078, `legacy.ts`), madurez de la industria (D-079); análisis de partida larga con `EMPIRES_REPORT=1 npx vitest run tools/sim-runner/longgame.report.ts` (`LG_ONLY=A,S` para filtrar).
- 0.26.0 («The Empire Era»): grandes producciones (D-080, `bigProduction.ts`; estrategia «P»), sede (D-081), instalaciones y prestigio (D-082; estrategia «Q»). Economía a 20 años: `EMPIRES_REPORT=1 npx vitest run tools/sim-runner/economy20.report.ts` (`EC_ONLY=K,P,Q EC_YEARS=3,5,10`).
- 0.27.0: marketing y promesas (D-083, `marketing.ts`; estrategias «R» y «T»), Empires Expo como acontecimiento de calendario (D-084, `calendar` en `events.ts`). Al añadir acontecimientos, medir con 48 semillas: con 12 la suerte engaña (D-055).
- 0.29.0 (17.ª sesión): auditoría de la primera hora (D-085), identidad creativa y críticas contextuales (D-086, `identity.ts`), ediciones especiales (D-087), juegos favoritos (D-088), dos equipos (D-089, `teams.ts`). Estrategias del simulador U/V/W (identidad), X (clásicos), Y/Z (dos equipos).
- 0.30.0 («Beyond Limits»): dos juegos a la vez (D-090: `secondProjectId`, `getSecondProject`, `ownCrowding` en `market.ts`), investigación y tecnología propia (D-091: `src/content/tech.ts`, `src/sim/systems/research.ts`). Estrategias del simulador Y2, RS/RN, FN/FR (y FP/RP solo para medir, con `presetTech`). Informe: `EMPIRES_REPORT=1 npx vitest run tools/sim-runner/beyond.report.ts --silent=false` (`BY_ONLY=Z,Y2 BY_YEARS=3,6`). e2e nuevas: `twogames.cjs`, `research.cjs`.
- 0.31.0: libro de cuentas (`finance.ts`, todo cambio de dinero con `book()`), impuesto y revisión salarial (`SIM_CONFIG.economy.taxRate/salaryReview`), catálogo con búsqueda, ayuda progresiva, banderín del segundo equipo, `tools/perf/scenes.cjs`. Informe: `EMPIRES_REPORT=1 npx vitest run tools/sim-runner/books.report.ts --silent=false` (`BK_ONLY`, `BK_YEARS`, `BK_BEFORE=1`). e2e nuevas: `finance.cjs`, `catalog.cjs`.
- 0.32.0: muebles fusionados en una malla (`addPart`/`flush` en `officeScene.ts`), `world.awardsHistory` (`industry.ts`), línea del tiempo (`timeline()` en `gameUI.ts`, e2e `timeline.cjs`). Todas las e2e en serie: `bash tools/e2e/run-all.sh` (salida en `/tmp/empires-e2e-all`).
- 0.33.0: música (`src/audio/music.ts`, `moodFor` en `main.ts`), comunidad (`community.ts`, `SIM_CONFIG.community`), editoriales (`deals.ts`, `src/content/publishers.ts`, `SIM_CONFIG.deals`). Informe: `EMPIRES_REPORT=1 npx vitest run tools/sim-runner/community.report.ts --silent=false` (`CM_ONLY=Z,CM,CL,DP,DL,DO,DE`). e2e nuevas: `community.cjs`, `deals.cjs`.
- **Compilar la candidata después de crear su commit:** el bundle lleva el commit en el menú; si se compila antes, la etiqueta es la del commit anterior (pasó en 0.33.0: mismo código, solo cambia ese texto).
- **Worktrees de publicación:** enlazar `node_modules` para compilar, pero añadir al commit solo rutas concretas (`git add docs/...`), nunca `git add -A`; para «antes/después» con código anterior, usar `/home/user/empires/node_modules/.bin/vitest` desde el worktree.
- Si el entorno se reinicia, el servidor de vista previa muere: relanzarlo antes de repetir suites e2e.
- Publicación desde un worktree (`git worktree add <dir> <candidata>`, con enlace a `node_modules`) cuando la rama de desarrollo ya lleva trabajo de la siguiente versión; después se fusiona el commit de publicación en la rama.
- Lección de método: no ejecutar `vitest` (simulaciones de carrera) mientras corren las e2e: altera los tiempos.

## Tareas pendientes (orden recomendado)
0. **Siguiente, por orden recomendado** (petición «Beyond Limits», 25 bloques):
   1. **R-017 funcionalidades:** que el trabajo extra cueste plazo o calidad cuando no cabe (medir FN frente a Z con `beyond.report.ts`).
   2. **R-018 dinero acumulado:** proponer al propietario un reescalado global (ingresos o costes); medir con `books.report.ts` (`BK_BEFORE=1` = economía de 0.30.0).
   3. **Rendimiento:** los muebles ya son una malla cada uno (0.32.0); falta fusionar las piezas estáticas de cada Empirian (≈19 llamadas cada uno, se animan por partes). Repetir `node tools/perf/scenes.cjs http://localhost:4173 docs/perf/scenes-<versión>.json` y comparar con `docs/perf/scenes-0.32.0-dev.json`.
   4. **Espacios por equipo** en la oficina (zonas a partir de `officeZones.ts`; el banderín del segundo equipo ya existe).
   5. Plataformas ficticias y versiones (12), superproducciones más allá de D-080 (10), museo físico (15), auditoría móvil (20) y de interfaz (16), equilibrio a 20 años (22). Hechos: historia de la industria y línea del tiempo (0.32.0); música, comunidad y editoriales (0.33.0); ayuda de cada mecánica nueva.
0b. **Pendientes antiguos de «Make the Game Come Alive»:** 2 (animaciones y personalidad: estirarse, celebrar, frustración, saludar, café, cansancio), 3.2/3.3 (objetos nuevos y recuerdos físicos de hitos; registrar en `ASSET_REGISTRY.md`), 6 (decisiones contextuales), 7 (sonido procedural con volumen y silencio), 8 (revisar ritmos de progresión con `tools/sim-runner`), 10 (rendimiento: los tirones de compilación de shaders ya están corregidos en desarrollo, sin publicar; falta medir en dispositivos reales).
1. ~~E.3 Relaciones~~ hecho en 0.11.0 (D-056, `src/sim/systems/relations.ts`). F3.4 deuda técnica hecha (D-057, `src/sim/systems/debt.ts`). Idea de alcance (D-058) y reputación con memoria (D-059) hechas. D.4 (D-060), conexiones (D-061) y progresión por desbloqueos (D-062, `docs/PROGRESSION.md`, `src/sim/systems/progress.ts`) hechos. Las suites e2e de mecánicas llaman a `__empires.unlockAll()`; `progression.cjs` y `firstminutes.cjs` prueban el comienzo real. Siguiente paso exacto: revisar con el propietario la sensación de los primeros 30 minutos; después **GT.6 productos persistentes** (mantenimiento y parches tras el lanzamiento; con él, el evento aplazado "un juego antiguo vuelve a estar de moda") o **F3.8 (2.ª parte)**: promesas explícitas al anunciar un juego y lecciones aprendidas visibles al planear el siguiente.
2. **D.3/D.4:** decisiones de alcance, deuda técnica y comentarios de usuarios; diferenciar juego indie, ambicioso y por encargo (F3).
3. **GT.6 productos persistentes** (y el evento aplazado "un juego antiguo vuelve a estar de moda"); **GT.7** reequilibrio económico; **AW.F** pequeñas satisfacciones.
4. Que la estimación de plazo al crear un juego tenga en cuenta los papeles.
5. F1.11: validación en móviles reales (pendiente de dispositivos del propietario).

## Problemas conocidos
- (Resuelto en 0.14.0) El giro en pausa tenía causa real en `EmpirianActor.step()`; ver D-059.
- La captura `docs/screenshots/g13-reviews.jpg` sale semitransparente (ya en 0.9.0).
- La prueba de economía es sensible a la suerte: usa 12 semillas y umbral 0,92× (D-055).
- Las suites e2e deben ejecutarse en serie y solas (la de pausa falla con CPU compartida); los e2e que avanzan el tiempo deben contestar decisiones (`__empires.play`).

## Flujo de publicación (resumen)
Build → `npx vitest run` → e2e en serie con `npx vite preview --port 4173` → galería (`npm run gallery`) → prueba de actualización desde la versión anterior → commit → comprobar ancestro y `git push origin <commit>:refs/heads/production-web` → fila en `docs/WEB_RELEASES.md`. Nunca `main`, nunca PR, nunca desplegar en Hostinger (lo hace el propietario).
