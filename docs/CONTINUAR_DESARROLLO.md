# Continuar el desarrollo de EMPIRES

> **2026-12-25:** versión candidata **0.46.0** en `desarrollo` y `despliegue`. El estado actual está en `docs/ROADMAP.md`. Lo que sigue en este documento es histórico salvo el apartado «Estado».

Actualizado: 2026-12-19. **Web pública: https://empires.top sirve 0.35.0**, restaurada el 2026-12-19: estaba en blanco desde el 2026-12-05 porque Hostinger publica `production-web` tal cual y la rama contenía el código fuente. Desde ahora, `production-web` contiene solo los archivos compilados (D-127, `docs/DEPLOY_WEB.md`). **0.39.0 está lista para publicarse en cuanto el titular dé los datos de la política de privacidad** (eligió esperar a dárselos).
**Rama de desarrollo (2026-12-19): 0.40.0 «Prerelease 1»** (sin publicar): logros, marcas ficticias, fundador, menú principal, oficinas por etapas, editor de mobiliario y puestos personales, catálogo de 79 muebles, «Lo que hemos aprendido» (`src/sim/systems/lessons.ts`), plan de juego y diario en pestañas (D-128…D-136; resumen en `docs/DEVELOPMENT_LOG.md`). Las e2e que tocan el plan de juego nuevo usan `tools/e2e/np.cjs` (abre la pestaña del control). Riesgo abierto: R-019 (coste de crecer).
Antes: En la rama de desarrollo, **0.39.0 Release Candidate** (sin publicar): apps Android e iOS (Capacitor), PWA, partidas duraderas, calidad gráfica, táctil a 44 px, tiendas (D-120…D-125; `docs/RELEASE_READINESS.md`). Sobre 0.38.0: encargos, territorios, rivales con estrategia, museo, reconocimiento tardío, finanzas por juego (D-112…D-119), sobre 0.37.0: créditos, sello indie, reacciones, ritmo de interrupciones, noticias coherentes, sonidos (D-108…D-111), sobre 0.36.0 (árbol, superproducciones, eras; D-102…D-107). Todo provisional hasta que el propietario lo juegue.

## Estado
- **Ramas (D-202):** `desarrollo` para trabajar y `despliegue` para la versión validada (`docs/RAMAS.md`). `production-web` es el canal técnico de la web (última fila de `docs/WEB_RELEASES.md`). No hay `main`.
- **Guardado:** esquema v12 (carga v0–v12); 0.19.0 añade campos opcionales (`company.inspirations`, `company.lastIdeaDay`, `result.anniversaries`, `project.inspired`).
- **Verificación al cerrar:** ver la última fila de `docs/WEB_RELEASES.md`.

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
- 0.34.0 («Road to Alpha», 1.ª parte): R-017 (D-098, `features.ts`, `ambition.ts`), plataformas (D-099: `src/content/platforms.ts`, `src/sim/systems/platforms.ts`, `SIM_CONFIG.platforms`; adaptaciones en `products.ts`). Informe: `EMPIRES_REPORT=1 npx vitest run tools/sim-runner/platforms.report.ts --silent=false` (`P_CODES=Z,PM,PA,PX,PS,PP,PZ,PB P_YEARS=3,6,10 P_SEEDS=…`). e2e nueva: `platforms.cjs`. Publicación reproducible (D-100): ver «Flujo de publicación».
- 0.35.0 (publicada, versión estable para pruebas personales): auditoría de interfaz y móvil (`tools/e2e/audit.cjs`, resultados en `docs/audit/before-0.34/` y `docs/audit/after-0.35/`, método y lista de pruebas físicas en `docs/MOBILE_AUDIT.md`): de 100 avisos a 0 en 8 tamaños; la auditoría falla si encuentra cualquier aviso y `run-all.sh` la ejecuta en 3 tamaños. Auditoría completa: `node tools/e2e/audit.cjs http://localhost:4173 <carpeta>` (≈ 40 min con GPU por software; `[tamaños]` para filtrar). Editoras sin ofertas huecas (`SIM_CONFIG.deals.minAdvance`, `declined` en `dealOffer`). e2e `finance`/`industry`: `quiet()` vacía la cola de resultados y espera calma antes de pulsar el HUD.
- 0.36.0 (sin publicar): árbol (`src/content/tech.ts`: `TECH_BRANCHES`, `requires`, `office`, `unlocks`; `research.ts`: `techUnlock`, `openTopics`, `studioSpecialty`, `applySpecialty`, factores de motor/kit/QA), demasiadas manos (`crowdingFactor` en `team.ts`), superproducciones (`superproduction.ts`, `SIM_CONFIG.superprod`), eras (`eraOf`/`eraReach`/`eraWeek` en `industry.ts`). Informe: `EMPIRES_REPORT=1 INV_ONLY=SP,SN INV_YEARS=20 npx vitest run tools/sim-runner/invest.report.ts --silent=false` (unos 5 min por estrategia a 20 años; lanzar 4 en paralelo). e2e: `tree.cjs`.
- 0.37.0 (sin publicar):
  - **Código:** créditos (`crew.ts`), explicaciones del techo (`ceilingFactorKey` en `market.ts`), sello indie (`label.ts`, `SIM_CONFIG.label`, `labelSection()` en Finanzas), reacciones (`reactions.ts`, `SIM_CONFIG.reactions`), ritmo (`momentOrder`/`momentCap` en `moments.ts`).
  - **Informes:** tamaños y sello con `invest.report.ts` (`INV_ONLY=A,K,Z` / `TN,Y2,LE` / `SN,SP,Q`, 20 años, ≈ 5 min por grupo en paralelo).
  - **e2e:** `label.cjs`, `crew.cjs`, `career.cjs`.
  - **Rendimiento antes/después:** compilar la versión anterior en un worktree con `node_modules` enlazado (`npx vite build --outDir <carpeta>`), servirla con `npx vite preview --outDir <carpeta> --port 4174` y pasar `tools/perf/scenes.cjs` a las dos.
  - **Siguiente:**
    - acuerdos de negocio diseñados en GAME_DESIGN §32 ([FUTURO]);
    - decidir si crecer debe pesar más que ir solo (D-111);
    - vitrinas del museo;
    - rivales que reaccionen.
- 0.38.0 (sin publicar):
  - **Código:** `commissions.ts` (encargos, derechos), `distribution.ts` (territorios; trabajo `localize`), `rivals.ts` (estrategia de rivales; ventana `showRivals`), `museum.ts` (piezas; `MUSEUM_SLOTS` y `museumPiece` en render), `afterlife.ts` (reconocimiento tardío), `gameEconomics`/`investments` en `finance.ts`, `recentEditions` en `products.ts`.
  - **Estrategias nuevas:** CO/CS (encargos) y DT/DS (territorios).
  - **e2e:** `business.cjs`.
  - **Regla nueva:** lo que el jugador puede ignorar (ofertas, titulares) no usa `newId`. Ids propios y deterministas, para no cambiar la suerte del resto.
  - **Siguiente:**
    - vigilar R-018 (P y Q a 20 años);
    - participación de editoriales en decisiones;
    - plantillas de rivales;
    - jubilación de veteranos.
- 0.39.0 (sin publicar, Release Candidate):
  - **Código:** `src/platform/native.ts` (único punto nativo), `src/platform/durable.ts` (copia duradera), `src/app/quality.ts`, `src/pwa/sw.template.js` y el complemento `empires-sw` de `vite.config.ts`.
  - **Proyectos:** `android/`, `ios/` y `capacitor.config.ts`.
  - **Herramientas:**
    - `tools/brand/generate.cjs` (iconos y gráficos);
    - `tools/store/screenshots.cjs` (capturas reales) y `check-listing.cjs` (límites de los textos);
    - `tools/release/sync-version.cjs` (versión a iOS) y `licenses.cjs` (avisos de terceros);
    - `tools/perf/leaks.cjs`;
    - e2e `saves.cjs` y `webprod.cjs`;
    - `tools/release/web-preflight.cjs`: comprobación previa de `dist/` y ZIP para Hostinger (bloquea si quedan datos del titular), D-126;
    - e2e `upgrade-web.cjs`: actualización real de la web (versión publicada → candidata) en la misma dirección. La versión antigua se compila en un worktree de `production-web` con enlace a `node_modules`, sin tocar la rama.
  - **Auditoría:** exige 44 px y que el HUD no se solape; incluye iPad vertical y Android 20:9.
  - **Compilar Android aquí:** hace falta el SDK. `dl.google.com` ya está permitido en el entorno «Empires»; se instaló en `/root/android-sdk`, que no se conserva entre contenedores (`docs/ANDROID_RELEASE.md`).
  - **Regla nueva:** las pruebas e2e localizan los elementos por atributos estables (`data-*`, `id`), nunca por su texto accesible.
  - **Publicar la web:** enviar a `production-web` la publica sola (Hostinger, ~15 s). Pasos, comprobación con `tools/e2e/site-check.cjs` y vuelta atrás en `docs/DEPLOY_WEB.md`. Este entorno puede enviar ramas pero no etiquetas. `empires.top` y `www.empires.top` están permitidos en la red del entorno «Empires».
  - **Despliegue web preparado** (D-126): páginas `/privacidad/` y `/privacy/`, comprobación previa, ZIP, actualización 0.35 → 0.39 probada. Pasos del titular en `docs/WEB_RELEASE.md`.
  - **Siguiente:**
    - el titular rellena los 6 datos de las páginas de privacidad y decide la redirección de `www`; después, candidata nueva, `web-preflight.cjs dist --package` y, si el titular lo aprueba, llevarla a `production-web`;
    - pruebas en dispositivos reales (`docs/DEVICE_TESTING.md`);
    - firmar el AAB y compilar iOS en un Mac;
    - lo que encuentre el titular al probar.
- **Compilar la candidata después de crear su commit:** (resuelto en 0.34.0 con `release.mjs candidate`, que se niega a compilar con cambios sin commit) el bundle lleva el commit en el menú; si se compila antes, la etiqueta es la del commit anterior (pasó en 0.33.0: mismo código, solo cambia ese texto).
- **Worktrees de publicación:** enlazar `node_modules` para compilar, pero añadir al commit solo rutas concretas (`git add docs/...`), nunca `git add -A`; para «antes/después» con código anterior, usar `/home/user/empires/node_modules/.bin/vitest` desde el worktree.
- Si el entorno se reinicia, el servidor de vista previa muere: relanzarlo antes de repetir suites e2e.
- Publicación desde un worktree (`git worktree add <dir> <candidata>`, con enlace a `node_modules`) cuando la rama de desarrollo ya lleva trabajo de la siguiente versión; después se fusiona el commit de publicación en la rama.
- Lección de método: no ejecutar `vitest` (simulaciones de carrera) mientras corren las e2e: altera los tiempos.

## Tareas pendientes (sin orden fijado: el propietario decidirá tras jugar)

> Todas las decisiones D-053 en adelante siguen **provisionales** hasta la confirmación explícita del propietario. Nada de esta lista está empezado salvo donde se indica.

**Estado de la petición «Road to Alpha» (26 bloques):** hechos 1 (parcial: R-017), 2, 3, 4, 16, 17 y 26. El resto, pendiente:

1. **Rendimiento** (bloque 18): medir escenas 1–9 con `tools/perf/scenes.cjs` antes/después; distinguir GPU por software, emulación y hardware real; oficinas grandes y muchos Empirians en móviles modestos. Sin medir en dispositivos reales (R-014).
2. **Economía a veinte años** y **R-018** (parcial en 0.36.0: ver `GAMEPLAY_REVIEW.md` §13; sigue habiendo 13–21 M a 20 años con 6 personas): 5,7–7,2 M acumulados a 10 años incluso con impuestos (D-092); desglose por fuente con `economy20.report.ts`; el plazo sobrado de equipos grandes (juegos medianos de 98 días que cabrían en 56); inversiones interesantes para estudios ricos sin romper el indie pequeño; idea de «fatiga de tema» al repetir. Reescalar ingresos/costes requiere decisión del propietario (afecta a D-062). Mismas semillas, nunca ajustar umbrales para que pase.
3. **R-017:** resuelto en 0.34.0 (D-098, provisional). Solo vigilar en la revisión económica.
4. **Superproducciones:** hechas en 0.36.0 (D-105). Pendiente: financiación de grandes producciones con editoriales (bloque 11), publicación del fabricante, presentaciones de lanzamiento (bloque 7).
5. **Accesibilidad** (bloque 20): contraste de color, tamaño de texto ajustable, botones táctiles de 44–48 px (hoy 36 px), navegación completa por teclado, reducir movimiento (ya respeta `prefers-reduced-motion`), daltonismo en chips de color.
6. **Museo físico** (bloque 8): sala del museo con los recuerdos de cada juego (hoy el museo es una instalación, D-082).
7. **Mejoras de jugabilidad:** identidad de proyectos (bloque 6), lanzamientos emocionantes (7), construcción avanzada (9), expansión (10), editoriales avanzadas (11), comunidad por grupos (12), acontecimientos memorables (13), vida de oficina (14), revisión de música (15), auditoría de diversión (22): lo que salga de las pruebas del propietario manda.
8. **Guardados y recuperación** (bloque 19): pruebas de corrupción y recuperación desde copias, exportación periódica sugerida.
9. **Calidad de vida con catálogos grandes** (bloque 21), **preparación de la alpha** (24, sin publicar alpha) y **mejoras propias** (25).
10. **Interfaz:** auditoría de ocupación de pantalla (no solo que quepa); ventanas de resultados en cola tras muchos lanzamientos seguidos a 8x (agruparlas).
11. **Editoriales (D-101):** medir con el simulador el rechazo tras fracasos; revisar los mínimos.
13. **Etiqueta de versión sin `.git`:** `vite.config.ts` (`buildInfo`) solo confía en `release.json` si no hay programa `git`; si hay `git` pero la carpeta no es un repositorio (ZIP, panel sin historial), el menú muestra `unknown`. Corrección propuesta: tratar «no es un repositorio» (`git rev-parse --git-dir` falla) igual que «sin git». Requiere candidata nueva (cambia la configuración de compilación). Mientras tanto: `EMPIRES_COMMIT`/`EMPIRES_BUILD_DATE` (ver `DEPLOY_WEB.md`).
12. **Pruebas en dispositivos reales:** lista de 14 pruebas en `docs/MOBILE_AUDIT.md` (las hace el propietario).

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

## Flujo de publicación (resumen, D-100 desde 0.34.0)
1. Commit de la candidata en la rama de desarrollo (árbol limpio).
2. `node tools/release/release.mjs candidate` → compila `dist/` para ese commit (etiqueta = commit, fecha = fecha del commit) y escribe `.release/candidate.json` (hash de cada archivo y del bundle).
3. Con ese mismo `dist/` (sin recompilar): `npx vitest run`, `npx vite preview --port 4173` + `bash tools/e2e/run-all.sh`, `npm run gallery` (falla si alguna imagen no se generó en esa ejecución), prueba de actualización desde la versión anterior.
4. Worktree de `production-web`: fusionar el commit de origen, `node <repo>/tools/release/release.mjs stamp <repo>/.release/candidate.json` (escribe `release.json`), enlazar `node_modules` y `node <repo>/tools/release/release.mjs verify <repo>/.release/candidate.json` → debe decir «identical». Fila en `docs/WEB_RELEASES.md` con el commit de origen y el hash del bundle; `git add release.json docs/WEB_RELEASES.md docs/screenshots` (rutas concretas, nunca `-A`); commit; comprobar ancestro; `git push origin <commit>:refs/heads/production-web`.
5. Fusionar el commit de publicación en la rama de desarrollo (la etiqueta de desarrollo sigue siendo correcta: `release.json` solo vale mientras el código sea el de su commit de origen).
Nunca `main`, nunca PR, nunca desplegar en Hostinger (lo hace el propietario).
