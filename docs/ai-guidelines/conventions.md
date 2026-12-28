# Convenciones del equipo

## Idioma

- **Código, variables, comentarios técnicos**: inglés
- **Documentación de producto, specs y mensajes de UI**: idioma del negocio (ajustar por proyecto)
- **Commits**: inglés, formato Conventional Commits
- **PRs**: descripción en idioma del equipo, indistinto

## Gestor de paquetes

- **pnpm** es el único gestor de paquetes del proyecto. No usar `npm` ni `yarn`.
- El único lockfile versionado es `pnpm-lock.yaml`. Si aparece un `package-lock.json` o `yarn.lock`, se borra.
- En un monorepo, los packages se declaran en `pnpm-workspace.yaml` y las dependencias internas con `workspace:*`.

## Git

### Ramas

```
main                                 # rama protegida, deploy a producción
staging                              # rama protegida, deploy a QA
develop                              # rama integradora, deploy a DEV
feature/<spec-slug>-<descripcion>    # ramas de trabajo
fix/<descripcion>                    # bugfixes
hotfix/<descripcion>                 # arreglos urgentes a prod
```

### Flujo

1. Cada feature parte de un spec aprobado en `specs/`.
2. La rama se crea desde `develop` con el slug del spec.
3. PR del feature contra `develop`: corre quality gates.
4. Merge dispara deploy a DEV.
5. Cuando QA aprueba en DEV → PR a `staging`.
6. Merge a `staging` dispara deploy a QA (requiere aprobación del lead técnico).
7. UAT en QA → PR de `staging` a `main`.
8. Merge a `main` dispara pipeline a producción (requiere aprobación de DevOps).

Antes del paso 5 se mergea el PR de release, si hay uno abierto: la versión viaja de `develop` a `staging` y `main` con el código (ver Versiones).

### Commits — Conventional Commits

```
<type>(<scope>): <subject>

<body opcional>

<footer opcional con SPEC-ID o ticket>
```

Tipos permitidos: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`, `perf`, `ci`.

Ejemplos:

```
feat(quote): add multi-step form with validation

SPEC: mvp3-commercial/quote-flow
```

```
fix(seo): correct canonical URL for migrated pages

Closes TICKET-247
```

### Pull Requests

- Squash merge a las ramas protegidas.
- Cada PR referencia el spec correspondiente en la descripción.
- Mínimo 1 aprobación + quality gates verdes.
- PRs a `main` requieren 2 aprobaciones (lead técnico + DevOps).

## Versiones

Definido en `specs/versioning`. La versión de la web sale de los commits: **nadie edita `version` en `package.json` ni `CHANGELOG.md` a mano**.

- **release-please** (`.github/workflows/release.yml`) corre en cada push a `develop`. Si hay commits que suben la versión, abre o actualiza **un solo** PR de release, `chore(release): X.Y.Z`, con `package.json` y la entrada nueva de `CHANGELOG.md`.
- **Publicar una versión es mergear ese PR** (squash, desde GitHub). La corrida siguiente crea el tag `vX.Y.Z` y la release de GitHub. Se mergea antes de pasar `develop` a `staging`. Mientras tanto el PR se actualiza solo, y Recursos, al final de la columna izquierda, sigue mostrando la versión anterior (`specs/sidebar-resources`).
- La versión se calcula **solo en `develop`**: a `staging` y `main` se mergea con squash y ahí se pierde el tipo de cada commit. Esas ramas reciben la versión con el código.
- **Mientras la web no esté en público (0.x):**

  | Commit                                             | Sube       | Ejemplo             |
  | -------------------------------------------------- | ---------- | ------------------- |
  | `feat`                                             | El segundo | `0.2.0` → `0.3.0`   |
  | `fix`, `perf`                                      | El tercero | `0.2.0` → `0.2.1`   |
  | `feat!` o `BREAKING CHANGE`                        | El segundo | `0.2.0` → `0.3.0`   |
  | `docs`, `test`, `chore`, `style`, `refactor`, `ci` | Nada       | No van al CHANGELOG |

  El `1.0.0` del lanzamiento se fija a mano: `"release-as": "1.0.0"` en `release-please-config.json`, que se borra después de ese release.

- **El tipo de commit importa:** un `feat` que en realidad era un `fix` sube un número de más, y lo que no es `feat`, `fix` ni `perf` no aparece en el CHANGELOG.
- **Después de mergear un PR de release**, el commit del release está en GitHub: se trae `develop` (`git pull`) antes del próximo merge, y una rama abierta desde antes se rebasea (`git rebase develop`) para que el merge siga siendo fast-forward.

### Versión mínima de la app

La app (`asinko-mobile`) lee `/app-config.json` para saber cuál de sus versiones todavía puede usarse; por debajo, pide actualizar.

- **Los valores viven en `src/lib/app-config/app-config.ts`**: `MIN_VERSION` y `STORE_URL`. Subir la mínima o poner el link de una tienda es un PR que edita ese archivo.
- Mientras `STORE_URL` sea `null`, el link de descarga lleva a la portada del sitio de cada ambiente.
- El archivo queda 5 minutos en caché, y la app pregunta como mucho una vez por hora: un cambio llega en algo más de una hora.
- `app-config.schema.ts` es una copia del esquema de la app. Si la app lo cambia, se actualiza en el mismo cambio. Un archivo que la app rechazaría rompe los tests.

## Definición de "Hecho" (DoD)

Un PR está hecho cuando:

- [ ] Pasa todos los quality gates (análisis estático, scan de seguridad, build).
- [ ] Todo componente nuevo o modificado tiene su test de Vitest (ver `testing.md`).
- [ ] Tests unitarios para lógica de negocio nueva o modificada (hooks, esquemas, actions).
- [ ] Tests e2e de Playwright para flujos críticos nuevos o modificados, en mobile y desktop.
- [ ] Tipos exportados desde el módulo correspondiente si se usan en más de un lugar.
- [ ] Sin warnings del linter ni errores de tipos (ver `tooling.md`).
- [ ] Textos nuevos traducidos en todos los idiomas, o marcados `TODO(i18n)` (ver `i18n.md`).
- [ ] Dependencias nuevas justificadas y agregadas a `libraries.md`.
- [ ] Métricas de performance y presupuesto de JS dentro de los umbrales (ver `seo.md`).
- [ ] UI probada en mobile (360px) y desktop, con teclado (ver `design-system.md`).
- [ ] Spec actualizado si el alcance cambió durante la implementación.
- [ ] QA aprobó en DEV.

## Comunicación

- **Bloqueantes**: escalamiento inmediato al lead técnico por el canal acordado.
- **SLA de respuesta**: definir por proyecto (ej. 48h para bloqueantes).
- **Specs en revisión**: dueño asignado, deadline máximo 2 días para feedback.
- **Cambios de alcance**: no se aceptan dentro del sprint una vez la spec está validada (congelamiento de specs).
