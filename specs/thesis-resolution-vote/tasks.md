# Votar el resultado de una tesis vencida — Tasks

Rama: `feature/thesis-resolution-vote`. Preguntas decididas el 2026-11-16. **La parte B está pospuesta** (Q1 a).

## Parte A: vencida sin resultado

- [x] **T-01 (S)** P-054 en `proposals.md` (2026-11-16). Corrección del 409 en `docs/references/api/E11-contenido-finanzas.md`. → RV-03
- [x] **T-02 (S)** Los mappers presentan como `'expired'` una tesis `OPEN` con el deadline vencido, con su test (antes, en y después del deadline). → RV-01
- [x] **T-03 (S)** Verificar que la tarjeta, el ticket, `ThesisAgree` y el menú ya responden a `'expired'`; sumar el caso a sus tests (`thesis-ticket.test.tsx`, `thesis-agree.test.tsx`, `thesis-menu.test.tsx`). → RV-01, RV-02
- [x] **T-04 (S)** Fixture: una tesis `OPEN` con el deadline vencido. e2e: su página dice "Waiting for resolution" y no ofrece Sí / No ni cancelar. → RV-01, RV-02

_Al implementar (2027-01-01):_ `presentedThesisState` (`src/lib/theses/state.ts`) lo usa `toThesisTicket`, así llega al feed, a la página, a los destacados y a las tesis de un perfil. `toThesisItem` además apaga `canCancel` y el `canVote` de "¿Estás de acuerdo?" mientras el backend la siga teniendo `OPEN`. T-03 no cambió componentes: todos ya respondían a `'expired'`, con sus tests; el mapper tiene el suyo. El fixture es `WAITING` (…9033, @federico, $SOL), publicado hace más de dos meses para no mover los conteos de los feeds. Desde el 2026-12-10 el backend implementa P-054 (`backend-answer-1210`): esto cubre solo el rato entre el deadline y la próxima corrida del worker.

## Parte B: la votación (pospuesta)

- [ ] **T-05 (S)** P-055 en `proposals.md` (con la regla de (b) si se elige). Esquema crudo opcional y mapper a `ResolutionVote`, con su test. → RV-18
- [ ] **T-06 (M)** Mocks: ruta `PUT` con `401`, `403 OWN_THESIS`, `409` y el camino feliz; `MockExtension` para `missing`; fixture votable; `fixtures.test.ts` en verde. → RV-11, RV-18
- [ ] **T-07 (S)** `putResolutionVote` y `resolveThesisVote` con su test: input inválido, sin sesión, `userId` de la sesión, cambiar el voto, 409. → RV-05, RV-06, RV-09, RV-11
- [ ] **T-08 (S)** `QuorumProgress` (molécula) con su test: avance, quórum alcanzado. → RV-07
- [ ] **T-09 (L)** `ThesisResolutionVote` con su test: sin votar, votar cada opción, cambiar, autor, sin sesión, error que revierte, doble toque, cerró. → RV-04 a RV-11, RV-14
- [ ] **T-10 (S)** En la página de la tesis; rótulo "Votación abierta" en `ThesisCard`; "Resuelta por la comunidad" con el reparto. Actualizar sus tests. → RV-12, RV-13
- [ ] **T-11 (S)** Textos en en, es y pt; `CLIENT_NAMESPACES`. → RV-16

## Cierre

- [ ] **T-12 (M)** e2e `thesis-resolution-vote.spec.ts` (mobile y desktop, axe): parte A siempre; parte B si se hizo (votar, cambiar, sin sesión → modal, 360 px). Presupuesto de JS; `ui-reviewer`. → RV-14, RV-15, RV-17

## Criterios → tests

| Criterio                   | Test                                                                                                                   |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| RV-01, RV-02               | `ticket.test.ts`, `mappers.test.ts`, `thesis-agree.test.tsx`, `thesis-menu.test.tsx`, `thesis-resolution-vote.spec.ts` |
| RV-03                      | Revisión del PR (`proposals.md`, `E11`)                                                                                |
| RV-04 a RV-10              | `thesis-resolution-vote.test.tsx`                                                                                      |
| RV-05, RV-06, RV-09, RV-11 | `resolve-thesis-vote.action.test.ts`                                                                                   |
| RV-07                      | `quorum-progress.test.tsx`                                                                                             |
| RV-11, RV-18               | `fixtures.test.ts`, `thesis-resolution-vote.test.tsx`                                                                  |
| RV-12, RV-13               | `thesis-card.test.tsx`, `thesis-summary.test.tsx`                                                                      |
| RV-14, RV-15               | `thesis-resolution-vote.spec.ts` (360 px, axe)                                                                         |
| RV-16                      | `messages.test.ts`, `client-messages.test.ts`                                                                          |
| RV-17                      | `performance.spec.ts`                                                                                                  |
