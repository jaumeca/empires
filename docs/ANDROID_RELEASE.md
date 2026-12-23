# EMPIRES — Publicación en Google Play (Android)

> Estado y bloqueos actuales: `docs/RELEASE_READINESS.md`. Este documento explica los pasos reales.

## Qué hay en el repositorio
- **Proyecto:** `android/` (Capacitor 8.5.3). El juego es el mismo código web compilado en `dist/` y copiado dentro del proyecto con `npx cap sync`: no hay una segunda versión del juego.
- **Identificador de aplicación:** `top.empires` (dominio empires.top al revés; Q-013) (definido en `capacitor.config.ts` y `android/app/build.gradle`). No se puede cambiar después de publicar.
- **Versión:** se toma de `package.json` (`android/app/build.gradle`):
  - `versionName` = `0.39.0`;
  - `versionCode` = mayor·10000 + menor·100 + parche = `3900`.

  Cada subida a Play necesita un `versionCode` mayor, así que hay que subir la versión en `package.json`.
- **SDK:**
  - `minSdk` 24 (Android 7.0);
  - `targetSdk` y `compileSdk` 36 (Android 16), lo que exige Google Play a las apps nuevas desde el 31-08-2026 ([requisito oficial](https://developer.android.com/google/play/requirements/target-sdk)).
- **Iconos:** icono adaptativo (fondo melocotón y Empirian en primer plano), redondo y heredado en `mipmap-*`.
- **Pantalla de inicio:** API SplashScreen de Android 12+ con el icono, e imagen propia para Android ≤ 11. Todo generado con `node tools/brand/generate.cjs`.
- **Permisos** (comprobados con `aapt2 dump badging` en la compilación de 2026-12-18):
  - `INTERNET`: viene de la plantilla de Capacitor y el juego no lo usa, porque no hace ninguna conexión.
  - `VIBRATE`: la vibración breve en lanzamientos y premios.
  - `…DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION`: permiso interno de AndroidX, que no ve el usuario.

  Sin cámara, ubicación, contactos ni almacenamiento externo.
- **Comportamiento nativo** (`src/platform/native.ts`):
  - El botón atrás cierra la ventana abierta. Nunca cierra una decisión, que hay que responder. Sin nada abierto, guarda y lleva la app al inicio.
  - Al pasar a segundo plano: pausa, guardado y silencio.
  - Al volver sigue en pausa.
  - Vibración breve en lanzamientos y premios.
  - La copia duradera de la partida es un archivo privado de la app.
- **Firma:** `android/keystore.properties` y el archivo `.jks` **nunca** van a Git (`.gitignore`). Sin ellos, `bundleRelease` genera un AAB sin firmar, útil solo para comprobar.

## Requisitos de la máquina
- Node ≥ 22.12 y npm ≥ 11 (D-028).
- JDK 21 (Capacitor 8 compila con Java 21).
- Android SDK con Platform 36 y Build-Tools 36. Lo más sencillo es instalar Android Studio.
- Una cuenta de Google Play Console (25 USD, pago único), a nombre del titular.

## Compilar
**Comprobado** el 2026-12-18 en Linux (JDK 21, Android SDK Platform 36 y Build-Tools 36.0.0):
- `bundleRelease` genera `app-release.aab` (3,4 MB, sin firmar);
- `assembleDebug` genera `app-debug.apk` (4,8 MB);
- `top.expires.empires`, 0.39.0 (3900), targetSdk 36.

**Comprobado** el 2026-12-23 (0.45.0, tras cambiar el identificador a `top.empires`, D-166): `npx cap sync android` y `assembleDebug`; el APK declara `package: name='top.empires' versionCode='4500' versionName='0.45.0'`. El 2026-12-23 `bundleRelease` genera `app-release.aab` (3,5 MB, **sin firmar**) y `assembleDebug` genera `app-debug.apk` (5,5 MB), ambos con 0.45.0. Pasos para instalarlo y probar la actualización en un teléfono: `docs/VALIDATION_0.45.md` §8.

**No se ha instalado ni ejecutado** en ningún teléfono ni emulador: el entorno no tiene KVM ni dispositivos.

```bash
npm ci
```
```bash
npm run build
```
```bash
npx cap sync android
```
```bash
cd android && ./gradlew bundleRelease
```
Resultado: `android/app/build/outputs/bundle/release/app-release.aab`. Sin `android/keystore.properties` sale **sin firmar**, y Play no lo acepta así: sirve para comprobar.

En una máquina sin Android Studio, el SDK mínimo se instala con las herramientas de línea de comandos de Google:
```bash
sdkmanager "platforms;android-36" "build-tools;36.0.0"
```
Después, `android/local.properties` debe indicar `sdk.dir=/ruta/al/sdk` (no se sube a Git).

Para probar en un teléfono por USB, con la depuración activada:
```bash
cd android && ./gradlew installDebug
```

## Firma (una sola vez)
1. Crear la clave de subida. Guárdala, junto con sus contraseñas, en un gestor de contraseñas y en una copia segura **fuera** del repositorio:
   ```bash
   keytool -genkeypair -v -keystore ~/empires-upload.jks -alias empires -keyalg RSA -keysize 4096 -validity 10000
   ```
2. Crear `android/keystore.properties` (no se sube a Git):
   ```
   storeFile=/ruta/absoluta/empires-upload.jks
   storePassword=…
   keyAlias=empires
   keyPassword=…
   ```
3. Activar **Play App Signing** en Play Console: Google guarda la clave de la app y tú solo usas la de subida. Si pierdes la de subida, se puede restablecer.

## Play Console, paso a paso
1. **Crear la app:** EMPIRES, juego, gratuito o de pago (decisión del titular: el juego no tiene compras ni anuncios).
2. **Ficha de la tienda:** textos en `docs/STORE_LISTINGS.md`, icono 512 en `docs/store/icon-512.png`, gráfico destacado 1024×500 en `docs/store/feature-graphic.png` y capturas en `docs/store/screenshots/androidPhone|androidTablet/<es|en>/`.
3. **Contenido de la app:**
   - Política de privacidad (URL pública; borrador en `docs/PRIVACY_AND_COMPLIANCE.md`).
   - Anuncios: «No».
   - Acceso a la app: «Toda la funcionalidad disponible sin acceso especial».
   - Clasificación de contenido (cuestionario IARC: el titular debe contestarlo; ver `PRIVACY_AND_COMPLIANCE.md`).
   - Público objetivo (decisión del titular; si se incluyen menores de 13, se aplica la política de familias).
   - **Seguridad de los datos:** «No se recopilan datos» y «No se comparten datos» (justificación en `PRIVACY_AND_COMPLIANCE.md`).
4. **Pruebas:** primero una prueba interna con el AAB y, si la cuenta es personal y nueva, la prueba cerrada que Google exija (actualmente 12 personas durante 14 días para cuentas personales nuevas: comprobarlo en la consola).
5. **Producción:** subir el AAB, escribir las notas de la versión y enviar a revisión.

## Comprobar antes de subir
- `npm test` y la batería e2e en verde (`docs/RELEASE_CHECKLIST.md`).
- Instalar el AAB en al menos un teléfono real y una tableta, y seguir `docs/DEVICE_TESTING.md`.
- Comprobar que el `versionCode` es mayor que el de la última subida.
