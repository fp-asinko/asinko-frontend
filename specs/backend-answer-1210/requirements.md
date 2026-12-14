# Adoptar la respuesta del backend del 2026-12-10 — Requirements

> **Estado:** aprobado por el PO el 2026-12-12 ("si"), con las recomendaciones de Q1 a Q6.
> **Fuente:** `docs/references/api/responses/2026-12-10-backend.md` (respuesta a `notifications.md`, P-061, y a P-054, P-056, P-057 y P-058 de `proposals.md`). Contrato al día en `financeshowoff-design-docs` (`api/E07-notificaciones-y-mensajeria.md`, `api/openapi.yaml`, `CHANGELOG.md` del 09/12).
> **Sin verificar todavía contra `dev`:** lo primero de la implementación es `pnpm api:smoke` con lo adoptado (BN-16).

## Objetivo

Que las notificaciones dejen de mockearse donde el backend ya responde, que el front lea las formas reales (incluidos los cambios que pueden romper algo), que muestre los tres tipos nuevos y los avisos agrupados, y que `proposals.md` quede solo con lo pendiente.

## Qué dice el backend, en corto

| Punto                                   | Estado                   | Qué cambia para el front                                                              |
| --------------------------------------- | ------------------------ | ------------------------------------------------------------------------------------- |
| P-054 tesis vencida sin precio          | Implementado             | `EXPIRED` es "esperando resultado"; no acepta actualizaciones (`409 THESIS_NOT_OPEN`) |
| P-056 qué muestra un aviso              | Implementado             | `actor` y `target` reales, más `actors`, `count` y `updatedAt`                        |
| P-057 `THESIS_UPDATE` a quien respondió | Implementado             | Nada: llegan más avisos                                                               |
| P-058 preferencias                      | Implementado, con `push` | 8 tipos y tres canales                                                                |
| P-061 arquitectura                      | Aceptada (A1–A7)         | Agrupación, `ETag` en el contador, tres tipos nuevos, retención                       |

**Cambios que pueden romper algo** (según el backend): la lista ordena por `updatedAt`; cada ítem trae campos nuevos; hay tres tipos nuevos; las preferencias traen 8 tipos y el canal `push`.

## Preguntas

| #   | Pregunta                                                                                               | Recomendación                                                                                                                                                                                                                                                                                                                                                                                                     |
| --- | ------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Q1  | ¿Mostramos ya los tres tipos nuevos (`NEW_FOLLOWER`, `CONTENT_MILESTONE`, `FOLLOWED_THESIS_RESOLVED`)? | **Sí, los tres.** El backend ya los crea en `dev`: hoy el front los ignora en silencio (es lo correcto para un tipo desconocido, pero estos ya no lo son). Cada uno con su ícono, su texto y a dónde lleva.                                                                                                                                                                                                       |
| Q2  | ¿Cómo se dice un aviso agrupado?                                                                       | **Como Instagram y Reddit:** "Ana respondió a tu comentario" con `count: 1`; "Ana y Juan…" con 2; "Ana, Juan y 3 más…" con más. La foto es la del último actor. Los nombres salen de `actors` (los últimos tres).                                                                                                                                                                                                 |
| Q3  | ¿Las preferencias muestran `email` y `push`?                                                           | **No todavía**, como ya decidió el PO (`specs/notification-settings` Q1): sigue solo "En la app" hasta que lleguen los mails (fase C, MVP-147). Se suman las filas de los tres tipos nuevos.                                                                                                                                                                                                                      |
| Q4  | ¿El contador de la campana se actualiza solo (polling con `ETag`, A3)?                                 | **Sí, pero en una spec aparte**, después de esta. Hoy el número se lee en cada carga de página. Pedirlo cada 60 s exige que el cliente HTTP entienda `304` (hoy lo trataría como un error inesperado y lo reportaría a Sentry) y un componente cliente nuevo en el shell, que viaja a todas las páginas: toca el presupuesto de JS (`seo.md`, margen 0,7 KB en el perfil). Merece su propio diseño y su medición. |
| Q5  | ¿Qué hora muestra un aviso agrupado?                                                                   | **La de su último evento** (`updatedAt`), que es por la que ordena la lista. Un aviso viejo que sumó una respuesta recién sube y dice "hace 1 min".                                                                                                                                                                                                                                                               |
| Q6  | ¿`GET /conversations/unread-count`?                                                                    | **No se usa:** el front no tiene mensajes todavía. Nada que adoptar.                                                                                                                                                                                                                                                                                                                                              |

## User stories

- Como usuario, quiero enterarme cuando alguien me empieza a seguir, cuando lo que publiqué llega a un número de votos y cuando se resuelve una tesis que voté, para volver a Asinko por algo que me importa.
- Como usuario, quiero que diez respuestas al mismo comentario sean un solo aviso, para que la campana no se llene.

## Criterios de aceptación

### Mocks que se apagan

- [ ] **BN-01** Pasan a `implemented: true`: `GET` y `PATCH /users/{userId}/notification-preferences` (P-058). Las rutas de notificaciones ya iban al backend; deja de mockearse lo que P-056 agregaba encima (si algo quedaba como extensión). Con `API_MOCKS=true` todo sigue respondiendo desde los mocks, con las formas reales.

### La forma real de un aviso (P-056, A2)

- [ ] **BN-02** El esquema de un aviso lee `actor`, `actors`, `count`, `target` y `updatedAt` del backend, como obligatorios donde el contrato los garantiza. Lo que ya existía (`id`, `type`, `payload`, `readAt`, `createdAt`) sigue igual.
- [ ] **BN-03** Ya no se pide aparte lo que ahora trae `target`: el título de un post (para su dirección) y el lado de un comentario en una tesis (`GET /comments/{id}`, solo para eso). Si `target` viene `null` (el contenido se borró), el aviso se muestra sin detalle y sin link, en vez de llevar a un 404.
- [ ] **BN-04** Una tesis sin claim (`target.title: null`) se nombra con la apuesta, como en el resto de la app (`specs/backend-answer-1125` BB-03).
- [ ] **BN-05** La lista se muestra en el orden del backend (`updatedAt`), y la hora de cada aviso es la de su último evento (Q5). El cursor no cambia de forma: el front lo pasa tal cual.

### Agrupados (A2, Q2)

- [ ] **BN-06** Con `count` mayor que 1, el texto lo dice con plurales de ICU, en los tres idiomas, según qué cuenta `count`:
  - **Seguidores** (`count` son personas, cada una avisa una vez): "Ana y Juan empezaron a seguirte", "Ana, Juan y 3 personas más empezaron a seguirte".
  - **Respuestas y actualizaciones** (`count` son eventos, y una misma persona puede repetir): "5 respuestas a tu comentario, la última de Ana"; "Federico publicó 3 actualizaciones en su tesis de $BTC". Nombrar a "Ana, Juan y 3 más" mentiría si Ana respondió tres veces.
  - Con `count: 1`, el texto de hoy. (Cambio de la implementación, 2026-12-12.)
- [ ] **BN-07** La foto es la del último actor (`actor`). El nombre accesible de la fila dice el texto completo, con el número.

### Tipos nuevos (A5, A6, Q1)

- [ ] **BN-08** **`NEW_FOLLOWER`**: "Ana empezó a seguirte" (agrupado por día: "Ana, Juan y 3 más empezaron a seguirte"). Lleva al perfil de `actor`; agrupado, también al del último.
- [ ] **BN-09** **`CONTENT_MILESTONE`**: "Tu post llegó a 10 votos", "Tu encuesta llegó a 100 votos", "Tu tesis…", "Tu comentario…", según `contentType` y `metric`. Lleva al contenido (al comentario, con su `#comment-…`). Sin actor: ícono propio.
- [ ] **BN-10** **`FOLLOWED_THESIS_RESOLVED`**: "Se resolvió una tesis de $BTC que votaste o respondiste: Acertada" (o errada, disputada, cancelada; "o respondiste" porque también les llega a quienes respondieron "¿Se cumple?", A6, PO 2026-12-13), con el mismo ícono por estado que `THESIS_RESOLVED`. Lleva a la tesis.
- [ ] **BN-11** Un tipo que el front no conoce se sigue ignorando (E07), igual que hoy. `DIRECT_MESSAGE` no llega a la campana (A7).

### Preferencias (P-058, Q3)

- [ ] **BN-12** La vista de preferencias suma las filas de `NEW_FOLLOWER` y `CONTENT_MILESTONE` (grupo Actividad) y `FOLLOWED_THESIS_RESOLVED` (grupo Tesis), con su nombre y su línea explicativa en los tres idiomas. Sigue solo el interruptor "En la app" (Q3).
- [ ] **BN-13** El esquema acepta `push` en cada tipo. Al cambiar un interruptor se manda solo `inApp`: `email` y `push` conservan su valor en el backend.

### Tesis vencidas (P-054)

- [ ] **BN-14** Una tesis `EXPIRED` se ve como "Esperando resultado" (el texto ya existe) y su autor no ve el formulario de actualizaciones: hoy se muestra solo con la tesis abierta (`specs/thesis-arguments` TA-10), y se verifica que `EXPIRED` cuente como no abierta. Si igual llega un `409 THESIS_NOT_OPEN` (la tesis venció con la página abierta), el formulario lo dice con un texto propio, en los tres idiomas.

### Documentación y contrato

- [ ] **BN-15** El snapshot `docs/references/api/E07-notificaciones-y-mensajeria.md` se actualiza con el contrato del 09/12. P-054, P-056, P-057, P-058 y P-061 pasan a "Adoptado por el front" en `proposals.md`; `notifications.md` queda como registro, con una línea que apunta a la respuesta.
- [ ] **BN-16** `pnpm api:smoke` contra `dev` pasa con los esquemas nuevos (avisos y preferencias), y el resultado se anota en `proposals.md`.

### Calidad

- [ ] **BN-17** Los mocks (`src/mocks/notifications.ts`, `notification-preferences.ts`) devuelven las formas reales, con avisos agrupados y los tres tipos nuevos, y `fixtures.test.ts` los valida.
- [ ] **BN-18** e2e del panel en mobile y desktop con un aviso agrupado y uno de cada tipo nuevo, axe en claro y oscuro, en los tres idiomas. No suma peso a la primera carga: el panel ya es diferido (`e2e/performance.spec.ts`).

## Fuera de alcance

- El contador que se actualiza solo (polling con `ETag`, A3): spec aparte (Q4).
- Las columnas de email y push en las preferencias, y los mails y el push (fase C, MVP-147, Q3).
- Mensajes directos y su contador (Q6).
- Cambios que salgan de la revisión de A1–A7 con stakeholders: el backend avisa si tocan el contrato.

## Dependencias

- La rama `dev` de `asinko-app` desplegada con las dos migraciones (dice el backend que ya está).
- El contrato de `financeshowoff-design-docs` (`main`) para actualizar el snapshot de E07.
- Instalar las dependencias en esta PC: sin `node_modules` no corren los tests ni `api:smoke`.
