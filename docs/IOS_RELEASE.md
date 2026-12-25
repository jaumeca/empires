# EMPIRES — Publicación en la App Store (iPhone y iPad)

> Estado y bloqueos actuales: `docs/RELEASE_READINESS.md`. **Pasos exactos para instalar y validar la candidata 0.46.0 en un Mac, iPhone y iPad (desde la rama `despliegue`: sync, compilación, `top.empires`, firma, instalación y actualización): `docs/VALIDATION_0.46.md`.** Pruebas manuales: `docs/PRUEBAS_0.46.md`. iOS no está validado. **Compilar para iOS exige un Mac con Xcode 26**: este repositorio se ha preparado en Linux, donde no se puede compilar ni probar la app de iOS.

## Qué hay en el repositorio
- **Proyecto:** `ios/App` (Capacitor 8.5.3, Swift Package Manager: no hace falta CocoaPods). El juego es el mismo código web de `dist/`, copiado con `npx cap sync ios`.
- **Bundle ID:** `top.empires`. Hay que registrarlo en la cuenta de Apple Developer con ese mismo valor.
- **Versión:** `MARKETING_VERSION` = `0.46.0` y `CURRENT_PROJECT_VERSION` (build) = `4600`. Se copian desde `package.json` con `node tools/release/sync-version.cjs`. Cada subida necesita un número de build mayor.
- **Dispositivos:** iPhone y iPad (`TARGETED_DEVICE_FAMILY = 1,2`), iOS 15.0 o posterior.
- **Orientación:**
  - iPhone: vertical y las dos horizontales.
  - iPad: las cuatro (permite multitarea).
- **Info.plist:**
  - `ITSAppUsesNonExemptEncryption = NO`: el juego no usa cifrado propio ni se conecta a nada.
  - Localizaciones `es` y `en`.
  - `UIRequiredDeviceCapabilities = arm64`.
- **Icono:** `AppIcon` de 1024×1024 sin transparencia. **Pantalla de inicio:** `Splash` (Empirian sobre el fondo melocotón). Generados con `node tools/brand/generate.cjs`.
- **Zonas seguras:** el juego dibuja sus márgenes respetando la muesca y el indicador de inicio (`viewport-fit=cover` y `env(safe-area-inset-*)`). Además, `contentInset: never` y sin rebote de scroll (`capacitor.config.ts`).
- **Ciclo de vida:** pausa, guardado y silencio en segundo plano. Al volver, sigue en pausa. La copia duradera de la partida es un archivo en el directorio de datos privado de la app.
- **Sin permisos:** no usa cámara, micrófono, fotos, ubicación, contactos, rastreo ni notificaciones, así que no lleva textos `NS…UsageDescription`.
- **Manifiesto de privacidad:** Capacitor y sus complementos incluyen los suyos (`PrivacyInfo.xcprivacy`) para las API con «motivo obligatorio». Antes de enviar, revisa el informe con **Product ▸ Archive ▸ Generate Privacy Report** en Xcode.

## Requisitos
- Un Mac con **Xcode 26 o posterior**. Desde el 28-04-2026, App Store Connect solo acepta apps compiladas con el SDK de iOS 26 ([requisitos de Apple](https://developer.apple.com/news/upcoming-requirements/)).
- Una cuenta de **Apple Developer Program** (99 USD al año) a nombre del titular, individual u organización. El nombre del vendedor que verá el público sale de esa cuenta.
- Node ≥ 22.12 y npm ≥ 11.

## Compilar y probar
```bash
npm ci
```
```bash
npm run build
```
```bash
node tools/release/sync-version.cjs
```
```bash
npx cap sync ios
```
```bash
npx cap open ios
```
En Xcode:
1. **Signing & Capabilities:** elegir el equipo de la cuenta, con firma automática. Bundle ID `top.empires`.
2. Probar en un iPhone y un iPad reales con el esquema **App** en configuración **Debug** (`docs/DEVICE_TESTING.md`).
3. **Release:** **Product ▸ Scheme ▸ Edit Scheme ▸ Run ▸ Build Configuration: Release** para una prueba final del rendimiento real.

## Archivar y subir
1. Destino «Any iOS Device (arm64)».
2. **Product ▸ Archive**.
3. En Organizer: **Distribute App ▸ App Store Connect ▸ Upload**, con firma automática.
4. En App Store Connect, la build aparece tras procesarse (10–30 min). Pruébala primero en **TestFlight**.

## App Store Connect
1. **Nueva app:** plataforma iOS, nombre «EMPIRES», idioma principal español, bundle ID `top.empires` y un SKU libre (p. ej. `empires-ios`).
2. **Ficha:** subtítulo, descripción, palabras clave, texto promocional, URL de soporte y URL de la política de privacidad (`docs/STORE_LISTINGS.md`, `docs/PRIVACY_AND_COMPLIANCE.md`).
3. **Capturas:**
   - iPhone 6,9″ (2868×1320): `docs/store/screenshots/iphone69/<es|en>/`.
   - iPad 13″ (2752×2064): `docs/store/screenshots/ipad13/<es|en>/`.
4. **Privacidad de la app:** «No se recopilan datos» (justificación en `PRIVACY_AND_COMPLIANCE.md`).
5. **Clasificación por edades:** cuestionario oficial, que contesta el titular (orientación en `PRIVACY_AND_COMPLIANCE.md`).
6. **Categoría:** Juegos, con Simulación y Estrategia como subcategorías.
7. **Notas para la revisión:**
   > EMPIRES es un juego de gestión que funciona sin conexión y sin cuenta: no hay registro, compras ni anuncios. Para ver la mayoría de las funciones, crea el estudio, pulsa «¡Crear mi primer juego!» y juega a velocidad 4x o 8x. El menú (☰) da acceso a guardado, ayuda, museo, calidad gráfica, diagnóstico y créditos.

## Revisión de Apple: puntos sensibles
- **Directriz 4.2, funcionalidad mínima:** EMPIRES es un juego completo e interactivo, no una web empaquetada:
  - funciona sin conexión;
  - responde a gestos táctiles (pellizco, arrastre);
  - pausa y guarda en segundo plano;
  - vibra en momentos clave;
  - guarda en el almacenamiento de la app;
  - respeta las zonas seguras.
- **Directriz 5.1, privacidad:** no hay recogida de datos. La política de privacidad tiene que estar publicada en una URL antes del envío.
- Las capturas deben mostrar el juego real: lo son, generadas desde la compilación con `tools/store/screenshots.cjs`.
