# EMPIRES 0.39.0 — Estado de publicación (Release Candidate)

> Documento histórico de 0.39.0. Ramas actuales: `desarrollo` y `despliegue` (`docs/RAMAS.md`).

> 2026-12-18 · rama `claude/friendly-ptolemy-klybh8` · **no publicada**: `production-web` sigue en 0.35.0, sin tocar. Detalle por función en `docs/PLATFORM_MATRIX.md`.

## Los tres estados

| Plataforma | Estado | Qué falta |
|---|---|---|
| **Web** (https://empires.top) | 🟨 **Candidata técnica lista; paquete preparado salvo los datos del titular** | 1. Rellenar 3 datos por idioma en las páginas de privacidad, que ya existen (`/privacidad/` y `/privacy/`, D-126). La comprobación previa bloquea el paquete hasta entonces. 2. Pruebas manuales en Safari (iPhone y Mac) y Firefox. 3. Decidir la redirección de `www`. 4. Desplegar: SSL en hPanel y extraer el ZIP en `public_html/` (`docs/WEB_RELEASE.md`). |
| **Android** (Google Play) | 🟧 **No lista** | 1. Cuenta de Play Console. 2. Clave de subida y AAB **firmado**. 3. **Instalarla y probarla en dispositivos reales**: el AAB se ha compilado y verificado por dentro, pero no se ha ejecutado nunca. 4. Política de privacidad publicada. 5. Cuestionarios de la consola. |
| **iOS / iPadOS** (App Store) | 🟧 **No lista** | 1. Un Mac con Xcode 26. 2. Cuenta de Apple Developer. 3. **Compilar, firmar y probar** en iPhone e iPad reales: no se ha compilado nunca, porque este entorno es Linux. 4. Política de privacidad publicada. 5. Cuestionarios de App Store Connect. |

Ninguna tienda puede marcarse «lista» hasta que su paquete firmado se haya generado y probado en un dispositivo real.

> **0.45.0 (2026-12-23):** los pasos exactos que faltan en un Mac y en dispositivos reales (iOS y Android: compilación, `top.empires`, instalación y actualización) están en `docs/VALIDATION_0.45.md`. iOS sigue sin compilarse; el APK de depuración de Android está compilado pero no instalado.

## Evidencias de 0.39.0
- **Pruebas unitarias:** 616/616 (88 archivos), con nuevas pruebas de copia duradera, calidad gráfica y tipografía por idioma.
- **e2e:** batería completa (`tools/e2e/run-all.sh`, 48 bloques). 43 pasaron a la primera, y 4 fallos de tiempos se corrigieron en las pruebas y se repitieron en verde (`docs/DEVELOPMENT_LOG.md`). Nuevas:
  - `saves.cjs` 9/9: recuperación real desde IndexedDB.
  - `webprod.cjs` 13/13: CSP, sin conexión, actualización segura, páginas de privacidad, 404, manifiesto.
  - `web-preflight.cjs` sobre la candidata: todo correcto salvo los datos del titular (bloqueante a propósito).
- **Auditoría de interfaz:** 10 tamaños con objetivos de 44 px y sin solapamientos del HUD (limpia).
- **Fugas:** ninguna en 20 ciclos (`tools/perf/leaks.cjs`).
- **Rendimiento:** la calidad alta rinde igual que 0.38; la baja necesita entre un 45 y un 63 % menos de tiempo por fotograma (`docs/perf/scenes-0.39.0-*.json`).
- **Economía:** la simulación no cambia en 0.39 (`git diff` vacío en `src/sim` y `src/content`). Resultados a 10 años en `docs/balance/r021-10y-0.39.txt` y a 20 años en `docs/balance/r020-after-0.38.txt`.
- **Android:**
  - `bundleRelease` genera `app-release.aab` (3,4 MB) y `assembleDebug` genera `app-debug.apk` (4,8 MB);
  - `top.expires.empires`, 0.39.0 (3900), targetSdk 36 (desde 0.45.0 el identificador es `top.empires`, D-166);
  - permisos: INTERNET (no usado), VIBRATE y uno interno de AndroidX.
- **Seguridad y privacidad:** sin secretos (archivos e historial), `npm audit --omit=dev` limpio y sin conexiones de red.

## Necesita tu intervención
1. **Datos legales:** nombre o razón social del titular, contacto de soporte y URL pública de la política de privacidad (borradores en `docs/PRIVACY_AND_COMPLIANCE.md`, marcados `[TITULAR]`).
2. **Cuentas:** Google Play Console (25 USD, pago único) y Apple Developer Program (99 USD al año).
3. **Firma:** crear y guardar la clave de subida de Android (`docs/ANDROID_RELEASE.md`) y configurar la firma en Xcode (`docs/IOS_RELEASE.md`).
4. **Un Mac con Xcode 26** para la versión de iOS.
5. **Dispositivos reales:** la lista de `docs/DEVICE_TESTING.md`.
6. **Decisiones:**
   - precio (gratuito o de pago);
   - público objetivo y respuestas a los cuestionarios de edad;
   - aprobar D-120 a D-125;
   - cuándo pasar a `production-web`.
7. **Revisión de marcas:** el nombre «EMPIRES» y los nombres ficticios del juego (`docs/THIRD_PARTY_LICENSES.md`).

## Riesgos conocidos que impiden publicar
- **Ningún dispositivo real probado.** Todo es emulación de Chromium con GPU por software. El rendimiento real en móviles modestos, los gestos, las zonas seguras con muesca y el comportamiento de los WebView de iOS y Android están sin comprobar.
- **iOS sin compilar.** Un problema de Xcode, de firma o del WebView de iOS (por ejemplo, la descarga al exportar partida) solo aparecerá en un Mac.
- **Exportar partida en las apps:** un WebView nativo no descarga archivos por sí solo, así que la descarga de la web no habría funcionado. Desde 0.39.0, las apps escriben la partida en su caché y abren la hoja «Compartir» del sistema (`@capacitor/share`). **No se ha probado en un dispositivo.** Importar usa el selector de archivos del sistema, que Capacitor gestiona.
- **Safari en la web:** puede borrar los datos de una web no instalada a los 7 días sin uso. La copia en IndexedDB también se borra. Se mitiga con la app nativa, con la instalación en la pantalla de inicio y con la exportación.
- **Accesibilidad parcial:**
  - hay etiquetas en botones y campos, reducir movimiento, objetivos de 44 px e iconos con texto;
  - no se ha comprobado con VoiceOver ni TalkBack;
  - no hay ajuste propio de tamaño de texto;
  - no se ha medido el contraste de forma sistemática.
- **R-018 (dinero acumulado):** sigue abierto. A 20 años, los estudios grandes superan los 19 M. No bloquea la publicación, pero el titular debe decidir si quiere más gastos o riesgos tardíos.

## Sincronización en la nube (evaluada, no implementada)
- **No hace falta para publicar:** las partidas viven en el dispositivo, y exportar e importar permite llevarlas a otro.
- **Opciones sin servidor propio:**
  - iCloud (CloudKit) y Google Play Games / Saved Games: cada una para su plataforma, con una cuenta de la plataforma y un complemento nativo, y obligan a declarar datos en las tiendas;
  - exportar a archivos del sistema (iCloud Drive / Google Drive) con el complemento de compartir: sin cuentas propias.
- **Con servidor propio:** cuentas, almacenamiento, RGPD (tratamiento de datos), mantenimiento y coste mensual. Rompe la promesa de «sin cuentas».
- **Recomendación:** si se pide, empezar por exportar a archivos del sistema con el complemento de compartir, y estudiar las nubes de cada plataforma en una fase posterior.

## Monetización (no introducida; implicaciones para una fase posterior)
- **Hoy:** EMPIRES se juega entero sin pagos, anuncios ni servidor.
- **Precio único (de pago en la tienda):** el más simple. No cambia el código ni las declaraciones de privacidad. En la web habría que decidir si sigue gratis.
- **Compras integradas:** Apple y Google obligan a usar su sistema de pago para contenido digital dentro de la app (comisión del 15–30 % según el programa). Exige complementos nativos, validación de compras y nuevas declaraciones. La web necesitaría otro proveedor de pago.
- **Anuncios:** exigen un SDK de terceros, datos y consentimiento (RGPD, ATT en iOS). Cambian toda la declaración de privacidad y van contra el planteamiento actual.
- **Recomendación:** decidir el modelo antes de la primera publicación en tiendas. Cambiar de gratis a de pago después no es posible para la misma ficha de Google Play.
