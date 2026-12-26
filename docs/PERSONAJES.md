# EMPIRES — Personajes contratables hechos a mano (D-211)

> Guía para añadir personajes propios que aparezcan entre los candidatos. El juego **no trae ninguno**:
> la lista está vacía hasta que el propietario añada los suyos. Nadie (tampoco Claude Code) debe inventarlos.

## Dónde

`src/content/customCharacters.ts`, en la lista `CUSTOM_CHARACTERS`.

## Cómo aparecen

- De vez en cuando (probabilidad `SIM_CONFIG.team.customChance`, 25 %), un candidato nuevo es uno de estos
  personajes en lugar de uno al azar.
- Cada uno aparece **una sola vez** por partida (se recuerda en `hiring.customSeen`), y nunca si ya está
  contratado u ofrecido.
- Su sueldo se calcula con la misma regla que el de cualquier candidato (a partir de sus habilidades).
- Contratado, la persona recuerda quién es (`customId`), crece con el trabajo como todos y puede irse igual.
- Con la lista vacía el juego es **exactamente** el mismo: no se gasta ningún número aleatorio
  (`tests/sim/customCharacters.test.ts` lo comprueba).

## Campos

```ts
{
  id: 'ana_garcia',              // letras, números y «_» (2–32). Se guarda en la partida: no lo cambies después.
  name: 'Ana García',            // nombre visible (hasta 24 caracteres). No se traduce.
  appearance: {                  // números como en el editor del fundador; lo que falte o se salga, 0.
    skin: 0–7, hairStyle: 0–13, hairColor: 0–11, top: 0–8 (8 = traje), topColor: 0–9,
    pantsColor: 0–5, accessory: 0, 2, 3, 6–9, beard: 0–8, beardColor: 0–12, brows: 0–3, glasses: 0–4,
  },
  skills: { tech: 1–8, design: 1–8, creativity: 1–8, management: 1–8 },
  trait: 'perfectionist' | 'night_owl' | 'sociable' | 'curious',
}
```

Opcional: una frase de presentación que se ve en la ficha del candidato. Va en `src/i18n/es.ts` y `en.ts`
con la clave `custom.<id>.intro` (por ejemplo `"custom.ana_garcia.intro": "…"`). Sin ella no se muestra nada.

## Qué se comprueba

- Las entradas con un `id` inválido o repetido, sin nombre, con habilidades fuera de 1–8 o una personalidad
  desconocida **no aparecen** (`customCharacterProblems` dice por qué).
- Los datos de prueba (`tests/fixtures/customCharacters.testdata.ts`: «Prueba Uno», «Prueba Dos» y tres
  entradas rotas a propósito) **no llegan al juego**: nada de `src/` los importa y una prueba lo vigila.

## Antes de añadir a alguien real

Si el personaje representa a una persona real, hace falta su permiso para usar su nombre y su imagen.
No añadas personajes de otras obras ni marcas (ver `CLAUDE.md`).
