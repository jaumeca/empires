# EMPIRES — Lista de comprobación de publicación

> Para cada versión candidata. Marca cada punto. **[C]** lo hace o comprueba Claude Code en el entorno de desarrollo; **[T]** lo hace el titular (cuentas, firma, dispositivos, decisiones legales). Estado de 0.39.0: `docs/RELEASE_READINESS.md`.

## 1. Código y pruebas
- [ ] [C] Árbol de trabajo limpio en `desarrollo`, integrado en `despliegue` (`docs/RAMAS.md`); `production-web` sin tocar.
- [ ] [C] Pruebas unitarias:
  ```bash
  npm test
  ```
- [ ] [C] Comprobación de tipos y compilación:
  ```bash
  npm run build
  ```
- [ ] [C] Batería e2e completa contra la compilación servida con `npx vite preview --port 4173`. Incluye la auditoría de interfaz a 44 px, `webprod` (CSP, sin conexión, actualización), `saves` (copia duradera) y los primeros minutos:
  ```bash
  bash tools/e2e/run-all.sh
  ```
- [ ] [C] Auditoría de interfaz en los 10 tamaños:
  ```bash
  node tools/e2e/audit.cjs http://localhost:4173 /tmp/audit
  ```
- [ ] [C] Fugas:
  ```bash
  node tools/perf/leaks.cjs http://localhost:4173
  ```
  Y rendimiento: `tools/perf/scenes.cjs` con `EMPIRES_QUALITY=high` y `EMPIRES_QUALITY=low`, frente a la versión anterior.
- [ ] [C] Si la simulación cambió (`git diff <anterior> -- src/sim src/content`): simulaciones a 10 y 20 años con 8 semillas (`tools/sim-runner/invest.report.ts`), comparadas con `docs/balance/`.
- [ ] [C] Partidas de versiones anteriores: `tests/sim/save037.test.ts` y `save038.test.ts`.

## 2. Seguridad y licencias
- [ ] [C] Sin vulnerabilidades en lo distribuido:
  ```bash
  npm audit --omit=dev
  ```
  Revisar también las de desarrollo.
- [ ] [C] Sin secretos: buscar claves, tokens y archivos de firma en los archivos y en el historial (`docs/PRIVACY_AND_COMPLIANCE.md` §9).
- [ ] [C] Regenerar los avisos si cambian las dependencias:
  ```bash
  node tools/release/licenses.cjs
  ```
  Y revisar `docs/THIRD_PARTY_LICENSES.md`.
- [ ] [T] Revisar los nombres ficticios y la disponibilidad del nombre «EMPIRES».

## 3. Versión
- [ ] [C] Subir la versión en `package.json` (cada subida a tienda necesita un número de build mayor).
- [ ] [C] Copiarla a iOS:
  ```bash
  node tools/release/sync-version.cjs
  ```
  Android la lee solo.
- [ ] [C] Actualizar `docs/DEVELOPMENT_LOG.md`, `docs/ROADMAP.md`, `docs/CONTINUAR_DESARROLLO.md` y `docs/DECISIONS.md`.

## 4. Web (`docs/WEB_RELEASE.md`, `docs/DEPLOY_WEB.md`)
- [ ] [T] Rellenar los datos del titular en `public/privacidad/index.html` y `public/privacy/index.html`, y decidir la redirección de `www` en `public/.htaccess` (D-126).
- [ ] [C] Candidata y comprobación previa: `node tools/release/release.mjs candidate`, luego `node tools/release/web-preflight.cjs dist --package`, que debe dar «RESULTADO: correcto». Después, `node tools/e2e/webprod.cjs dist /tmp/webprod` sobre esa misma `dist/`.
- [ ] [T] Aprobar la versión y publicar en `production-web` los archivos compilados desde `despliegue`.
- [ ] [T] Activar SSL en hPanel, compilar ese commit y subir el contenido de `dist/` (con `.htaccess`, `sw.js` y el manifiesto).
- [ ] [T] Comprobar: el juego carga, el menú muestra la versión, la 404 propia, el manifiesto y el service worker, y el modo avión.
- [ ] [T] Comprobar que `/privacidad/` y `/privacy/` muestran la política con los datos del titular (van incluidas en el paquete).
- [ ] [T] Registrar la versión en `docs/WEB_RELEASES.md`.

## 5. Android (`docs/ANDROID_RELEASE.md`)
- [ ] [T] Cuenta de Google Play Console.
- [ ] [T] Crear la clave de subida y `android/keystore.properties`, fuera de Git y con copia de seguridad.
- [ ] [C/T] Generar el AAB firmado:
  ```bash
  npm run build
  ```
  ```bash
  npx cap sync android
  ```
  ```bash
  cd android && ./gradlew bundleRelease
  ```
- [ ] [T] Instalar y probar en teléfono y tableta reales (`docs/DEVICE_TESTING.md`).
- [ ] [T] Ficha, seguridad de los datos, clasificación (IARC), público objetivo y prueba interna o cerrada; después, producción.

## 6. iOS (`docs/IOS_RELEASE.md`)
- [ ] [T] Mac con Xcode 26 o posterior y cuenta de Apple Developer.
- [ ] [T] Preparar el proyecto y abrirlo en Xcode:
  ```bash
  npm run build
  ```
  ```bash
  npx cap sync ios
  ```
  ```bash
  npx cap open ios
  ```
  En Xcode: firma con el equipo del titular, prueba en iPhone y iPad reales y genera el informe de privacidad.
- [ ] [T] Archive ▸ Upload ▸ TestFlight ▸ ficha, privacidad, clasificación por edades y revisión.

## 7. Tiendas (`docs/STORE_LISTINGS.md`)
- [ ] [C] Textos dentro de sus límites:
  ```bash
  node tools/store/check-listing.cjs
  ```
- [ ] [C] Capturas regeneradas con la versión final:
  ```bash
  node tools/store/screenshots.cjs http://localhost:4173 docs/store/screenshots
  ```
- [ ] [T] Revisar textos, capturas, iconos y gráfico destacado; decidir el precio.
