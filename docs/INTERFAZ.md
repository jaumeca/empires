# EMPIRES — Interfaz, navegación y sistema visual (0.48, D-212 a D-215)

> Encargo del propietario (2026-12-26): «Rediseño completo de interfaz, menús y navegación». Prioridad sobre
> funciones nuevas. Este documento recoge la auditoría, la arquitectura nueva, el sistema visual y la decisión
> sobre la orientación. Estado de las decisiones: [PROPUESTA] hasta que el propietario las confirme.

## 1. Auditoría de la interfaz 0.47.0

Capturas en iPhone 16 (horizontal y vertical), iPad horizontal y escritorio de las 17 pantallas de la
auditoría (`tools/e2e/audit.cjs`).

| # | Problema | Dónde |
|---|---|---|
| A1 | **Tres sistemas de navegación**: botones de la barra superior (Estudio, Juegos, Decorar, Menú), la ventana «Más» (teléfono) y las pestañas de cada ventana. Las mismas cosas se alcanzan por caminos distintos según el tamaño de pantalla. | barra, `#hub` |
| A2 | **Accesos duplicados**: Finanzas (en el dinero y en Estudio), Mascotas (Estudio y Menú › Estudio), Historia/Logros/Museo/Ayuda (Juegos y Menú › Estudio), Mudanza (Estudio y Decorar). | varias |
| A3 | **Páginas artificiales**: toda ventana que no cabe se corta en «‹ 1/3 ›» (D-210). Listas de candidatos, juegos, encargos o tecnologías se leen a trozos; el menú tiene tres páginas con pocas opciones. | todas |
| A4 | **Ventanas incoherentes**: tarjetas centradas, laterales (`desk-side`), con pestañas arriba o a la izquierda, con subpestañas (Menú); cada una con su tamaño y su cabecera. | todas |
| A5 | **Mal uso del espacio**: en escritorio las ventanas son pequeñas (texto de 12 px en una pantalla de 1366 px) con grandes huecos; en iPhone horizontal ocupan el centro y tapan la oficina sin dejar ver nada. | escritorio, iPhone H |
| A6 | **Decorar es una tira de texto**: sin imagen de ningún objeto, catorce pestañas en una fila que se corta, tarjetas con el precio y el botón cortados en teléfono. | `.decor-dock` |
| A7 | **Tarjetas dentro de tarjetas y bordes por todas partes** (ventana › sección › tarjeta › chip, cada una con borde marrón de 2 px). | CSS |
| A8 | **No se sabe dónde estás**: nada en la barra marca la sección abierta; «‹ Volver» aparece unas veces sí y otras no. | barra |
| A9 | En vertical la barra superior se apila en dos o tres filas y el objetivo flota en medio de la oficina. | iPhone V |

## 2. Arquitectura nueva (D-212)

### 2.1 Principios
- **Una sola navegación**, igual en todos los tamaños: la **barra de secciones** (a la izquierda en horizontal, abajo en vertical).
- **Las secciones son paneles**, no ventanas: se abren pegados a la barra, dejan la oficina visible al lado (la cámara se desplaza para encuadrarla en el espacio libre) y **su contenido se desliza** (sin páginas).
- **Las pestañas son categorías reales** de la sección. Cada panel recuerda su pestaña y su posición de desplazamiento.
- **Diálogos** solo para lo que pide una respuesta: decisiones, confirmaciones, resultados de lanzamiento, el asistente de nuevo juego, la mudanza. Se ven centrados y nunca encima de otro panel.
- **Cerrar**: × en la cabecera, tocar la oficina, Escape, o volver a tocar la sección en la barra.

### 2.2 Mapa de secciones

| Sección (barra) | Pestañas (solo las abiertas) | Antes |
|---|---|---|
| **Estudio** (`#hud-studio`) | Resumen (objetivo, tareas, candidato con puesto libre, mudanza) · Equipo · Mascotas | Estudio › Equipo/Mascotas, «Más» (tareas) |
| **Juegos** (`#hud-games`) | En marcha (el proyecto o «nuevo juego») · Publicados · Encargos · Historia | Juegos, botón Encargos, Menú › Estudio |
| **Investigación** (`#hud-research`) | Tecnologías y conocimiento | Estudio › Tecnología |
| **Industria** (`#hud-industry`, desde que hay hardware o plataformas) | Hardware (consolas propias, diseñador) · Mercado de consolas | Estudio › Hardware, Juegos › Industria |
| **Negocio** (`#hud-market`) | Finanzas · Diario · Competencia | dinero, Estudio › Finanzas, Juegos › Diario/Competencia |
| **Decorar** (`#hud-decor`) | modo de edición propio (§4) | Decorar |
| **Menú** (`#hud-menu`) | Partida · Ajustes · Logros · Ayuda · Acerca de | Menú (4 pestañas en páginas) + Menú › Estudio |

La barra superior queda para el **estado**: dinero y fecha (toque: Finanzas), el **objetivo** (toque: ir allí),
los **avisos** (campana) y el **tiempo** (pausa y velocidad). Abajo, la píldora del proyecto en marcha y «Publicar».

**Eliminado o fusionado:** la ventana «Más» (`#hub`) y sus mosaicos; los botones de destino de la barra superior;
Menú › Estudio (sus cinco accesos viven ahora en su sección); la paginación de ventanas (D-210) y de rejillas
(`fitPager`, B4) fuera del asistente; el botón «Encargos» suelto junto a «Nuevo juego» (pestaña Encargos).

### 2.3 Desplazamiento y gestos
- El cuerpo de cada panel es la única zona que se desplaza (`overflow-y: auto`, `overscroll-behavior: contain`,
  `touch-action: pan-y`); cabecera, pestañas y botones principales quedan fijos.
- Los catálogos horizontales (pestañas que no caben) se deslizan en horizontal y la rueda del ratón también los mueve.
- Un gesto que empieza sobre un panel nunca llega a la oficina (la cámara solo escucha su propio lienzo); con un
  panel abierto, tocar la oficina lo cierra en lugar de seleccionar nada.
- Volver a una sección o reconstruirla tras una acción (contratar, investigar) conserva la posición.
- Teclado: Escape cierra; `D` Decorar; `M` Menú; espacio y 1–4, el tiempo (sin cambios).

## 3. Sistema visual (D-215)

Variables en `src/ui/theme.css` (cargado después de `style.css`).

- **Superficies**: fondo de panel crema translúcido (`--surface`), filas y mosaicos con relleno suave
  (`--surface-2`) **sin borde**; un solo nivel de tarjeta. Sombra suave, radio 20 px (panel) / 14 px (fila).
- **Color con significado**: cada sección tiene su color (Estudio menta, Juegos coral, Investigación lavanda,
  Industria azul, Negocio mostaza, Decorar melocotón, Menú tinta). Tiñe la cabecera del panel, la pestaña activa y
  el elemento activo de la barra. Verde = bien / comprar, coral = peligro / vender, mostaza = aviso.
- **Tipografía**: redondeada (ui-rounded / Nunito). Título de panel 20 px, encabezado 16 px, texto 15 px,
  notas 13 px; nunca menos de 12 px. En pantallas grandes la escala sube (`--ui-scale`) en lugar de dejar huecos.
- **Botones**: principal (relleno), secundario (tinte suave), discreto (texto); alto mínimo 44 px al tacto.
  Deshabilitado: 45 % de opacidad y sin sombra. Seleccionado: anillo del color de la sección.
- **Pestañas**: control segmentado en una fila deslizable bajo el título.
- **Movimiento**: el panel entra deslizándose (160 ms); nada más se anima por defecto. Se respeta «reducir movimiento».

## 4. Decorar (D-214)

Rehecho desde cero (`src/ui/decorUI.ts`); la colocación, la validación y los comandos de la simulación son los
mismos, más un comando nuevo para cambiar un mueble por otro.

- **Un panel cuadrado a la izquierda**, pegado a la barra de secciones, con el mismo lenguaje que el resto de
  paneles (cabecera, pestañas, cuerpo que se desliza). La oficina queda a la derecha, encuadrada en el espacio libre.
  En vertical es una hoja inferior con la misma estructura.
- **Cinco grupos** en la cabecera (`.decor-groups`): Muebles · Zonas · Estilo · Mascotas · Guardado. Dentro de cada
  grupo, **fichas de categoría** (`.decor-tabs`, una fila que se desliza) que llevan a su apartado de **un único
  catálogo que se desliza** (`.decor-scroll`, apartados `#dsec-<categoría>`). Sin páginas ni ventanas encima.
- **Tarjetas con miniatura** del propio modelo voxel (`src/render/thumbs.ts`, generadas en el juego; no hay recursos
  nuevos), nombre, precio y estado. **Estados claros**: disponible · demasiado caro (precio en coral) · bloqueado
  (candado y qué falta) · secreto · regalo de la guía · ya tienes N · colocado.
- **Seleccionar**: tocar un objeto de la oficina o una tarjeta muestra arriba su **ficha** (`#decor-sel`) con
  Mover · Girar · Guardar · Vender y la fila **«Cambiar por…»**: los muebles de la misma función que se pueden poner
  en su sitio. Cambiar es un toque (`replace_item`: vende el viejo al precio de reventa y compra el nuevo en el mismo
  sitio y orientación; si no cabe o no hay dinero, no cambia nada).
- **Colocar**: «Colocar» esconde el panel (`.away`) y muestra una **barra flotante** (`.decor-place`) con la
  miniatura, el coste y Girar · Cancelar · **Comprar aquí**. La vista previa sigue al dedo o al ratón y se tiñe de
  verde o coral según quepa; la cámara no se mueve mientras se arrastra. Cancelar no cuesta nada.
- **Plegar** (`#decor-collapse`) reduce el panel a una fila para ver la oficina entera; **cerrar** (`#decor-done`,
  en la fila de herramientas) deja la oficina despejada: sin panel, sin barra, sin vista previa, con la cámara
  como estaba.
- **Partidas guardadas**: no cambia el formato; las partidas antiguas se abren igual (los cuadros de pared de D-216 sí suben el esquema a 18, con migración).

### 4.1 Cuadros de pared y piezas tapadas (D-216)
- Categoría **«Cuadros»** (capa `wall`): se cuelgan en la pared del fondo o en la izquierda. Al colocarlos, la vista
  previa sigue al dedo o al ratón **por las paredes** (`OfficeScene.wallAt`); desde el suelo se usa la pared más
  cercana. «Girar» pasa el cuadro a la otra pared. Sobre una ventana la vista previa se tiñe de coral y «Aquí» se
  desactiva. El corcho, fuera de Decorar, abre el periódico.
- **Piezas tapadas:** tocar otra vez la pieza seleccionada elige la siguiente que hay debajo del dedo; la ficha avisa
  («¿Buscabas lo de detrás?…») cuando hay más de una.

## 5. Orientación (D-213)

- **Horizontal es la referencia** (iPhone horizontal, iPad horizontal, ordenador): el diseño se hace y se audita ahí primero.
- **Vertical se conserva** en la web con una disposición compacta (barra de secciones abajo, paneles como hoja
  inferior). Razones: Safari en iPhone no permite bloquear la orientación de una web; quitarlo dejaría la web
  inutilizable en vertical; y la disposición compacta cabe sin comprimir los menús.
- En un **teléfono en vertical** aparece una vez por sesión una sugerencia discreta de girar el dispositivo
  (`#rotate-tip`): se cierra con su botón, sola a los 9 s o al girar el teléfono; no bloquea el juego y no vuelve en
  la misma sesión (`sessionStorage`). No aparece en horizontal ni en tableta (prueba `tools/e2e/rotatetip.cjs`).
- **Teléfono en vertical, barra superior en una fila**: dinero y fecha a la izquierda, avisos y tiempo a la derecha.
  El **objetivo** no cabe entero en esa fila, así que espera en el Resumen del Estudio, en palabras completas (como
  en D-169); en horizontal, tableta y ordenador sigue en la barra superior.
- **App iOS**: iPhone solo en horizontal (`UISupportedInterfaceOrientations`); iPad mantiene todas las
  orientaciones (lo exige la multitarea de iPadOS y su vertical es amplio). Reversible en `Info.plist`.

## Avisos y respuesta al toque (D-218)
- Un aviso flotante no se dibuja encima de una ventana centrada (resultados, decisiones, confirmaciones, pasos del juego nuevo): espera oculto, con su reloj parado, y aparece al cerrarla. La respuesta a lo que el jugador acaba de hacer (un error al importar, una compra) sale al momento. Junto a los paneles laterales no cambia nada.
- Todo elemento que se toca se hunde un poco al pulsarlo (escala 0,96 y algo más oscuro); con «reducir movimiento», solo se oscurece.

## Barra de secciones compacta (D-220)
- Si la barra lateral no tiene altura para todos sus botones (iPhone horizontal con la franja de Safari arriba), «Menú» sube a la barra superior junto a los avisos, «Decorar» se une a las secciones y los botones reparten la altura (mínimo 40 px). Se decide midiendo, no por tamaño de pantalla, y se vuelve a medir al girar.
- La página tiene color de fondo sólido para que el navegador tiña su franja superior con el color del juego.
- Prueba: `tools/e2e/railfit.cjs`.
