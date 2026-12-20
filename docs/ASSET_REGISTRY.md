# EMPIRES — Registro de recursos y licencias

Todo recurso que entre en el repositorio (modelos, texturas, animaciones, fuentes tipográficas, sonidos, música, iconos) debe registrarse aquí **antes** de usarse. Ver `ART_DIRECTION.md` §7 (originalidad) y §9 (flujo de trabajo).

## Recursos del juego

| ID | Tipo | Archivo fuente | Autor | Herramienta | Licencia | Origen / notas | Fecha |
|---|---|---|---|---|---|---|---|
| A-001 | Paleta maestra y catálogos de color | `src/render/palette.ts` | Claude Code para el propietario | Código | Todos los derechos reservados (D-016) | Original | 2026-11-14 |
| A-002 | Habitación inicial (suelo, paredes, ventana) | `src/render/models/furniture.ts` | Claude Code | Código (definición voxel) | Todos los derechos reservados | Original | 2026-11-14 |
| A-003 | Mobiliario: escritorio, monitor, teclado, taza, lámpara, silla, planta, estantería, corcho, alfombra, sillón | `src/render/models/furniture.ts` | Claude Code | Código | Todos los derechos reservados | Original | 2026-11-14 |
| A-004 | Póster "cohete y planeta" (pixel art 10×13) | `src/render/models/furniture.ts` | Claude Code | Código | Todos los derechos reservados | Original | 2026-11-14 |
| A-005 | Caja coleccionable de producto | `src/render/models/furniture.ts` | Claude Code | Código | Todos los derechos reservados | Original | 2026-11-14 |
| A-006 | Empirian modular (cabeza, torso, brazos, piernas, 8 peinados, 5 prendas, 6 accesorios) | `src/render/models/empirian.ts` | Claude Code | Código | Todos los derechos reservados | Original; proporciones propias (ART_DIRECTION §3.1) | 2026-11-14 |
| A-007 | Caras: 9 expresiones 10×10 | `src/render/face.ts` | Claude Code | Código | Todos los derechos reservados | Original | 2026-11-14 |
| A-008 | Iconos pixel-art 8×8 (19) y burbuja voxel | `src/render/icons.ts`, `bubbles.ts` | Claude Code | Código | Todos los derechos reservados | Original | 2026-11-14 |
| A-009 | Animaciones procedurales del Empirian | `src/render/empirianView.ts` | Claude Code | Código | Todos los derechos reservados | Original | 2026-11-14 |
| A-010 | Temas de juego ficticios y nombres de medios ficticios (PixelPost, Tecla Crítica, Bitácora Lúdica, Modo Arcade) | `src/content/topics.ts`, `systems/market.ts` | Claude Code | Código | Todos los derechos reservados | Ficticios (D-021); comprobar antes del lanzamiento que no coinciden con medios reales | 2026-11-14 |
| A-011 | Textos del juego en español e inglés (borrador) | `src/i18n/es.ts`, `en.ts` | Claude Code | Código | Todos los derechos reservados | Originales | 2026-11-15 |
| A-012 | Modelos voxel del catálogo de oficina (escritorio amplio, 4 ordenadores, silla ergonómica, sofá, cafetera, pizarra, planta alta, lámpara de pie, alfombra, recreativa, armario de servidores) | `src/render/models/catalogModels.ts` | Claude Code | Código (definición voxel) | Todos los derechos reservados | Original; la recreativa es genérica, sin marca ni juego reconocible | 2026-11-16 |
| A-013 | Iconos pixel-art: decoración, girar, periódico | `src/render/icons.ts` | Claude Code | Código | Todos los derechos reservados | Original | 2026-11-16 |
| A-019 | Iconos pixel-art de nube de tormenta (tensión) y libro (mentoría) | `src/render/icons.ts` | Claude Code | Código (matriz 8×8) | Todos los derechos reservados | Originales, sin referencias externas |
| A-018 | Modelos voxel de puf, alfombra redonda y mesita; acabados de pared (5) y suelo (4) | `src/render/models/catalogModels.ts`, `src/render/palette.ts`, `src/render/models/furniture.ts` | Claude Code | Código | Todos los derechos reservados | Original | 2026-11-17 |
| A-017 | Modelo voxel de fuente de agua; iconos pixel-art de taza y bocadillo de charla | `src/render/models/catalogModels.ts`, `src/render/icons.ts` | Claude Code | Código | Todos los derechos reservados | Original | 2026-11-17 |
| A-016 | Modelos voxel de trofeos: trofeo de oro, placa, foto del equipo, bonsái, cartel luminoso, cactus de la suerte | `src/render/models/catalogModels.ts` | Claude Code | Código (definición voxel) | Todos los derechos reservados | Original | 2026-11-16 |
| A-015 | Nombres de pila para Empirians generados (40) e icono pixel-art de equipo | `src/content/names.ts`, `src/render/icons.ts` | Claude Code | Código | Todos los derechos reservados | Nombres comunes; personas ficticias | 2026-11-16 |
| A-014 | Nombres ficticios: competidores (PixelForge, ByteBakery, Nimbus Games, LoopLab), periódico "Empires Daily", clientes (Panadería, Gimnasio, Museo, Startup, Escuela, Floristería Pétalo) | `src/sim/systems/world.ts`, `contracts.ts`, `src/i18n/*` | Claude Code | Código | Todos los derechos reservados | Ficticios (D-021); comprobar antes del lanzamiento que no coinciden con marcas reales | 2026-11-16 |
| A-020 | Objetos personales de escritorio (papeles, globo, foto, lata, cactus) | `src/render/models/personal.ts` | Claude Code | Código (definición voxel) | Todos los derechos reservados | Original (0.18.0) | 2026-11-26 |
| A-021 | Vapor de taza y luz del ordenador | `src/render/officeScene.ts` (`deskLife`) | Claude Code | Código | Todos los derechos reservados | Original (0.18.0) | 2026-11-26 |
| A-022 | Identidad sonora: clics, confirmaciones, compras, colocar, desbloqueo, publicación, celebración, avisos, teclados, ambiente | `src/audio/sound.ts` | Claude Code | Código (síntesis Web Audio en tiempo real; sin archivos de audio) | Todos los derechos reservados | Original por construcción: notas y ruido generados por código (0.18.0) | 2026-11-26 |
| A-023 | Gestos de los Empirians (estirarse, bostezar, inspiración, saludo…) | `src/render/gestures.ts` | Claude Code | Código (animación procedural) | Todos los derechos reservados | Original (0.18.0) | 2026-11-26 |
| A-024 | Identidad de cada juego: caja voxel y portada 2D por temática (bandera, calavera, olla, robot), sellos y pegatinas | `src/render/productArt.ts` | Claude Code | Código | Todos los derechos reservados | Original (0.19.0) | 2026-11-26 |
| A-025 | Vitrina de juegos, consola retro, estante de figuras, pila de libros, monstera, portada enmarcada, cartucho de oro, tablón de los fans | `src/render/models/collection.ts` | Claude Code | Código (definición voxel) | Todos los derechos reservados | Original (0.19.0) | 2026-11-26 |
| A-026 | Mesa de reuniones, rincón de la tele, lámpara de arco, armario alto; acabados de ladrillo, hormigón, espiga y ajedrez | `src/render/models/collection.ts`, `src/render/palette.ts`, `src/render/models/furniture.ts` | Claude Code | Código (definición voxel y texturas procedurales) | Todos los derechos reservados | Original (0.22.0) | 2026-11-27 |
| A-027 | Estatuilla de los Empires Awards; títulos de juegos rivales (listas de palabras) | `src/render/models/collection.ts`, `src/i18n/*.ts` | Claude Code | Código | Todos los derechos reservados | Original (0.24.0) | 2026-11-29 |
| A-028 | Laboratorio de pruebas, sala de formación, cabina de sonido, museo del estudio, vitrina de trofeos, fuente interior | `src/render/models/collection.ts` | Claude Code | Código (definición voxel) | Todos los derechos reservados | Original (0.26.0) | 2026-11-29 |
| A-029 | Banderín del segundo equipo (escritorio) | `src/render/models/personal.ts` | Claude Code | Código (definición voxel) | Todos los derechos reservados | Original (0.31.0) | 2026-12-04 |
| A-030 | Música ambiental procedural (cuatro estados de ánimo) | `src/audio/music.ts` | Claude Code | Código (síntesis Web Audio, sin muestras) | Todos los derechos reservados | Original (0.33.0) | 2026-12-04 |
| A-031 | Nombres de editoriales ficticias (Pebble & Co., Lumen Publishing, Orbit Interactive) | `src/content/publishers.ts`, `src/i18n/*.ts` | Claude Code | Texto | Todos los derechos reservados | Original (0.33.0); revisar coincidencias comerciales antes del lanzamiento (Q-006) | 2026-12-04 |
| A-032 | Nombres de plataformas ficticias (Kubo, Kubo Duo, Kubo Neo, Pip, Pip Plus, Pip Air, Nimbo) | `src/content/platforms.ts`, `src/i18n/*.ts` | Claude Code | Texto | Todos los derechos reservados | Original (0.34.0); provisionales, revisar coincidencias comerciales antes del lanzamiento (Q-006); no se afirma que estén libres de marca | 2026-12-05 |
| A-033 | Pedestal del hito (superproducción) y placa de la especialidad; nombres de los géneros «ciudad» y «misterio» y de las herramientas del árbol de investigación | `src/render/models/collection.ts`, `src/content/tech.ts`, `src/i18n/*.ts` | Claude Code | Código (definición voxel) y texto | Todos los derechos reservados | Original (0.36.0) | 2026-12-09 |
| A-034 | Piezas del museo (13 objetos voxel: caja, copa, estatuilla, cartucho, pila de cajas, cohete, cartucho roto, chip, tarta, maletín, globo, llave, monedas) e iconos pixel-art de maletín, llave y trofeo (0.38.0) | `src/render/models/collection.ts` (`museumPiece`), `src/render/icons.ts` | Claude Code | Código | Todos los derechos reservados | Original (registrado con retraso en 0.39.0) | 2026-12-13 |
| A-035 | Identidad de publicación (0.39.0): icono de la app (Empirian 16×16 con chispa), letras de píxel «EMPIRES», iconos web/PWA, iconos adaptativos y pantallas de inicio de Android/iOS, gráfico destacado, imagen Open Graph, página 404 | `tools/brand/icon.svg`, `tools/brand/generate.cjs` → `public/`, `android/app/src/main/res/`, `ios/App/App/Assets.xcassets/`, `docs/store/` | Claude Code | Código (SVG + Chromium) | Todos los derechos reservados | Original; sin tipografías ni imágenes de terceros | 2026-12-17 |
| A-036 | Capturas de tienda (7 por dispositivo e idioma) | `docs/store/screenshots/` (`tools/store/screenshots.cjs`) | Claude Code | Capturas del juego compilado | Todos los derechos reservados | Muestran el juego real | 2026-12-18 |
| A-037 | Marcas ficticias de la industria (Hanami, Pocketeer, Cúmulo, Paneo OS, Vapora, StreamNest, Glimmer, Chirpy, Seekr, Clickit): nombres, lemas, colores y emblemas geométricos | `src/content/brands.ts`, `src/i18n/*.ts`, `src/ui/style.css` | Claude Code | Texto y CSS | Todos los derechos reservados | Original (Prerelease 1, D-128); no se afirma que estén libres de marca: revisar coincidencias comerciales antes del lanzamiento (Q-006) | 2026-12-19 |
| A-038 | Aspecto de los Empirians ampliado: 6 peinados, 8 barbas y bigotes, 4 gafas, 4 formas de cejas, gorro de lana, cinta, pendientes, pinza con flor, cuello alto, peto, chaleco | `src/render/models/empirian.ts`, `src/render/face.ts` | Claude Code | Código (definición voxel y píxel) | Todos los derechos reservados | Original (Prerelease 1, D-130) | 2026-12-19 |
| A-039 | Edificios por etapa (ventanas de la habitación, el estudio, la sede y el edificio propio) e icono de casa en píxeles | `src/render/models/furniture.ts`, `src/render/icons.ts` | Claude Code | Código (definición voxel y píxel) | Todos los derechos reservados | Original (Prerelease 1, D-132) | 2026-12-19 |
| A-040 | Objetos de escritorio elegibles (figurita, auriculares, bonsái, patito de goma, reloj; papeles rehechos), alfombrillas de color e iconos en píxeles de deshacer, rehacer, cuadrícula, copiar y mover | `src/render/models/personal.ts`, `src/render/icons.ts` | Claude Code | Código (definición voxel y píxel) | Todos los derechos reservados | Original (Prerelease 1, D-133); la figurita no representa ningún personaje existente | 2026-12-19 |
| A-041 | Treinta muebles nuevos del catálogo (mesas de roble y blanca, silla gamer, portátil, archivador, taquillas, impresora, papelera, reloj de pie, póster, cuadro, corcho, muro de ideas, alfombras, cactus, planta, lámpara, sofá, cápsula de siesta, nevera, espresso, mesa de cocina, futbolín, pinball, quiosco de consola, mando gigante, equipo de música, vitrina) y teléfono de escritorio | `src/render/models/catalogP1.ts` | Claude Code | Código (definición voxel) | Todos los derechos reservados | Original (Prerelease 1, D-134); la consola, el mando y el pinball son genéricos y no imitan ningún producto ni marca | 2026-12-19 |
| A-042 | Trece diseños de caja por familia de temas (almenas, rayo, estrella, planeta, lupa, brújula, cruz de mapa, casita, balón, sonrisa, llama, gráfica, espiral) | `src/render/productArt.ts` | Claude Code | Código (motivos 4×4) | Todos los derechos reservados | Original (D-140); dibujos genéricos, sin logotipos ni marcas | 2026-12-20 |

Tipografía: la interfaz usa la fuente del sistema (`system-ui`/`ui-rounded`); no se incluye ningún archivo de fuente. Sin sonidos ni música todavía.

## Referencias (NO utilizables en el juego)

| ID | Descripción | Archivo | Origen | Derechos | Notas |
|---|---|---|---|---|---|
| REF-001 | Imagen de referencia del documento fundador: pequeña oficina voxel con personajes, escritorios, ordenadores, plantas, libros y burbujas | Pendiente (`docs/references/`) | Aportada por el propietario | Desconocidos — solo inspiración | No llegó en ninguna de las sesiones del 2026-11-14 |

## Herramientas y dependencias de terceros

| Nombre | Uso | Licencia | Verificado |
|---|---|---|---|
| three 0.170 | Render 3D | MIT | ✅ |
| @capacitor/core, @capacitor/cli 8.5.3 | Empaquetado móvil (D-007) | MIT | ✅ |
| vite 8.3.5, vitest 5.0.5, typescript 5.9.3, @types/* | Desarrollo y pruebas (no se distribuyen) | MIT / Apache-2.0 | ✅ |
| Dependencias transitivas | — | MIT, ISC, BlueOak-1.0.0, BSD-3-Clause, Apache-2.0, 0BSD, Unlicense (comprobado en `package-lock.json`) | ✅ |
| Playwright + Chromium | Pruebas e2e y capturas (preinstalado en el entorno, no es dependencia del proyecto) | Apache-2.0 | ✅ |
