# Adoptar los cambios de notificaciones del 2026-12-17 — Design

> **Estado:** borrador, 2026-12-18. Sigue a `requirements.md` (Q1 a Q7 con sus recomendaciones).

## 1. Contrato (TV-01)

`src/lib/api/contract/notifications.ts` suma un miembro a la unión discriminada:

```ts
// 2026-12-17: the author's thesis reached a step of votes, for and against added up. No actor
// (several people cause it); the target is the thesis. Not grouped.
z.object({
  ...base,
  type: z.literal('THESIS_VOTE'),
  payload: z.object({
    threshold: z.number().int().min(1),
    metric: z.literal('VOTES'),
    contentType: z.literal('thesis'),
    contentId: z.uuid(),
  }),
}),
```

- `NOTIFICATION_TYPES` se arma de la unión: al sumarlo, `isKnown` (`notifications-api.ts`) lo deja pasar y se valida. Hoy se ignora sin reporte; después de esta spec, uno mal formado se descarta y se reporta (`keepValidItems`), como los demás.
- `CONTENT_MILESTONE` **no cambia**: su `contentType` sigue aceptando `thesis`, por los avisos que ya existen (TV-04). Se actualiza solo el comentario: las tesis nuevas avisan con `THESIS_VOTE`.
- `src/lib/api/contract/notification-preferences.ts`: `THESIS_VOTE` se suma a `NOTIFICATION_PREFERENCE_TYPES` (quedan 7). El comentario de arriba lo dice.

## 2. Dominio, mapper y fila (TV-02 a TV-04, Q1, Q2)

- `notifications.types.ts`: el kind `thesisVote`, y `thesisVote` en `PREFERENCE_TYPES`, después de `thesisResolved`.
- `to-notification.ts`:
  - `kindOf`: `THESIS_VOTE` → `thesisVote`.
  - `ABOUT_CONTENT` suma `THESIS_VOTE`: sin `target`, no lleva a ningún lado (TV-03).
  - `hrefOf`: `thesisPath(raw.payload.contentId)`.
  - `milestone` se arma también para `THESIS_VOTE`: `{ threshold, metric: 'votes', on: 'thesis' }`. El tipo de `metric` suma `'votes'`. Así la fila lee el número del mismo lugar que un hito.
  - `symbol` ya sale de `target.assetSymbol`, y `detail` del `title` (el claim): no cambian.
- `notification-rows.tsx`: `thesisVote: TrophyIcon` en `ICONS` (Q2). El texto sale de `kind.thesisVote` con los parámetros que ya pasa (`hasSymbol`, `symbol`, `threshold`).

Textos (Q1), con el mismo orden de palabras que los avisos de tesis de cada idioma:

| Idioma | `notifications.kind.thesisVote`                                                                                              |
| ------ | ---------------------------------------------------------------------------------------------------------------------------- |
| en     | `Your {hasSymbol, select, yes {{symbol} } other {}}thesis reached <b>{threshold, plural, one {# vote} other {# votes}}</b>`  |
| es     | `Tu tesis{hasSymbol, select, yes { de {symbol}} other {}} llegó a <b>{threshold, plural, one {# voto} other {# votos}}</b>`  |
| pt     | `Sua tese{hasSymbol, select, yes { de {symbol}} other {}} chegou a <b>{threshold, plural, one {# voto} other {# votos}}</b>` |

## 3. Preferencias (TV-05 a TV-07, Q3, Q4)

- `preferences-api.ts`: `BACKEND_TYPE` suma `thesisVote: 'THESIS_VOTE'`. `toPreferences` no cambia: si el `GET` no lo trae, no aparece (TV-06).
- `notification-settings.tsx`: el grupo `theses` pasa a `['thesisResolved', 'thesisVote']`.
- El esqueleto de carga dibuja una fila más: con el backend sin desplegar, la página salta una fila al llegar. Es chico y dura hasta el despliegue; no vale la pena adivinar.
- Mensajes, en `notifications.settings.types`:

| Idioma | `thesisVote.name`    | `thesisVote.description`                          | `milestone.description` (Q4)                                            |
| ------ | -------------------- | ------------------------------------------------- | ----------------------------------------------------------------------- |
| en     | Votes on your theses | When a thesis of yours reaches a number of votes. | When your posts, polls or comments reach a number of votes.             |
| es     | Votos en tus tesis   | Cuando una tesis tuya llega a un número de votos. | Cuando tus posts, encuestas o comentarios llegan a un número de votos.  |
| pt     | Votos nas suas teses | Quando uma tese sua chega a um número de votos.   | Quando seus posts, enquetes ou comentários chegam a um número de votos. |

Los textos en es y pt los propone el asistente: `TODO(i18n)` hasta que los apruebe el PO.

## 4. Mocks (TV-08)

- `src/mocks/notifications.ts`: dos avisos `THESIS_VOTE` sobre tesis de los fixtures, uno con activo (5 votos, sin leer) y uno con `assetSymbol: null` (1 voto, leído). `actor: null`, `actors: []`, `count: 1`. Se mantiene el hito de tesis que ya hay, por TV-04.
- `src/mocks/notification-preferences.ts`: `THESIS_VOTE` en `DEFAULTS` con `{ inApp: true, email: true, push: false }`, los valores del backend. El orden del `GET` es el del backend: `THESIS_RESOLVED`, `PRICE_ALERT_TRIGGERED`, `MENTION`, `COMMENT_REPLY`, `NEW_FOLLOWER`, `CONTENT_MILESTONE`, `THESIS_VOTE`. El front ordena con el suyo, así que el orden del mock no cambia nada en la vista, pero copia el real.
- `src/mocks/README.md`: la fila de las notificaciones nombra el tipo nuevo.

## 5. Peso de JS (TV-12)

- El mapper corre en el servidor. La fila vive en el panel, que se carga diferido al primer uso: un ícono que ya está (el trofeo) y una entrada más en `ICONS` no suman al HTML inicial.
- Los mensajes no entran en la medición: viajan en los datos de la página, no en un `<script src>` (`seo.md § Cómo se mide`).
- **Esperado: sin cambio.** El perfil está en 242,9 KB en `develop` (0,1 KB de margen): se mide igual, porque cualquier byte en un módulo compartido lo pasa.

## 6. Documentación y respuesta (TV-09, TV-10)

- `E07-notificaciones-y-mensajeria.md`: se reemplaza por el contrato del backend si llegó; si no, se suma `THESIS_VOTE` con la forma del documento del 17/12 y una nota que lo dice.
- `docs/references/api/notifications.md`: el tipo nuevo en la tabla de tipos, y `CONTENT_MILESTONE` sin tesis nuevas.
- `docs/references/api/respuesta-2026-12-17.md`, corta, para que Juan se la pase al backend:
  1. Ya no usamos los dos tipos quitados: pueden desplegar.
  2. `THESIS_VOTE`: entra con esta spec; hasta entonces se ignora. El texto que usamos (Q1).
  3. Pedidos de mensaje: A (Q5). El número del ícono se decide con la spec de mensajes; no sumamos `messages` y `requests` sin avisarles (Q6).
  4. Mails: A (Q7). Nuestra página no muestra la frecuencia, ni el mail todavía.

## 7. Tests

| Archivo                                                | Qué verifica                                                                                | Criterios     |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------- | ------------- |
| `notifications-api.test.ts`                            | Un `THESIS_VOTE` válido pasa; uno mal formado se descarta y se reporta                      | TV-01         |
| `to-notification.test.ts`                              | Kind, link a la tesis, sin link sin `target`, `threshold` y símbolo; el hito de tesis igual | TV-01 a TV-04 |
| `notification-rows.test.tsx`                           | El texto con y sin activo, singular y plural, el trofeo; en `es` y `pt`                     | TV-02         |
| `preferences-api.test.ts`                              | `THESIS_VOTE` del `GET` aparece como `thesisVote`; sin él, no                               | TV-05, TV-06  |
| `notification-settings.test.tsx`                       | El interruptor en "Tesis", después del resultado; guarda con `THESIS_VOTE`                  | TV-05         |
| `fixtures.test.ts`, `notification-preferences.test.ts` | Los mocks con los dos avisos y los 7 tipos                                                  | TV-08         |
| `e2e/notifications.spec.ts`                            | La fila nueva lleva a la tesis; el interruptor se guarda; axe; mobile y desktop             | TV-11         |
| `e2e/performance.spec.ts`                              | El peso no crece                                                                            | TV-12         |

## 8. Accesibilidad

- La fila nueva es como las demás: un link con el texto completo como nombre, el ícono oculto y el estado "Unread" que ya tiene.
- El interruptor nuevo toma su nombre y su descripción del mismo lugar que los otros: el orden de foco sigue el de los grupos.
