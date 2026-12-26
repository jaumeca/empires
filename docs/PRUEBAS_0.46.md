# EMPIRES 0.46.0 — Pruebas manuales (web, iPhone, iPad)

> Versión candidata **0.46.0**, compilación **4600**, rama **`despliegue`**.
> - Web: https://empires.top sirve 0.46.0 desde el 2026-12-26 (comprobado). Si el navegador muestra la versión anterior, recarga una vez: el service worker se actualiza solo.
> - iPhone y iPad: instalar con Xcode siguiendo `docs/VALIDATION_0.46.md`.
>
> Anota cada fallo con: dispositivo, orientación, paso, qué esperabas, qué pasó y una captura.

## Orden recomendado
Haz la lista completa en **web en ordenador**. Después repite en cada dispositivo los pasos marcados con 📱: **iPhone vertical**, **iPhone horizontal**, **iPad vertical** e **iPad horizontal**. Gira el dispositivo a mitad de algunos pasos: la interfaz debe recolocarse sin perder nada.

Antes de empezar en la web: si tienes una partida de 0.44 en empires.top, **expórtala** (Menú ▸ Exportar partida). Te sirve para el paso 8.

---

## 1. Primera partida desde cero 📱
1. Menú principal ▸ Nueva partida: crear fundador y estudio.
2. Hacer el tutorial o saltarlo.
3. Empezar el primer juego con el asistente.

**Esperado:**
- Se empieza con **8 000 €**.
- La pantalla de título muestra **0.46.0** y el commit de `despliegue`.
- El asistente muestra los temas clásicos y, debajo, los **dos próximos temas** con un candado y su requisito.
- El primer juego se publica en unas semanas de juego y llegan reseñas.

**Revisa:** que nada quede bajo la muesca o el indicador de inicio. Que no haya errores ni pantallas en blanco. Que el primer juego no deje el dinero en negativo.

## 2. Evolución económica 📱
1. Publicar 3 o 4 juegos pequeños.
2. Abrir **Finanzas**.

**Esperado:**
- Finanzas separa **gastos fijos mensuales** (sueldos, oficina, préstamos) de **gastos puntuales** (investigación, mudanzas, compras).
- Muestra el **ritmo de ingresos al mes** y una **previsión**: neto al mes y cuántos meses dura el dinero a ese ritmo.
- Desde el primer día, los fijos no salen a 0.

**Revisa:**
- Un juego mediocre (nota 5–6) **no** paga un año entero de gastos; uno bueno (8 o más) sí da margen.
- Contratar pronto o mudarse a una oficina cara pesa de verdad.
- Si el dinero baja, siempre hay salida: encargos, préstamo o despedir. Nada de dinero regalado.
- **A largo plazo** (si llegas a una gran empresa): repetir siempre el mismo tema acaba restando nota («Otro juego de X: el público ya lo ha visto muchas veces», desde la segunda generación). Con mucha fama, solo los juegos buenos la mantienen.

## 3. Investigación, conocimiento y desbloqueos 📱
1. Abrir **Tecnología**. Investigar algo de la primera rama.
2. Desplegar **«Conocimiento del estudio»**.
3. En el asistente de juego nuevo, mirar los temas bloqueados.

**Esperado:**
- Cada tecnología muestra coste, días y requisitos.
- Las que piden experiencia dicen exactamente qué falta, por ejemplo «Necesita experiencia: Hardware nivel 2 (tenéis nivel 1)».
- El conocimiento sube **haciendo juegos**: familia del tema, gráficos, plataformas, producción, marketing, hardware. Se queda aunque se vaya gente.
- Al especializarte en una familia aparece un aviso de especialidad, una sola vez.
- Los temas avanzados se abren tarde por número de juegos, o mucho antes con experiencia en su familia. Hacia el año 3 debería haber unos 15–19 temas, no todos.

**Revisa:** que **nada bloqueado se pueda elegir** (botón desactivado con su motivo). Que lo investigado se aplique.

## 4. Motores y consolas 📱
1. Investigar la rama de motor y crear un **motor propio**; probar también una **licencia**.
2. Investigar la rama de hardware hasta poder **diseñar una consola**: componentes, precio, desarrollo largo (al menos año y medio de juego).
3. Lanzar la consola y publicar un juego en ella.

**Esperado:**
- Con cada **generación** (G2 hacia el año 5) el público espera más tecnología: con el motor básico, la nota baja y se explica («tecnología anticuada»); un motor al día lo compensa.
- La consola tiene ventas, regalías y cuota de mercado en **Industria**.
- Durante el desarrollo de la primera consola el dinero sufre (es normal: es la gran apuesta).

**Revisa:** que los componentes y el precio cambien el resultado. Que el desarrollo no se pueda saltar. Que la ventana del diseñador quepa en vertical y en horizontal.

## 5. Competidores que evolucionan 📱
1. Abrir **Industria** y la ficha de cada rival.
2. Avanzar hasta un cambio de generación (año 5).

**Esperado:**
- Cada rival muestra su **camino tecnológico**: motor propio, licencias, una generación por detrás o herramientas sencillas.
- Llega un titular cuando un rival cambia de generación.
- Con los años, los rivales con motor propio sacan más nota; los que van por detrás se quedan atrás.

## 6. Mascotas 📱
1. Adoptar una mascota.
2. Comprar un juguete, una cama y un cuenco.
3. Dejar pasar un mes.

**Esperado:**
- Adoptar cuesta entre **2 800 €** (Bigotes) y **4 500 €** (Lucky); Nico cuesta 3 500 € y Garfield 3 200 €.
- Mantenerla cuesta **1–2 € al día**. Los accesorios, de 50 € a 420 €.
- Al principio adoptar es una decisión seria. Después, las cuatro mascotas casi no se notan en Finanzas.

**Revisa:** que las mascotas de una partida antigua sigan ahí, con sus cosas y su vínculo.

## 7. Guardar, cerrar y volver a cargar 📱
1. Menú ▸ Guardar.
2. Cerrar del todo: pestaña o navegador en la web; en iOS, deslizar la app hacia arriba en el selector.
3. Volver a abrir ▸ Continuar.

**Esperado:** el mismo día, dinero, equipo, proyectos, consola en desarrollo y mascotas.

**Revisa también:** mandar la app a segundo plano a mitad de un juego y volver: no se pierde nada.

## 8. Exportar e importar 📱
1. Menú ▸ Exportar partida. Se genera un archivo `.empires`; en iOS se abre la hoja de compartir: guárdalo en Archivos.
2. Menú principal ▸ Cargar ▸ Importar ese archivo.
3. Importar también la partida de **0.44 o 0.45** que exportaste antes.

**Esperado:**
- La partida importada es idéntica.
- La antigua se convierte sola al formato nuevo (esquema 17). Conserva dinero, juegos y mascotas, y su etapa se recoloca en la escala de 6.
- Ida y vuelta entre web y iPad: exportar en uno e importar en el otro funciona.

## 9. Uso prolongado y rendimiento 📱
1. Jugar 20–30 minutos seguidos a velocidad 4× y 8×, con equipo grande, mascotas y la oficina llena.
2. En iPhone y iPad: mirar si el dispositivo se calienta mucho o la batería cae deprisa.

**Esperado:** animación fluida, sin tirones largos ni bloqueos al abrir ventanas. Memoria estable (en la web, el navegador no avisa de que la página va lenta).

**Revisa:** que las partidas largas (año 9 o más) carguen en pocos segundos.

## 10. Interfaz y controles táctiles 📱
En cada orientación:
1. Abrir y cerrar todas las ventanas: Juegos, Equipo, Tecnología, Industria, Finanzas, Oficina, Mascotas.
2. Decorar: mover un mueble con el dedo y deshacer.
3. Mover la cámara con un dedo y hacer zoom con dos.

**Esperado:**
- Botones de al menos 44 px. Nada cortado ni tapado por la barra o la muesca.
- En horizontal, las ventanas no dejan un gran espacio vacío al final (corregido en esta versión).

**Revisa:** textos que no caben, ventanas que exigen mucho desplazamiento y gestos que hacen zoom en la página en lugar de en la oficina.

---

## Qué devolver
Para cada dispositivo y orientación, una línea por paso: ✅, o ❌ con la descripción. Con eso se corrige en `desarrollo`, se integra de nuevo en `despliegue` y se prepara otra candidata.
