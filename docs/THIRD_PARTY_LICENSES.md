# EMPIRES — Inventario de terceros y licencias

> 0.39.0 (2026-12-18). Generado y comprobado desde `node_modules` (`npm ls --omit=dev`) y `docs/ASSET_REGISTRY.md`. Los textos completos de las licencias se distribuyen con el juego en `public/third-party-licenses.txt` (se regenera con `node tools/release/licenses.cjs`) y se ven en **Menú ▸ Créditos y licencias**.

## Software incluido en el juego distribuido (web, Android, iOS)

| Paquete | Versión | Licencia | Uso |
|---|---|---|---|
| three | 0.170.0 | MIT | Motor 3D (WebGL) |
| @capacitor/core | 8.5.3 | MIT | Puente web ↔ nativo (en la web no hace nada) |
| @capacitor/android | 8.5.3 | MIT | Contenedor Android |
| @capacitor/ios | 8.5.3 | MIT | Contenedor iOS |
| @capacitor/app | 8.1.2 | MIT | Botón atrás y ciclo de vida (solo en las apps) |
| @capacitor/filesystem | 8.1.6 | MIT | Copia duradera de la partida (solo en las apps) |
| @capacitor/haptics | 8.0.2 | MIT | Vibración discreta (solo en las apps) |
| @capacitor/share | 8.0.3 | MIT | Exportar partida con la hoja «Compartir» del sistema (solo en las apps) |
| @capacitor/synapse | 1.0.4 | ISC | Dependencia interna de Capacitor |
| tslib | 2.9.1 | 0BSD | Ayudas de TypeScript para los complementos |
| AndroidX (appcompat, core, coordinatorlayout, core-splashscreen, webkit, activity, fragment) | ver `android/variables.gradle` | Apache-2.0 | Solo en la app de Android |

Todas son licencias permisivas: permiten la distribución comercial a condición de **incluir los avisos de copyright**, cosa que se hace en `third-party-licenses.txt` y en la pantalla de créditos.

## Herramientas de desarrollo (no se distribuyen)
| Paquete | Licencia |
|---|---|
| vite 8.3.8, vitest 5.0.5 | MIT |
| typescript 5.9.3 | Apache-2.0 |
| @types/three, @types/node | MIT |
| @capacitor/cli 8.5.3 | MIT |
| Playwright y Chromium (preinstalados en el entorno de pruebas, fuera de `package.json`) | Apache-2.0 / BSD |

## Recursos del juego
- **Arte, modelos voxel, iconos, caras y animaciones:** todo original, generado por código (`docs/ASSET_REGISTRY.md`, A-001 en adelante). Todos los derechos reservados (D-016).
- **Icono de la app, pantallas de inicio, gráfico destacado e imagen para compartir** (0.39.0): originales. Salen de `tools/brand/icon.svg` y de las letras de píxel de `tools/brand/generate.cjs` (A-0xx, registrado en `ASSET_REGISTRY.md`).
- **Música y sonidos:** se sintetizan en tiempo real con Web Audio (`src/audio/`). No hay archivos de audio de terceros.
- **Tipografías:** ninguna incluida. El juego usa las del sistema (`ui-rounded`, `system-ui`…), así que no hay licencias tipográficas que cumplir.
- **Textos:** originales, en español e inglés.
- **Capturas de tienda:** del propio juego (`tools/store/screenshots.cjs`).

## Comprobaciones pendientes del titular
- Revisar que los nombres ficticios no coinciden con marcas reales registradas:
  - estudios rivales (PixelForge, ByteBakery, Nimbus Games, LoopLab);
  - editoriales (Pebble & Co., Lumen Publishing, Orbit);
  - distribuidores (Atlas, Mosaico, Harbor Bros.);
  - medios (PixelPost, Tecla Crítica…);
  - territorios (Nordia, Solmar, Islas Coral).

  Ya estaba pendiente desde A-010.
- **Nombre «EMPIRES»:** comprobar su disponibilidad como nombre de app en ambas tiendas y, si se desea, como marca. No se ha hecho ninguna búsqueda de marcas.
