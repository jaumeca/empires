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

Rehecho desde cero (`src/ui/decorUI.ts`, la lógica de colocación y los comandos no cambian):

- **Catálogo visual** en un panel lateral (horizontal) u hoja inferior (vertical): barra de **categorías con
  icono** (Zonas listas, Paredes y suelo, Distribución, Almacén, Ordenadores, Sillas, Escritorios, Mesas, Estanterías
  y almacenaje, Creatividad, Descanso, Plantas, Iluminación, Decoración, Tecnología, Instalaciones, Prestigio,
  Trofeos, Mascotas) y una rejilla de **tarjetas con miniatura** del objeto, nombre y precio que se desliza.
- **Miniaturas generadas en el propio juego** a partir de los modelos voxel (`src/render/thumbs.ts`): no hay recursos nuevos.
- **Estados** claros: disponible, comprado (cuántos hay), demasiado caro, bloqueado (candado y qué falta).
- **Colocar**: tocar una tarjeta la selecciona (anillo) y abre su ficha; «Colocar» pone una vista previa en la
  oficina, que se mueve con el dedo o el ratón y gira; una barra flotante muestra el objeto, el **coste** y
  Girar / Cancelar / **Comprar aquí**. Cancelar no cuesta nada y no deja nada a medias.
- La cámara encuadra la oficina en el espacio que deja el catálogo (también a los lados).

## 5. Orientación (D-213)

- **Horizontal es la referencia** (iPhone horizontal, iPad horizontal, ordenador): el diseño se hace y se audita ahí primero.
- **Vertical se conserva** en la web con una disposición compacta (barra de secciones abajo, paneles como hoja
  inferior). Razones: Safari en iPhone no permite bloquear la orientación de una web; quitarlo dejaría la web
  inutilizable en vertical; y la disposición compacta cabe sin comprimir los menús.
- En un **teléfono en vertical** aparece una vez por sesión una sugerencia discreta de girar el dispositivo (se
  puede cerrar; no bloquea el juego).
- **App iOS**: iPhone solo en horizontal (`UISupportedInterfaceOrientations`); iPad mantiene todas las
  orientaciones (lo exige la multitarea de iPadOS y su vertical es amplio). Reversible en `Info.plist`.
