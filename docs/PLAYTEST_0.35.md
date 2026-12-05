# EMPIRES 0.35.0: guía de pruebas personales

> Para jugar como una persona normal, sin conocer el código. Apunta lo que sientas, no solo los fallos: «me aburrí aquí», «no entendí esto», «esto me encantó».
> Si algo falla: Menú → *Exportar partida* y guarda el archivo `.empires`; con él se puede reproducir.

## Antes de empezar

### Comprobar que juegas a la versión correcta (Hostinger)
1. Abre el juego en tu dominio.
2. Abre el **Menú** (botón del menú en el HUD o tecla M). Abajo verás una línea como `EMPIRES v0.35.0 · <commit> · <fecha>`.
3. Debe decir **v0.35.0** y el commit indicado en la última fila de `docs/WEB_RELEASES.md` (columna «Commit de origen»). Si ves `v0.34.0` u otra, recarga con **Cmd+Shift+R** (Mac) o borra la caché del sitio.

### Jugar en tu Mac sin Hostinger
Requisitos: Node.js 22.12 o superior y npm 11 (`node -v`, `npm -v`). Si no lo tienes: instala Node 22 desde nodejs.org (o `brew install node@22`).

```bash
git clone -b production-web https://github.com/jaumeca/empires.git empires-0.35
```
```bash
cd empires-0.35
```
```bash
npm ci
```
```bash
npm run build
```
```bash
npx vite preview --port 4173
```
Abre `http://localhost:4173` en el navegador. El menú debe mostrar la misma línea de versión que en Hostinger.

Notas:
- Las partidas de `localhost` y las de tu dominio **no se comparten** (cada dirección guarda las suyas). Para pasar una partida: Menú → *Exportar* en una y *Importar* en la otra.
- No uses direcciones con `?debug`, `?fresh` o `?seed`: son de pruebas y usan otro espacio de guardado.
- Para ver el juego en tu móvil desde el Mac (misma wifi): `npx vite preview --port 4173 --host` y abre en el móvil la dirección `http://<ip-del-mac>:4173` que aparece.

## Qué es nuevo (desde 0.29, lo más reciente al final)
- **Dos equipos** y **dos juegos a la vez**; **investigación** de herramientas propias.
- **Finanzas del estudio** (pulsa el dinero del HUD): libro de cuentas por año, cierre anual con impuesto, revisión salarial.
- **Catálogo** de tus juegos con búsqueda, filtros y sagas; **línea del tiempo** e historia de la industria.
- **Música ambiental** con volumen propio; **comunidad** de jugadores con peticiones; **editoriales** (adelanto a cambio de parte de las ventas).
- **Las funcionalidades cuestan de verdad** (alcance según el tema, rendimientos decrecientes).
- **Plataformas ficticias**: PC, Kubo (consola), Pip (portátil), Nimbo (año 3) y dos generaciones más. Lanzar en varias, **exclusivas** pagadas, **juegos de lanzamiento**, certificación y **adaptaciones** posteriores.
- 0.35.0: **interfaz revisada en 8 tamaños de pantalla** (botones táctiles más grandes, pestañas de decoración visibles); las editoriales **ya no ofrecen adelantos de 0 €** tras fracasos.

## Primeros 5 minutos
- Crear el fundador: cambiar peinado, ropa y colores; poner nombre al Empirian y al estudio.
- Seguir el tutorial hasta lanzar el primer juego (o pulsar «Omitir tutorial» en otra partida).
- **Observa:** ¿se entiende qué hacer sin leer mucho? ¿El Empirian se mueve y reacciona? ¿Algún texto raro (palabras con puntos como `np.algo`, llaves `{…}`)?
- **Provoca:** pausar (barra espaciadora o botón) y comprobar que todo se congela, incluido el Empirian.

## Primeros 15 minutos
- Terminar el primer juego y leer los **resultados**: nota, ventas, por qué.
- Hacer un encargo externo cuando falte dinero.
- Entrar en **decoración** (tecla D o botón): comprar, mover, girar y vender un mueble; deshacer.
- **Observa:** ¿apetece hacer «uno más»? ¿Los resultados explican bien lo que pasó? ¿Las ventanas se cierran siempre con la ×?
- **Provoca:** quedarte casi sin dinero. ¿Avisa el juego? ¿Hay salida?

## Primera media hora
- Contratar al primer Empirian; ver cómo se reparten tareas y se relacionan.
- Leer el **Empires Daily** (modas, rivales) y elegir tema según la moda.
- Lanzar un parche o una actualización desde «Tus juegos».
- **Observa:** ¿las decisiones que te plantea el juego (acontecimientos) cambian algo de verdad? ¿Las nuevas opciones aparecen poco a poco (no todas de golpe)?
- **Provoca:** lanzar un juego antes de tiempo, con muchos errores. ¿Se nota en las críticas?

## Primera hora
- Desbloquear **plataformas** (tras el tercer juego): lanzar un juego de carreras o piratas en Kubo, un puzle en Pip, y probar una **exclusiva**.
- Firmar con una **editorial** un juego arriesgado; comparar con uno sin editorial.
- Abrir **Finanzas** tras cerrar el primer año.
- **Observa:** ¿se entiende por qué una plataforma «les encanta» o «poco público»? ¿Compensa la exclusiva? ¿La editorial es una decisión real (a veces sí, a veces no)?
- **Provoca:** encadenar dos fracasos de juegos pequeños y abrir un juego nuevo: las editoriales deberían decir «Ahora no le interesa» en vez de ofrecer 0 €.

## Partida avanzada (varias horas, velocidad 8x)
- Segundo equipo y dos juegos a la vez; investigación; sede; grandes producciones; secuelas y sagas; ediciones y remasters; adaptar juegos viejos a consolas nuevas; Empires Awards y Expo.
- **Observa:** ¿sigue habiendo decisiones interesantes o se vuelve repetitivo? ¿El dinero se acumula sin saber en qué gastarlo (problema conocido R-018)? ¿Las generaciones de consolas se notan (noticias, consolas que se apagan)?
- **Provoca:** repetir siempre el mismo tema y tamaño; ¿hay una estrategia que siempre gana?
- **Guardado:** cerrar la pestaña en mitad de un juego y volver a abrir: debe seguir donde estaba.

## Experiencia móvil
Hazlo en tu móvil (y si puedes en uno Android y un iPhone). La lista completa de 14 pruebas está en `docs/MOBILE_AUDIT.md`; las más importantes:
1. Primera carga con datos móviles: ¿cuánto tarda?
2. Crear el fundador con el teclado del móvil: ¿tapa el botón?
3. Girar el móvil en varias ventanas: ¿algo queda cortado?
4. Zoom con dos dedos y arrastrar la cámara; tocar un Empirian.
5. Decoración con el dedo: deslizar las pestañas y los muebles, colocar y girar.
6. Jugar 15 minutos a 8x: ¿se calienta, se cierra, gasta mucha batería?
7. Cambiar de aplicación y volver; bloquear la pantalla 5 minutos: la partida sigue.
8. Modo avión con el juego ya abierto: el juego sigue y guarda. (Abrirlo de cero sin conexión puede no funcionar: ver «Problemas conocidos».)

## Problemas conocidos (no hace falta reportarlos, pero sí si te molestan mucho)
- **Dinero acumulado (R-018):** en partidas largas se acumulan millones sin gran cosa en qué gastarlos.
- **Móvil:** la interfaz se ha revisado solo en emulación; en un móvil real puede haber sorpresas (teclado, notch, barra de gestos). Los botones táctiles miden 36 px (las guías recomiendan 44–48).
- **Rendimiento:** no medido en dispositivos reales; oficinas grandes con muchos Empirians pueden ir peor en móviles modestos.
- **Ventanas en cola:** tras muchos lanzamientos seguidos a 8x pueden aparecer varias ventanas de resultados una tras otra.
- **Nombres provisionales** de plataformas (Kubo, Pip, Nimbo), editoriales y de la propia marca.
- **Equilibrio provisional:** cifras de plataformas, editoriales, impuestos y funcionalidades son provisionales (decisiones D-053 en adelante sin confirmar).
- **Sin conexión:** con el juego ya abierto, se puede seguir jugando y guarda (comprobado). Abrirlo de cero sin conexión depende de la caché del navegador: no hay modo instalable (sin *service worker*), así que puede no cargar.
- Las partidas se guardan **en el navegador**: borrar los datos del sitio o la navegación privada las elimina. Exporta de vez en cuando.

## Qué anotar
Para cada sesión: dispositivo y navegador, versión del menú, cuánto jugaste, momentos divertidos, momentos aburridos o confusos, fallos (con la partida exportada si puedes).
