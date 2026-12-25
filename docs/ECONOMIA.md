# EMPIRES — Economía, progresión y desbloqueos (revisión EC)

> Estado: **[PROPUESTA]** hasta que el propietario la juegue y confirme (D-193 a D-199).
> Responde a Q-015 (economía a largo plazo, R-018). Commits locales en `claude/friendly-ptolemy-klybh8`, sin publicar.
> Herramientas de medida:
> - `tools/sim-runner/econdiag.report.ts`: de dónde entra y adónde va el dinero, año a año.
> - `tools/sim-runner/ecscen.report.ts`: escenarios A–G.

## 1. Diagnóstico (medido antes de cambiar nada)

Con la economía de 0.45 más la actualización de hardware, 3 semillas, 10 años
(`econdiag.report.ts`, estrategias de referencia J, TN y Q de `careers.ts`):

| Estrategia | Dinero a 10 años | Ingresos al año (años 3–10) | Plantilla |
|---|---|---|---|
| J: fundador + 1 contratado | 7,6 M | ~1,3 M | 2 |
| TN: equipo de 6 | 5,4 M | ~1,3 M | 6 |
| Q: «imperio» con instalaciones y grandes producciones | 4,6 M | ~1,3 M | 5 |

Por juego (semilla 1200, estrategia J): desde el año 2, todos los juegos medianos sacan 8,5–9, la
reputación llega a 100 hacia el año 3 y cada juego ingresa ~350 000 € con unos gastos de ~120 000 €
al año para dos personas.

**Causas, por orden de peso:**

1. **Las ventas apenas dependen de la recepción.** Un 7 vendía el 58 % que un 9, y cualquier juego mediano vendía mucho. Un estudio con malas decisiones (juegos precipitados de una temática fría, demasiada plantilla, campañas caras) acababa con 4,8 M, lo mismo que uno bien gestionado.
2. **La escala de las ventas frente a los costes.** El primer juego pequeño de un fundador solo ya pagaba más de un año de costes. Ninguna contratación ni mejora era una decisión.
3. **Calidad y reputación se saturan en 2–3 años.** A partir de ahí nada mejora y el dinero solo se acumula.
4. **El tamaño no rinde.** Con más gente la nota sube, pero ya está saturada; la producción no aumenta. El estudio de 2 personas ganaba más que el de 6.
5. **Los gastos no crecen con las ambiciones**, salvo la oficina. El marketing (3 000 € al año) y la investigación (0) apenas pesaban.

## 2. Modelo integrado

El objetivo no es subir precios, sino que el dinero dependa de las decisiones.

### 2.1 Ingresos ligados a la recepción y al tamaño de la ambición (D-196)

- **Público base 2000 → 1100 jugadores** a la semana de lanzamiento, antes de tamaño, temática, nota, visibilidad y precio.
- **Ventas más sensibles a la nota:** exponente 2,2 → 2,5; un 7 vende ahora el 53 % que un 9.
- **Encargos de clientes en la misma proporción** (40 → 20 por punto de trabajo), para que sigan siendo la alternativa segura que rinde menos.
- Las demás fuentes (cola larga, comunidad, territorios, adaptaciones, editoras) se calculan a partir de las ventas y siguen la nueva escala sin tocarlas.

### 2.2 El mercado madura (D-194)

- El público de cada tamaño cambia con las eras: pequeño 1 → 0,8 → 0,62, mediano 1,9 → 1,9 → 1,8, grande 3,0 → 3,3 → 3,6.
- Seguir con juegos pequeños deja de ser la mejor estrategia para siempre. Crecer (equipo, oficina, grandes producciones) es la forma de mantener los ingresos.

### 2.3 Expectativa técnica por generación (D-193)

- Desde G2, cada generación el público espera más tecnología: −0,35 puntos de nota por generación.
- El motor del juego cubre esa expectativa: el básico, nada; Vértice, un 60 %; un motor propio al día con investigación gráfica, toda o algo más.
- Así se conectan el dinero (licencias o investigación), los motores (D-189) y la nota, y la investigación sigue importando en el año 15.
- La reseña lo explica («Tecnología anticuada…»).

### 2.4 Recuperación sin dinero gratis

Los mecanismos ya existían y se mantienen:

- sin bancarrota automática (D-137);
- préstamos (M5);
- encargos de clientes;
- despidos y ajustes de sueldo.

Lo nuevo es que ahora hacen falta, y las simulaciones comprueban que un estudio que rectifica se recupera (escenario C′).

## 3. Mascotas (D-195)

Caras de adoptar y baratas de mantener:

| | Antes | Ahora |
|---|---|---|
| Nico (perro pequeño) | 250 € + 3 €/día | 3 500 € + 1 €/día |
| Lucky (perro grande) | 250 € + 3 €/día | 4 500 € + 2 €/día |
| Bigotes (gato) | 200 € + 2 €/día | 2 800 € + 1 €/día |
| Garfield (gato grande) | 200 € + 2 €/día | 3 200 € + 2 €/día |
| Juguetes | 15–20 € | 50–75 € |
| Camas | 70–110 € | 280–420 € |
| Cuencos | 20–25 € | 70–90 € |
| Premio | 2 € | 2 € |

Reglas, comprobadas por las pruebas:

- la mascota más barata cuesta al menos 2 000 €;
- un año de las cuatro cuesta menos que adoptar una;
- la familia completa con todas sus cosas cuesta menos de 20 000 €.

Las mascotas ya adoptadas en partidas antiguas no cambian.

## 4. Conocimiento (know-how), especialización y desbloqueos

Ver §6 (se completa con la implementación).

## 5. Resultados de las simulaciones

Ver §7 (se completa con las medidas).
