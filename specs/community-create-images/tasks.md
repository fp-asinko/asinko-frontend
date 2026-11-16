# Imágenes en el alta de un grupo — Tasks

> Basado en `requirements.md` y `design.md` (aprobado el 2026-11-16). Rama `feature/community-create-images`, desde `develop`. Cada tarea lleva sus tests.

- [x] **T1 — La ruta del backend (S).** → CI-07, CI-08
  - El registro del mock como contrato implementado; `signCommunityImageUpload` sin `communityId`; `uploadSignedImage` deja de mandarlo.
  - `E02-comunidades.md` y `proposals.md` (P-029, P-048).
  - Tests: `fixtures.test.ts` (el ejemplo nuevo), `widgets` (el mock con y sin grupo), `upload-group-image.action.test.ts`.
- [ ] **T2 — Las actions (S).** → CI-01, CI-04, CI-06
  - `upload-new-group-image.action.ts` y `avatarUrl` / `bannerUrl` en `createGroupSchema` y `createGroupAs`.
  - Tests: `upload-new-group-image.action.test.ts` (sesión, tipo, tamaño, fallo), `create-group.schema.test.ts` (URLs inválidas), `create-group.action.test.ts` (las manda en el body).
  - Depende de: T1.
- [ ] **T3 — El hook y el formulario (M).** → CI-01 a CI-05
  - `use-create-group.ts`: subir primero, recordar lo subido, `imageError`; el error en el paso 4 con el foco; fuera `images.failed` (en, es y pt).
  - Tests: `use-create-group.test.ts` (orden, reintento sin re-subir, frena si falla, sin sesión), `create-group-form.test.tsx` (el error en el paso 4).
  - Depende de: T2.
- [ ] **T4 — e2e y cierre (S).** → CI-02, CI-09, CI-10
  - `community-create.spec.ts`: crear con foto y banner y verlos en la página; una imagen que falla no crea el grupo.
  - `performance.spec.ts`, `ui-reviewer`, y la prueba contra `dev` con `missing`.
  - Depende de: T3.

## Criterios → tests

| Criterio     | Test                                                                     |
| ------------ | ------------------------------------------------------------------------ |
| CI-01        | `use-create-group.test.ts`, `create-group.action.test.ts`; e2e           |
| CI-02        | e2e: la foto y el banner en la página del grupo                          |
| CI-03        | `create-group-form.test.tsx`                                             |
| CI-04        | `use-create-group.test.ts`, `create-group-form.test.tsx`; e2e            |
| CI-05        | `use-create-group.test.ts` (reintento sin re-subir)                      |
| CI-06        | `upload-new-group-image.action.test.ts`, `use-create-group.test.ts`      |
| CI-07, CI-08 | `fixtures.test.ts`, mock de widgets, `upload-group-image.action.test.ts` |
| CI-09        | A mano contra `dev`                                                      |
| CI-10        | `performance.spec.ts`                                                    |
