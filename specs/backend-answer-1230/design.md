# Adoptar la respuesta del backend del 2026-12-30 — Design

> **Estado:** aprobado con los requirements (Juan, 2026-12-31).

## 1. Cuentas borradas en los esquemas (BR-01)

- `deleted: z.boolean().optional()` en las formas crudas de una persona:
  - `userSummarySchema` (`src/lib/api/contract/users.ts`). Lo usan el `creator` de posts, encuestas y tesis, el `author` de los comentarios, la búsqueda (`searchUserSchema`) y las listas de seguidores y seguidos.
  - `person` de `notifications.ts` (`actor` y `actors`).
  - `communityMemberSchema` y `suggestedUserSchema` (`communities.ts`).
  - El `author` de `thesisUpdateSchema` (`content.ts`), aunque la web no lo muestra: así no se descarta un ítem si llega.
- **Opcional** porque los mocks viejos y las rutas en `missing` no lo mandan; sin el campo es `false`. `conversationSchema` ya lo tiene obligatorio (E07) y no cambia.

## 2. El autor de un contenido (BR-02)

- `Author` (`feed.types.ts`) suma `deleted: boolean`. `toAuthor` (`mappers.ts`) y el mapper de comentarios (`comments-api.ts`) lo llenan.
- Con `deleted`, el mapper ya no deja pasar los datos de la cuenta: `username`, `path` y `handle` en `null`, sin `displayName`, `avatarUrl` ni `accuracyRate`. Así el `del_…` no puede llegar a un componente cliente (`security.md § 4`: DTOs mínimos). Es lo mismo que hace `to-conversation.ts` con los mensajes.
- Los componentes que dibujan un autor (la cabecera de la tarjeta, el comentario, la cabecera del detalle, la tarjeta al pasar el mouse) reciben `Author` con `path: null`:
  - en lugar del nombre, "Deleted account" (`feed.card.deletedAccount`, en los tres idiomas);
  - en lugar de la foto, el `UserAvatar` neutro sin iniciales;
  - sin link y sin la tarjeta al pasar el mouse.
- `Author` cambia de forma, así que TypeScript marca cada lugar que usaba `username` como `string`. Cada uno se resuelve con el caso borrado.
- El texto es nuevo y no se reusa `directMessages.inbox.deleted`: cada namespace viaja solo a lo que lo usa (`client-messages.ts`).

## 3. Las listas de personas (BR-03)

- Cada mapper de lista descarta las filas con `deleted: true`: `members-api.ts`, `follow-api.ts`, `interests-api.ts`, la búsqueda de personas y las sugerencias del onboarding.
- Se descarta **después** de `keepValidItems`, como un filtro de negocio. No es un ítem mal formado: no se reporta a Sentry.
- Una página puede quedar con menos de 20 filas. "Cargar más" sigue funcionando porque depende de `nextCursor`, no del largo.

## 4. Los avisos (BR-04, BR-07)

- `toNotification` (`to-notification.ts`):
  - **El actor:** con `actor.deleted`, `actor: { deleted: true }` en lugar de `username` y `avatarUrl`. La fila dice "Deleted account" (`notifications.deletedAccount`) sin foto.
  - **Los otros:** `others` saca a los `deleted`. El número de "y {count} más" lo da el backend (`count`) y no cambia.
  - **El destino:** `hrefOf` no arma el link a un perfil con un actor borrado, así que un `NEW_FOLLOWER` queda sin `href`, como hoy un aviso sin `target`. Los que llevan a un contenido siguen llevando.
  - `usernameOf`, que tomaba el nombre del `payload` cuando el actor venía `null` en una cuenta borrada, ya no aplica a ese caso. Queda para los avisos viejos que todavía lo traen así.
- **El tipo nuevo:** `GROUP_OWNERSHIP_RECEIVED` es una variante más de la unión de `notifications.ts`, con `payload: { communityId, communitySlug, communityName }` y `actor`/`target` en `null`. Lo nuevo es `kind: 'groupOwnership'`, con el texto de Q5, el ícono `Users` de lucide y el link a `communityPath('group', communitySlug)`. `communitySlug` se valida con `communitySlugSchema`: si no cumple, el aviso no lleva a ningún lado.

## 5. Las preferencias (BR-08)

- `PREFERENCE_TYPES` (`notifications.types.ts`) suma `groupOwnership`, y `BACKEND_TYPE` lo traduce a `GROUP_OWNERSHIP_RECEIVED`. El nombre de Q6 va en `notifications.preferences.types.groupOwnership`.
- Su explicación, que Q6 no fijó, va con el mismo `TODO(i18n)`: "When a group passes to you because the person who ran it deleted their account." / "Cuando un grupo pasa a ti porque quien lo administraba borró su cuenta." / "Quando um grupo passa para você porque quem o administrava excluiu a conta." Va en el grupo Actividad. El mock lo prende en los tres canales: el backend no dijo sus valores por defecto.
- Si el backend todavía no lo manda en un ambiente, la fila no aparece: ya es así para cualquier tipo que falta (`preferences-api.ts`).

## 6. El perfil de una cuenta borrada (BR-05)

- La página de perfil ya da 404 con un `NOT_FOUND`. Suma el caso de una cuenta con `status: 'DELETED'` (`userSchema` ya lo acepta): `notFound()`.
- Un username que empieza con `del_` no se pide al backend: `invalidInput`, sin gastar un pedido (`api-integration.md § Validar antes de la red`). El backend lo reserva (`422 USERNAME_RESERVED`), así que ninguna cuenta viva lo tiene.

## 7. `onboardingAnsweredAt` (BR-10)

- No había una extensión aparte: el mock de `GET /users/:userId` ya tenía `implemented: true` y suma el campo solo con `API_MOCKS=true`. Con `missing` ya iba al backend real, que ahora lo manda. Cambian los comentarios del esquema y del mock (corregido al implementar).
- El campo sigue opcional en `userSchema`: un ambiente que todavía no lo manda esconde "Answer 3 questions", como hasta hoy.
- `answers-pending-api.ts` no cambia.

## 8. Mocks (BR-06, BR-09)

- `src/mocks/fixtures/`: una cuenta borrada (`del_7f3a2c91`, `deleted: true`, sin foto) con:
  - un post en `#Macro`;
  - un comentario en el post de ejemplo del detalle;
  - un `NEW_FOLLOWER` y un `COMMENT_REPLY` en los avisos del demo;
  - una fila en los seguidores del demo, que la web descarta.
- Un `GROUP_OWNERSHIP_RECEIVED` en los avisos del demo, y los ocho tipos en las preferencias.
- `fixtures.test.ts` ya valida cada handler contra su esquema: cubre lo nuevo sin código extra.

## 9. El backend de desarrollo (BR-11, BR-12)

- `.env.example`: `API_BASE_URL` de desarrollo y su comentario.
- `src/mocks/contract.smoke.ts` y `vitest.smoke.config.mts` (que también fijaba el default, corregido al implementar): el default de `API_SMOKE_BASE_URL` pasa a la dirección `-git-dev-`. Resultado del 2026-12-31: 23 de 23.
- `api-integration.md § Configuración` y `§ Smoke tests`: la dirección nueva, que `asinko-app-web.vercel.app` es producción y que la API y Supabase van juntos por ambiente.
- `launch-0104/tasks.md`: T-13 hecha; `status.md` la saca de "Qué espera de afuera".
- `contract.smoke.ts` suma una verificación: el `creator` de los posts del feed valida con `deleted` presente.

## 10. Documentos (BR-13, BR-14)

- `docs/references/api/responses/2026-12-30-backend.md`: la respuesta tal como llegó.
- Los snapshots de E01 (usuario, `onboardingAnsweredAt`, `del_` reservado, `DELETE` con `newOwners`), E07 (el tipo nuevo, el `actor` de una cuenta borrada): una nota en cada uno, hasta que el backend mande su versión. `deleted` en las personas va en la nota de E01: el snapshot no tiene `entities.md`.
- `proposals.md`: P-074 y P-076 pasan a "Adoptado por el front" (P-076 solo en lo que lee la web); se actualiza la línea de "Actualizado el".
- `docs/references/api/respuesta-2026-12-30.md`: nuestra respuesta.

## 11. Riesgos

- **Algún lugar que dibuja una persona por fuera de `Author`** (por ejemplo, el ranking del cuestionario o la lista de los que votaron). La búsqueda de `userSummarySchema` y `username` en `src/features` los encuentra; los que no pasan por `toAuthor` se resuelven igual que en § 2.
- **Peso:** cambian mappers del servidor y suma un texto por namespace. No debería mover el tope.
- **Que producción mande `deleted` con otra forma.** BR-12 lo verifica contra desarrollo antes del merge.
