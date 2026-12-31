# EMPIRES — Little People. Big Ideas.

Videojuego premium de simulación y gestión en el que pequeños personajes voxel, los **Empirians**, construyen software en oficinas en miniatura y levantan un imperio tecnológico.

**Estado:** versión **0.53.0** (compilación 5300): añadir una función con el plan justo cuesta y una que no encaja con el tema no paga su trabajo (D-237); pruebas de carrera con más semillas (Q-017); ventas a la vista en el móvil como píldora visual y bocadillo del fundador que no se tapa. Antes, 0.52.0: actividades durante el desarrollo (D-236), decisiones de reparto (D-235), investigación a pantalla completa (D-234), ventas visuales (D-233) y opciones no disponibles que dicen por qué (D-232).

**Ramas:** `desarrollo` (trabajo) y `despliegue` (última versión validada); ver [`docs/RAMAS.md`](docs/RAMAS.md).

**Despliegue web:** se compila desde `despliegue` y se publica en el canal técnico `production-web`, que Hostinger copia tal cual. Instrucciones en [`docs/DEPLOY_WEB.md`](docs/DEPLOY_WEB.md), versiones en [`docs/WEB_RELEASES.md`](docs/WEB_RELEASES.md). iPhone y iPad: [`docs/IOS_RELEASE.md`](docs/IOS_RELEASE.md).

![La oficina](docs/screenshots/g08-development.jpg)

Galería de revisión visual: [`docs/screenshots/README.md`](docs/screenshots/README.md).

## Probarlo

Requiere Node ≥ 22.12 y npm ≥ 11 recomendado (`npm ci` funciona también con npm 10; ver D-028).

```bash
npm ci
```

```bash
npm run dev
```

Abre http://localhost:5173 (en horizontal si es un móvil en la misma red: `npm run dev -- --host`).

- Solo para desarrollo: `?debug` (diagnóstico y **partida de pruebas separada**, nunca toca la normal) · `?debug&fresh` partida de pruebas nueva · `?cam=iso` cámara isométrica.
- En ordenador: Espacio pausa, 1–4 velocidad, P proyecto, C encargos, N periódico, D decorar, T equipo, M menú (lista completa en el menú).

## Comprobaciones

```bash
npm test
```

```bash
npm run build
```

```bash
npm run sim
```

```bash
npm run e2e
```

(`npm run e2e` necesita `npm run dev` en marcha; `npm run gallery` regenera la galería y necesita `npm run build` + `npx vite preview --port 4173`.)

## Documentos

- [`CLAUDE.md`](CLAUDE.md) — instrucciones permanentes para Claude Code
- [`docs/DEVELOPMENT_LOG.md`](docs/DEVELOPMENT_LOG.md) — registro de desarrollo
- [`docs/GAME_DESIGN.md`](docs/GAME_DESIGN.md) — documento maestro de diseño
- [`docs/ROADMAP.md`](docs/ROADMAP.md) — fases, tareas y criterios de aceptación
- [`docs/DECISIONS.md`](docs/DECISIONS.md) — registro de decisiones
- [`docs/ART_DIRECTION.md`](docs/ART_DIRECTION.md) — identidad visual
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — arquitectura técnica
- [`docs/ASSET_REGISTRY.md`](docs/ASSET_REGISTRY.md) — procedencia y licencias de recursos
- [`docs/DEPLOY_WEB.md`](docs/DEPLOY_WEB.md) — despliegue web (Hostinger) y partidas guardadas

© Todos los derechos reservados (D-016).
