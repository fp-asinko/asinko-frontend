# Versionado — Design

> **Spec:** `versioning` · **Rama:** `feature/versioning-release-please` · **Jira:** MVP-246 · **Estado:** ✅ aprobado (Juan, 2026-12-27)
> **Fase:** 2 de 3. Las referencias `VR-NN` apuntan a los criterios de `requirements.md`.

## 1. Resumen

| Pieza                              | Qué es                                                          | Criterios           |
| ---------------------------------- | --------------------------------------------------------------- | ------------------- |
| `.github/workflows/release.yml`    | release-please en cada push a `develop`                         | VR-01, VR-02        |
| `release-please-config.json`       | La regla de 0.x, las secciones del CHANGELOG y el título del PR | VR-03 a VR-06       |
| `.release-please-manifest.json`    | La versión publicada (`0.1.0` hasta el primer release)          | VR-02, VR-04        |
| `CHANGELOG.md`                     | Lo escribe release-please; fuera de Prettier                    | VR-05, VR-06        |
| `src/app/app-config.json/route.ts` | El archivo que pide la app, armado en el servidor               | VR-09, VR-12, VR-13 |
| `src/lib/app-config/`              | Los valores, el esquema de la app y cómo se arman los links     | VR-10 a VR-12       |
| `conventions.md`, `tooling.md`     | Cómo se publica una versión y cómo se sube la mínima            | VR-08, VR-14        |

Nada de esto suma una dependencia al proyecto: release-please es una action de GitHub (`googleapis/release-please-action@v4`) y corre solo en CI. Va en `tooling.md`, no en `libraries.md`, como gitleaks.

## 2. release-please

### Cómo funciona

1. Cada push a `develop` corre `release.yml`. release-please mira los commits desde la última versión publicada y, si hay alguno que la suba (`feat`, `fix`, `perf` o un cambio incompatible), abre o actualiza **un solo** PR de release contra `develop`: `package.json` con la versión nueva y la entrada nueva de `CHANGELOG.md`.
2. El PR queda abierto y se va actualizando con cada push. **Publicar es mergearlo** (VR-02), cuando el equipo quiere cortar una versión: normalmente antes de pasar `develop` a `staging`.
3. Al mergearlo, la siguiente corrida del workflow crea el tag `vX.Y.Z` y la release de GitHub con las mismas notas.
4. `staging` y `main` reciben esa versión con el código, en el PR de siempre: la versión se decide una sola vez y en el único lugar donde los commits llegan enteros. A `staging` y `main` se mergea con squash (`conventions.md`), y ahí ya no se podría leer qué tipo de commit era cada cambio.

### Configuración

```jsonc
// release-please-config.json
{
  "$schema": "https://raw.githubusercontent.com/googleapis/release-please/main/schemas/config.json",
  "release-type": "node",
  "include-component-in-tag": false, // tag vX.Y.Z, como el v0.1.0 que ya existe
  "bump-minor-pre-major": true, // VR-03: en 0.x, un cambio incompatible sube el segundo número
  "bump-patch-for-minor-pre-major": false, // VR-03: en 0.x, un feat sube el segundo número
  "pull-request-title-pattern": "chore(release): ${version}", // VR-06: pasa commitlint
  "changelog-sections": [
    // VR-05
    { "type": "feat", "section": "Features" },
    { "type": "fix", "section": "Bug fixes" },
    { "type": "perf", "section": "Performance" },
    { "type": "docs", "hidden": true },
    { "type": "test", "hidden": true },
    { "type": "chore", "hidden": true },
    { "type": "style", "hidden": true },
    { "type": "refactor", "hidden": true },
    { "type": "ci", "hidden": true },
  ],
  "packages": {
    ".": {
      "release-as": "0.2.0", // VR-04: solo el primer release; se borra en el mismo PR de release
    },
  },
  "last-release-sha": "4a25bcf1…", // VR-04: develop antes de este spec; el CHANGELOG arranca acá
}
```

```json
// .release-please-manifest.json
{ ".": "0.1.0" }
```

- **El CHANGELOG arranca ahora** (VR-04): sin `last-release-sha`, release-please encuentra el tag `v0.1.0` de octubre y listaría los cientos de commits que hubo desde entonces. Con `last-release-sha` en `develop` justo antes de este spec (`4a25bcf1`), la entrada de `0.2.0` lista solo las dos features de este spec (`app-config.json`). Tiene que haber al menos un `feat` o un `fix` después de ese commit: si no, release-please no abre el PR de release (cambio de la T-03: al principio iba a ser el commit de la T-02, que dejaba solo `ci`, `docs` y `chore` después, y el release no se hubiera podido verificar). Las dos opciones de arranque (`release-as` y `last-release-sha`) se borran en un commit `chore` apenas sale `0.2.0`: si quedaran, cada release siguiente volvería a ser `0.2.0` y a mirar desde el mismo commit.
- **Notas en inglés**, porque salen de los commits, que están en inglés (`conventions.md`).
- `release-type: node` actualiza `version` en `package.json`. `pnpm-lock.yaml` no guarda la versión del proyecto raíz, así que no cambia.

### El workflow

```yaml
# .github/workflows/release.yml
name: Release
on:
  push:
    branches: [develop]
permissions:
  contents: write # el tag y la release
  pull-requests: write # el PR de release
jobs:
  release-please:
    runs-on: ubuntu-latest
    steps:
      - uses: googleapis/release-please-action@v4 # por versión mayor, como las de ci.yml
        with:
          target-branch: develop
          config-file: release-please-config.json
          manifest-file: .release-please-manifest.json
```

- **Token:** el `GITHUB_TOKEN` del propio workflow, sin secretos nuevos.
- **El PR de release no corre el CI.** GitHub no dispara workflows desde lo que hace el `GITHUB_TOKEN`, para que no se encadenen solos. El PR solo cambia `package.json` (la versión), `CHANGELOG.md` y, la primera vez, `release-please-config.json`, así que no hace falta. Cuando se mergea, el push a `develop` lo hace una persona y ahí sí corre el CI completo. Si algún día se quiere el CI en el PR, hace falta un token propio (una GitHub App o un PAT): queda anotado en `tooling.md`.
- **El merge del PR de release es squash** desde GitHub: el commit queda con el título del PR, `chore(release): 0.2.0`, que es un Conventional Commit válido (VR-06).

### Convivencia con nuestro flujo

Hoy las ramas se suben a `develop` con fast-forward desde la carpeta principal (`git merge --ff-only`). El commit del release se hace en GitHub, así que después de mergear un PR de release:

- Hay que traer `develop` (`git pull`) antes del siguiente merge.
- Una rama abierta desde antes ya no es fast-forward: se rebasea sobre `develop` (`git rebase develop`) antes de subirla.

Va escrito en `conventions.md § Flujo`. Es lo mismo que pasa cuando otra persona sube algo a `develop`.

### Formato y lint (VR-06)

- `CHANGELOG.md` va a `.prettierignore`: lo escribe release-please con su propio formato, y `format:check` del CI fallaría sobre un archivo que nadie edita a mano.
- `release-please-config.json` y `.release-please-manifest.json` pasan Prettier como cualquier JSON del repo. release-please escribe el manifest con 2 espacios y salto de línea final, que es lo mismo que deja Prettier.
- El pie de la columna derecha ya lee `package.json` (`src/lib/app-version.ts`, VR-07): no cambia.

## 3. `app-config.json`

### Ruta del servidor, no un archivo en `public/`

`src/app/app-config.json/route.ts` (el patrón de `app/rss.xml/route.ts` de la guía de Next) en lugar de `public/app-config.json`:

| Opción                      | A favor                                                                                                                               | En contra                                                                                                                                                            |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Route handler** (elegida) | Cada ambiente arma los links con su `NEXT_PUBLIC_SITE_URL` (VR-12); el caché lo decide el código (VR-13); valores tipados y testeados | Unas líneas más que un JSON suelto                                                                                                                                   |
| `public/app-config.json`    | Lo más simple; lo que dice D-8                                                                                                        | Un solo dominio escrito a mano para todos los ambientes (y el de producción no está confirmado); el caché de los estáticos de Vercel no se controla desde el archivo |

La URL es la misma que espera la app (`https://<web>/app-config.json`): D-8 no cambia. El proxy no corre ahí (su `matcher` excluye las rutas con punto), así que no lleva idioma ni CSP con nonce. Los headers fijos de `next.config.ts` (HSTS, `nosniff`, etc.) sí se aplican.

### Los valores

```ts
// src/lib/app-config/app-config.ts
/** The lowest version still allowed (VR-11). Raising it is a PR here (VR-14). */
export const MIN_VERSION = { ios: '1.0.0', android: '1.0.0' } as const

/** The stores' links, once the app is in them (VR-12). Until then, null: the web's home. */
export const STORE_URL = { ios: null, android: null } as const

export function buildAppConfig(siteUrl: string): AppConfig {
  const home = new URL('/en', siteUrl).toString()
  return {
    minVersion: MIN_VERSION,
    downloadUrl: { ios: STORE_URL.ios ?? home, android: STORE_URL.android ?? home },
  }
}
```

- **Los links a la web van a `/en`**, la portada en el idioma por defecto. La raíz `/` también redirige ahí, pero una redirección de más es un salto evitable para un link que se abre desde la app.
- En local, `NEXT_PUBLIC_SITE_URL` es `http://localhost:3000`, y la app rechazaría ese link por no ser `https`: no importa, porque la app nunca pide el archivo local. En `preview` y producción el sitio se sirve por `https`.

### El esquema de la app (VR-10)

`src/lib/app-config/app-config.schema.ts` copia el esquema de `asinko-mobile/src/lib/updates/min-version.ts` (versiones `N`, `N.N` o `N.N.N`; links `https`), con un comentario que dice de dónde sale. Un test arma el archivo con una URL `https` y lo valida: si alguien sube una versión mal escrita o un link que no es `https`, el test falla antes de que la app lo rechace.

Es una copia porque los dos repos no comparten paquetes. Si la app cambia su esquema, se actualiza acá en el mismo cambio. Queda anotado en los dos lados: este design y el de la app (`specs/foundation` D-8).

### Respuesta y caché (VR-13)

```ts
// src/app/app-config.json/route.ts
export function GET() {
  return Response.json(buildAppConfig(env.NEXT_PUBLIC_SITE_URL), {
    headers: { 'Cache-Control': 'public, max-age=300, s-maxage=300' },
  })
}
```

- Cinco minutos en el navegador y en el CDN de Vercel: un cambio de la versión mínima llega en ese tiempo más lo que tarde la app en volver a preguntar (como mucho una hora).
- Dinámica (lo normal de un `GET` en Next 16): el CDN la guarda por el `s-maxage`, así casi nunca llega a la función.
- Sin CORS: la app la pide con `fetch` nativo, no un navegador, y ninguna página de otro dominio la necesita.

## 4. Guías (VR-08, VR-14)

- **`conventions.md` § Versiones** (nueva):
  - Qué sube cada tipo de commit, con la regla de 0.x y el `1.0.0` del lanzamiento.
  - Que el PR de release se mergea antes de pasar `develop` a `staging`.
  - Que después de mergearlo hay que traer `develop` y rebasear las ramas abiertas.
  - Cómo subir la versión mínima de la app o poner los links de las tiendas: editar `src/lib/app-config/app-config.ts` en un PR.
- **`tooling.md`**:
  - `release.yml` en la sección de CI.
  - Que el PR de release no corre el CI, y por qué.
- **`structure.md`**: el árbol suma `src/lib/app-config/` y `CHANGELOG.md`.

## 5. Tests

| Qué                                                 | Cómo                                                             | Criterio            |
| --------------------------------------------------- | ---------------------------------------------------------------- | ------------------- |
| El archivo cumple el esquema de la app              | Vitest: `buildAppConfig('https://…')` con `appConfigSchema`      | VR-10               |
| Versión mínima `1.0.0` y links a la web             | Vitest: los valores y el link a `/en` del sitio                  | VR-11, VR-12        |
| Un link de tienda reemplaza al de la web            | Vitest: `buildAppConfig` con un `STORE_URL` de prueba            | VR-12               |
| La ruta responde JSON con el caché corto            | Vitest sobre `GET()`, con `@/env` mockeado                       | VR-09, VR-13        |
| `/app-config.json` existe en el build               | Playwright (desktop), con `request`: 200, JSON y `Cache-Control` | VR-09               |
| La config de release-please dice lo que acordamos   | Vitest: lee el JSON (regla de 0.x, secciones, título del PR)     | VR-03, VR-05, VR-06 |
| El pie sigue mostrando la versión de `package.json` | Los tests de hoy (`app-version.test.ts`, `site-footer.test.tsx`) | VR-07               |

El workflow (VR-01, VR-02) y el primer release (VR-04) no se pueden probar sin GitHub: se verifican al mergear el spec, viendo el PR de release que abre, que tiene que proponer `0.2.0` con un CHANGELOG corto. El resultado se anota en `status.md`.

## 6. Riesgos

- **Que el PR de release quede abierto semanas.** No rompe nada (se actualiza solo), pero el pie sigue diciendo la versión vieja. Se mergea al pasar a `staging`.
- **Que alguien edite `CHANGELOG.md` a mano.** release-please solo agrega arriba: lo editado queda, pero se pierde la ventaja de que sea automático. Va dicho en la guía.
- **Un `feat` que en realidad era un `fix`** sube un número de más. El tipo de commit pasa a importar más que antes: va en la guía.
