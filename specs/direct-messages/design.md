# Mensajes directos — Design

> Acompaña a `requirements.md` (DM-01…DM-32). Contrato: `docs/references/api/E07-notificaciones-y-mensajeria.md` § `/conversations`.

## 1. Piezas

Un feature nuevo, `src/features/messages/`:

| Archivo                                              | Qué es                                                                                                                                                                                                                                                                                   |
| ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `lib/messages-api.ts`                                | `server-only`. `getConversations`, `getRequests`, `getConversation`, `getMessages`, `openConversation`, `sendMessage`, `markRead`, `acceptRequest`, `declineRequest`, `getMessagesUnread`. Valida los ids (uuid) y el cursor antes de la red.                                            |
| `lib/to-conversation.ts`                             | Mappers de lo crudo a dominio (§ 2).                                                                                                                                                                                                                                                     |
| `lib/answer-messages-unread.ts`                      | La respuesta de `GET /api/messages/unread` (§ 4).                                                                                                                                                                                                                                        |
| `actions/*.action.ts`                                | Server Actions: `load-inbox`, `load-requests`, `load-conversation` (la conversación y su primera página), `load-older`, `load-newer`, `send-message`, `mark-read`, `accept-request`, `decline-request`, `open-conversation-with` y `block-user`. Todas validan con zod y leen la sesión. |
| `schemas/message.schema.ts`                          | `messageBodySchema`: de 1 a 2000 caracteres sin contar los espacios de los bordes. Sus errores son claves.                                                                                                                                                                               |
| `components/messages-launcher.tsx`                   | Cliente, **lo único que viaja en todas las rutas**: el botón con su número, que carga la ventana al primer uso y escucha el abridor (§ 3).                                                                                                                                               |
| `components/messages-window.tsx`                     | Diferido. Su marco: flotante en desktop y pantalla completa en mobile. Alterna entre las vistas.                                                                                                                                                                                         |
| `components/inbox-view.tsx`                          | La bandeja y los pedidos (DM-08…DM-11).                                                                                                                                                                                                                                                  |
| `components/conversation-view.tsx`                   | Cabecera, aviso, mensajes y el pie: campo, botones del pedido o un aviso (DM-12…DM-25).                                                                                                                                                                                                  |
| `components/message-bubble.tsx`                      | Un mensaje: su texto con los links (§ 5), su hora y su estado de envío.                                                                                                                                                                                                                  |
| `components/message-composer.tsx`                    | El campo, Enviar y el contador (DM-18).                                                                                                                                                                                                                                                  |
| `components/block-dialog.tsx` y `decline-dialog.tsx` | Las dos confirmaciones (`AlertDialog`, DM-24, DM-28).                                                                                                                                                                                                                                    |
| `hooks/use-conversation.ts`                          | El estado de una conversación: los mensajes, los anteriores, los nuevos, los enviados que esperan, y el marcado como leído.                                                                                                                                                              |
| `messages.types.ts`, `index.ts`                      | Los tipos de dominio, y lo que usa el layout.                                                                                                                                                                                                                                            |

Fuera del feature:

- **`src/lib/messages/messages-store.ts`.** Un store chico, como `lib/notifications/unread-store.ts`, con el número de no leídos, si la ventana está abierta (de eso depende el ritmo de DM-03) y el **abridor**: `openMessages()` y `openConversationWith({ userId, username })`. Vive en `lib/` porque lo usan dos features: `messages` y el botón del perfil en `communities`, que no se importan entre sí (`structure.md`).
- **`src/app/api/messages/unread/route.ts`.** La Route Handler del número.
- **`SiteHeader`** recibe un `messages?: ReactNode` y lo dibuja en dos lugares: al lado de la campana desde `md`, y al lado de la lupa en mobile (DM-01). El layout lo arma solo con sesión, igual que `bellsOf`.
- **El botón Mensaje del perfil** es `features/communities/components/message-button.tsx`. Se muestra cuando seguís a esa persona: la membresía del servidor (`viewerMembership`) combinada con `useJoined()`, el mismo cálculo que hace Seguir, así que aparece y desaparece en la misma visita (DM-26).

## 2. Dominio

```ts
type ConversationPerson = {
  id: string
  username: string | null // null si la cuenta fue borrada
  displayName: string | null
  avatarUrl: string | null
  deleted: boolean
}

type Conversation = {
  id: string
  other: ConversationPerson
  request: 'sent' | 'received' | null
  lastMessage: { body: string; mine: boolean; at: string } | null
  unread: number
  mutual: boolean
  lastAt: string | null
}

type Message = { id: string; body: string; mine: boolean; at: string }
type MessagePage = { items: Message[]; nextCursor: string | null } // de más viejo a más nuevo
```

- `mine` lo calcula el mapper comparando `senderId` con el id de la sesión. El id de la otra persona nunca se compara en el cliente.
- Al dominio no llegan `senderId`, `conversationId` ni `createdAt` de la conversación.
- La API manda los mensajes del más nuevo al más viejo. El mapper los da vuelta para dibujarlos, y el cursor sigue siendo el de la página siguiente, es decir los anteriores.
- Una lista con un ítem mal formado se queda con los válidos (`keepValidItems`).

## 3. La ventana

- **Montaje.** `MessagesLauncher` está en la barra, así que vive en el layout y no se desmonta al navegar: la ventana sigue abierta en la misma conversación (DM-05). La ventana se carga con `next/dynamic` (`ssr: false`) la primera vez que alguien toca el ícono o llama al abridor (DM-31).
- **Las dos barras.** El header dibuja dos `MessagesLauncher`, uno para cada tamaño de pantalla. Comparten el store, así que la ventana es una sola: la monta el primer launcher que se usa, y el estado abierto o cerrado vive en el store.
- **Desktop (`md` en adelante).** Un panel fijo abajo a la derecha, de `w-96` y `h-[min(600px,calc(100dvh-5rem))]`, con borde y `shadow-float`. Es la cuarta superficie que flota, y entra en la excepción de sombras de `design-system.md` (hay que sumarla ahí). Es `role="dialog"` **no modal**, con `aria-label="Mensajes"`:
  - no atrapa el foco, y la página de atrás se sigue usando (DM-04);
  - Escape cierra si el foco está adentro;
  - el foco va al primer control al abrir y vuelve al launcher al cerrar.
- **Mobile.** El mismo contenido, en un `Dialog` modal a pantalla completa (`inset-0`, con alturas en `dvh` y las áreas seguras): atrapa el foco y la página de atrás no se usa (DM-06). En los dos tamaños es el mismo árbol de React. Lo que cambia es el contenedor, según `matchMedia('(min-width: 768px)')`, que se lee al abrir y se escucha mientras está abierta. Así lo hacen otros componentes; no hay un hook común.
- **Vistas.** Un estado local: `{ view: 'inbox' } | { view: 'requests' } | { view: 'conversation', id } | { view: 'new', userId, username }`. `new` es una conversación vacía:
  - se crea con `openConversation` recién al mandar el primer mensaje, porque la bandeja solo lista conversaciones con mensajes;
  - si `POST /conversations` devuelve una que ya existía (`200`), se pasa directo a esa.
  - El abridor del perfil (DM-27) primero pregunta con `open-conversation-with`. Esa action no crea nada: busca en la bandeja si ya hay una conversación con esa persona, y si no la hay, devuelve `new`.
- **Movimiento.** Abre con `animate-fade-up` (200 ms) y cierra con un fade de 150 ms, como el resto (`design-system.md` § Movimiento). Pasar de la bandeja a una conversación no se anima.

> **Duda para el backend:** no hay un endpoint para "la conversación con X". `open-conversation-with` recorre la primera página de la bandeja. Si la conversación no está ahí, `POST /conversations` la devuelve igual con `200` al mandar el primer mensaje, así que nunca se duplica. Proponer `GET /conversations?with=<userId>` queda anotado en § 7.

## 4. Mensajes nuevos

- **El número.** `GET /api/messages/unread` (Route Handler propia, como `/api/notifications/unread`) devuelve `{ count, messages }`:
  - `count = conversations + requests` es lo que dibuja el ícono;
  - `messages` le sirve a la conversación abierta para saber si llegó algo;
  - sin sesión devuelve `{ count: 0, messages: 0 }`, y si el backend falla, un `503`.
  - Con `Cache-Control: private, no-store`, como la de la campana. **Sin ETag** (ajuste del 2026-12-29, § 10): reenviar `If-None-Match` al backend pedía un resultado nuevo en `ApiResult`, que usa toda la app, para ahorrar una respuesta de tres números.
- **Ritmo (DM-03).** El store programa un `setTimeout`:
  - 5 s con la ventana abierta;
  - 60 s con la ventana cerrada;
  - nada con `document.hidden`, y una consulta al volver a la pestaña y al cambiar de ruta, como la campana.
- **La conversación abierta.** Cuando la Route Handler dice que `messages` subió, `use-conversation` llama a `load-newer`, que pide la primera página y suma los mensajes que todavía no tiene (los compara por `id`). Después marca la conversación como leída (DM-14), y eso hace bajar el número.
- **La bandeja abierta.** Se vuelve a pedir cuando cambia `count`.
- **Por qué no un timer por conversación:** con el número alcanza para saber que llegó algo, y es una respuesta de tres números. Sin mensajes nuevos no hay ningún pedido de mensajes.

## 5. Mensajes y links

- **El texto de un mensaje** se parte en segmentos de texto y de link con una función pura, `splitLinks(body)` (`lib/split-links.ts`, con tests). Cada segmento es un elemento de React. Nunca se arma HTML (`security.md` § 1).
- **Links.** Se detecta `https?://` seguido de lo que no sea espacio, y se le sacan los signos de puntuación del final. Pasa por `new URL()`, y lo que no valida queda como texto.
  - Cada link se dibuja `<a target="_blank" rel="noopener noreferrer nofollow ugc">` y muestra el dominio real cuando el texto es una URL larga.
  - No se usa Markdown: un mensaje es texto plano.
- **Las líneas** se respetan (`whitespace-pre-wrap`, `break-words`).
- **Burbujas.**
  - Las tuyas: `bg-primary text-primary-foreground`, a la derecha.
  - Las de la otra persona: `bg-surface`, a la izquierda.
  - `rounded-2xl`, con un máximo del 80 % del ancho.
  - Para el lector de pantalla, cada una dice "Vos" o "@x", el texto y la hora: un `sr-only` antes del texto.
- **Fechas.** Un separador por día ("Hoy", "Ayer" o la fecha) y la hora en cada mensaje, con `useFormatter` y la zona del lector (`specs/local-time`).
- **Lista.** `role="log"` con `aria-live="polite"` (DM-29). Los mensajes que se cargan al subir no se anuncian: entran fuera del log, o con `aria-busy` mientras cargan.

## 6. Presupuesto de JS

- **En todas las rutas** viaja `MessagesLauncher` (el botón, su número y el store), más la entrada de la ventana diferida en el manifiesto. Estimado: entre 0,4 y 0,6 KB, igual que la campana.
- **El margen hoy es 0,3 KB en `/quiz`** (`seo.md`). Para no pasarlo:
  1. El número de los mensajes se dibuja con el `UnreadBadge` que ya existe, generalizado para recibir su store por props, en vez de escribir otro.
  2. El store comparte el timer y el `visibilitychange` con `unread-store`. Los dos pasan a `lib/unread-poll.ts`: una sola consulta en un solo ciclo, pero cada uno con su ruta.
  3. `MessagesLauncher` no importa nada de `next-intl` que no esté ya en el shell.
- Se mide con `e2e/performance.spec.ts`. **Si igual pasa los 206 KB, se para y se le pregunta al PO** (el tope nunca se sube sin él), con el número medido en mano.

## 7. Estados y errores

| Caso                                                                              | Qué se ve                                                                                            |
| --------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| La bandeja no carga                                                               | `StatusMessage` con "Reintentar", adentro de la ventana                                              |
| La conversación no existe (`404`)                                                 | "Esta conversación ya no está disponible" y volver a la bandeja                                      |
| Envío con `REQUEST_PENDING`, `BLOCKED`, `RECIPIENT_UNAVAILABLE` o `NOT_FOLLOWING` | El aviso de DM-20 en lugar del campo. El mensaje que se intentó mandar queda marcado como no enviado |
| Envío con `RATE_LIMITED` o un error inesperado                                    | El mensaje queda con "No se envió · Reintentar" (DM-19), y el campo sigue                            |
| Sin sesión (`401`)                                                                | No pasa en la práctica, porque no hay ícono. Si pasara, se abre el modal de cuenta (`useAuthGate`)   |
| Aceptar o rechazar con `404`                                                      | El pedido ya no está: se saca de la lista con un toast "Este pedido ya no está"                      |

- **Las claves** viven en `messages/*.json`, en el namespace `directMessages`, que se suma a `CLIENT_NAMESPACES`. Los códigos nuevos del backend (`NOT_FOLLOWING`, `REQUEST_PENDING`, `RECIPIENT_UNAVAILABLE`, `BLOCKED`) se suman a `api.errors` si no están.
- **Para proponerle al backend, sin bloquear este spec:**
  - `GET /conversations?with=<userId>`, para que el botón del perfil no tenga que recorrer la bandeja (§ 3);
  - `viewerCanMessage` en el perfil.
  - Se anotan en `proposals.md` al implementar, si siguen haciendo falta.

## 8. Mocks

- **Las rutas de `/conversations`** se registran en `src/mocks/handlers.ts` con `implemented: true`, porque el backend ya las tiene. Se mockean solo con `API_MOCKS=true` (CI y desarrollo sin backend).
- **Fixtures** (`src/mocks/messages.ts`, con `mockId(12, n)`):
  - el usuario demo con tres conversaciones: maria, mutua y con mensajes sin leer; quant, no mutua y con un link; una cuenta borrada;
  - un pedido recibido;
  - un pedido mandado y pendiente.
- **El mock simula** las reglas de DC-08 (`NOT_FOLLOWING`, `REQUEST_PENDING`, aceptar que sigue al remitente), `RATE_LIMITED` a partir del mensaje 31 en un minuto, y la paginación de 20 conversaciones y de 50 mensajes.
- **`fixtures.test.ts`** valida cada respuesta contra su esquema, y `pnpm api:smoke` suma el `liveExample` de `GET /conversations` y de `unread-count`.

## 9. Accesibilidad

- **El launcher** es un `<button aria-haspopup="dialog" aria-expanded>` con `HoverHint` ("Mensajes"), igual que la campana. Su área es de 40 px en desktop y 44 px en mobile.
- **Las filas de la bandeja** son botones con su nombre accesible armado del contenido: "maria, Vos: dale, 10:02, sin leer".
- **El campo** es un `<textarea>` con rótulo visible para el lector ("Escribí un mensaje a @x"), en `text-base` para que iOS no haga zoom. Sus avisos quedan unidos con `aria-describedby`.
- **Con reducir movimiento**, las entradas se cortan, como el resto (regla global).

## 10. Ajustes de la implementación

- **Sin ETag (T-02, 2026-12-29).** El número se pide sin `If-None-Match`. El ahorro es del backend y es chico; si hace falta, se suma después sin cambiar nada de la UI.
- **Las conversaciones no tienen `liveExample`:** piden sesión, y `pnpm api:smoke` corre sin una (como `GET /users/me`). Se verifican contra dev a mano en T-13.
- **Sin `lib/unread-poll.ts` (T-05).** La campana no tiene un timer: pregunta al cambiar de ruta y al volver a la pestaña, como mucho una vez por minuto. No había un ciclo para compartir. Los mensajes tienen su propio store con su timer (`lib/messages/messages-store.ts`), y lo que se comparte es el dibujo del número: `UnreadBadgeView`, que también usa la campana.
- **El primer número lo pide el navegador** al montar el ícono, sin un número del servidor como la campana. Así el layout no espera otro pedido al backend, y el número aparece apenas responde la Route Handler.
- **Los errores de las acciones se traducen en `directMessages.errors` (T-08).** El namespace `api` no llega al navegador; la ventana tiene sus textos para los códigos que explica (`REQUEST_PENDING`, `BLOCKED`, `RECIPIENT_UNAVAILABLE`, `NOT_FOLLOWING`, `RATE_LIMITED`) y uno genérico para el resto (`features/messages/lib/error-text.ts`).
- **El aviso anti-scam espera a la conversación (DM-17, DM-27).** Al escribirle a alguien desde su perfil, el front no sabe si te sigue ni si es un contacto mutuo hasta que existe la conversación. Mientras tanto, el aviso es condicional: "Si @x no te sigue, tu mensaje le llega como pedido". Desde el primer mensaje, el aviso anti-scam o el de pedido pendiente.
- **La ventana es el `Dialog` de shadcn** con `modal={false}` en desktop y `overlay="none"`, un valor nuevo del `DialogContent` (cambio `asinko:` en `components/ui/dialog.tsx`, con su test).
- **El tope del presupuesto pasó a 207 KB (T-06, 2026-12-29).** Con el ícono, un grupo medía 205,98 KB (205,39 en `develop`): sin margen para el botón "Mensaje". Lo decidió Juan; falta que lo confirme el PO (`seo.md § Performance`).
- **El estado del mock vive en `globalThis` (T-12).** Next arma la Route Handler del número aparte de las páginas y sus Server Actions, cada una con su copia de `src/mocks/messages.ts`: leer una conversación no bajaba el número. Con un solo `Map` por proceso, lo comparten.
- **Dos paneles desde `lg`, como Reddit (Juan, 2026-12-30).** Con un solo panel, la ventana cambiaba de alto al pasar de la lista a una conversación, o quedaba vacía con pocas conversaciones. Desde `lg` mide 720 × 600 px (menos si la pantalla no alcanza): la lista a la izquierda, con la conversación abierta marcada (`aria-current`), y la conversación a la derecha, sin botón para volver. Entre `md` y `lg` no entran dos paneles: queda uno de 384 px con el mismo alto fijo. Mobile no cambia. Al salir de una conversación (rechazo, bloqueo o una que ya no existe), la lista se pide de nuevo.
