# EMPIRES — Textos y recursos de tienda

> Propuesta para revisión del titular. Las longitudes se han comprobado con `node tools/store/check-listing.cjs` (límites actuales de App Store Connect y Play Console). No incluye datos de la cuenta, precio ni nombre del vendedor: los decide el titular.

## Identidad
- **Nombre:** EMPIRES
- **Lema:** Little People. Big Ideas.
- **Categoría:**
  - App Store: Juegos, con Simulación y Estrategia como subcategorías.
  - Google Play: Juegos ▸ Simulación.
- **Etiquetas de Google Play (propuesta):** Simulación, Gestión, Magnate, Un jugador, Sin conexión, Voxel / Estilizado.

## Español

**Subtítulo (App Store, ≤ 30):**
Dirige tu estudio de juegos

**Descripción corta (Google Play, ≤ 80):**
Crea videojuegos, contrata a tu equipo y construye tu propio imperio creativo.

**Texto promocional (App Store, ≤ 170):**
Empieza en una habitación con una idea y termina al frente de un estudio con historia, rivales y un museo lleno de recuerdos. Sin anuncios y sin conexión.

**Palabras clave (App Store, ≤ 100, separadas por comas):**
estudio,videojuegos,gestión,simulador,magnate,tycoon,empresa,voxel,desarrollo,oficina,sin conexión

**Descripción completa (≤ 4000):**
EMPIRES — Little People. Big Ideas.

Todo empieza en una habitación pequeña: un escritorio, un ordenador y una idea. En EMPIRES diriges tu propio estudio de videojuegos y lo ves crecer, juego a juego, con unos personajes voxel llamados Empirians que trabajan, charlan, celebran y recuerdan lo que vivieron contigo.

CREA JUEGOS
Elige el género, el tamaño, el presupuesto y el plazo. Decide qué funciones arriesgar, cuándo pulir y cuándo lanzar. Las críticas explican por qué tu juego sacó esa nota, y las ventas llegan semana a semana.

FORMA TU EQUIPO
Contrata Empirians con talentos y personalidades distintas. Se hacen amigos, se enseñan unos a otros, ascienden, se ilusionan con sus géneros favoritos y recuerdan sus éxitos y fracasos.

HAZ CRECER EL ESTUDIO
Decora y amplía la oficina, investiga tecnología propia, abre un segundo equipo y atrévete con grandes producciones.

HAZ NEGOCIOS
Firma con editoriales, acepta encargos de otras empresas, lleva tus juegos a otros territorios y recupera derechos. Cada acuerdo explica sus condiciones antes de decir que sí.

COMPITE Y DEJA HUELLA
Los estudios rivales tienen su propia estrategia: se especializan, tienen rachas y reaccionan cuando dominas un género. Gana premios y llena el museo del estudio con recuerdos de lo que conseguiste de verdad.

JUEGA A TU MANERA
• Sin anuncios, sin cuentas y sin conexión.
• Tu partida se guarda sola en tu dispositivo, con copias de seguridad.
• En español y en inglés.
• Diseñado para pantallas táctiles, tableta y ordenador.

## English

**Subtitle (App Store, ≤ 30):**
Run your own game studio

**Short description (Google Play, ≤ 80):**
Make video games, hire your team and build a creative empire of your own.

**Promotional text (App Store, ≤ 170):**
Start in a small room with one idea and end up running a studio with a history, rivals and a museum full of memories. No ads, works offline.

**Keywords (App Store, ≤ 100):**
studio,game dev,tycoon,management,simulator,business,voxel,office,offline,strategy,company

**Full description (≤ 4000):**
EMPIRES — Little People. Big Ideas.

It all starts in a small room: a desk, a computer and an idea. In EMPIRES you run your own video game studio and watch it grow, game by game, with voxel characters called Empirians who work, chat, celebrate and remember what they lived through with you.

MAKE GAMES
Choose the genre, size, budget and deadline. Decide which features to risk, when to polish and when to launch. Reviews explain why your game got its score, and sales come in week by week.

BUILD YOUR TEAM
Hire Empirians with different talents and personalities. They become friends, teach each other, get promoted, get excited about their favourite genres and remember their hits and flops.

GROW THE STUDIO
Decorate and expand the office, research your own technology, start a second team and take on big productions.

DO BUSINESS
Sign with publishers, make games to order for other companies, take your games to other territories and buy rights back. Every deal explains its terms before you say yes.

COMPETE AND LEAVE YOUR MARK
Rival studios have their own strategies: they specialise, go on runs and react when you dominate a genre. Win awards and fill your studio museum with memories of what you really achieved.

PLAY YOUR WAY
• No ads, no accounts, works offline.
• Your game saves itself on your device, with backups.
• In Spanish and English.
• Made for touch screens, tablets and computers.

## Capturas (reales, de la compilación del juego)
Generadas con `node tools/store/screenshots.cjs http://localhost:4173 docs/store/screenshots` sobre `npm run build` y `npx vite preview`. El estudio se prepara con las ayudas de depuración de la propia compilación, y todo lo que se ve lo dibuja el juego.

| Orden | Archivo | Qué cuenta |
|---|---|---|
| 1 | `1-first-office.jpg` | El comienzo: una habitación, un Empirian, una idea |
| 2 | `2-team-at-work.jpg` | Un equipo trabajando en un juego |
| 3 | `3-planning.jpg` | Planificar: género, tamaño, presupuesto, funciones |
| 4 | `4-launch.jpg` | El lanzamiento: nota, críticas, créditos y ventas |
| 5 | `5-studio-grown.jpg` | El estudio crecido |
| 6 | `6-museum.jpg` | El museo del estudio |
| 7 | `7-rivals.jpg` | Los otros estudios |

| Tienda | Tamaño | Carpeta |
|---|---|---|
| App Store, iPhone 6,9″ | 2868×1320 (horizontal) | `docs/store/screenshots/iphone69/<es|en>/` |
| App Store, iPad 13″ | 2752×2064 (horizontal) | `docs/store/screenshots/ipad13/<es|en>/` |
| Google Play, teléfono | 1920×1080 | `docs/store/screenshots/androidPhone/<es|en>/` |
| Google Play, tableta 10″ | 2560×1600 | `docs/store/screenshots/androidTablet/<es|en>/` |

## Gráficos
- **Icono de la App Store:** `docs/store/app-store-icon.png` (1024×1024, sin transparencia).
- **Icono de Google Play:** `docs/store/icon-512.png` (512×512).
- **Gráfico destacado de Google Play:** `docs/store/feature-graphic.png` (1024×500).
- **Web:** `public/og-image.png` (1200×630, al compartir el enlace), iconos en `public/icons/` y `public/favicon.svg`.

Todo es original (`docs/THIRD_PARTY_LICENSES.md`). Se regenera con `node tools/brand/generate.cjs`.

## Pendiente del titular
- **URL de soporte y URL de la política de privacidad** (`docs/PRIVACY_AND_COMPLIANCE.md`).
- **Precio:** gratuito o de pago. No se ha decidido ningún modelo de negocio (§ monetización en `docs/RELEASE_READINESS.md`).
- **Vídeo promocional** (opcional en las dos tiendas): no se ha creado.
