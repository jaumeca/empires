# EMPIRES — Publicación web (https://expires.top)

> Los pasos detallados de Hostinger están en `docs/DEPLOY_WEB.md` y el registro de versiones publicadas en `docs/WEB_RELEASES.md`. Este documento resume qué es la versión web 0.39.0 y cómo publicarla. **Claude Code no despliega:** lo hace el titular.

## La versión web
- **Producto:** una aplicación web estática: `dist/` tras `npm run build`. No tiene servidor, base de datos, cuentas, analítica, cookies ni conexiones externas.
- **Instalable (PWA):** manifiesto, iconos (con icono adaptable), pantalla completa y modo sin conexión tras la primera visita.
- **Actualizaciones seguras:**
  - Una versión nueva se anuncia y nunca recarga una partida en curso: «Actualizar» guarda primero.
  - Las partidas no están en las cachés del service worker, así que actualizar o limpiar cachés no les afecta.
- **Partidas:**
  - `localStorage`: la partida y dos copias de seguridad.
  - IndexedDB: una copia duradera.
  - Se pide almacenamiento persistente.
  - Exportar e importar, con confirmación antes de sustituir la partida en curso.
- **Metadatos:** título, descripción, Open Graph (`og-image.png`, 1200×630), icono táctil de Apple, `theme-color`, URL canónica `https://expires.top/` y `<noscript>`.
- **Seguridad:** HTTPS obligatorio, CSP estricta (solo recursos propios), `nosniff`, sin referer, HSTS y sin permisos de cámara, micrófono ni ubicación (`public/.htaccess`).
- **Navegadores comprobados:** Chromium (escritorio y emulación móvil, automatizado). Safari y Firefox reales: pendientes, en la lista manual de `docs/DEVICE_TESTING.md`.

## Publicar (lo hace el titular)
1. Comprobar que la versión está aprobada: `docs/RELEASE_READINESS.md` en «Web Ready» y la lista de `docs/RELEASE_CHECKLIST.md` completa.
2. Llevar la versión a la rama estable `production-web` (el titular decide cuándo; Claude Code no fusiona ramas).
3. Compilar exactamente ese commit:
   ```bash
   npm ci
   ```
   ```bash
   npm run build
   ```
4. Subir el **contenido** de `dist/` (incluidos `.htaccess`, `sw.js` y `manifest.webmanifest`) a `public_html/` en Hostinger (`docs/DEPLOY_WEB.md`, opción B), o desplegar desde Git (opción A).
5. Activar el certificado SSL del dominio en hPanel antes de subir: `.htaccess` redirige a HTTPS.
6. Comprobar en el navegador, en este orden:
   1. `https://expires.top/` carga el juego.
   2. **Menú** muestra `EMPIRES v0.39.0 · <commit>`.
   3. `https://expires.top/no-existe` muestra la 404 de EMPIRES.
   4. Herramientas de desarrollo ▸ Application: el manifiesto es válido y el service worker está activo.
   5. Recargar sin conexión (modo avión): el juego abre.
7. Registrar la versión en `docs/WEB_RELEASES.md`.

## Primera visita y jugador recurrente
- **Primera visita:**
  - pantalla de creación del fundador;
  - tutorial que se puede omitir;
  - en el menú, «Instalar EMPIRES» si el navegador lo permite (Chrome y Edge para Android y escritorio). En Safari para iOS: Compartir ▸ Añadir a pantalla de inicio.
- **Jugador recurrente:**
  - el juego abre su partida directamente, incluso sin conexión;
  - si se perdió `localStorage`, la recupera de la copia duradera y lo dice;
  - si hay una versión nueva, la anuncia sin interrumpir.

## Riesgos conocidos
- Las partidas son de cada navegador y de cada dirección: `expires.top` y `www.expires.top` no comparten partidas. Hay que elegir una (canónica: `https://expires.top/`) y redirigir la otra.
- Safari puede borrar los datos de una web que no se visita en 7 días si no se ha instalado en la pantalla de inicio. La copia en IndexedDB también se borra en ese caso. Por eso el juego recomienda exportar la partida, y la versión de App Store no tiene esta limitación.
- No se ha desplegado nunca 0.39.0 en Hostinger. Las cabeceras de `.htaccess` se han comprobado con un servidor de pruebas que aplica las mismas reglas, no con LiteSpeed real.
