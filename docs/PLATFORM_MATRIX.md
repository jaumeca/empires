# EMPIRES 0.39.0 — Matriz de plataformas

Leyenda:
- ✅ **Funciona y está probado** (automático, con la evidencia indicada).
- 🟨 **Funciona; falta probarlo en hardware real** (emulado o solo compilado).
- 🟧 **Necesita modificaciones** o una acción externa.
- ⬜ **No implementado.**
- ➖ **No es necesario para publicar.**

**«Probado»** significa: Chromium automatizado, con GPU por software, en Linux, y móviles y tabletas emulados. Ningún punto se ha probado en un dispositivo físico, en Safari ni en una app instalada (`docs/DEVICE_TESTING.md`).

## Arquitectura (D-121)
**Un solo núcleo:** el juego web (TypeScript + Three.js, compilado con Vite en `dist/`).
- **Web:** se sirve tal cual, como aplicación web instalable (PWA).
- **iOS y Android:** lo empaquetan con **Capacitor 8.5.3**, que sirve los archivos locales en un WebView nativo.
- **Lo específico de cada plataforma** está aislado en `src/platform/native.ts`: botón atrás, ciclo de vida, vibración y almacenamiento duradero. La web no carga ningún complemento nativo (se cargan bajo demanda solo dentro de la app).
- **Por qué Capacitor** y no otra opción:
  - el juego ya es web y WebGL;
  - un motor nativo o React Native obligaría a reescribir el render y la interfaz;
  - Cordova está en declive;
  - una PWA sola no se publica en la App Store;
  - un envoltorio TWA solo sirve para Android.

  Capacitor ya estaba decidido (D-007) y mantiene un único código.

## Matriz

| Área | Web | Android | iOS / iPadOS |
|---|---|---|---|
| Compilación de producción | ✅ `npm run build`; servida con las cabeceras de producción (`webprod.cjs` 11/11) | 🟨 AAB y APK compilados (Gradle, SDK 36) y verificados por dentro; **no ejecutados** | 🟧 Proyecto generado (`ios/`), **sin compilar**: hace falta un Mac con Xcode 26 |
| Identificador y versión | ✅ 0.39.0 en el menú | ✅ `top.expires.empires`, 0.39.0 (3900) | 🟨 `top.expires.empires`, 0.39.0 (3900) en el proyecto |
| Firma | ➖ | 🟧 La configuración lee `keystore.properties`. Falta la clave del titular | 🟧 Falta la cuenta de Apple Developer y la firma en Xcode |
| Icono y pantalla de inicio | ✅ favicon, iconos PWA (también adaptable) | 🟨 adaptativo, redondo, pantalla de inicio (generados; no vistos en un teléfono) | 🟨 AppIcon 1024 y Splash (no vistos en un iPhone) |
| Controles táctiles (pellizco, arrastre, decoración) | 🟨 emulados en Chromium | 🟨 | 🟨 |
| Objetivos táctiles ≥ 44 px | ✅ auditoría en 10 tamaños | ✅ (mismo código) | ✅ (mismo código) |
| Zonas seguras (muesca, barras) | 🟨 CSS `env(safe-area-inset-*)`; no hay muesca en la emulación | 🟨 SystemBars `css` | 🟨 `contentInset: never` |
| Orientación vertical y horizontal | ✅ auditoría en ambas | 🟨 | 🟨 |
| HUD sin solapamientos | ✅ nueva comprobación en la auditoría | ✅ | ✅ |
| Botón atrás | ➖ (Escape en escritorio) | 🟨 implementado (cierra ventanas, nunca decisiones; sin nada abierto, guarda y va al inicio) | ➖ |
| Segundo plano: pausa, guardado y silencio | ✅ (visibilitychange) | 🟨 evento `pause` de Capacitor | 🟨 evento `pause` de Capacitor |
| Volver de segundo plano | ✅ sigue en pausa | 🟨 | 🟨 |
| Vibración | ➖ | 🟨 lanzamiento y premio | 🟨 |
| Guardado automático (cada minuto y en eventos) | ✅ | ✅ (mismo código) | ✅ (mismo código) |
| Copia duradera de la partida | ✅ IndexedDB, recuperación probada (`saves.cjs` 9/9) | 🟨 archivo privado (Filesystem) | 🟨 archivo privado (Filesystem) |
| Exportar / importar con confirmación | ✅ | 🟨 la exportación usa la descarga del WebView: comprobar en el dispositivo | 🟨 comprobar en el dispositivo (Compartir) |
| Migraciones de partidas antiguas (0.37 y 0.38) | ✅ `save037`, `save038` | ✅ | ✅ |
| Sin conexión | ✅ service worker (`webprod.cjs`) | ✅ (archivos locales) | ✅ (archivos locales) |
| Actualizaciones | ✅ anunciadas, nunca forzadas | ➖ (las hace la tienda) | ➖ |
| Calidad gráfica automática / alta / media / baja | ✅ (`quality.test.ts`, rendimiento medido) | 🟨 | 🟨 |
| Diagnóstico técnico | ✅ | 🟨 | 🟨 |
| Fugas de memoria y escuchadores | ✅ `tools/perf/leaks.cjs` | ✅ (mismo código) | ✅ (mismo código) |
| Español / inglés | ✅ pruebas de catálogo; comillas por idioma | ✅ | ✅ |
| Accesibilidad básica (etiquetas, reducir movimiento, contraste del diseño) | 🟨 parcial (ver `RELEASE_READINESS.md`) | 🟨 | 🟨 |
| Privacidad: sin datos, red, cookies ni anuncios | ✅ comprobado en el código y con la CSP | ✅ | ✅ |
| Política de privacidad publicada | 🟧 borrador; falta la URL y los datos del titular | 🟧 | 🟧 |
| Licencias de terceros en el producto | ✅ pantalla de créditos y `third-party-licenses.txt` | ✅ incluidas en el AAB | ✅ incluidas en la app |
| Capturas y textos de tienda | ➖ | ✅ generados (1920×1080, 2560×1600, es/en) | ✅ generados (2868×1320, 2752×2064, es/en) |
| Sincronización en la nube | ⬜ fuera de alcance (`RELEASE_READINESS.md` §8) | ⬜ | ⬜ |
| Monetización | ⬜ no se ha introducido nada (decisión del titular) | ⬜ | ⬜ |
