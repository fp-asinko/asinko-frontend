# API — E12 Track Record y reputación

**Spec:** `product/specs/E12-track-record-y-reputacion.md` · **Schema:** campos cacheados en `Profile` (`plan/schema-v1.prisma`)

No hay `POST`/`PATCH` en este archivo.

---

## Track record de un usuario

Los campos ya viven en el recurso `Profile` (`accuracyRate`, `currentStreak`, `correctCount`, `incorrectCount`, `cancelledCount` — ver `E01-identidad-y-cuenta.md`).

**`accuracyRate` desde 5 resueltas (2026-11-25, P-045):** viene `null` hasta 5 tesis acertadas + erradas, en el perfil, en el `creator` de una tesis y en las listas (lo decidido en E12 y el MasterPlan del 08/07/2026). Cuentan solo las acertadas y las erradas. Cancelar una tesis cuenta en el acierto de su autor: pesa la mitad que una errada.

### `GET /api/v1/users/{userId}/theses`
**Público** (sujeto a `isPublic` del perfil, mismo criterio que el resto de E01).

**Query params:** `state?` (filtra por `ThesisState` — ej. solo `CORRECT,INCORRECT` para el historial resuelto, o `OPEN` para lo que tiene en curso)
**Respuesta:** lista estándar de `Thesis` (forma completa en `E11-contenido-finanzas.md`).
**Errores:** `404`.

### `internalRating` — no expuesto
No tiene endpoint, ni siquiera de solo lectura para el propio usuario.
