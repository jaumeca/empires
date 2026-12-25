# EMPIRES 0.46.0 — Instalar y validar en un Mac, iPhone y iPad

> **Estado (2026-12-25):** iOS **no está compilado ni validado**. El entorno de desarrollo es Linux, sin Xcode ni dispositivos. Allí se ha comprobado `npx cap sync ios`: 4 plugins, `appId` `top.empires`, ningún archivo versionado modificado. También que la versión es 0.46.0 (4600) en `package.json`, el proyecto de Xcode y Android (`sync-version.cjs`). Android no se ha recompilado para 0.46.0.
> Se compila desde la rama **`despliegue`** (`docs/RAMAS.md`). La lista de pruebas manuales de esta versión está en `docs/PRUEBAS_0.46.md`.
> Cada paso indica qué debe salir. Si algo sale distinto, apúntalo tal cual (texto del error, captura) y no sigas con la publicación.

## 0. Preparar el Mac
Requisitos: macOS con **Xcode 26 o posterior** (App Store Connect solo acepta el SDK de iOS 26), Node ≥ 22.12 y npm ≥ 11.

```bash
xcodebuild -version
```
Debe decir `Xcode 26.x` o posterior.

```bash
node -v && npm -v
```
Debe decir `v22.12` o posterior y `11.x` o posterior.

```bash
git clone https://github.com/jaumeca/empires.git && cd empires
```
```bash
git checkout despliegue
```
```bash
git log --oneline -1
```
Anota el commit: la pantalla de título del juego debe mostrar el mismo.

## 1. Dependencias, compilación web y versiones
```bash
npm ci
```
```bash
npm run build
```
Debe terminar con `✓ built in …` sin errores de TypeScript.

```bash
node tools/release/sync-version.cjs --check
```
Debe decir `iOS: 0.46.0 (4600) · Android: versionName 0.46.0, versionCode 4600 (from package.json)` y salir con código 0.

## 2. `npx cap sync ios`
```bash
npx cap sync ios
```
Debe terminar con `Sync finished` y sin errores. Copia `dist/` a `ios/App/App/public/` y regenera `ios/App/App/capacitor.config.json` (archivo generado, fuera de git). En Linux se ha comprobado el 2026-12-23 que este paso escribe `"appId": "top.empires"` y no modifica ningún archivo versionado; en el Mac hay que repetirlo porque la carpeta generada no viaja con git.

```bash
grep '"appId"' ios/App/App/capacitor.config.json
```
Debe decir exactamente `"appId": "top.empires",`. Si sale `top.expires.empires`, el `sync` no se ha hecho: repite el paso 2.

```bash
git status --short ios
```
No debe aparecer ningún archivo versionado modificado (solo cambian archivos ignorados). Si aparece alguno, anótalo.

## 3. Verificar `top.empires` en el proyecto de Xcode
```bash
xcodebuild -project ios/App/App.xcodeproj -scheme App -configuration Release -showBuildSettings | grep -E ' (PRODUCT_BUNDLE_IDENTIFIER|MARKETING_VERSION|CURRENT_PROJECT_VERSION) = '
```
Debe dar `PRODUCT_BUNDLE_IDENTIFIER = top.empires`, `MARKETING_VERSION = 0.46.0` y `CURRENT_PROJECT_VERSION = 4600`. Repite con `-configuration Debug`: los mismos valores.

## 4. Compilar para el simulador (sin firma)
```bash
xcodebuild -project ios/App/App.xcodeproj -scheme App -configuration Debug -sdk iphonesimulator -destination 'generic/platform=iOS Simulator' -derivedDataPath build/ios CODE_SIGNING_ALLOWED=NO build
```
Debe terminar con `** BUILD SUCCEEDED **`.

```bash
/usr/libexec/PlistBuddy -c 'Print :CFBundleIdentifier' -c 'Print :CFBundleShortVersionString' -c 'Print :CFBundleVersion' build/ios/Build/Products/Debug-iphonesimulator/App.app/Info.plist
```
Debe dar tres líneas: `top.empires`, `0.46.0` y `4600`.

## 5. Probar en el simulador
```bash
xcrun simctl list devices available | grep -E 'iPhone|iPad'
```
Elige un iPhone y un iPad de la lista y usa su nombre exacto en lugar de `NOMBRE`.

```bash
xcrun simctl boot "NOMBRE" && open -a Simulator
```
```bash
xcrun simctl install booted build/ios/Build/Products/Debug-iphonesimulator/App.app
```
```bash
xcrun simctl launch booted top.empires
```
Debe imprimir `top.empires: <número>` y abrirse el juego. Comprueba a mano:
1. La pantalla de título muestra la versión 0.46.0 y el commit del paso 0.
2. Nueva partida: crear fundador y estudio, empezar el primer juego, pasar unos días a 4x.
3. El HUD compacto, la campana de avisos y el panel del proyecto se ven enteros, sin quedar bajo la muesca ni bajo el indicador de inicio, en vertical y en horizontal.
4. Menú ▸ Guardar. Cierra la app (`xcrun simctl terminate booted top.empires`) y ábrela otra vez (`xcrun simctl launch booted top.empires`): la partida sigue en el mismo día.
5. Menú ▸ Exportar partida: se genera el archivo `.empires`. Menú ▸ Importar ese mismo archivo: se abre la misma partida.

## 6. Compilar y probar en un iPhone y un iPad reales (con firma)
```bash
npx cap open ios
```
En Xcode:
1. Proyecto **App** ▸ target **App** ▸ **Signing & Capabilities**: elige el equipo de la cuenta de Apple Developer, firma automática. El Bundle Identifier debe mostrar `top.empires` (no lo cambies).
2. Si Xcode avisa de que el identificador no está registrado, regístralo en Apple Developer ▸ Identifiers como App ID explícito `top.empires` (sin capacidades extra).
3. Conecta el iPhone, elígelo como destino y pulsa **Run**. Repite con el iPad.
4. Haz la lista manual de `docs/DEVICE_TESTING.md` (apartados A a G) en los dos.

## 7. Instalación y actualización
**Contexto importante:** hasta 0.44 el identificador era `top.expires.empires` y nunca se publicó. Una build antigua instalada en un dispositivo de prueba es **otra app** para iOS y Android: 0.45 no la actualiza ni lee sus partidas.

### 7.1 Instalación limpia
1. Borra EMPIRES del dispositivo, si está.
2. Instala 0.46.0 (paso 6) y crea una partida nueva. Juega hasta publicar el primer juego.
3. Pasa la app a segundo plano y vuelve: sigue en pausa y la partida está.
4. Ciérrala del todo desde el selector de apps y ábrela: la partida sigue donde estaba.

### 7.2 Actualización sobre la misma app (`top.empires`)
Simula una actualización: instala encima una build con número mayor, sin borrar la app.
1. Con la partida de 7.1 guardada, en Xcode ▸ target App ▸ General, cambia **Build** de `4600` a `4501` (cambio **temporal**: no lo confirmes en git).
2. Pulsa **Run** sobre el mismo dispositivo, sin borrar la app.
3. La partida de 7.1 debe abrirse tal cual (mismo día, mismo dinero, mismos juegos).
4. Deshaz el cambio de número:
   ```bash
   git checkout ios/App/App.xcodeproj/project.pbxproj
   ```
5. En simulador, el mismo paso: compila con `CURRENT_PROJECT_VERSION=4501` añadido al comando del paso 4 y vuelve a instalar con `xcrun simctl install booted …` (instalar encima conserva los datos).

### 7.3 Partida de la versión anterior (0.44) o de la web
1. En la app antigua (`top.expires.empires`), si está instalada, o en https://empires.top (0.44.0): Menú ▸ Exportar partida.
2. Pasa el archivo `.empires` al dispositivo (AirDrop, Archivos).
3. En 0.46.0: Menú ▸ Importar. Debe abrirse la misma partida (nombre del estudio, día, dinero).
4. Opcional: borra la app antigua cuando la partida esté en la nueva.

### 7.4 TestFlight (antes de enviar a revisión)
Archiva (**Product ▸ Archive**, destino «Any iOS Device (arm64)») y sube a TestFlight (`docs/IOS_RELEASE.md`). Instala desde TestFlight en un dispositivo **sin** la build de Xcode y repite 7.1. Después instala una segunda build de TestFlight (número mayor) y comprueba que la partida se conserva (7.2).

## 8. Android en un teléfono real
```bash
npx cap sync android
```
```bash
cd android && ./gradlew assembleDebug && cd ..
```
```bash
adb install android/app/build/outputs/apk/debug/app-debug.apk
```
```bash
adb shell dumpsys package top.empires | grep -E 'versionName|versionCode'
```
Debe dar `versionName=0.46.0` y `versionCode=4600`. Después:
1. Lista manual de `docs/DEVICE_TESTING.md` (A a G).
2. Actualización: crea una partida y guárdala; luego
   ```bash
   adb install -r android/app/build/outputs/apk/debug/app-debug.apk
   ```
   La partida debe seguir al abrir (`-r` reinstala conservando los datos).
3. Partida de 0.44 o de la web: exportar e importar como en 7.3.

## Qué devolver
- Salida de los pasos 0 a 4 y 8 (copiar y pegar).
- Lista de la sección 5, del apartado 6.4 y de las secciones 7 y 8, marcando cada punto como bien o mal, con capturas de lo que salga mal.
- Modelo y versión de sistema de cada dispositivo.
