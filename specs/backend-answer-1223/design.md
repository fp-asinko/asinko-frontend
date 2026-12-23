# Adoptar la respuesta del backend del 2026-12-23 — Design

> **Estado:** aprobado con los requirements (Juan, 2026-12-23).

## 1. `best` (BA-01)

- Sin cambios de código. `comments-query.schema.ts` cae en `best` y `comments-api.ts` lo manda siempre, así que el orden por defecto del backend (`top`) no se usa nunca desde el front.
- Se corrige el comentario de `getCommentTree` ("sin orden, el del backend: el más viejo primero" pasa a decir `top`).
- `src/mocks/contract.smoke.ts` ya pide `sort=best` (`GET /api/v1/posts/:id/comments takes sort=best and q`). Se corre `pnpm api:smoke` y se anota el resultado en `proposals.md`.

## 2. Slug en CamelCase (BA-02 a BA-07)

- `create-group.schema.ts`: `GROUP_SLUG = /^[A-Za-z][A-Za-z0-9]{2,29}$/`. `SLUG_MIN` y `SLUG_MAX` no cambian. El comentario dice la regla del backend nueva (P-068).
- `slugify.ts`: en lugar de guiones, cada palabra empieza con mayúscula (Q2).
  - Se separa en palabras por lo que no es letra ni dígito, sin acentos.
  - La primera letra de cada palabra va en mayúscula y el resto queda como se escribió: "LatAm" sigue siendo `LatAm`.
  - Los dígitos del principio pasan al final: "2024 picks" da `Picks2024`.
  - Se corta en 30 sin partir nada más.
  - Sin ninguna letra ("2024"), da `''` y el campo queda para escribir a mano.
- `slugAlternatives`: las mismas terminaciones pegadas, sin guion (Q3).
- Los textos del error de formato (`createGroup.errors.slugFormat`) y la ayuda del campo, en en, es y pt: "De 3 a 30 letras o números, empezando con una letra. Sin espacios ni guiones."
- `group-slug.ts` no cambia: el `GET` por slug del backend compara sin mayúsculas, así que `groupone` da "ocupado" si existe `GroupOne`.
- `communitySlugSchema` (`[A-Za-z0-9_-]`) ya acepta mayúsculas. `community-route.ts` ya redirige a `page.path` cuando el slug de la URL no es el del backend, con 308 (BA-05).
- El mock de crear grupo (`src/mocks/communities.ts`) valida la regla nueva **o** la vieja, como el backend, y compara sin mayúsculas contra los grupos que ya existen.
- Los e2e de crear grupo crean slugs con un nombre único por test (`ed1db63`): pasan a CamelCase.

## 3. Notificaciones (BA-08, BA-09)

- `src/lib/api/contract/notifications.ts`: en la variante `comment` de `MENTION`, `parentContentType` y `parentContentId` pasan a `.optional()` (Q1).
- `to-notification.ts`: el link de una mención en un comentario usa los dos campos si vienen; si no, `target` (`kind`, `id`). Sin ninguno de los dos (el contenido se borró), no lleva a ningún lado, como hoy.
- El snapshot `docs/references/api/E07-notificaciones-y-mensajeria.md` se reemplaza entero por el del backend. `notifications.md` saca las notas de los tipos que se iban.

## 4. Widgets (BA-10 a BA-14)

- `src/lib/api/contract/widgets.ts`: `widgetListSchema` suma `updatedAt: z.iso.datetime().nullable()`. Es `null` en un grupo sin widgets guardados todavía; si el backend manda siempre un valor, el esquema lo acepta igual.
- `widgets-api.ts`: el mapper devuelve `{ updatedAt, widgets }`. La página del grupo pasa `updatedAt` al editor, y el editor lo manda en la action.
- `save-widgets.action.ts`: valida `ifUpdatedAt` (fecha ISO u omitida) y lo manda en el body. Los errores nuevos:
  - `WIDGETS_CONFLICT` → `communities.widgets.errors.conflict`;
  - `WIDGETS_NOT_SUPPORTED` → el error general.
  - `NOT_MODERATOR`, `TOO_MANY_WIDGETS` e `INVALID_WIDGET` ya están.
- El editor: con `conflict`, un aviso en la barra del editor (`role="alert"`) con **Recargar**, que pide la lista de nuevo (`router.refresh()`) y reemplaza la del editor. Lo editado queda hasta que se recarga (Q4).
- `src/mocks/handlers.ts`: `implemented: true` en el `GET` y el `PUT`. `src/mocks/widgets.ts` guarda `updatedAt` por grupo y responde `409 WIDGETS_CONFLICT` si `ifUpdatedAt` no coincide.
- `contract.smoke.ts`: un caso nuevo, `GET /api/v1/communities/Macro/widgets`, validado con `widgetListSchema` y cada ítem con `widgetSchema`.
- La subida de imágenes ya manda `communityId` (P-029, `upload-widget-image.action.ts`): no cambia.

## 5. Reddit (BA-15)

- `social-logins.tsx` deja solo Google. `RedditMark` sale de `brand-marks.tsx` si nadie más lo usa: ese módulo viaja en todas las páginas (`seo.md`), así que sacarlo resta peso.
- Se borran sus textos (`continueWith` con Reddit, si no se usa en otro lado) de en, es y pt, y se actualiza `specs/auth` (AU-12) con una nota.

## 6. Documentos

- `docs/references/api/responses/2026-12-23-backend.md`: la respuesta tal como llegó.
- `docs/references/api/respuesta-2026-12-23.md`: nuestra respuesta (BA-19).
- Notas en E01, E02 y E05 (BA-18). Por ejemplo, en E02: el slug en CamelCase, `topics` en las comunidades y los widgets; en E01: `signupProvider`, `identity`, `savedDisplayName`, `badges` e `interests`.
- `proposals.md`: las propuestas adoptadas salen de la lista de pendientes.
- `onboarding-necesidades.md` (BA-16), fuera del repo.

## 7. Riesgos

- **Que el `GET` de widgets real no tenga la forma del mock.** El smoke (BA-14) lo detecta antes de prender el `implemented`. Si falla, se ajusta el esquema y se avisa en la respuesta.
- **Peso:** el aviso de conflicto suma unas líneas al editor, que ya viene diferido; sacar `RedditMark` resta. No debería mover el tope.
