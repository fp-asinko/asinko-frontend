# Imágenes en el alta de un grupo — Tasks

> Basado en `requirements.md` y `design.md` (aprobado el 2026-11-16). Rama `feature/community-create-images`, desde `develop`. Cada tarea lleva sus tests.

- [x] **T1 — La ruta del backend (S).** → CI-07, CI-08
  - El registro del mock como contrato implementado; `signCommunityImageUpload` sin `communityId`; `uploadSignedImage` deja de mandarlo.
  - `E02-comunidades.md` y `proposals.md` (P-029, P-048).
  - Tests: `fixtures.test.ts` (el ejemplo nuevo), `widgets` (el mock con y sin grupo), `upload-group-image.action.test.ts`.
- [x] **T2 — Las actions (S).** → CI-01, CI-04, CI-06
  - `upload-new-group-image.action.ts` y `avatarUrl` / `bannerUrl` en `createGroupSchema` y `createGroupAs`.
  - Tests: `upload-new-group-image.action.test.ts` (sesión, tipo, tamaño, fallo), `create-group.schema.test.ts` (URLs inválidas), `create-group.action.test.ts` (las manda en el body).
  - Depende de: T1.
- [x] **T3 — El hook y el formulario (M).** → CI-01 a CI-05
  - `use-create-group.ts`: subir primero, recordar lo subido, `imageError`; el error en el paso 4 con el foco; fuera `images.failed` (en, es y pt).
  - Tests: `create-group-form.test.tsx`, que usa el hook real: el orden, el reintento sin volver a subir, frenar si falla con el error en el paso 4 y el foco, y sin sesión.
  - Depende de: T2.
- [x] **T4 — e2e y cierre (S).** → CI-02, CI-09, CI-10
  - `community-create.spec.ts`: crear con foto y banner y verlos en la página; una imagen que falla no crea el grupo.
  - `performance.spec.ts`, `ui-reviewer`, y la prueba contra `dev` con `missing`.
  - Depende de: T3.
  - **2026-11-16:** los e2e nuevos en verde en mobile y desktop (con `toasts.spec.ts`, que ahora usa el aviso de listo), `/en/create-group` sigue en 225,0 KB y el `ui-reviewer` sin bloqueantes: quitar o cambiar la imagen que falló borra su error. Suite completa en verde (2381 unitarios). **Falta CI-09**, la prueba contra `dev`: crea un grupo real que el backend no deja borrar.
  - **2026-11-22, contra `dev` con `missing`:** cambiar la foto de un grupo existente (`#test-group`, "Editar grupo") sube y guarda contra el backend real (`uploadGroupImage`, la ruta de T1). En `develop` el mismo cambio falla con "No se pudo guardar la foto": ahí la ruta sigue mockeada (`implemented: false`) y el backend rechaza la dirección del mock; lo arregla esta rama. Falta crear un grupo nuevo con foto y banner (`uploadNewGroupImage`).
  - **2026-12-03, contra `dev` con `missing` (CI-09):** `#mvp204-test-group` creado con foto, banner, descripción y reglas. Dos `uploadNewGroupImage` y un `createGroup`, sin `PATCH`. El backend guardó los cuatro campos (las imágenes, con su propia URL) y la página los muestra.
  - **2026-12-03, con `develop` adentro:** el arreglo de la subida del 2026-11-29 (`16855cb`, una ruta aparte en el mock) se reemplazó por el de esta rama (CI-07). Los errores por campo (P-048) siguen. 2414 unitarios y 825 e2e en verde.

## Criterios → tests

| Criterio     | Test                                                                     |
| ------------ | ------------------------------------------------------------------------ |
| CI-01        | `create-group-form.test.tsx`, `create-group.action.test.ts`; e2e         |
| CI-02        | e2e: la foto y el banner en la página del grupo                          |
| CI-03        | `create-group-form.test.tsx`                                             |
| CI-04        | `create-group-form.test.tsx`; e2e                                        |
| CI-05        | `create-group-form.test.tsx` (reintento sin re-subir)                    |
| CI-06        | `upload-new-group-image.action.test.ts`, `create-group-form.test.tsx`    |
| CI-07, CI-08 | `fixtures.test.ts`, mock de widgets, `upload-group-image.action.test.ts` |
| CI-09        | A mano contra `dev`                                                      |
| CI-10        | `performance.spec.ts`                                                    |
