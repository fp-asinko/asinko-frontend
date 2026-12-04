# Centro de notificaciones — Design

> **Estado:** aprobado por el PO el 2026-12-03, con el punto de "sin leer" en azul (`--brand-dot`) y el número en negro (§ 5).
>
> **2026-12-03, después de verlo:** panel desde la derecha en vez de página (requirements Q1). Este documento ya lo describe así.

## 1. Dónde vive

Feature nuevo, `features/notifications/`:

| Archivo                                                         | Qué                                                                                                          |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `lib/notifications-api.ts`                                      | `server-only`. `getNotifications({ cursor, unreadOnly })`, `getUnreadCount()`, `markReadAs`, `markAllReadAs` |
| `lib/to-notification.ts`                                        | Esquema crudo a dominio: tipo, partes del texto y `href` (o `null`)                                          |
| `actions/`                                                      | `load-notifications` (una página, como datos), `mark-read`, `mark-all-read`                                  |
| `components/notifications-bell.tsx`                             | La campana (las dos barras): un botón que carga el panel al primer toque                                     |
| `components/notifications-sheet.tsx`, `notifications-panel.tsx` | El panel (`Sheet` de shadcn, `side="right"`), diferido                                                       |
| `components/notification-rows.tsx`, `notification-link.tsx`     | Las filas, dibujadas en el panel                                                                             |

- **Sin página:** el panel no tiene dirección (decisión del PO).
- El layout arma las dos campanas y se las pasa al shell (`bells`): los organismos no conocen el feature.
- **La action devuelve datos, no filas dibujadas.** Las filas llevan `NotificationLink`, un componente cliente que ninguna página importa. Next no puede mandarle al navegador un componente cliente que no está en su manifiesto, y la action fallaba con "Could not find the module … in the React Client Manifest". El panel, que ya es diferido, dibuja las filas.

## 2. Datos

- El esquema de un aviso es una unión discriminada por `type`. Antes de `keepValidItems` se sacan los tipos desconocidos (NC-08).
- El id y el cursor se validan antes de la red.
- **Destino (NC-12):**
  - `postPath` necesita el título para el slug. Sin título, `/post/{id}` redirige (308) al completo. Esa redirección conserva `#comment-{id}` solo en una carga completa (verificado en `e2e/notifications.spec.ts`). Con el clic del panel, que navega del lado del cliente, el `#` se pierde: lo vio el PO contra `dev` el 2026-12-04. Por eso, mientras el aviso no traiga `target.title` (P-056), `getNotifications` pide `GET /posts/:id` una vez por post. Si ese pedido falla, el link queda como `/post/{id}`: abre el post, pero sin el comentario.
  - Tesis: `thesisPath(id)`. Con un comentario, hace falta el lado: se pide `GET /comments/{id}` **solo para esas filas** y se agrega `?side=contra` si corresponde. Si falla, va a la tesis sin lado. Con P-056 se saca.
  - Los `byUsername` y símbolos se codifican (`communityPath`).

## 3. La campana

- El layout pide `getUnreadCount()` dentro de un `Suspense` cuyo `fallback` es la campana sin número. Solo con sesión.
- El layout no se vuelve a dibujar en una navegación del cliente. Por eso `UnreadBadge` (cliente, mínimo) recibe el número inicial y pide `GET /api/notifications/unread` (Route Handler propio: el navegador sigue sin hablar con el backend) al cambiar la ruta o volver a la pestaña, una vez por minuto como máximo.
- Va en `components/organisms/app-shell/`: recibe el número y la URL, no conoce el feature. Hay dos campanas (superior e inferior) y un solo pedido.
- Marcar como leído avisa con un evento de `window`, que ajusta el número sin otro pedido.
- El Route Handler responde `{ count }` con `Cache-Control: private, no-store`, y 0 sin sesión.
- Las filas pueden hidratarse antes que la campana: `seedUnread` no pisa lo que la persona ya abrió o marcó.
- **Presupuesto:** entró. Las marcas de Instagram y X dejaron de viajar en todas las páginas (−1,1 KB); la campana con su panel diferido sumó cerca de 1 KB. El perfil quedó en 240,70 KB y un grupo en 240,57.

## 4. Marcar como leído

- Abrir un aviso con link cierra el panel (`ReadScope.onLeave`).

- `NotificationLink` es un `Link` normal: funciona con clic del medio y sin JavaScript. Al activarlo llama a la action sin esperarla. La navegación no la cancela (verificado en el e2e: el servidor lo sabe al volver).
- No se marca con un `GET`: la precarga de links los marcaría solos.
- Un aviso sin destino es un botón que solo lo marca.

## 5. Interfaz

- Fila del prototipo: punto, círculo con el ícono (o la foto, con P-056), texto, detalle opcional y hora. Mínimo 44 px de alto.
- Colores, solo tokens que existen. El prototipo usa un azul tenue para lo no leído; acá va `bg-surface` con el punto `--brand-dot`, porque el design system reserva el azul para el punto del logo, las menciones y la convicción. El punto es un uso más del azul, aprobado por el PO el 2026-12-03 (se anota en `design-system.md`).
- Globo del número: `bg-primary` con `text-primary-foreground`, no el rojo del prototipo, que acá significa error.
- Entrada con `stagger`, como el feed.
- Textos en el namespace `notifications`, con `t.rich` para el username. Del lado del cliente, solo lo que usan los componentes cliente.

## 6. Propuestas al backend

P-054 y P-055 están reservadas por `specs/thesis-resolution-vote` (sin integrar).

- **P-056, qué muestra un aviso:** en cada ítem, `actor: { username, displayName, avatarUrl } | null` y `target: { kind, id, title, assetSymbol, side, excerpt } | null`. Opcionales.
- **P-057, `THESIS_UPDATE` también a quienes respondieron "¿Se cumple?"**, una vez por persona.

## 7. Seguridad y privacidad

- Las actions validan el id, exigen sesión y toman el `userId` de ahí. Un aviso ajeno da 403 en el backend.
- Al cliente le llega la fila ya dibujada, no el `payload`.
- Nada de usernames ni textos en Sentry.

## 8. Mocks

Las cuatro rutas, con `implemented: true` y fixtures de cada tipo, leídos y sin leer, dos páginas, uno de tipo desconocido y algunos con P-056.

## 9. Límites conocidos

- Tocar un aviso antes de que la página se hidrate navega igual, pero no lo marca: queda sin leer.
- El Route Handler no pasa por el proxy, que es quien renueva la sesión: con el token vencido responde 503 y la campana conserva su número hasta la siguiente navegación.
