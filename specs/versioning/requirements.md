# Versionado — Requirements

> **Spec:** `versioning` · **Rama:** `feature/versioning-release-please` · **Jira:** MVP-246 · **Estado:** ✅ aprobado (Juan, 2026-12-27)
> **Fase:** 1 de 3 (requirements → design → tasks)

## Objetivo

Dos cosas que hoy no existen:

1. **La web no sube nunca de versión.** `package.json` dice `0.1.0` desde el 2026-10-11 (el único tag, `v0.1.0`), y es lo que muestra el pie de la columna derecha (PO, 2026-10-21). Nadie sabe qué versión está en cada ambiente ni qué cambió entre una y otra.
2. **La app pide un archivo que la web no publica.** La app (`asinko-mobile`, `specs/foundation` F-51 y D-8, aprobado el 2026-11-25) lee `https://<web>/app-config.json` para saber cuál es la versión mínima que puede seguir usándose. Si es menor, pide actualizar. Hasta ahora sus tests usan un JSON falso.

## Stakeholders

| Rol                                 | Quién                                                                              |
| ----------------------------------- | ---------------------------------------------------------------------------------- |
| Product Owner y Tech Lead (aprueba) | Juan                                                                               |
| App (`asinko-mobile`)               | Juan: consume `app-config.json` con el esquema de `src/lib/updates/min-version.ts` |
| Backend (`asinko-app`)              | Informado: este spec no le pide cambios                                            |

## User stories

1. Como **equipo**, queremos que la versión de la web suba sola a partir de los commits, para saber qué está publicado en cada ambiente sin depender de acordarnos.
2. Como **equipo**, queremos un CHANGELOG que diga qué entró en cada versión, para contarle al PO, a QA y al backend qué cambió.
3. Como **persona que usa la app**, quiero que la app me avise cuando mi versión ya no sirve y me diga dónde bajar la nueva, para no quedarme con algo roto.
4. Como **equipo**, queremos subir la versión mínima de la app con un PR chico en la web, sin tocar el backend.

## Criterios de aceptación

### Versión de la web

- [ ] **VR-01** La versión de la web se calcula desde los **Conventional Commits** que llegan a `develop` (los que ya exige commitlint), con **release-please** (Juan, 2026-12-27). No se edita `package.json` a mano.
- [ ] **VR-02** Con cada push a `develop`, un workflow de GitHub abre o actualiza un **PR de release** con la versión nueva en `package.json` y su entrada en `CHANGELOG.md`. Mergear ese PR es publicar la versión: crea el tag `vX.Y.Z` y la release de GitHub.
- [ ] **VR-03** **Regla de 0.x** mientras la web no esté en público (Juan, 2026-12-27): un `feat` sube el segundo número (`0.2.0 → 0.3.0`) y un `fix` o `perf`, el tercero (`0.2.0 → 0.2.1`). Un cambio incompatible (`!` o `BREAKING CHANGE`) también sube el segundo número. El `1.0.0` queda para el lanzamiento y se fija a mano ese día.
- [ ] **VR-04** **La próxima versión es `0.2.0`** (Juan, 2026-12-27). El CHANGELOG arranca ahí: no repasa todo lo hecho desde octubre.
- [ ] **VR-05** El CHANGELOG lista lo que le importa a alguien de afuera (`feat`, `fix`, `perf`), agrupado por tipo y con el link a cada commit. `docs`, `test`, `chore`, `style`, `refactor` y `ci` no aparecen.
- [ ] **VR-06** El PR de release cumple las reglas del repo: su título y su commit siguen Conventional Commits (pasa commitlint) y sus archivos pasan `format:check`.
- [ ] **VR-07** El pie de la columna derecha muestra la versión publicada, como hoy (sale de `package.json`): después del primer release dice `0.2.0`.
- [ ] **VR-08** Cómo funciona queda escrito en las guías (`conventions.md` y `tooling.md`): qué sube cada tipo de commit, quién mergea el PR de release y cuándo, y qué pasa con `staging` y `main`, que reciben la versión desde `develop`.

### Versión mínima de la app (MVP-246)

- [ ] **VR-09** La web publica `/app-config.json` (fuera del idioma: no lleva `/en`) con la forma que acordó la app:

  ```json
  {
    "minVersion": { "ios": "1.0.0", "android": "1.0.0" },
    "downloadUrl": { "ios": "https://…", "android": "https://…" }
  }
  ```

- [ ] **VR-10** Cumple el esquema de la app (`asinko-mobile/src/lib/updates/min-version.ts`): versiones `N`, `N.N` o `N.N.N` y links `https`. Un test de la web lo valida con ese mismo esquema: un archivo que la app rechazaría rompe el build.
- [ ] **VR-11** **La versión mínima arranca en `1.0.0`** para las dos plataformas: ninguna versión publicada queda bloqueada.
- [ ] **VR-12** **Mientras la app no esté en las tiendas, los dos links llevan a la web** (Juan, 2026-12-27), en `https`, en el ambiente que responde. Se cambian por los de App Store y Google Play cuando existan.
- [ ] **VR-13** Un cambio de la versión mínima llega a la app en poco tiempo: el archivo no queda guardado en caché más de unos minutos, ni en el navegador ni en el CDN. La app ya lo pide como mucho una vez por hora.
- [ ] **VR-14** Subir la versión mínima o cambiar un link es un PR en la web, con el paso a paso en la guía.

## Fuera de alcance

- La versión de la app: la maneja `asinko-mobile` con EAS (`specs/foundation` D-9).
- Mostrar el commit o el ambiente al lado de la versión en el pie. Si hace falta, va en otro spec.
- Pasar la versión mínima a un endpoint del backend (D-8 lo deja para más adelante, como propuesta).
- Publicar versiones de `staging` o `main` por separado: la versión se decide una sola vez, en `develop`, y viaja con el código.

## Dependencias

- La app ya pide el archivo y sabe qué hacer si falla (sigue funcionando): no hay que cambiarla.
- `EXPO_PUBLIC_APP_CONFIG_URL` en la app tiene que apuntar a la web de cada ambiente.
- release-please corre en GitHub Actions con el token del propio workflow: no hace falta un secreto nuevo.

## Preguntas abiertas

Ninguna: las tres decisiones las tomó Juan el 2026-12-27 (release-please, `0.2.0` y los links a la web).
