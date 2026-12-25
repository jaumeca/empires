# EMPIRES — Despliegue de la versión web (Hostinger)

> Desde el 2026-12-19, con autorización expresa del titular para el lanzamiento web, Claude Code puede publicar enviando a `production-web`. Sin esa autorización, publica el titular. Nunca se tocan DNS, el dominio ni la configuración de Hostinger.

> **Ramas (D-202, `docs/RAMAS.md`):** la versión se compila desde **`despliegue`** (código fuente validado). `production-web` es solo el canal técnico que Hostinger copia: recibe los archivos compilados, nunca código fuente.

## Cómo se publica de verdad (comprobado el 2026-12-19)

| Qué | Valor |
|---|---|
| Dominio | **https://empires.top** (también `www.empires.top`, sin redirección por ahora) |
| Alojamiento | Hostinger, alojamiento compartido con su CDN (`server: hcdn`) y HTTPS |
| Mecanismo | **Despliegue Git de Hostinger**: `public_html` es un clon de la rama **`production-web`**. Hostinger hace `git pull` **automáticamente** al recibir un envío a esa rama (unos 15 s), **sin compilar** |
| Qué contiene `production-web` | **Solo los archivos compilados** (el contenido de `dist/`), más `release.json` y `README.md` (D-127) |
| Credenciales | Ninguna: basta con enviar a `production-web`. No hacen falta FTP, SSH ni contraseñas de Hostinger |

**Cómo se descubrió:** hasta el 2026-12-19, `production-web` contenía el código fuente. Hostinger lo copiaba tal cual: empires.top servía el `index.html` de desarrollo (página en blanco desde el 2026-12-05, error «MIME type video/mp2t» al cargar `/src/app/main.ts`) y dejaba legible todo el repositorio (`CLAUDE.md`, `package.json`, `docs/`…). La fecha de los archivos publicados coincidía con el commit de `production-web` con segundos de diferencia, y `/.git/` respondía 403 (existe y está protegido).

### Publicar una versión (lo hace Claude Code con autorización del titular, o el titular)
1. En **`despliegue`** (ya integrada desde `desarrollo`), desde un commit limpio y con todas las pruebas en verde:
   ```bash
   node tools/release/release.mjs candidate
   ```
   ```bash
   node tools/release/web-preflight.cjs dist
   ```
2. En un checkout de `production-web` (por ejemplo `git worktree add <dir> production-web`):
   ```bash
   node tools/release/release.mjs publish .release/candidate.json <dir>
   ```
   Sustituye el contenido por el de `dist/` probado, escribe `release.json` y comprueba archivo por archivo que es la candidata. Después, commit en `production-web` y envío normal (nunca forzado: Hostinger hace `git pull`).
3. A los ~15 s, comprobar la web real:
   ```bash
   node tools/e2e/site-check.cjs https://empires.top/ /tmp/site <versión> <commit>
   ```
   Juego, escena 3D, partida nueva guardada y recuperada, versión del menú, sin archivos que falten ni errores, en escritorio y en móvil.
4. Registrar la versión en `docs/WEB_RELEASES.md`.

### Volver a la versión anterior (recuperación)
- Cada publicación es un commit de `production-web`. Para volver a la anterior, revertir ese commit (sin reescribir historia) y enviar. Hostinger la publica en unos 15 s:
  ```bash
  git revert --no-edit <commit-de-la-publicación>
  ```
  ```bash
  git push origin production-web
  ```
- Los commits de cada versión publicada están en `docs/WEB_RELEASES.md`. El estado anterior al cambio de formato (código fuente, web en blanco) es el commit `c3cf2ef`; no tiene sentido volver a él.
- Partidas: volver a una versión anterior no las borra. Una versión antigua no sabe abrir una partida guardada por una más nueva: la aparta en cuarentena y empieza otra. Por eso conviene corregir hacia delante cuando el fallo no es grave.

> **Etiquetas:** este entorno no puede enviar etiquetas Git a GitHub (el proxy lo rechaza). Las versiones se identifican por el commit y `release.json`. El titular puede crear las etiquetas desde su equipo si las quiere.

## Lo que sigue es la guía anterior (otras formas de alojar `dist/`)

## Resumen rápido

| Qué | Valor |
|---|---|
| Ramas | `desarrollo` (trabajo) y `despliegue` (versión validada, de donde se compila). `production-web`: canal técnico de Hostinger, solo archivos compilados. No hay `main` (`docs/RAMAS.md`) |
| Node.js | **22.x, versión 22.12 o superior** (Vite 8 no funciona con Node 18 ni con 22.0–22.11) |
| npm | **11** recomendado (el proyecto declara `npm@11.21.1`). **npm 10 también instala bien con `npm ci`** (comprobado con 10.9.9: solo avisa por la versión) |
| Instalación | `npm ci` |
| Compilación | `npm run build` (comprueba los tipos y compila) |
| Carpeta que se sirve | **`dist/`** |
| Variables de entorno | Ninguna obligatoria (ver abajo `EMPIRES_COMMIT`, opcional) |
| Servidor | Cualquier alojamiento de **archivos estáticos**. Sin backend, sin base de datos, sin servidor de Vite |

## Qué contiene `dist/`

```
dist/
├── index.html               ← página del juego
├── .htaccess                ← Apache/LiteSpeed: HTTPS, caché, seguridad (CSP), compresión, 404
├── sw.js                    ← 0.39.0: modo sin conexión y actualizaciones (se genera al compilar)
├── manifest.webmanifest     ← 0.39.0: instalar como aplicación (PWA)
├── 404.html                 ← página «no encontrada»
├── favicon.svg, icons/      ← iconos (pestaña, inicio del móvil, PWA)
├── og-image.png             ← vista previa al compartir el enlace
├── third-party-licenses.txt ← avisos de licencia de terceros (los muestra el juego)
├── privacidad/, privacy/   ← 0.39.0: política de privacidad (es / en), D-126
└── assets/
    ├── index-<hash>.js       ← juego completo (Three.js incluido)
    ├── <otros>-<hash>.js     ← piezas pequeñas (adaptadores nativos que la web no usa)
    └── index-<hash>.css
```

- Todos los modelos voxel, texturas e iconos se generan por código: no hay imágenes ni modelos externos que copiar.
- No se carga nada de otros dominios (ni fuentes, ni analítica, ni CDN). Funciona sin conexión una vez cargado.
- Las rutas son **relativas** (`base: './'` en `vite.config.ts`): el juego funciona en la raíz del dominio (`https://dominio/`) o en una subcarpeta (`https://dominio/juego/`) sin cambiar nada. Comprobado sirviendo `dist/` con un servidor estático simple desde una subcarpeta.
- Es una sola página sin rutas internas: **no hacen falta reglas de reescritura**.

## Opción A — Hostinger compila el proyecto (planes con aplicaciones Node.js)

Si tu plan permite crear una aplicación web desde un repositorio Git con paso de compilación:

1. Conecta el repositorio `jaumeca/empires` y elige la rama **`production-web`**.
2. Versión de Node.js: **22.x** (22.12 o superior).
3. Comando de instalación: `npm ci`
4. Comando de compilación: `npm run build`
5. Directorio de salida / publicación: `dist`
6. Si el panel pide un comando de arranque: no hace falta ninguno; es un sitio estático. Si obliga a poner uno, usa la opción "sitio estático" o la opción B.

## Opción B — Subir los archivos ya compilados (cualquier plan, también hosting compartido)

No todos los planes de Hostinger ejecutan Node.js. El despliegue **Git** del hosting compartido (hPanel → Avanzado → Git) **solo copia el repositorio, no compila**, así que servir el repositorio tal cual **no funciona** (el `index.html` de la raíz es el de desarrollo). En ese caso:

1. En tu ordenador (con Node 22.12+):
   ```bash
   git clone -b production-web https://github.com/jaumeca/empires.git
   ```
   ```bash
   cd empires
   ```
   ```bash
   npm ci
   ```
   ```bash
   npm run build
   ```
2. Sube el **contenido** de `dist/` (no la carpeta, sino lo que hay dentro, incluido `.htaccess` y `assets/`) a `public_html/` (o a la subcarpeta que quieras) con el Administrador de archivos de hPanel o por FTP.
3. Si tu cliente FTP oculta los archivos que empiezan por punto, activa "mostrar archivos ocultos" para subir `.htaccess` (es opcional pero recomendable).

## Qué versión es (desde 0.34.0, D-100)

En `production-web` hay un archivo `release.json` con la versión, el **commit de origen** (el del código probado) y el hash del bundle probado. Al compilar esa rama, el menú del juego muestra ese commit de origen y la fecha de ese commit (no el día en que se compila): la misma rama da siempre los mismos archivos. Para comprobarlo en tu ordenador (opcional): `node tools/release/release.mjs verify` con el `candidate.json` de esa versión compara byte a byte; el hash del bundle está en `docs/WEB_RELEASES.md`.

**Importante si se compila sin la carpeta `.git`** (descarga en ZIP, o un panel que copia los archivos sin el historial): el menú mostrará `unknown` en lugar del commit (limitación conocida de 0.35.0, el juego es el mismo). Para ver la etiqueta correcta, compila con las variables de la versión; el resultado es **idéntico byte a byte** al bundle probado (comprobado):

```bash
EMPIRES_COMMIT=a8e9f22 EMPIRES_BUILD_DATE=2026-12-05 npm run build
```

En Hostinger (opción A) se definen como variables de entorno de la aplicación: `EMPIRES_COMMIT` = `a8e9f22`, `EMPIRES_BUILD_DATE` = `2026-12-05`. Con un `git clone` normal (opción B) no hace falta nada.

## Actualizar la versión desplegada

1. Mira el registro de versiones (`docs/WEB_RELEASES.md`) para saber qué commit de `production-web` quieres.
2. Opción A: pulsa "volver a desplegar" (o activa el despliegue automático al hacer push en `production-web`).
3. Opción B: vuelve a compilar y **sustituye** los archivos: borra la carpeta `assets/` antigua y sube la nueva junto con `index.html` (los nombres de los archivos cambian en cada versión; los antiguos pueden quedarse, pero ocupan espacio).
4. Abre el juego y comprueba en **Menú** la línea `EMPIRES v… · <commit> · <fecha>`: debe coincidir con la versión desplegada. Si sigue la anterior, recarga con Ctrl+F5 (el `.htaccess` evita casi siempre este problema).
5. **Las partidas no se pierden al actualizar** (ver abajo).

Para volver a una versión anterior: en `production-web` cada versión estable tiene su commit en `docs/WEB_RELEASES.md`; compila ese commit (`git checkout <commit>`, `npm ci`, `npm run build`) y súbelo. **Cuidado:** una versión antigua no sabe abrir partidas guardadas por una más nueva; no las borra (las aparta en una ranura de cuarentena del navegador), pero empezará una partida nueva. Antes de volver atrás, exporta tu partida; al volver a la versión nueva, impórtala.

## Caché, seguridad y modo sin conexión (`.htaccess`, `sw.js`)

`.htaccess` está incluido en `dist/` (sale de `public/.htaccess`). Solo lo leen servidores Apache/LiteSpeed, lo habitual en Hostinger. Desde 0.39.0 hace esto:
- Redirige a **HTTPS**. Activa antes el certificado SSL gratuito del dominio en hPanel.
- `index.html`, `sw.js` y el manifiesto se comprueban siempre: así se descubre enseguida que hay una versión nueva. Los archivos con código en el nombre (`assets/`) se guardan un año en caché.
- **Cabeceras de seguridad:**
  - una política de contenido estricta (CSP): el juego solo carga sus propios archivos y no se conecta a nada;
  - `nosniff`, sin referer;
  - permisos de cámara, micrófono y ubicación desactivados;
  - HSTS.
- **Compresión** (deflate) y la página **404** propia.

Comprobado con `tools/e2e/webprod.cjs`, que sirve `dist/` con esas mismas cabeceras: 11/11 (el juego funciona con la CSP, sin conexión, se actualiza y muestra la 404).

**Modo sin conexión (PWA, 0.39.0, D-122):**
- Tras la primera visita, el juego se guarda en el navegador y funciona sin conexión.
- **Una versión nueva nunca recarga en mitad de una partida:** aparece el aviso «Hay una versión nueva de EMPIRES · Actualizar». Al pulsarlo se guarda primero y luego se recarga.
- Si se ignora el aviso, la versión nueva se aplica al cerrar todas las pestañas del juego.
- Cada versión tiene su propia caché, con la lista exacta de sus archivos, así que nunca se mezclan archivos de dos versiones.

Subcarpeta: el juego y su `sw.js` funcionan en una subcarpeta. Solo la línea `ErrorDocument 404 /404.html` y los enlaces de `404.html` apuntan a la raíz: en una subcarpeta, añade la subcarpeta a esa ruta.

## Variables de entorno

- **Ninguna obligatoria.**
- `EMPIRES_COMMIT` (opcional): si el servidor compila sin la carpeta `.git`, el menú mostrará `unknown` como commit. Para verlo, define `EMPIRES_COMMIT` con el commit desplegado. No contiene secretos.

## Partidas guardadas (importante)

- Se guardan **en el navegador** del dispositivo, sin cuentas ni servidores, en dos sitios:
  - en `localStorage`: la partida y dos copias de seguridad;
  - en **IndexedDB**: una copia duradera (0.39.0, D-120).

  Si `localStorage` se pierde, la partida vuelve de IndexedDB al abrir el juego, con aviso (comprobado en `tools/e2e/saves.cjs`). El juego pide además al navegador **almacenamiento persistente**, para que no lo borre al hacer sitio. El juego funciona sin conexión.
- Están ligadas al **origen web**: protocolo + dominio + puerto. `https://empires.top`, `http://empires.top`, `https://www.empires.top` y un subdominio son orígenes distintos y **no comparten partidas**. Elige una dirección y úsala siempre (lo ideal: HTTPS y una sola forma del dominio).
- **No se sincronizan** entre dispositivos ni entre navegadores. Para llevar una partida a otro sitio: Menú → *Exportar partida* (archivo `.empires`) y en el otro dispositivo Menú → *Importar partida*.
- Borrar los datos del sitio en el navegador o usar navegación privada elimina las partidas: exporta de vez en cuando.
- **Actualizar el juego no borra nada**: el formato tiene versión y migraciones (las partidas de la primera v0.1 siguen cargando, comprobado en `tools/e2e/persistence.cjs`). El juego guarda solo al pausar, al decidir, **cada minuto de juego** (0.39.0) y **al cerrar la pestaña o cambiar de aplicación**. Mantiene dos copias de seguridad y aparta (no borra) los archivos dañados.
- Las direcciones de prueba (`?debug`, `?fresh`, `?seed=`) solo sirven para desarrollo: `?fresh` y `?seed` se **ignoran** si no va `?debug`, y con `?debug` el juego usa un espacio de guardado separado, así que **nunca** tocan tu partida normal. No las uses para jugar.

## Comprobaciones hechas antes de cada versión estable

- 0.39.0: `node tools/release/web-preflight.cjs dist --package` sobre la candidata: archivos, service worker, versión, secretos, sitios externos y datos del titular. Genera el ZIP para subir (`docs/WEB_RELEASE.md`).

- `npm ci` limpio desde el lockfile (npm 10 y 11) y `npm run build` sin errores.
- Pruebas automáticas (`npm test`) y e2e en Chromium: partida completa, decoración táctil, encargos, persistencia/migraciones, escritorio (teclado y ratón).
- `dist/` servido por un servidor estático simple desde la raíz y desde una subcarpeta, sin errores en la consola.
- 0.39.0: `tools/e2e/webprod.cjs` (cabeceras de `.htaccess`, CSP, sin conexión, actualización, 404) y `tools/e2e/saves.cjs` (copia duradera).
- No incluye: validación en móviles reales (pendiente; lista en `docs/DEVICE_TESTING.md`).

## Qué no hace falta configurar

GitHub Pages, Vercel, Netlify, Cloudflare ni ningún otro proveedor; ninguna base de datos; ningún backend; ninguna clave. No cambies DNS por este juego.
