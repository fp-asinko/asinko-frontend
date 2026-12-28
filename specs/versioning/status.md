# Versionado — Status

> 2026-12-28 · Rama `feature/versioning-release-please` · Jira: MVP-246

## Hecho

- **T-01:** los valores de `/app-config.json` en `src/lib/app-config/` (versión mínima `1.0.0`, links de tienda en `null`) y la copia del esquema de la app, con sus tests.
- **T-02:** la ruta `src/app/app-config.json/route.ts`, con 5 minutos de caché, y su e2e. Contra el build con mocks responde `200` con el JSON y el caché corto, sin la CSP del proxy y con los headers fijos.
- **T-03:** release-please: `release-please-config.json`, `.release-please-manifest.json` (`0.1.0`), `.github/workflows/release.yml` y `CHANGELOG.md` en `.prettierignore`.
  - `last-release-sha` es `develop` antes de este spec (`4a25bcf1`), y no el commit de la T-02 como decía el plan: después de la T-02 solo quedan `ci`, `docs` y `chore`, que no suben la versión, y release-please no hubiera abierto el PR. Así, el primer release es `0.2.0` y lista las dos features de `app-config.json`.
- **T-04:** las guías: `conventions.md § Versiones` (y la versión mínima de la app), `tooling.md § Release` y el árbol de `structure.md`.

**Verificado:** el formato, el lint, el typecheck y la suite completa con cobertura (561 archivos, 3281 tests). Los e2e de `app-config.json` y de los headers de seguridad, contra el build.

- **Primer release (2026-12-28):** con el permiso de GitHub habilitado, `Release` abrió el PR #1 `chore(release): 0.2.0`, con un CHANGELOG de las dos features de `app-config.json`. Mergeado con squash (`1147ddb5`): la corrida siguiente creó el tag `v0.2.0` y la release. Después, un `chore` borró `release-as` y `last-release-sha`, y el test ahora verifica que no vuelvan.

## Para verificar al mergear

1. ✅ **Permiso de GitHub:** el repo tiene que dejar que las Actions abran PRs: _Settings → Actions → General → Workflow permissions_, con _Read and write permissions_ y _Allow GitHub Actions to create and approve pull requests_. Sin eso, el workflow falla al abrir el PR. No se pudo leer desde la CLI (hace falta ser admin).
2. ✅ El push a `develop` corre `Release` y abre el PR `chore(release): 0.2.0`, con un CHANGELOG de dos features.
3. ✅ Al mergear ese PR (squash): se crean el tag `v0.2.0` y la release. Falta ver que el pie de la columna derecha diga `0.2.0` en DEV.
4. ✅ Un commit `chore` borra `release-as` y `last-release-sha` de la config y el último test de `release-config.test.ts`.
5. En `asinko-mobile`: `EXPO_PUBLIC_APP_CONFIG_URL` puede apuntar a `https://<web>/app-config.json`, y su D-8 anota que el esquema está copiado en la web.
6. Cerrar MVP-246.
