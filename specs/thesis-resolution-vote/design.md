# Votar el resultado de una tesis vencida — Design

> Preguntas decididas (2026-11-16). La parte B está **pospuesta** (Q1 a): queda escrita para cuando se retome.

## 1. Contrato

| Endpoint                                  | En el snapshot (`E11`)                                                                                                       | En el backend (`dev`)                                                  |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| `PUT /api/v1/theses/{id}/resolution-vote` | Sí: `{ userId, choice: YES \| NO \| DISPUTED }` → `200 { choice }`; `403 USER_MISMATCH`, `409 THESIS_NOT_PENDING_RESOLUTION` | **No implementado** (fuera del MVP por diseño)                         |
| Voto propio, cuenta, cierre               | No                                                                                                                           | No (la tabla `thesis_resolution_votes` existe)                         |
| `Thesis.state = EXPIRED`                  | Sí                                                                                                                           | Solo para tesis sin objetivo. Una con objetivo sin cierre queda `OPEN` |

Corrección al snapshot, en el mismo PR: la condición del 409 dice "o la thesis es cualitativa" y debe decir "o la thesis **no** es cualitativa" (el worker solo abre la votación para las que no tienen `targetPrice`).

## 2. Parte A: vencida sin resultado

- **Dónde:** el mapper de la tesis (`src/lib/theses/ticket.ts` y el de `features/feed/lib/mappers.ts`) suma un estado de presentación: `state === 'open' && deadline < now` se presenta como `'expired'`. El dato crudo no cambia; el "ahora" sale del render del servidor (sin desfase de hidratación, porque el mapper corre en el servidor).
- **Qué cambia en la UI:** solo lo que ya hace `'expired'`:
  - la píldora "Esperando resolución";
  - el ticket sin progreso;
  - `ThesisAgree` en solo lectura;
  - el menú sin "Cancelar" ni "Publicar una actualización".

  No hay componentes nuevos.

- **P-054 (propuesta):** "Una tesis con `targetPrice` cuyo deadline pasó y que el worker no pudo resolver pasa a `EXPIRED`; el reintento de la próxima corrida la busca en `OPEN` **o** `EXPIRED` con objetivo". Así el backend también rechaza cancelarla, actualizarla y votarla con Sí / No. Con P-054, la derivación del front se vuelve redundante pero no estorba.

## 3. Parte B: la votación (pospuesta, Q1)

### Datos

P-055 (propuesta), en el recurso `Thesis` cuando `state === EXPIRED` y la tesis se puede votar:

```jsonc
"resolutionVote": {
  "closesAt": "ISO 8601",          // deadline + disputedVotingWindowDays
  "quorum": 15,                    // disputedQuorum
  "thresholdPct": 0.6,             // disputedThresholdPct
  "total": 9,                      // votos hasta ahora (Q4: sin el reparto)
  "viewerChoice": "YES | NO | DISPUTED | null",
  "canVote": true                  // false para el autor (Q3) y sin sesión
}
// y, ya resuelta por la comunidad: "resolutionTally": { "yes", "no", "disputed" }
```

Más `403 OWN_THESIS` en el `PUT` para el autor (Q3), y la corrección del 409. Con (b), además: la regla de pasar a `EXPIRED` una tesis con objetivo sin cierre tras N días y abrirle la votación.

Tipo de dominio (`src/lib/theses/`): `ResolutionVote = { closesAt, quorum, thresholdPct, total, viewerChoice, canVote }`, mapeado desde el esquema crudo (opcional mientras sea propuesta).

### Piezas

| Pieza                  | Nivel                                     | Qué hace                                                                                                                                    |
| ---------------------- | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `resolveThesisVote`    | Server Action en `features/feed/actions/` | Valida `{ thesisId: uuid, choice }` con zod, toma `userId` de la sesión, llama a `lib/` y devuelve `ActionResult<{ choice }>`               |
| `putResolutionVote`    | `features/feed/lib/votes-api.ts`          | `apiRequest` con el patrón del contrato y el esquema `{ choice }`                                                                           |
| `ThesisResolutionVote` | Organismo de feature, hoja `'use client'` | La pregunta, las tres opciones, el avance, el estado optimista. El patrón y el gate de `ThesisAgree` (`useAuthGate`, `openGate` con un 401) |
| `QuorumProgress`       | Molécula en `components/molecules/`       | "9 de 15 votos" con una barra (`role="meter"`). Sin conocer el negocio                                                                      |

La página de la tesis (`thesis-route-page.tsx`) la pone debajo del ticket solo si `resolutionVote` viene. En el feed, `ThesisCard` suma el rótulo "Votación abierta" (Server Component, sin JS).

### Estados

| Estado      | Qué se ve                                                                       |
| ----------- | ------------------------------------------------------------------------------- |
| Sin votar   | La pregunta, tres opciones sin marcar, la regla y el avance                     |
| Votado      | Su opción marcada; se puede cambiar                                             |
| Enviando    | Opciones bloqueadas (`aria-disabled`), la elegida ya marcada                    |
| Error       | Vuelve al voto anterior; el mensaje (`api.errors.*`) debajo, con `role="alert"` |
| Cerró (409) | "La votación ya cerró" y `router.refresh()`                                     |
| Autor       | El avance y "La comunidad está decidiendo tu tesis", sin opciones               |
| Sin sesión  | Opciones visibles; tocarlas abre el modal de cuenta                             |

### Errores

| Error                               | Qué hace                                                            |
| ----------------------------------- | ------------------------------------------------------------------- |
| `401`                               | Abre el modal de cuenta (`openGate`)                                |
| `403 USER_MISMATCH` / `OWN_THESIS`  | Revierte; `api.errors.*`                                            |
| `409 THESIS_NOT_PENDING_RESOLUTION` | RV-11                                                               |
| `429`                               | Revierte; "Probá de nuevo en un rato"                               |
| Inesperado                          | Revierte; `api.errors.UNAVAILABLE` (lo reporta el cliente a Sentry) |

## 4. Mocks (parte B)

- Ruta `PUT /api/v1/theses/:id/resolution-vote`: `kind: 'contract'`, `implemented: false`, con `401`, `403 OWN_THESIS`, `409` y el camino feliz.
- `MockExtension` para `missing`, que suma `resolutionVote` a `GET /theses/{id}` (como P-043).
- Fixture: una tesis **sin objetivo** en `EXPIRED` con 9 votos (opción (c)), o la `EXPIRED` de ETH que ya existe con objetivo (opción (b)).
- `fixtures.test.ts` valida cada respuesta con su esquema.

## 5. Accesibilidad

- `role="group"` con `aria-labelledby` en la pregunta.
- Tres `button` con `aria-pressed`.
- El anuncio va en un `aria-live="polite"`: "Votaste No. 10 de 15 votos".
- El texto de la regla se asocia al grupo con `aria-describedby`.
- 44 px de alto.
- El color nunca es la única señal: cada opción lleva su palabra; la elegida, un ✓.

## 6. i18n

- Namespace `thesis.resolutionVote`: `question`, `rule` (ICU con la fecha formateada con `getFormatter` y los números), `yes`, `no`, `disputed`, `progress` (`{total} de {quorum} votos`, plural ICU), `author`, `closed`, `openBadge`.
- Se suma a `CLIENT_NAMESPACES` porque la hoja es cliente.
- "Esperando resolución" ya existe (`thesis.state.expired`).

## 7. Performance

- **Parte A:** sin JS nuevo (cambia un mapper del servidor).
- **Parte B:** una hoja cliente del tamaño de `ThesisAgree`, de unos 0,6 a 1 KB gzip, importada por su ruta en la página de la tesis (`seo.md`).
  - No va diferida: diferirla suma su entrada al manifiesto de todas las rutas, y el grupo está en 240,9 KB.
  - Margen en la página de la tesis: 4,2 KB. Se mide en `e2e/performance.spec.ts`.

## 8. Mobile (360 px)

- Las tres opciones apiladas a todo el ancho (`flex-col`), en una fila desde `sm` (`sm:flex-row`).
- La regla y el avance debajo, a todo el ancho.
- "No se puede saber" es la más larga: con `pt` ("Não dá para saber") entra en una línea a 360 px; se verifica en el e2e.
