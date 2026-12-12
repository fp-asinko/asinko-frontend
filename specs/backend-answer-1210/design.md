# Adoptar la respuesta del backend del 2026-12-10 — Design

> **Estado:** aprobado por el PO el 2026-12-12 ("dale, avanzá con tasks"). El payload de un hito sobre un comentario (§ 2) y el título de un Thought (§ 3) se confirmaron en el código del backend el mismo día.

## 1. Arquitectura

No cambia la forma del feature: contrato (`src/lib/api/contract/`) → `notifications-api.ts` / `preferences-api.ts` (server-only) → mapper → tipos de dominio → `NotificationRows` y `NotificationSettings`, dentro del panel que ya se carga diferido. Lo que cambia:

- **El contrato pasa de propuesta a real:** los campos de P-056 dejan de ser opcionales y se suman los de A2 y los tres tipos nuevos (§ 2).
- **Menos pedidos por página de avisos:** ya no se piden aparte el lado de un comentario (`GET /comments/{id}`) ni, casi siempre, el título de un post (§ 3).
- **El dominio suma lo que hace falta para agrupar** y para los tipos nuevos (§ 4). El texto lo arma `next-intl` con ICU (§ 5).

## 2. Contrato (`contract/notifications.ts`, `notification-preferences.ts`)

```ts
const person = z.object({
  username: z.string().min(1),
  displayName: z.string().nullable(),
  avatarUrl: z.string().nullable(),
})

const base = {
  id: z.uuid(),
  readAt: z.iso.datetime().nullable(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(), // A2: last event; the list's order
  actor: person.nullable(), // null: system notices, deleted account
  actors: z.array(person).max(3), // newest first; [] without actor
  count: z.number().int().min(1),
  target: z.object({ kind, id, title, assetSymbol, side, excerpt }).nullable(),
}
```

- **Obligatorios** (BN-02): el backend dice que vienen siempre. Un ítem sin ellos es un contrato roto: `keepValidItems` lo descarta y lo reporta, como hoy. `api:smoke` lo confirma antes de mergear (BN-16).
- **Tipos nuevos** en la unión discriminada:

  | `type`                     | `payload`                                                                                                                                  |
  | -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
  | `NEW_FOLLOWER`             | `{ followerUsername }`                                                                                                                     |
  | `CONTENT_MILESTONE`        | `{ threshold: int ≥ 1, metric: 'UPVOTES' \| 'POLL_VOTES', contentType: 'post' \| 'poll' \| 'thesis' \| 'comment', contentId, commentId? }` |
  | `FOLLOWED_THESIS_RESOLVED` | `{ thesisId, state }`, con los mismos estados que `THESIS_RESOLVED`                                                                        |

  **Confirmado en el código del backend** (`asinko-app`, rama `dev`, `0dd2426` del 2026-12-11, `checkMilestones`): en un hito de comentario, `contentType` es `'comment'`, `contentId` el contenido donde está y `commentId` el comentario. El payload no dice si ese contenido es un post o una tesis: lo dice `target`, que para un comentario es su contenido (`kind`, `id`, `title`) más el `side` y el `excerpt` del comentario (`serializeNotifications`).

- **Preferencias:** `notificationPreferenceSchema` suma `push: z.boolean()` (BN-13). El `PATCH` sigue mandando solo `{ type, inApp }`: el backend conserva el resto.
- **`commentSideSchema` se borra**, y con él la ruta mock de `GET /comments/{id}`: la usaba solo este feature.

## 3. `notifications-api.ts`: menos pedidos

| Hoy                                                             | Después                                                                                                                                                                              |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `sideOf`: `GET /comments/{id}` por cada comentario en una tesis | `target.side`. Se borra `sideOf`                                                                                                                                                     |
| `titleOf`: `GET /posts/{id}` por cada post sin título           | Solo cuando `target.kind === 'post'` y `target.title` es `null`: un Thought, que no tiene título y cuya dirección sale de su texto. Confirmado en el backend: `title` es `post.title |     | poll.question |     | thesis.claim |     | null`, así que un Thought llega con `null` |
| Título de una tesis sin claim: no se resolvía                   | `target.title: null` y `kind: 'thesis'`: el texto de la fila usa la apuesta (BN-04, § 5)                                                                                             |

- **`target: null`** (el contenido se borró, BN-03): `href: null` y `detail: null` para todo tipo que lleva a un contenido. `NEW_FOLLOWER` no tiene `target` por diseño y lleva al perfil.
- **El orden** es el del backend (BN-05): el front no reordena. El cursor se pasa tal cual.

## 4. Dominio (`notifications.types.ts`)

```ts
export type NotificationKind =
  | …los de hoy
  | 'newFollower'
  | 'milestone'
  | 'followedThesisCorrect' | 'followedThesisIncorrect'
  | 'followedThesisDisputed' | 'followedThesisCancelled'

export type NotificationItem = {
  …los de hoy, sin createdAt
  /** The others who did the same, newest first, after `actor`: at most two names. */
  others: string[]
  /** How many events it groups (A2): 1 when it is not grouped. */
  count: number
  /** When it last happened: its place in the list (Q5). */
  at: string
  /** CONTENT_MILESTONE: which step and on what. */
  milestone: { threshold: number; metric: 'upvotes' | 'pollVotes'; on: 'post' | 'poll' | 'thesis' | 'comment' } | null
  /** A thesis without claim: its bet, for the text (BN-04). */
  bet: { symbol: string } | null
}
```

- **`actor`** sigue siendo el último. **`others`** son los `username` de `actors` sin el primero, a lo sumo dos. Si `actors` viene corto (una cuenta borrada), el resto se cuenta igual en el "y N más" (§ 5).
- **`at`** reemplaza a `createdAt` en la fila: es `updatedAt` (Q5). `createdAt` no se usa más en la UI.
- **A dónde lleva** (`hrefOf`):

  | Tipo              | Lleva a                                                                                                                                                                     |
  | ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | `newFollower`     | `/user/{actor}`                                                                                                                                                             |
  | `milestone`       | El contenido; un comentario, con `#comment-{id}` (y `?side=contra` si `target.side` lo dice). Una encuesta no tiene página: `null`, como hoy (Q5 de `notifications-center`) |
  | `followedThesis*` | La tesis                                                                                                                                                                    |

- **Íconos** (lucide, ya en el proyecto): `newFollower` → `UserPlusIcon`, `milestone` → `TrophyIcon`, `followedThesis*` → los mismos que `thesis*` (✓, ✗, balanza, prohibido). Sin actor, el ícono va grande como en los avisos del sistema de hoy.

## 5. Textos (`messages/*.json`, `notifications.kind`)

Lo que cuenta `count` cambia el texto (BN-06, ajustado al implementar el 2026-12-12):

- **`newFollower`**: `count` son personas distintas. Recibe `user` (el último), `second` (el primero de `others`), `group` y `rest`. `groupOf` (en `notification-rows.tsx`) da `one` con `count: 1`; `two` con dos nombres; `many` ("Ana, Juan y 3 personas más"); y `some` si `others` vino vacío por cuentas borradas ("Ana y 3 personas más"). `rest` es lo que no se nombra.
- **`reply` y `thesisUpdate`**: `count` son eventos y una persona puede repetir, así que no se nombra a los demás: "5 respuestas a tu comentario, la última de Ana"; "Federico publicó 3 actualizaciones en su tesis de $BTC". Reciben `count`.

- **`milestone`:** "Your {on, select, post {post} poll {poll} thesis {thesis} other {comment}} reached {threshold, number} {metric, select, pollVotes {votes} other {upvotes}}". En `es`: "Tu post llegó a 10 votos positivos"; en `pt`, "Seu post chegou a 10 votos positivos".
- **`followedThesis*`:** "A thesis you voted on was resolved: {symbol} <b>Correct</b>" (y las otras tres).
- **`newFollower`:** "<b>{user}</b> started following you" y sus variantes agrupadas.
- **Tesis sin claim (BN-04):** donde el texto dice el símbolo, ya lo toma de `target.assetSymbol`; no hace falta la apuesta completa en la fila. `bet` se descarta si alcanza con el símbolo (se decide al implementar, sin cambiar el texto).
- **Errores:** `api.errors.THESIS_NOT_OPEN` en los tres idiomas ("This thesis is no longer open: it can't take updates") y el código en `KNOWN_ERROR_CODES` (BN-14).
- `en` primero; `es` y `pt` son traducciones con el trato de los textos que ya existen: "tú" en español ("Todavía no sigues a nadie") y "você" en portugués (`i18n.md`).

## 6. Preferencias (`preferences-api.ts`, `notification-settings.tsx`)

- `PREFERENCE_TYPES` suma `newFollower`, `milestone` (grupo Actividad) y `followedThesis` (grupo Tesis). `BACKEND_TYPE` los mapea a `NEW_FOLLOWER`, `CONTENT_MILESTONE` y `FOLLOWED_THESIS_RESOLVED` (BN-12).
- Cada fila nueva con su nombre y su línea en los tres idiomas. Sigue un solo interruptor, "En la app" (Q3).
- Mock (`notification-preferences.ts`): los 8 tipos con los tres canales y los defaults de la tabla del backend; `implemented: true` en las dos rutas (BN-01).

## 7. Tesis vencidas (BN-14)

- `canPublish` ya exige `thesis.state === 'open'` (`thesis-route-page.tsx`, TA-10). Se verifica con un test del mapper que `EXPIRED` no se mapea a `open`.
- `create-thesis-update.action.ts` ya devuelve el `errorKey`: con la clave nueva (§ 5), el formulario dice el `409` en vez de "algo salió mal".

## 8. Mocks (BN-17)

- `src/mocks/notifications.ts` devuelve la forma real: `updatedAt`, `actor`, `actors`, `count` y `target` en todos, ordenados por `updatedAt`.
- Ejemplos nuevos: una respuesta agrupada (`count: 5`, tres actores), seguidores del día (`count: 2`), un hito de post y uno de comentario, y una tesis votada resuelta. Uno con `target: null` (contenido borrado).
- `fixtures.test.ts` los valida con el mismo esquema.

## 9. Snapshot del contrato (BN-15)

- `docs/references/api/E07-notificaciones-y-mensajeria.md` se reemplaza por el de `main` de `financeshowoff-design-docs` (con `gh`, si el repo es accesible desde esta PC; si no, se pide el archivo).
- `proposals.md`: P-054, P-056, P-057, P-058 y P-061 salen de la lista y suman su fila en "Adoptado por el front", con spec `backend-answer-1210`.
- `notifications.md` suma arriba: "Aceptada el 2026-12-10, con A1–A7: ver `responses/2026-12-10-backend.md`".

## 10. Tests

| Archivo                                                     | Qué verifica                                                                                                           | Criterios                   |
| ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | --------------------------- |
| `src/mocks/fixtures.test.ts`                                | Los mocks cumplen los esquemas nuevos                                                                                  | BN-17                       |
| `to-notification.test.ts`                                   | Cada tipo nuevo: `kind`, `href`, `milestone`; agrupados: `others`, `count`, `at`; `target: null` → sin link ni detalle | BN-03, BN-05, BN-07 a BN-10 |
| `notifications-api.test.ts`                                 | Sin `GET /comments/{id}`; `titleOf` solo para un post sin título; un tipo desconocido se ignora                        | BN-02, BN-03, BN-11         |
| `notification-rows.test.tsx`                                | Los textos de `one`, `two` y `more`; el nombre accesible con el número; íconos de los tipos nuevos                     | BN-06 a BN-10               |
| `preferences-api.test.ts`, `notification-settings.test.tsx` | Los 8 tipos; `push` aceptado; el `PATCH` manda solo `inApp`; las tres filas nuevas                                     | BN-12, BN-13                |
| `mappers.test.ts` (feed)                                    | `EXPIRED` no es `open`                                                                                                 | BN-14                       |
| Test de claves de `messages/`                               | Las claves nuevas en los tres idiomas                                                                                  | BN-06, BN-12, BN-14         |
| `e2e/notifications.spec.ts`                                 | Agrupado y tipos nuevos en mobile y desktop, axe, tres idiomas                                                         | BN-18                       |
| `e2e/performance.spec.ts`                                   | Sin cambios de peso                                                                                                    | BN-18                       |
| `pnpm api:smoke`                                            | Avisos y preferencias contra `dev`                                                                                     | BN-16                       |

## 11. Performance y accesibilidad

- Todo vive en el panel, que ya es diferido: no suma a la primera carga. El texto agrupado es un mensaje más, sin código nuevo en el cliente fuera del cálculo de `group`.
- La página de avisos hace menos pedidos al backend (§ 3): carga más rápido.
- El nombre accesible de cada fila es su texto completo, con los nombres y el número (BN-07).
