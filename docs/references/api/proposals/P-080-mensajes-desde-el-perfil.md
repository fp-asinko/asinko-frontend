# P-080: Escribirle a alguien desde su perfil

**Pide:** web

**Estado:** propuesta (2026-12-30), sin mockear: el front funciona sin esto (`specs/direct-messages` design.md § 7 y § 10). Sin mandar.

**Endpoints:** `GET /api/v1/conversations?with=<userId>` y un campo nuevo en `GET /api/v1/profiles/:identifier`.

**Motivo:** el botón **Mensaje** del perfil abre la conversación con esa persona (DM-26, DM-27). Hoy al front le faltan dos datos:

1. **Cuál es la conversación con esa persona.** No hay forma de pedirla: el front recorre la primera página de la bandeja y la de los pedidos (20 cada una). Si la conversación está más atrás, se abre una nueva y la crea el primer mensaje (`POST /conversations` devuelve la existente, así que no se duplica, pero mientras tanto la ventana muestra una conversación vacía).
2. **Si esa persona te sigue.** Una conversación nueva con alguien que no te sigue llega como pedido. Sin el dato, el aviso es condicional: "Si @x no te sigue, tu mensaje le llega como pedido".

**Cambio:**

```
GET /api/v1/conversations?with=<userId>
200 { "items": [Conversation], "nextCursor": null }   // vacía si no hay una
```

- La misma forma que la bandeja: cero o un ítem. Incluye los pedidos, enviados y recibidos.
- `422` si `with` no es un uuid; `404` si la cuenta no existe.

```
GET /api/v1/profiles/:identifier
200 { ..., "viewerIsFollowedBy": boolean | null }   // null sin sesión o en tu propio perfil
```

- Con `viewerIsFollowedBy`, el front sabe si lo que mandes llega como pedido, y el aviso deja de ser condicional.

**Mientras tanto:** la primera página de la bandeja y de los pedidos, y el aviso condicional (`specs/direct-messages` design.md § 10).
