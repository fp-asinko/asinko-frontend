# Crear encuestas — Tasks

> Orden de implementación. Cada tarea incluye sus tests. Aprobado (2026-12-25); borrador del 2026-12-15. T17 a T22: revisión del 2026-12-17 (Q9). Jira: historia MVP-135; T1 a T15 son MVP-499 y T17 a T22, MVP-500 (finalizadas); T16 es MVP-501. T23 (2026-12-25) va con MVP-501.

## Datos

- [x] **T1 (S)** `PollOption.description` en `toPollItem` y la descripción en `PollVoting`. Tests: `mappers.test.ts` y `poll-voting.test.tsx` (con y sin descripción). → PL-13
- [x] **T2 (S)** `lib/polls/paths.ts` (`pollPath`) con su test.
- [x] **T3 (M)** Mock `POST /api/v1/polls` y la lista en memoria; `GET /polls/:id` devuelve la nueva. Tests: `fixtures.test.ts` (ejemplo) y un caso `422`. → PL-16

## Crear

- [x] **T4 (S)** `create-poll.schema.ts` (`POLL_LIMITS`, `POLL_DURATIONS`, repetidas). Tests: límites, 2 y 6 opciones, repetidas con mayúsculas y espacios, descripción vacía. → PL-03 a PL-06
- [x] **T5 (M)** `createPollAs` en `composer-api.ts` y `create-poll.action.ts`: el `userId` sale de la sesión; también arma `closesAt`, `ON_VOTE` y `allowVoteChange: false`. Tests: input inválido, sin sesión, body enviado, mapeo de errores. → PL-08, PL-09, PL-10
- [x] **T6 (L)** `PollEditor` + `PollOptionsField`: pregunta, opciones (agregar, quitar, foco), descripción desplegable, duración, aviso fijo, publicar y error. Guarda lo escrito en local y no muestra Borradores. Tests: `poll-editor.test.tsx` (cada criterio, foco y teclado). → PL-02 a PL-07, PL-09, PL-12
- [x] **T7 (M)** Pestaña Encuesta: `CreateFormat`/`SubmitType` suman `poll`, `SubmitEditor` lo monta diferido y guarda su comunidad. Tests: `format-tabs.test.tsx` y `submit-editor.test.tsx`. → PL-01
- [x] **T8 (M)** Fila de formatos con scroll en mobile (máscara, `data-end`, la elegida a la vista). Tests: unitario del `data-end` y e2e a 360 px en en, es y pt. → PL-01b
- [x] **T9 (S)** Ícono de encuesta en la caja de publicar, con `HoverHint`. Test: `composer-placeholder.test.tsx` y que entre a 360 px. → PL-14b
- [x] **T10 (S)** Textos en `messages/` (en, es, pt). Se suma `composer.poll` a `CLIENT_NAMESPACES`. → PL-15
  - Hecho con T5, T6 y T9: `composer.type.poll`, `composer.poll.*` y `feed.composer.poll` con su globo. `composer` ya estaba entero en `CLIENT_NAMESPACES`, así que no hubo que sumar nada. Verificado: las tres lenguas con las mismas claves (`messages.test.ts`) y cada clave usada por el editor, el esquema y la action existe.
  - **TODO(i18n):** los textos en es y pt los escribió el asistente ("tú" y "você"); faltan aprobar por el PO antes del merge.

## La página

- [x] **T11 (S)** `getPoll` en `feed/lib/poll-api.ts`. Tests: id inválido sin request, `404`, validación. → PL-17, PL-19
- [x] **T12 (M)** `PostComments` recibe un `target` (post o poll). Tests: los de post siguen verdes y se suma uno de poll.
- [x] **T13 (M)** `poll-route-page.tsx` (`resolvePollRoute`, `pollMetadata`, `PollDetail`), `app/[locale]/poll/[id]/page.tsx`, `@right/poll/[id]` y `opengraph-image.tsx`. `PollCard variant="detail"`. → PL-17, PL-19, PL-20, PL-21
- [x] **T14 (S)** La tarjeta del feed lleva a la página (`CardLink`, `SeeAllComments href`). Test: `poll-card.test.tsx`. → PL-18

## Cierre

- [x] **T15 (M)** e2e `e2e/poll-create.spec.ts`, mobile y desktop: crear desde la caja del Home, llegar a la página, votar y comentar; 404; axe en claro y oscuro. Además, `/poll/{id}` en `performance.spec.ts`. → PL-11, PL-14, PL-15, PL-22
- [x] **T16 (S)** Probar a mano contra el backend de dev (Juan, con su login). Anotar Q5 y Q6 en `proposals.md` si hace falta. Verificar que `GET /polls/{id}/comments` respeta `?q=` y `?sort=` (design § 5); si no, propuesta. Actualizar `seo.md` con lo medido.
  - Hecho (2026-12-25, con la sesión de Juan): una encuesta en `#p049-test-group` y otra en el canal propio. Las dos llegan a `/poll/{id}` y salen en el perfil; la del grupo, también en su feed. Votar muestra el pie y el conteo; comentar suma el comentario y el contador. La descripción no vuelve del backend hasta P-067. P-066 y P-067 van en `para-backend-2026-12-25.md` (fuera del repo). Presupuesto: la página de una encuesta, 200,9 KB; un grupo, 204,1.
- [x] **T23 (S)** Apagar la descripción en el formulario hasta P-067 (PO, 2026-12-25): `POLL_DESCRIPTION_ENABLED` en `create-poll.schema.ts` y la prop `withDescription` de `PollEditor`. Tests: `poll-editor.test.tsx` (sin la prop no hay campo; los de la descripción la encienden) y `e2e/poll-create.spec.ts` (el formulario no la ofrece). Al implementarse P-067, se enciende y vuelve la parte de la descripción del e2e. → PL-05
  - Hecho sin sesión (2026-12-16):
    - Q5 y Q6 respondidas con el código de `asinko-app` dev. Los largos pasan a 120 y 300 y P-066 los pide en el contrato. Desde Q9, solo se usa el de la opción.
    - `?q=` y `?sort=` funcionan contra dev.
    - La página de una encuesta real de dev se ve bien a 360 y 1280, con su imagen para compartir. A 360 la etiqueta POLL queda solo con el ícono, como THESIS. `seo.md` ya tiene lo medido en T15.
  - Con el login de Juan (2026-12-17), antes de seguir: la descripción va en la encuesta y no en cada opción (Q9, T17 a T22).
  - Falta, con el login de Juan, después de T22:
    - crear una encuesta en un grupo y en el canal propio (contra dev, sin descripción hasta P-067);
    - votar y comentar.

## Revisión: la descripción de la encuesta (Q9, 2026-12-17)

Va antes de terminar T16: Juan prueba contra dev la versión nueva.

- [x] **T17 (S)** Contrato y mapper: `pollSchema` suma `description` y `entities` (opcionales, P-067); `PollItem.description` con las menciones marcadas; `PollOption` pierde `description` y `PollVoting` deja de dibujarla. Tests: `mappers.test.ts` (con y sin descripción, menciones, sin el campo) y `poll-voting.test.tsx`. → PL-13
  - Hecho (2026-12-17): `toPollItem` recibe el lookup de menciones, como `toPostItem`; los resultados salen a `toPollResults`, que usa votar sin lookup. `mentionEntities` suma las encuestas y `getPoll` resuelve las menciones de la descripción como `getPost`. Sin `description` del backend, `null`. 1101 tests de feed, mocks, composer y perfil.
- [x] **T18 (S)** Mock: `POST /polls` acepta, guarda y devuelve `description` con sus `entities` (`extractEntities`); `422` con más de 2000. Tests: `fixtures.test.ts` y el caso `422`. → PL-16
  - Hecho (2026-12-17): la descripción se guarda sin espacios en los bordes; vacía, `null`. Las menciones salen de `extractEntities`, así que en modo mocks son links. `422` con más de 2000 o si no es texto. El ejemplo de la ruta trae una descripción con `#macro` en lugar de la de una opción. `src/mocks/README.md` suma `POST /polls`. 800 tests de mocks y feed.
- [x] **T19 (M)** Crear: `create-poll.schema.ts` (`description` hasta 2000, opciones sin descripción), la action manda `description` si tiene texto, y el editor suma la caja de la descripción con la barra de formato, las sugerencias y el contador. Se van el botón y el campo de la descripción de cada opción. Tests: `create-poll.schema.test.ts`, `create-poll.action.test.ts`, `poll-editor.test.tsx` (foco y teclado incluidos). → PL-05, PL-08
  - Hecho (2026-12-17): la caja de la descripción es la del cuerpo de un post (`BodyTabs` sin vista previa) con `FormatToolbar`, los atajos Ctrl/⌘ + B, I y K y `MentionField`. Sin el botón de emojis: la spec pide la barra de formato y las sugerencias. Rótulo oculto "Descripción (opcional)"; el placeholder dice que es opcional. Cuenta como algo escrito al salir. Los textos nuevos ya están en en, es y pt (T21 los revisa). 2919 tests.
- [x] **T20 (S)** Verla: `PollCard` con la descripción (6 líneas y "Ver más" en el feed, completa en la página) y `pollMetadata` con su texto plano. Tests: `poll-card.test.tsx`; la metadata, en el e2e de T22 (Server Component `async`, `testing.md`). → PL-13, PL-17, PL-20
  - Hecho (2026-12-17): la descripción va entre la pregunta y las opciones, con `PostMarkdown` y las clases del cuerpo de un post. `isLongBody` pasó a `lib/long-body.ts`, compartido con `PostCard`. La metadata usa `postExcerpt` (texto plano, 160 caracteres) y, si queda vacía, las opciones. Todo en el servidor: no suma JS. 520 tests de feed.
- [x] **T21 (S)** Textos en en, es y pt: el rótulo y el placeholder de la descripción; se borran los de la descripción de una opción. `TODO(i18n)` en es y pt, como T10. → PL-15
  - Adelantado en T19: `composer.poll.description.label` y `.placeholder` en los tres idiomas; se borraron `options.description`, `descriptionPlaceholder`, `addDescription` y `addDescriptionTo`. `errors.descriptionTooLong` sigue, ahora para la de la encuesta. La tarjeta no suma textos: "See more" y "See less" son los de un post (`feed.card`).
  - **TODO(i18n):** el rótulo y el placeholder en es y pt los escribió el asistente ("tú" y "você"), como los de T10: faltan aprobar por el PO antes del merge.
- [x] **T22 (M)** e2e `poll-create.spec.ts` con una descripción, en la tarjeta y en la página, y la `meta description` de la página; `performance.spec.ts`; `ui-reviewer`. → PL-05, PL-13, PL-15, PL-22
  - Hecho (2026-12-17): el e2e crea con una descripción con negrita y `#macro` y la verifica en la página (negrita, link al grupo, `meta description` en texto plano, axe) y en la tarjeta del grupo. 24/24 de `poll-create` y `poll-pie`. Pesos en `seo.md`: el Home, 239,9 KB; un grupo, 242,7; el perfil, 243,0; una encuesta, 240,0; crear post, 232,8.
  - `ui-reviewer`: el esqueleto de la encuesta no tenía la caja de la descripción (la página saltaba al llegar el editor); ahora tiene sus 154 px y la línea de ayuda. Debajo de la descripción va "Admite Markdown", como el cuerpo de un post. Quedan como estaban: el rótulo oculto (pendiente del PO desde T6) y la altura fija de la caja.
- [x] **T24 (S)** Encender la descripción (2027-01-01): el backend implementó P-067 el 2026-12-30. Sale el flag `POLL_DESCRIPTION_ENABLED` y la prop `withDescription`; el e2e `poll-create.spec.ts` publica con una descripción (negrita y `$BTC`) y la verifica en la página y en la meta descripción (PL-20). P-066 y P-067 pasan al contrato (E03) y a "Adoptado" en `proposals.md`. → PL-05, PL-08, PL-13, PL-20
- [ ] **T25 (S)** Probar a mano contra `dev` con la sesión de Juan: una encuesta con descripción y una mención, que la página y la tarjeta la muestren, y una de solo espacios que se guarde sin descripción. → PL-05

## Mapa criterio → test

| Criterio             | Test                                                                                    |
| -------------------- | --------------------------------------------------------------------------------------- |
| PL-01, PL-01b        | `format-tabs.test.tsx`, `submit-editor.test.tsx`, `e2e/submit.spec.ts`                  |
| PL-02 a PL-07, PL-12 | `poll-editor.test.tsx`, `create-poll.schema.test.ts`, `e2e/poll-create.spec.ts` (PL-05) |
| PL-08 a PL-10        | `create-poll.action.test.ts`                                                            |
| PL-11, PL-14, PL-17  | `e2e/poll-create.spec.ts`                                                               |
| PL-13                | `poll-card.test.tsx`, `mappers.test.ts`, `e2e/poll-create.spec.ts`                      |
| PL-14b               | `composer-placeholder.test.tsx`                                                         |
| PL-15, PL-22         | `e2e/poll-create.spec.ts` (axe), `performance.spec.ts`                                  |
| PL-16                | `src/mocks/fixtures.test.ts`                                                            |
| PL-18                | `poll-card.test.tsx`                                                                    |
| PL-19 a PL-21        | `poll-api.test.ts`, `e2e/poll-create.spec.ts`                                           |
