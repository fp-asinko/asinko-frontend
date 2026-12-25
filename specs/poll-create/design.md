# Crear encuestas — Design

> Requisitos en `requirements.md` (PL-01 a PL-22). Aprobado (2026-12-25); borrador del 2026-12-15. Revisión del 2026-12-17: la descripción pasa de cada opción a la encuesta (Q9, § 6).

## 1. Dónde vive cada cosa

| Pieza                      | Feature    | Archivo                                                                   |
| -------------------------- | ---------- | ------------------------------------------------------------------------- |
| Esquema del formulario     | `composer` | `schemas/create-poll.schema.ts`                                           |
| Server Action              | `composer` | `actions/create-poll.action.ts`                                           |
| Llamada a la API           | `composer` | `lib/composer-api.ts` (`createPollAs`)                                    |
| Editor                     | `composer` | `components/poll-editor.tsx` + `poll-options-field.tsx`                   |
| Pestaña y caja de publicar | `composer` | `format-tabs.tsx`, `submit-editor.tsx`, `feed/…/composer-placeholder.tsx` |
| Página de la encuesta      | `feed`     | `lib/poll-api.ts` (`getPoll`), `components/poll-route-page.tsx`           |
| Ruta                       | `app`      | `app/[locale]/poll/[id]/page.tsx` (+ `opengraph-image.tsx`)               |
| Descripción de la encuesta | `feed`     | `mappers.ts` (`PollItem.description`), `poll-card.tsx`                    |
| Mock                       | `mocks`    | `poll-create.ts`, `handlers.ts`, `fixtures/polls.ts` (`CREATED_POLLS`)    |

`composer` y `feed` no se importan entre sí. El link a la página de la encuesta sale de un helper nuevo en `lib/` (`lib/polls/paths.ts`, `pollPath(id)`), que usan los dos, como `lib/posts/paths.ts`.

## 2. El editor

Sigue el patrón de la tesis (`specs/thesis-create § 2`):

- `PollEditor` es su propio componente. `SubmitEditor` lo carga con `next/dynamic` la primera vez que se elige su pestaña y lo deja montado, oculto, al cambiar de formato.
- Cambiar entre formatos no pierde lo escrito. Cada editor guarda su propia comunidad (`places.current.poll`).
- `CreateFormat` suma `'POLL'` y `SubmitType` suma `'poll'`, así que `?type=poll` abre el formato. Q8: el ícono de la caja de publicar es un link a esa URL. Es `ChartBarIcon`, como su pestaña, y va después de Tesis. Con él son 8 íconos: en el teléfono pasan de 32 a 28 px y sin espacio entre ellos para entrar con Publicar a 360 px (a 32 px se pasaban 38 px en español; Juan, 2026-12-16; nota en `specs/composer-row` CR-06).
- Formulario con `react-hook-form` + `zodResolver(createPollFormSchema)`. Las opciones son un `useFieldArray`.
- Campos con la caja rellena de los formularios de crear (`FIELD_BOX`, `design-system.md`): `bg-surface`, sin línea, con borde al escribir o en rojo con error. Rótulos como el título de un post: ocultos (`sr-only`) y dichos por el placeholder ("Opción 2 *"), con la `legend` "Opciones" y "Duración" visibles. **Pendiente (revisión de UI, 2026-12-15):** `design-system.md` pide rótulo visible en los campos rellenos sin borde; el título del post ya usa este patrón. Que lo decida el PO para los dos.
- La opción y la descripción muestran cuántos caracteres llevan desde el 80 % de su límite, en rojo si lo pasan: el exceso se ve al escribir, no recién al publicar.
- **Descripción (Q9):** debajo de la pregunta, la caja del cuerpo de un post (la de `BodyTabs`, con rótulo "Descripción (opcional)"), con la barra de formato y las sugerencias de `$ # @` del cuerpo de un post. Sin la pestaña Vista previa: arma la tarjeta de un post, no la de una encuesta. Si hace falta, se suma en otra spec.
- Cada opción es una fila con su campo ("Opción 3 *") y un botón "×" ("Quitar la opción 3"). Sin descripción (Q9).
- **Foco:** al agregar una opción, va a su campo. Al quitarla, va al campo de la anterior, o al de la que queda primera si era la primera.
- **Duración:** las píldoras de los atajos de plazo de una tesis (`ChoiceGroup` `size="sm"`, un radio group) con 1, 3, 7, 14 y 30 días, 7 por defecto. Cinco opciones cortas entran a la vista, y el proyecto no tiene el `Select` de shadcn. Se manda en días (`durationDays`); `closesAt` lo calcula la action con la hora del servidor: ahora más esa cantidad de días de 24 h. No se usa `date-fns`: no está instalado y sumar días son dos líneas.
- **Sin borradores:** el botón Borradores no aparece en este formato, y lo escrito no se guarda en el navegador. Salir con algo escrito pide confirmar (`draftRef`, el `DiscardDialog` de la página).
- **Publicar:** `createPoll(values)` y, si sale bien, `router.push(pollPath(id))`.

### Q4: la fila de formatos con scroll

- En mobile, `TabsList` pasa a `overflow-x-auto` con `scrollbar-width: none` y `scroll-snap-type: x proximity`.
- En el borde derecho, una máscara (`mask-image`, degradé de 24 px) avisa que hay más. Se apaga cuando el scroll llega al final, con un `data-end` que pone un `IntersectionObserver` sobre la última pestaña.
- Al montar, la pestaña elegida se lleva a la vista (`scrollIntoView({ inline: 'nearest' })`).
- Desde `sm`, todo entra y no hay scroll.
- Borradores sigue al final, fuera del scroll.
- Se mide en en, es y pt a 360 px (`e2e/submit.spec.ts`).

## 3. Esquemas

```ts
// Form: what the person writes
export const POLL_LIMITS = { question: 300, description: 2000, label: 120, min: 2, max: 6 } // backend (Q6) y P-067
export const POLL_DURATIONS = [1, 3, 7, 14, 30] as const

createPollFormSchema = z.object({
  communityId: z.uuid(),
  question: z.string().trim().min(1).max(300),
  description: z.string().trim().max(2000).optional(), // '' → undefined (Q9, P-067)
  options: z
    .array(z.object({ label: z.string().trim().min(1).max(120) }))
    .min(2)
    .max(6), // + refine: sin labels repetidos (case-insensitive) → error en la repetida
  durationDays: z.union(POLL_DURATIONS.map(z.literal)),
})
```

- Los mensajes son claves de traducción (`composer.poll.errors.*`).
- La action vuelve a validar con el mismo esquema y arma el body del contrato: `userId` de la sesión, `closesAt`, `resultsVisibility: 'ON_VOTE'` y `allowVoteChange: false` (Q3).
- La respuesta `201` se valida con `pollSchema` del contrato (`@/lib/api/contract`). La action devuelve solo `{ id }`.

## 4. Errores de la action

| Caso                       | `error`                                        |
| -------------------------- | ---------------------------------------------- |
| Input inválido             | `composer.errors.invalid` + `fieldErrors`      |
| Sin sesión                 | `api.errors.UNAUTHENTICATED` → modal de cuenta |
| `422` / `VALIDATION_ERROR` | `composer.errors.invalid`                      |
| `INVALID_COMMUNITY`        | `composer.errors.invalidCommunity`             |
| `429`, `5xx`, red          | el `errorKey` del cliente de la API            |

## 5. La página de la encuesta

- `app/[locale]/poll/[id]/page.tsx`, fuera de `(main)` y sin `loading.tsx`, como `/thesis` (PL-19). La columna derecha es la del detalle de post y de tesis: `@right/poll/[id]` es una copia de la de `thesis` con `getPoll` (dónde se publicó). No reexporta la de `post`, que lee `getPost`.
- `getPoll(id)` en `feed/lib/poll-api.ts`:
  1. Valida el id (`z.uuid()`; inválido → `invalidInput`).
  2. Llama a `GET /api/v1/polls/:id`.
  3. Valida con `pollSchema` y mapea con `toPollItem`.
- `resolvePollRoute`: `NOT_FOUND` o `INVALID` → `notFound()`; cualquier otro fallo → `getOrThrow`.
- `PollDetail` arma:
  1. `PollCard` con `variant="detail"`: la pregunta como `<h1>` y sin link, y `leading={<BackButton />}`.
  2. Los comentarios.

  **Sin `RecordView` (2026-12-16):** "Vistos recientemente" muestra el puntaje de cada ítem con la flecha de voto, y una encuesta no tiene puntaje. Sumarla pide decidir qué número mostrar: queda para otra spec.

- **Compartir (PL-21):** `PollVoting` recibe `share`, que la tarjeta dibuja después de los comentarios: el `ShareButton` de los posts con `pollPath(id)` y la imagen `pollImageRoute(id)`, en el feed y en la página. En la página, la tarjeta (de servidor) le pasa `onPage`: el número de comentarios como link a `#comments`, ya dibujado, y el id de la caja para comentar, a la que el botón de la nota (`feed.poll.note.cta`) lleva el foco, como en un post. Así `PollVoting` no importa las clases ni el id de los comentarios: el presupuesto de JS del perfil estaba al límite (T15).
- **Descripción e imagen (PL-20):** con descripción, su texto plano (sin Markdown, como la de un post) cortado a 160 caracteres. Sin ella, `pollSummary(options, max)` une las opciones con " · " y corta en una opción entera con "…": 160 caracteres. La línea de la imagen sigue con las opciones (70 caracteres).
- **Comentarios:** `PostComments` hoy recibe `postId`. Pasa a recibir `target: CommentTarget` (`{ kind: 'post' | 'poll', id }`). `getCommentTree` ya entiende `poll`. La encuesta tiene lo mismo que un post: orden y búsqueda. `searchComments` recibe el `target` y busca en `/polls/{id}/comments?q=`. El contrato documenta `?q=` (P-014) y `?sort=` solo para posts, y el código del backend no estuvo a mano para confirmarlo: se verifica contra dev en T16. Si dev ignora `?q=` en encuestas, va a `proposals.md`. Un orden ignorado solo deja el del backend; una búsqueda ignorada mostraría todos los comentarios como resultado. El mock suma la búsqueda de encuestas y devuelve también los comentarios escritos en los mocks (antes leía solo los fixtures, así que un comentario nuevo no aparecía en la encuesta).
- **Tarjeta del feed (PL-18):** `PollCard` se envuelve en `CardLink` hacia `pollPath(id)`, como `PostCard`. La pregunta es el link para el teclado. Las opciones son botones, así que votar no abre la página (`OWN_CLICK`). Al pasar el mouse la tarjeta se pinta `bg-surface`, el mismo gris de las opciones: una variante arbitraria en la tarjeta (`[&:hover_[data-options]>li:not([data-active])>*]:bg-card`) pasa las opciones a `bg-card` para no perderse; la resaltada desde el pie (`data-active`) sigue en `bg-muted`. Va en la tarjeta, de servidor, y no en `PollVoting`, por el mismo presupuesto. `SeeAllComments` pide `href`: sin encuestas sin página, su "Próximamente" se fue.
- **Notificaciones:** `to-notification.ts` todavía no lleva a la encuesta ("una encuesta no tiene página", `specs/notifications-center` Q5). Cambiarlo es de esa spec; queda anotado para Juan.
- **SEO (PL-20):** `pollMetadata` con el título, la descripción (la de la encuesta, o las opciones unidas con " · ", cortadas a 160 caracteres), `buildAlternates` y `shareImage(pollImagePath(locale, id), question)`. `opengraph-image.tsx` reusa la plantilla de post con la pregunta como título.

## 6. Descripción de la encuesta (PL-05, PL-13; Q9)

- **Contrato** (`pollSchema`): suma `description: z.string().nullable().optional()` y `entities` como un post (P-067). Opcionales mientras el backend no los mande: sin ellos, `null` y `[]`. `options[].description` sigue en el esquema, porque el backend la manda, pero no se mapea.
- **Mapper:** `PollItem` suma `description: string | null`, con las menciones marcadas por `markMentions` igual que el `body` de un post (`entities` con sus posiciones sobre `description`). `PollOption` pierde `description`.
- **Tarjeta:** `PollCard` (servidor) dibuja la descripción debajo de la pregunta con `PostMarkdown`, el mismo componente y las mismas clases que el cuerpo de un post (`type-post-body`). En el feed, si es larga (`isLong`), `line-clamp-6` y el `details` "Ver más", como `PostCard`. En la página, completa. Va fuera de `PollVoting` (cliente), así `react-markdown` no llega al navegador.
- **Opciones:** `PollVoting` deja de dibujar la descripción de cada opción.

## 7. Mock

- `POST /api/v1/polls` (`kind: 'contract'`, `implemented: true`): valida el body con el esquema del contrato y responde `201` con un `Poll` nuevo (`voteCount: null` por ser `ON_VOTE`).
  - Si no valida (pregunta vacía o de más de 300, menos de 2 o más de 6 opciones, una opción vacía, una visibilidad desconocida, un cierre pasado), responde `422 VALIDATION_ERROR`. Una comunidad que no existe, `422 INVALID_COMMUNITY`; otro usuario, `403`.
  - Como un post, solo acepta el canal personal propio (Q5, como el backend).
  - Una opción de más de 120 caracteres o la descripción de una opción de más de 300, `422 VALIDATION_ERROR` (Q6, como el backend).
  - **P-067** (Q9): acepta `description` (hasta 2000; si no, `422 VALIDATION_ERROR`), guarda `null` si viene vacía y la devuelve con sus `entities`, armadas con `extractEntities` como las de los posts de los fixtures (Juan, 2026-12-17): en modo mocks, las menciones de la descripción son links, como con el backend real. La ruta sigue `implemented: true`: con `API_MOCKS=missing` va al backend, que ignora el campo.
- La encuesta nueva se guarda en `CREATED_POLLS` (`fixtures/polls.ts`), así que `GET /polls/:id`, votar, el feed de su grupo y el de quien la creó la devuelven. No entra en el Explorar de otras cuentas: los e2e crean encuestas en el mismo servidor y, primeras en cada feed, rompían los tests de otras pantallas (T15). El mock crea con la cuenta de la sesión (`mockCaller`), no siempre con el usuario demo. Sus ids usan los espacios 12 (encuesta) y 13 (opciones) de `fixtures/ids.ts`.

## 8. Presupuesto de JS

- El editor va diferido, así que la página de crear no suma lo pesado al cargar. Lo que viaja en todas las rutas es el ícono de la caja de publicar (un link, sin JS) y la entrada del chunk diferido en el manifiesto (unos 0,1 KB).
- La página de la encuesta se dibuja en el servidor, y su único cliente es el de un post: votar, comentar y compartir. Se suma a `e2e/performance.spec.ts`.
- Riesgo: el perfil está en 242,9 KB y no lo afecta, porque el editor no viaja ahí.
- La descripción (Q9) suma la barra de formato y las sugerencias al chunk diferido del editor de encuestas: no cambia la primera carga. En la tarjeta, `PostMarkdown` es de servidor.

## 9. Accesibilidad

- El grupo de opciones es un `<fieldset>` con `<legend>` "Opciones".
- Cada opción tiene un nombre que incluye su número ("Opción 2"). La descripción tiene su rótulo, "Descripción (opcional)".
- "+ Agregar opción" desaparece con 6 opciones y un texto `sr-only` avisa "Máximo 6 opciones". Los "×" desaparecen con 2 opciones.
- Los errores van con `aria-describedby`. Al publicar con errores, el foco va al primer campo con error.
