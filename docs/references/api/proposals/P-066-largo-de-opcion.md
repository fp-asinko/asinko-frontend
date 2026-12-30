# P-066: El largo de una opción de encuesta en el contrato

**Pide:** web

**Estado:** implementada en el backend (2026-12-16); el backend confirmó el 2026-12-30 que está. `specs/poll-create` Q6 (MVP-135).

**Endpoint:** `POST /api/v1/polls` (E03).

**Motivo:** el contrato dice el largo de `question` (≤300), pero no el de una opción. El código de `asinko-app` (`dev`) la corta en 120, el largo de su columna (`PollOption.label VarChar(120)`), con `422 VALIDATION_ERROR`. El formulario usa ese límite: si cambia, el front avisa tarde, al publicar.

**Cambio:** solo de documentación, en el body de E03:

```
options (array de 2 a 6 objetos { label (≤120), description? (≤300) })
```

- **El front no usa la descripción de una opción** (PO, 2026-12-17): no hace falta para elegir entre opciones cortas. El formulario no la manda, y si una encuesta ya la trae, no se muestra. El backend puede dejar el campo como está.
