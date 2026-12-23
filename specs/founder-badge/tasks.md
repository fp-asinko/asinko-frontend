# Punto de founder — Tasks

> **Estado:** aprobado por el PO el 2026-12-23. Las 5 tareas, hechas el mismo día.

Rama: `feature/founder-badge-profile`, desde `develop`.

| #   | Tarea                                                                                                                | Criterios           | Test                                                                                                 | Tamaño | Depende |
| --- | -------------------------------------------------------------------------------------------------------------------- | ------------------- | ---------------------------------------------------------------------------------------------------- | ------ | ------- |
| 1   | Contrato y propuesta: `isFounder` en `profileSchema`, P-071 en `proposals.md`                                        | FB-01               | `fixtures.test.ts`                                                                                   | S      | —       |
| 2   | Mock: `mocks/founders.ts`, la extensión del perfil, `maria` founder en los fixtures, README                          | FB-02               | `founders.test.ts`, `fixtures.test.ts`                                                               | S      | 1       |
| 3   | Dominio: `founder` en `ProfileDetails` y en `toProfileDetails`                                                       | FB-01               | `profile-api.test.ts`                                                                                | S      | 1       |
| 4   | `HintBubble` con `className`; `FounderMark`; en la cabecera del perfil; textos en en, es y pt; la excepción del azul | FB-03 a FB-12       | `founder-mark.test.tsx`, `hover-hint.test.tsx`, `community-header.test.tsx`, `preview-card.test.tsx` | M      | 3       |
| 5   | e2e (mobile y desktop, tocar, axe claro y oscuro) y peso del perfil; ui-reviewer                                     | FB-07, FB-13, FB-14 | `e2e/founder-badge.spec.ts`, `performance.spec.ts`                                                   | M      | 4       |

Orden: 1 → 2 y 3 → 4 → 5.

| Criterio      | Test                                                         |
| ------------- | ------------------------------------------------------------ |
| FB-01         | `profile-api.test.ts`, `fixtures.test.ts`                    |
| FB-02         | `founders.test.ts`                                           |
| FB-03, FB-04  | `community-header.test.tsx`, e2e                             |
| FB-05         | `preview-card.test.tsx`                                      |
| FB-06 a FB-10 | `founder-mark.test.tsx`; FB-07 y FB-10 también e2e en mobile |
| FB-11         | test de claves de `messages/`                                |
| FB-12         | `tokens-contrast.test.ts`                                    |
| FB-13, FB-14  | `performance.spec.ts`, e2e con axe                           |
