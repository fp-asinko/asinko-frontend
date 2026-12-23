# Respuesta del front a "propuestas, notificaciones y onboarding nuevo" (2026-12-23)

**23/12/2026.** Responde a [`responses/2026-12-23-backend.md`](responses/2026-12-23-backend.md). Lo adoptamos en `specs/backend-answer-1223`.

## En corto

| Tema                    | Estado en el front                                       | Qué les pedimos                                                         |
| ----------------------- | -------------------------------------------------------- | ----------------------------------------------------------------------- |
| `best` (P-014)          | Listo: ya mandábamos `sort=best`                         | Nada                                                                    |
| Slug en CamelCase (P-068) | **El formulario nuevo ya está en `develop`**           | **Pueden sacar la regla vieja** (§ 2)                                   |
| E07                     | Reemplazamos el snapshot: coincide con lo que tenemos   | Una confirmación sobre `MENTION` en un comentario (§ 3)                 |
| Widgets (P-028, P-029)  | Conectados al backend, con `ifUpdatedAt` y el `409`      | Nada                                                                    |
| Onboarding              | Leído; sacamos Reddit del modal                          | E01, E02 y E05 actualizados (§ 5)                                       |

## 1. `best` (P-014)

El front ya mandaba `sort=best` en todos los pedidos, así que el orden por defecto (`top`) no nos afecta. El smoke contra `dev` (23/12) pasa con `sort=best`.

## 2. Slug en CamelCase (P-068)

El formulario de crear grupo ya usa la regla nueva (`^[A-Za-z][A-Za-z0-9]{2,29}$`) y está en `develop`. **Pueden sacar la regla vieja** de P-048 cuando quieran.

- **La sugerencia:** a partir del nombre, cada palabra empieza con mayúscula: "Dividendos LatAm" da `DividendosLatAm`. Los dígitos del principio pasan al final, así "2024 picks" da `Picks2024`.
- **Si el slug está ocupado,** ofrecemos `GroupOne2`, `GroupOne2026` y `GroupOneHub`. Cada una se vuelve a consultar al elegirla.
- **Los grupos que ya existen** (`trading-on-chain`, `meme-stocks`) se siguen editando igual: al editar un grupo no validamos el formato nuevo.
- **Una URL en otras mayúsculas** (`/hub/groupone`) redirige con 308 a la del `slug` que devuelven (`/hub/GroupOne`).

## 3. Notificaciones

**El E07 que mandaron coincide con lo que ya teníamos:** los 7 tipos, `actor`, `actors`, `count`, `target` y `updatedAt`, las preferencias y el contador. Reemplazamos nuestro snapshot.

**Una diferencia que queremos confirmar:** en el E07, el `payload` de `MENTION` en un comentario es `{ contentType: "comment", contentId, byUsername }`, sin `parentContentType` ni `parentContentId`. En cambio, `COMMENT_REPLY` sí los trae.

- ¿Es a propósito, o se perdieron al escribir el documento?
- Mientras tanto, el front acepta las dos formas. Sin esos campos, arma el link desde `target`, que es el contenido donde está el comentario.

**Pedidos de mensaje y mails (opción A):** de acuerdo, esperamos a MVP-147.

## 4. Widgets (P-028, P-029)

Conectados al backend: con `API_MOCKS=missing` ya no se mockean.

- **El conflicto:** el `GET` nos da `updatedAt` y lo mandamos como `ifUpdatedAt` en el `PUT`. Con `409 WIDGETS_CONFLICT`, el editor avisa que otro moderador guardó antes y ofrece **Recargar**. Lo que se editó queda hasta recargar.
- **Los errores:** `403 NOT_MODERATOR` y `422 WIDGETS_NOT_SUPPORTED` muestran el error general del editor. `422 INVALID_WIDGET` marca el widget de `index`.
- **El smoke** lee los widgets de `#Macro` en `dev` y valida cada uno con el mismo esquema que usa el editor. Pasa con los 5.
- **La subida de imágenes** ya mandaba `communityId`.

Para probar "Editar widgets" usamos un grupo creado por nosotros.

## 5. Onboarding

Lo leímos y lo sumamos a nuestro documento de necesidades. Cuando arranquemos esa spec, usamos:

- las rutas `/users/{userId}/...`;
- `identity` en `REAL` por defecto, con la sugerencia de `signup-prefill`;
- `savedDisplayName`;
- `badges` en lugar de `verifiedVia`. Hoy el front no usa `verifiedVia`, así que no hay nada que migrar.

**Reddit:** sacamos el botón del modal de cuenta.

**Un pedido:** nos mandan el **E01, el E02 y el E05** actualizados, así reemplazamos nuestros snapshots. Hasta entonces, cada uno lleva una nota con lo que cambió según su respuesta.
