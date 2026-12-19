# EMPIRES — Privacidad, seguridad y cumplimiento

> Revisión del código de 0.39.0 (2026-12-18). Lo que aquí se afirma se ha comprobado en el código y en las pruebas automáticas. **Este documento no es asesoramiento jurídico.** Antes de publicar, el titular debe revisarlo, completar los campos marcados con `[TITULAR: …]` y, si lo considera necesario, consultarlo con un profesional.

## 1. Qué datos trata EMPIRES (comprobado)

| Pregunta | Respuesta | Cómo se ha comprobado |
|---|---|---|
| ¿Analítica o telemetría? | **No** | No hay SDK ni llamadas de red: búsqueda de `fetch`, `XMLHttpRequest`, `WebSocket` y `sendBeacon` en `src/`. El único `fetch` lee `./third-party-licenses.txt`, un archivo local del propio juego. |
| ¿Cookies? | **No** | No se escriben cookies. |
| ¿Conexiones a servicios externos? | **No** | La política de seguridad de la web solo permite el propio origen (`connect-src 'self'`). La prueba `tools/e2e/webprod.cjs` juega con esa política sin violaciones. |
| ¿Datos personales? | **No salen del dispositivo** | El jugador escribe un nombre de fundador y de estudio, que pueden ser inventados. Se quedan en el almacenamiento local del dispositivo. |
| ¿Cuentas o inicio de sesión? | **No** | — |
| ¿Publicidad? | **No** | — |
| ¿Compras? | **No** | — |
| ¿Identificadores del dispositivo o de publicidad? | **No** | — |
| ¿Datos que salen del dispositivo? | **No** | Exportar una partida crea un archivo que el propio jugador guarda o comparte. El juego no lo envía a ninguna parte. |
| ¿Portapapeles? | Solo si el jugador pulsa «Copiar» en Diagnóstico | Copia datos técnicos locales: versión, gráficos, tamaño de la partida. |
| ¿Permisos del sistema? | Ninguno sensible | Android declara `INTERNET` por la plantilla de Capacitor, pero el juego no lo usa. iOS no pide ningún permiso. |

**Almacenamiento local:**
- **Web:** `localStorage` (partida, copias, preferencias de idioma, cámara, sonido y gráficos) e IndexedDB (copia duradera).
- **Apps:** además, un archivo en el directorio privado de la app.
- Todo se borra al borrar los datos del sitio o desinstalar la app.

En Android, si el usuario tiene activada la **copia de seguridad de Android**, el sistema puede incluir los datos de la app (`allowBackup=true`) en la copia de su cuenta de Google. La hace el sistema operativo por decisión del usuario, no el desarrollador.

## 2. Matriz por plataforma

| | Web | Android (Google Play) | iOS / iPadOS (App Store) |
|---|---|---|---|
| Datos recopilados por el desarrollador | Ninguno | Ninguno | Ninguno |
| Declaración en la tienda | — | «Seguridad de los datos»: no se recopilan ni se comparten datos | «Privacidad de la app»: no se recopilan datos |
| Rastreo / ATT | No | No | No (no hace falta pedir permiso de rastreo) |
| Banner de cookies | No hace falta: no hay cookies ni almacenamiento con fines ajenos al servicio pedido (ver §3) | — | — |
| Política de privacidad publicada | Recomendable | **Obligatoria** (URL en Play Console) | **Obligatoria** (URL en App Store Connect) |
| Cifrado (exportación EE. UU.) | — | — | `ITSAppUsesNonExemptEncryption = NO` |

## 3. Europa (RGPD y ePrivacy)
- **Datos personales:** EMPIRES no los trata en el sentido del RGPD, porque nada sale del dispositivo del usuario y el desarrollador no tiene acceso. Los nombres que escribe el jugador se quedan en su dispositivo.
- **Almacenamiento en el dispositivo (art. 5.3 de la Directiva ePrivacy):** se usa solo para prestar el servicio que el usuario pide (guardar su partida y sus preferencias), lo que corresponde a la excepción de «estrictamente necesario». Por eso no se ha añadido un banner de consentimiento. `[TITULAR: confirmar este criterio con asesoría si se quiere certeza]`.
- **Menores:** el juego no recoge datos, así que no hace falta consentimiento parental para tratar datos. La clasificación por edades se decide en los cuestionarios de las tiendas (§6).
- **Responsable y contacto:** `[TITULAR: nombre o razón social, domicilio o dirección de contacto y correo de soporte]`. No se han inventado.

## 4. Borrador: política de privacidad (es)
> Ya está como página en `public/privacidad/index.html` (es) y `public/privacy/index.html` (en). Se publica con el juego en `https://empires.top/privacidad/` y `https://empires.top/privacy/` (D-126); esas son las URL para las tiendas. Si se cambia este texto, hay que cambiar también las páginas. La comprobación previa (`tools/release/web-preflight.cjs`) no deja generar el paquete mientras queden datos `[TITULAR…]` u `[OWNER…]`.

**Política de privacidad de EMPIRES**
Última actualización: `[TITULAR: fecha]`

EMPIRES es un juego desarrollado por `[TITULAR: nombre o razón social]` («nosotros»).

- **No recopilamos datos personales.** EMPIRES no tiene cuentas, publicidad, analítica, cookies ni compras, y no envía información a ningún servidor.
- **Tu partida se guarda solo en tu dispositivo** (en el navegador o en el almacenamiento privado de la aplicación). No tenemos acceso a ella. Si exportas una partida, el archivo es tuyo y lo guardas o compartes tú.
- **Copias de seguridad del sistema:** en Android, si tienes activada la copia de seguridad de tu cuenta de Google, el sistema puede incluir los datos del juego. Eso lo gestiona Google según tu configuración.
- **Menores:** EMPIRES no recoge datos de nadie, tampoco de menores.
- **Cambios:** si alguna vez cambiara algo de esto (por ejemplo, si se añadiera una función en línea), actualizaremos esta política antes y lo indicaremos en el juego.
- **Contacto:** `[TITULAR: correo de soporte]`.

## 5. Borrador: privacy policy (en)
**EMPIRES — Privacy policy**
Last updated: `[OWNER: date]`

EMPIRES is a game by `[OWNER: name or company]` ("we").
- **We collect no personal data.** EMPIRES has no accounts, ads, analytics, cookies or purchases, and sends nothing to any server.
- **Your game is saved only on your device** (in the browser or in the app's private storage). We cannot access it. An exported save file is yours to keep or share.
- **System backups:** on Android, if your Google account backup is on, the system may include the game's data. Google handles this according to your settings.
- **Children:** EMPIRES collects no data from anyone, including children.
- **Changes:** if this ever changes (for example, an online feature), we will update this policy first and say so in the game.
- **Contact:** `[OWNER: support email]`.

## 6. Clasificación por edades (orientación; la decide el cuestionario oficial)
- **Contenido real del juego:**
  - Sin violencia, sexo, drogas, alcohol, tabaco, apuestas, lenguaje ofensivo, interacción entre usuarios, compras ni anuncios.
  - Gestión de un estudio y dinero ficticio (no es juego de azar).
  - Algún acontecimiento de estrés laboral o crisis, con texto amable.
- **Lo esperable:**
  - IARC (Google Play): PEGI 3 / ESRB Everyone, o equivalente.
  - App Store: 4+.
- Lo contesta el titular en cada consola: no se ha enviado ningún cuestionario.

## 7. Términos de uso (borrador mínimo)
> `[TITULAR: revisar y decidir si se publican]`

EMPIRES se ofrece «tal cual». Puedes jugarlo para uso personal. El juego, su código, su arte y sus textos son propiedad de `[TITULAR]`, salvo el software de terceros indicado en «Créditos y licencias», que tiene sus propias licencias. Las partidas se guardan en tu dispositivo: te recomendamos exportarlas de vez en cuando.

## 8. Créditos, licencias y soporte
- **Créditos y licencias:** dentro del juego, en Menú ▸ Créditos y licencias. Inventario completo en `docs/THIRD_PARTY_LICENSES.md`.
- **Soporte:** `[TITULAR: correo o formulario de soporte; Apple y Google piden una URL o correo de soporte]`. El juego ayuda al soporte con Menú ▸ Diagnóstico técnico ▸ Copiar, que da datos locales que el jugador decide compartir.

## 9. Seguridad
- **Secretos:** no hay ninguno en el repositorio. Se buscaron claves, tokens, contraseñas y archivos de firma en los archivos actuales y en todo el historial de Git (2026-12-17): nada. `.gitignore` excluye `*.jks`, `*.keystore`, `*.p12`, `*.p8`, `*.mobileprovision` y `keystore.properties`.
- **Dependencias del juego distribuido:** `npm audit --omit=dev` sin vulnerabilidades. En desarrollo:
  - Vite se actualizó a 8.3.8 por un aviso crítico de su servidor de desarrollo.
  - Queda un aviso de `tar` dentro de `@capacitor/cli`: solo se usa en la máquina de desarrollo, no llega al juego, y Capacitor no publica todavía una versión que lo corrija.
- **Web:** CSP estricta, HTTPS obligatorio y sin contenido de terceros.
- **Apps:** el WebView no es inspeccionable en las compilaciones de publicación y no hay contenido mixto.
- **Partidas importadas:** se validan (formato, suma de comprobación, versión y migraciones) antes de sustituir nada. Un archivo dañado no puede romper la partida en curso.
