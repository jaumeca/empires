# EMPIRES — Ramas y flujo de trabajo (D-202)

> Desde el 2026-12-25. Este documento manda sobre cualquier mención anterior a otras ramas.

## Las dos ramas permanentes

| Rama | Para qué | Quién escribe |
|---|---|---|
| `desarrollo` | Todo el trabajo: funcionalidades, correcciones, experimentos, refactorizaciones, pruebas, cambios aún no validados. | Claude Code (commits y push normal). |
| `despliegue` | La última versión **validada**, en código fuente. Es la fuente oficial de la compilación web y de las apps instalables (iOS, Android). | Solo recibe `desarrollo` mediante integración normal (fast-forward o merge, nunca forzado), y solo después de pasar las pruebas. |

- No existe `main` y no se crea.
- No se crean ramas auxiliares ni permanentes adicionales.
- Nunca se hace force push ni se reescribe la historia de estas dos ramas.

## Canal técnico de la web: `production-web` (no es una rama de trabajo)
Hostinger tiene configurado su despliegue Git para clonar `production-web` en `public_html` y hacer `git pull` en cada envío, **sin compilar** (`docs/DEPLOY_WEB.md`). Por eso esa rama contiene **solo archivos compilados**: si tuviera el código fuente, la web saldría en blanco y el repositorio quedaría legible (ocurrió en diciembre de 2026).

- `production-web` **no se borra** mientras Hostinger la use: se dejaría la web sin actualizaciones.
- Nadie trabaja en ella. Solo recibe, al publicar, el contenido de `dist/` compilado **desde `despliegue`**, con `release.json`, que anota el commit de `despliegue` de origen.
- Si el titular cambia algún día el despliegue de Hostinger (por ejemplo, a un plan que compile), se revisa esta decisión.

## Flujo
1. Trabajar y hacer commits en `desarrollo`.
2. Validar en `desarrollo`: `npm test`, `npm run build`, `bash tools/e2e/run-all.sh`, simulaciones (`npm run sim`).
3. Integrar en `despliegue`:
   ```bash
   git switch despliegue
   ```
   ```bash
   git merge --ff-only desarrollo
   ```
   ```bash
   git push origin despliegue
   ```
4. Desde `despliegue`: compilación de producción y pruebas críticas. Después, si el titular lo autoriza:
   - web: `docs/DEPLOY_WEB.md`;
   - iPhone y iPad: `docs/IOS_RELEASE.md`.
5. Volver a `desarrollo` para seguir trabajando.

## Ramas antiguas
- `claude/friendly-ptolemy-klybh8` era la rama de desarrollo hasta 0.46.0. Todo su contenido está en `desarrollo` (comprobado: `git merge-base --is-ancestor`). Se conserva hasta que el titular confirme que puede borrarse.
- `production-web` sigue como canal técnico (ver arriba).
