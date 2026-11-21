# El número de la tesis — Tasks

> Rama: `feature/thesis-number-stamp`. Cada tarea lleva sus tests (`testing.md`).

> **Cierre de criterios (2026-11-21):** cada criterio de `requirements.md` tiene su test y queda tildado. TN-06 con el test de claves de `messages/` y TN-07 en `fixtures.test.ts` y el test del mock.

- [x] **T-01 (S)** P-047 en `proposals.md`; `authorSequence` en `thesisSchema`; `number` en `toThesisTicket` con test. → TN-05, TN-07
- [x] **T-02 (S)** Mock en `withIdentity` (fixtures por orden, hash en las reales) con test; `README.md`. → TN-07
- [x] **T-03 (S)** `ThesisNumberStamp` con su test, y los dos sellos juntos en el ticket (test: abierta solo el número; cerrada, los dos; sin número, nada; el texto para el lector). → TN-01 a TN-04
- [x] **T-04 (S)** Textos en en, es y pt; el feed, la página y el perfil pasan `numberLabel`. → TN-03, TN-06
- [x] **T-05 (S)** e2e en `thesis-detail.spec.ts` (el número en la página y en el perfil) y axe. → TN-03, TN-04
