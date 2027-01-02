# Nuevo mensaje desde la bandeja — Design

> Acompaña a `requirements.md` (NM-01…NM-17). Cita `specs/direct-messages/design.md` (§ n) y anota solo lo nuevo. La app lo resolvió igual (`asinko-mobile` `specs/message-compose`, DNM-1 a DNM-7); lo que cambia es la ventana flotante y que la web pide por Server Actions, sin caché de cliente.

## Archivos

Todo en `features/messages`, que ya tiene la ventana y la conversación nueva.

| Archivo                          | Qué hace                                                                                      |
| -------------------------------- | --------------------------------------------------------------------------------------------- |
| `src/lib/text/fold.ts`           | `fold(texto)`: sin acentos ni mayúsculas. Hoy está copiado igual en cuatro lugares (DNM-3)    |
| `lib/match-person.ts`            | `matchesPerson(persona, q)` y `cleanQuery(q)` (DNM-3)                                         |
| `lib/messages-api.ts`            | `getFollowing(me, { q, cursor })`: una página de las personas que sigues, ya filtrada (DNM-2) |
| `actions/following.action.ts`    | `loadFollowing({ q, cursor })`: sin texto, una página; con texto, hasta 10 (DNM-3)            |
| `components/compose-view.tsx`    | El buscador, la lista, "Cargar más" y los estados (DNM-4)                                     |
| `components/person-row.tsx`      | Una fila: foto, nombre y `@username` (NM-06)                                                  |
| `components/messages-window.tsx` | La vista nueva, el lápiz y elegir a alguien (DNM-1)                                           |
| `components/inbox-view.tsx`      | "Nuevo mensaje" en la bandeja vacía (NM-03)                                                   |
| `src/mocks/handlers.ts`          | `following` con `q`, como P-081 (DNM-5)                                                       |

## DNM-1. La entrada y la vista

- **El lápiz** (`SquarePenIcon` de `lucide-react`) es un botón con `ICON_BUTTON`, como Atrás y ✕, en la cabecera de la lista, entre el título y ✕. Lleva `HoverHint` y `sr-only` "Nuevo mensaje" (NM-01). Solo con `list === 'inbox'`.
- **La vista es un estado más de la ventana.** Hoy hay `list` (bandeja o pedidos) y `conversation`. Se suma `composing: boolean`:
  - **Dos paneles:** `ComposeView` va en el panel derecho, en lugar de "Elige una conversación" o de la conversación abierta. La lista de la izquierda queda igual y sin fila marcada.
  - **Un panel y mobile:** `ComposeView` va en lugar de la lista, con Atrás (`back('inbox')`) y ✕ en su cabecera.
  - Abrir una conversación desde la lista, o cambiar a Pedidos, apaga `composing`.
- **Elegir a alguien** (NM-10) usa el mismo camino que Mensaje en el perfil: el efecto que hoy lee el `target` del store pasa a una función `openWith(target)`. `findConversationWith(userId)` devuelve la existente o `null`, y se abre `{ kind: 'existing' }` o `{ kind: 'new', target }` con `from: 'inbox'`, así Atrás vuelve a la bandeja. Mientras busca, el panel `busy` que ya existe. `ComposeView` no repite esa lógica: llama a `onPick(target)`.
- **El foco** (NM-04): el campo tiene `autoFocus` al montarse la vista. Al elegir, el foco sigue la regla de la ventana (la conversación pone el foco en su campo).
- **La bandeja vacía** (NM-03): `InboxView` recibe `onCompose` y su `EmptyState` suma el botón "Nuevo mensaje" (`Button` `secondary`, `size="sm"`). `emptyBody` cambia de texto en los tres idiomas (DNM-6); la clave es solo de la web.

## DNM-2. La fuente: a quién sigues

- `GET /api/v1/users/{userId}/following` con el id de `getViewer()`, nunca del navegador. Con `q` (P-081) si hay texto, y `cursor`, validado como en `follow-api.ts` (el mismo `cursorSchema`).
- Lo crudo es `paginatedSchema` suelto + `keepValidItems(items, userSummarySchema)`, como `getFollowList`: un ítem roto no tira la lista.
- **El DTO es `MessagesTarget`** (`lib/messages/messages-store.ts`: `userId`, `username`, `displayName`, `avatarUrl`), el mismo que abre una conversación nueva desde el perfil. `displayName` con `trim()` o `null`, y la foto con `allowedImageUrl`. Al navegador no llegan precisión, seguimiento ni favoritos.
- El orden es el del backend (Q2). **Por qué no `/search?type=user`:** Q1.
- **Los bloqueados** (NM-09) no llegan: en el backend, `PUT /users/{userId}/block/{targetUserId}` borra en la misma transacción el seguimiento en los dos sentidos (ver DNM-9), así que `following` nunca trae a alguien bloqueado, tampoco recién bloqueado desde la ventana. La web no suma nada.

## DNM-3. Buscar sin que el backend busque

- **`fold`** pasa a `src/lib/text/fold.ts` (`normalize('NFD')`, sin `\p{Diacritic}`, minúsculas). Lo usan `matchesPerson`, `feed/lib/highlight.ts`, `emoji-search.ts`, `lib/posts/paths.ts` y `mocks/search.ts`, que hoy tienen cada uno su copia idéntica (regla de tres). `slugify` y `suggest-username` no cambian: hacen otra cosa después.
- **`cleanQuery(q)`**: sin espacios en los bordes, sin un `@` al principio y hasta 100 caracteres (como P-081). **`matchesPerson({ username, displayName }, q)`**: `fold` del username o del nombre contiene `fold(q)`.
- **`getFollowing` filtra lo que llega** con `matchesPerson`: con P-081 no saca nada, sin P-081 saca lo que no coincide. El resultado es el mismo en los dos casos.
- **`loadFollowing({ q, cursor })`**, validado con zod (`q` hasta 200, `cursor` opcional):
  - **Sin texto:** una página y su `nextCursor`. "Cargar más" pide la siguiente, como la bandeja.
  - **Con texto:** recorre páginas mientras haya `nextCursor` y hasta **10 (200 personas)**, y devuelve todo lo que coincide con `more: boolean` (quedó `nextCursor` después de la décima). Sin "Cargar más" (NM-08). Recorrer en el servidor ahorra idas y vueltas al navegador; con P-081 casi siempre es un pedido.
  - Responde `{ items: MessagesTarget[], nextCursor: string | null, more: boolean }`.
- **En el navegador**: 200 ms entre la última letra y el pedido, con un `setTimeout`, como `search-panel` y `asset-search`. Cada pedido lleva un número; la respuesta que no es la del último se descarta (NM-07). Mientras llega la primera respuesta de un texto nuevo, la lista anterior queda atenuada (`aria-busy`), sin esqueleto, para que no salte en cada letra.

## DNM-4. La vista

- **Cabecera:** con un panel, Atrás, "Nuevo mensaje" (`h2`, `type-post-title`) y ✕; con dos, el título y ✕, como la conversación.
- **El buscador:** un `<form role="search">` con `<input type="search">` de 44 px, `text-base` (iOS no hace zoom), rótulo `sr-only` "Buscar a quien sigues" y el mismo texto de placeholder, con la lupa decorativa. Con las clases de `field-styles.ts`. `enterKeyHint="search"`; Enter no envía nada.
- **La lista:** una `<ul>` con scroll propio (`min-h-0 flex-1 overflow-y-auto`) y "Cargar más" al pie, como `InboxView`. Al cargar más, el foco va a la primera fila nueva (la misma regla de la bandeja, WCAG 2.4.3).
- **Una fila (`PersonRow`):** `<button>` de ancho entero, `min-h-12`, `UserAvatar` `md` (36, el de la bandeja: la web no tiene uno de 40) con `colorKey` por el username; el nombre en `type-ui font-semibold` y el `@username` en `type-meta text-muted-foreground`, cada uno `truncate`. Sin nombre, el `@username` arriba y nada debajo. `aria-label` "María Gómez, @maria" (`rowLabel`) o "@maria" (`rowLabelHandle`). `hover:bg-muted` y `tap`.
- **Estados** (las piezas de la bandeja):
  - cargando: tres filas de `Skeleton` en un contenedor `aria-busy` con "Cargando a quien sigues" `sr-only`;
  - sin seguir a nadie (sin texto y sin ítems): `EmptyState` con `noFollowingTitle` y `noFollowingBody`, y **sin el buscador**;
  - nadie coincide: un `<p>` con `noMatch` y `Announce` en la región `role="status"` de la vista (NM-13);
  - error: `EmptyState` con `errorTitle` y "Reintentar"; con texto, reintenta ese texto;
  - `more`: un `<p>` `type-meta text-muted-foreground` al pie.

## DNM-5. Mocks

- `GET /users/:userId/following` en `handlers.ts` suma `q`: filtra con `fold` sobre el username y el nombre **antes de paginar**, como haría P-081. Sigue `implemented: true`: con `API_MOCKS=missing` va el backend real, que ignora `q`, y el servidor de la web filtra igual.
- El usuario demo ya sigue a los perfiles con `isFollowedByViewer` (María entre ellos). La segunda página y el tope de 10 se prueban en `following.action.test.ts` con `getFollowing` mockeado, sin sumar fixtures.

## DNM-6. Textos

En `directMessages.compose`, en los tres idiomas:

| Clave                        | es                                        |
| ---------------------------- | ----------------------------------------- |
| `button`, `title`            | Nuevo mensaje                             |
| `searchLabel`, `placeholder` | Buscar a quien sigues                     |
| `rowLabel`                   | {name}, @{username}                       |
| `rowLabelHandle`             | @{username}                               |
| `loading`                    | Cargando a quien sigues                   |
| `noFollowingTitle`           | Todavía no sigues a nadie                 |
| `noFollowingBody`            | Solo puedes escribirle a quien sigues.    |
| `noMatch`                    | Nadie que sigues coincide con «{q}»       |
| `more`                       | Puede haber más: búscalo desde su perfil. |
| `errorTitle`                 | No pudimos cargar a quien sigues          |

Y `directMessages.inbox.emptyBody` pasa a "Escríbele a alguien que sigues con «Nuevo mensaje» o desde su perfil." `directMessages` ya está en `CLIENT_NAMESPACES`.

## DNM-7. Presupuesto de JS

`ComposeView` y `PersonRow` los importa `MessagesWindow`, que ya se carga diferido (§ 3 de `direct-messages`). `MessagesLauncher` no cambia: lo que viaja en todas las rutas es lo mismo. Igual se corre `e2e/performance.spec.ts` en T-05.

## DNM-8. `specs/direct-messages`

Su "Fuera de alcance" deja de decir "escribirle a alguien desde la bandeja" y apunta a este spec. DM-11 (la bandeja vacía) cita NM-03.

## DNM-9. Ajustes de la implementación

- **Los bloqueados los saca el backend (T-05, 2026-12-31).** El contrato de E01 no lo dice, pero el código de `dev` sí: el bloqueo es una transacción que crea el `UserBlock` y borra la membresía a los dos canales personales (`apps/web/src/app/api/v1/users/[userId]/block/[targetUserId]/route.ts`). Se descartó la lista en memoria de lo bloqueado en esta visita que preveía este diseño: no agregaba nada (KISS). El mock simula lo mismo: `following` deja fuera a quien el caller bloqueó en los mensajes.
- **El backend ignora `q` hasta P-081**: la ruta de `following` solo lee `cursor`. Sin cambios: el servidor de la web filtra (DNM-3).
- **El avatar es `md` (36 px)**, el de la bandeja: la web no tiene uno de 40.
- **Una cuenta propia del e2e** (sin perfil en los fixtures) sigue en el mock a quien el mock de mensajes la deja escribir: todos menos `macropilar` (`messagingFollows`). Antes, su `following` respondía `404`.
- **`FOLLOWING_PAGES_MAX` vive en `lib/match-person.ts`**: un archivo `'use server'` solo exporta funciones async y tipos (`server-actions.test.ts`).
- **Revisión de UI (T-05):** si la Server Action misma falla (se cae la conexión), la vista muestra el error con Reintentar y "Cargar más" su aviso en el lugar; si falla buscar la conversación al elegir, se abre la nueva, cuyo primer mensaje encuentra la existente (`POST` responde `200`). La píldora gris de la ventana pasó a `components/pill.ts`.
- **Escape desde el buscador** cierra la ventana con una sola pulsación (verificado en el e2e): el campo sigue siendo `type="search"`.
