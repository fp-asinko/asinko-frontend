# Banner de Season Tokens — Tasks

> **Estado:** aprobado por el PO el 2026-12-23. Las 7 tareas, hechas el mismo día.

Rama: `feature/season-tokens-banner`, desde `develop`.

| #   | Tarea                                                                                                                                  | Criterios            | Test                                                                                | Tamaño | Depende |
| --- | -------------------------------------------------------------------------------------------------------------------------------------- | -------------------- | ----------------------------------------------------------------------------------- | ------ | ------- |
| 1   | Contrato y propuesta: `contract/waitlists.ts`, P-070 en `proposals.md`                                                                 | ST-09, ST-10         | `fixtures.test.ts`                                                                  | S      | —       |
| 2   | Mock: `mocks/waitlists.ts` (GET y PUT, 403, 422, idempotente) y sus rutas                                                              | ST-09, ST-10         | `waitlists.test.ts`, `fixtures.test.ts`                                             | S      | 1       |
| 3   | Feature `season-tokens`: `lib/waitlist-api.ts` y `join-waitlist.action.ts`                                                             | ST-09, ST-11, ST-12  | `waitlist-api.test.ts`, `join-waitlist.action.test.ts`                              | M      | 1       |
| 4   | Token `--brand-dot-foreground`, pares de contraste y la excepción en `design-system.md`                                                | ST-06, ST-15         | `tokens-contrast.test.ts`                                                           | S      | —       |
| 5   | `SeasonTokensBanner` y `NotifyLaunchButton`; `'notify'` en el modal; textos en en, es y pt (Q2); `seasonTokens` en `CLIENT_NAMESPACES` | ST-03 a ST-12, ST-14 | `season-tokens-banner.test.tsx`, `notify-launch-button.test.tsx`, tests de mensajes | M      | 3, 4    |
| 6   | `@right/page.tsx` con el estado; borrar `SeasonTokensTeaser`; RC-02 apunta acá                                                         | ST-01, ST-02, ST-12  | `right-column.test.tsx`, `app-shell.test.tsx`                                       | S      | 5       |
| 7   | e2e (desktop: el banner, anotarse, invitado, axe claro y oscuro) y peso del Home; ui-reviewer                                          | ST-15, ST-16         | `e2e/season-tokens.spec.ts`, `performance.spec.ts`                                  | M      | 6       |

Orden: 1 → 2 y 3; 4 en paralelo → 5 → 6 → 7.

| Criterio      | Test                                                                                                       |
| ------------- | ---------------------------------------------------------------------------------------------------------- |
| ST-01, ST-02  | `e2e/season-tokens.spec.ts` (Home desktop; no en un grupo)                                                 |
| ST-03 a ST-07 | `season-tokens-banner.test.tsx`; ST-06 también `tokens-contrast.test.ts`                                   |
| ST-08         | `notify-launch-button.test.tsx`, e2e con `asinko-mock-guest=1`                                             |
| ST-09 a ST-12 | `notify-launch-button.test.tsx`, `join-waitlist.action.test.ts`, `waitlist-api.test.ts`; ST-09 también e2e |
| ST-13         | — (fuera de alcance)                                                                                       |
| ST-14         | test de claves de `messages/`                                                                              |
| ST-15         | e2e con axe, `tokens-contrast.test.ts`                                                                     |
| ST-16         | `performance.spec.ts`                                                                                      |
