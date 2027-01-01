# Versionado — Tasks

> **Estado:** ✅ aprobado (Juan, 2026-12-27), sobre `design.md` (aprobado por Juan el 2026-12-27). Jira: MVP-246.

## Tareas

Cada tarea trae sus tests. Un commit por tarea en `feature/versioning-release-please`. No hay textos de interfaz nuevos: nada va a `messages/`.

- [x] **T-01 (S)** Los valores de `app-config.json`, en `src/lib/app-config/`:
  - `app-config.schema.ts`: la copia del esquema de la app, con el comentario que dice de dónde sale.
  - `app-config.ts`: `MIN_VERSION` en `1.0.0`, `STORE_URL` en `null` y `buildAppConfig(siteUrl)`, con los links a `/en` del sitio mientras no haya tienda.
  - Tests: el archivo cumple el esquema; la versión mínima es `1.0.0`; los links van a `/en` del sitio; un link de tienda reemplaza al de la web; el esquema rechaza una versión mal escrita y un link `http`.
  - → VR-10, VR-11, VR-12
- [x] **T-02 (S)** La ruta `src/app/app-config.json/route.ts`:
  - `GET` con `buildAppConfig(env.NEXT_PUBLIC_SITE_URL)` y `Cache-Control: public, max-age=300, s-maxage=300`.
  - Test unitario de `GET()` con `@/env` mockeado: el JSON y el header.
  - e2e (`e2e/app-config.spec.ts`, solo desktop, con `request`): `/app-config.json` responde 200 con JSON, sin pasar por el idioma, y con el caché corto.
  - → VR-09, VR-13
- [x] **T-03 (S)** release-please:
  - `release-please-config.json` y `.release-please-manifest.json` (`0.1.0`), como en el design. `last-release-sha` es `develop` antes de este spec (`4a25bcf1`): la entrada de `0.2.0` lista las dos features de la T-01 y la T-02. Hecho: al principio iba a ser el commit de la T-02, pero después solo quedaban `ci`, `docs` y `chore`, que no suben la versión, y release-please no hubiera abierto el PR.
  - `.github/workflows/release.yml` con `googleapis/release-please-action@v4`, `target-branch: develop` y los permisos del design.
  - `CHANGELOG.md` en `.prettierignore`.
  - Test (`src/lib/release-config.test.ts`, entorno node): la config tiene la regla de 0.x, las secciones visibles y ocultas, el título `chore(release): ${version}`, el tag con `v` y el arranque en `0.2.0`; el manifest y `package.json` dicen la misma versión.
  - → VR-01 a VR-06
- [x] **T-04 (S)** Las guías:
  - `conventions.md` § Versiones: qué sube cada tipo de commit, la regla de 0.x y el `1.0.0` del lanzamiento, cuándo se mergea el PR de release, traer `develop` y rebasear las ramas abiertas después, no editar `CHANGELOG.md` a mano, y cómo subir la versión mínima de la app o poner los links de las tiendas.
  - `tooling.md`: `release.yml` en el CI y por qué el PR de release no corre el CI.
  - `structure.md`: `src/lib/app-config/` y `CHANGELOG.md` en el árbol.
  - → VR-08, VR-14
- [x] **T-05 (S)** Cierre (2027-01-01: tres releases publicadas, `v0.2.0` a `v0.4.0`; MVP-246 cerrado):
  - `status.md` con lo hecho y lo que falta.
  - Se integra a `develop` con el OK de Juan.
  - Se verifica en GitHub que el workflow corre y que el PR de release propone `0.2.0` con un CHANGELOG corto. El resultado va a `status.md`.
  - Al mergear ese PR, un commit `chore` borra `release-as` y `last-release-sha`, y el pie de la columna derecha dice `0.2.0`.
  - Se avisa en `asinko-mobile` (con el OK de Juan) que `EXPO_PUBLIC_APP_CONFIG_URL` ya puede apuntar a `https://<web>/app-config.json`, y que el esquema está copiado en la web (D-8).
  - Se cierra MVP-246.
  - → VR-02, VR-04, VR-07
- [x] **Aviso a `asinko-mobile` (de T-05):** hecho el 2027-01-01 en su PR #33 (`d092484`). Su D-8 anota que la web publica el archivo y que el esquema está copiado acá, y `EXPO_PUBLIC_APP_CONFIG_URL` entra en su tabla de variables: hoy `https://beta.asinko.com/app-config.json` (200), con `social.asinko.com` al cambiar de dominio (MVP-255).

## Orden

T-01 → T-02 → T-03 → T-04 → T-05, de a una. La T-03 va después de la T-02 para que el primer release tenga sus dos features.

## Criterios y sus tests

| Criterio            | Test                                                                                           |
| ------------------- | ---------------------------------------------------------------------------------------------- |
| VR-01, VR-02        | Al mergear: el workflow corre y abre el PR de release (`status.md`)                            |
| VR-03, VR-05, VR-06 | `release-config.test.ts`; al mergear, el título y el formato del PR de release                 |
| VR-04               | `release-config.test.ts` (`release-as`, `last-release-sha`); al mergear, el PR propone `0.2.0` |
| VR-07               | `app-version.test.ts`, `site-footer.test.tsx` (los de hoy); al mergear el release, el pie      |
| VR-08, VR-14        | Revisión de las guías en el PR                                                                 |
| VR-09, VR-13        | `route.test.ts`; `e2e/app-config.spec.ts`                                                      |
| VR-10, VR-11, VR-12 | `app-config.test.ts`                                                                           |
