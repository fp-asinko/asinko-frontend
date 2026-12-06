# Adoptar la respuesta del backend del 2026-11-25 — Requirements

> **Estado:** aprobado por el PO el 2026-11-26 ("dale empecemos"), con sus decisiones Q1 a Q5 y el claim opcional en el editor (BB-03b).
> **Fuente:** `docs/references/api/responses/2026-11-25-backend.md` (respuesta a `proposals.md` del 2026-11-16: P-031 a P-053 y los pendientes).
> **Sin verificar todavía contra `dev`:** lo primero de la implementación es `pnpm api:smoke` con lo adoptado (BB-18).

## Decisiones del PO (2026-11-26)

| #   | Decisión                                                                                                                                                                                                       |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Q1  | Con `accuracyRate: null`, se muestra **"Insuficiente para calcular"**, como sugiere el backend, **en el perfil y en la tarjeta de una tesis**. Las listas de personas y las tarjetas de posts siguen sin nada. |
| Q2  | El tope de 10 tesis por día se dice **cuando pasa**, con el `429` al publicar. Avisarlo antes queda anotado como mejora para cuando haya notificaciones.                                                       |
| Q3  | P-049 se reproduce en `dev` con un grupo de prueba, aunque quede en la base.                                                                                                                                   |
| Q4  | Lo que necesita sesión se prueba en `dev` con una cuenta de prueba, menos la 11ª tesis del día: el `429` se prueba contra el mock.                                                                             |
| Q5  | El texto de los Términos para "18 años o más" queda pendiente, con producto o legal.                                                                                                                           |

## Objetivo

Que lo que el backend ya implementó deje de mockearse o de esquivarse, que el front lea sus formas reales (incluidos los cambios que pueden romper algo) y que `proposals.md` quede solo con lo pendiente.

## Mocks que se apagan (BB-01)

- [x] **BB-01** Pasan a `implemented: true` (van al backend real con `API_MOCKS=missing`):
  - `GET /usernames/{username}` (P-035);
  - los borradores de tesis: `POST /drafts` y `PATCH /drafts/{draftId}` con `type: "THESIS"`, y su `MOCK_EXTENSION` en `GET /drafts` (P-038);
  - `GET /theses/top-assets` (P-040);
  - `PUT` y `DELETE /theses/{id}/agreement` (P-043);
  - lo que el mock agregaba a las tesis del backend: `logoUrl` y el precio de hoy del activo, `resolvedCount`, `authorSequence` y `agreement` (P-041, P-044, P-045, P-047);
  - los campos de `PATCH /users` que todavía se mockeaban, si alguno quedó (P-037).

  Siguen mockeados siempre: anuncios (P-031, el backend los hace en MVP-208), glosario (P-032, backlog), historial de precios (P-046, plan pago de Twelve Data), "Abierto a" (P-026), marcas (P-023), widgets (P-028, P-029) y logros (P-030). Con `API_MOCKS=true` todo sigue respondiendo desde los mocks, con las formas del backend.

## Cambios que pueden romper algo

- [x] **BB-02** **Usernames sin distinguir mayúsculas.** Los mocks de `GET /usernames/{username}`, `POST /users` y `PATCH /users` dan ocupado (`available: false` / `409 USERNAME_TAKEN`) para `Maria` si existe `maria`, como el backend. El registro y "Editar perfil" lo dicen bajo el campo, como hoy.
- [x] **BB-03** **Una tesis sin claim ni razonamiento se ve** (P-042; PO 2026-11-26: "el ticket es el título"). `claim` y `reasoning` pueden llegar `null` en cualquier tesis (feed, detalle, perfil, destacados, página del activo). Ninguna tesis se descarta por no tener claim.
  - **A la vista:** la tarjeta y el detalle se dibujan sin la línea del claim y sin el razonamiento. El ticket, que ya muestra la apuesta, hace de título. Una tesis con claim se ve igual que hoy.
  - **Por dentro:** el título de la tarjeta (`h2`) y del detalle (`h1`) siguen existiendo, ocultos a la vista (`sr-only`), con **la apuesta** como texto: "$ETH por encima de $3.773 antes del 4 nov 2027", traducida a cada idioma. La tarjeta entera sigue abriendo la tesis.
  - **Donde hace falta un texto** (el `<title>` de la página, la imagen para compartir, el menú "⋯", "Vistos recientemente"), también la apuesta.
- [x] **BB-03b** **Publicar sin claim ni razonamiento** (P-042, el lado del editor; PO 2026-11-26). En el formulario de tesis, "Claim" y "Razonamiento" son opcionales, con "(opcional)" en el rótulo. Vacíos o con solo espacios no se mandan. El claim sigue con su máximo de 280. "Publicar" se habilita con la apuesta completa (activo, dirección, precio objetivo, fecha límite y convicción). La confirmación muestra la tarjeta tal como se va a publicar, sin claim si no lo hay. Un borrador de tesis se guarda igual sin ellos. Se actualiza `specs/thesis-create` (TC-08 y el claim obligatorio).
- [x] **BB-04** **`title: null` en la actividad de un perfil.** En `GET /users/{userId}/comments`, una tesis sin claim trae `title: null` y `thesis` (activo, precio objetivo, dirección y deadline). La fila usa la apuesta de BB-03. Una fila con `title` lo sigue mostrando.
- [x] **BB-05** **El acierto desde 5 resueltas** (P-045). El backend manda `accuracyRate: null` hasta 5 acertadas + erradas. El front deja de aplicar su propio umbral (`MIN_RESOLVED_FOR_ACCURACY = 3`, `specs/thesis-identity` TI-09) y muestra lo que mande el backend.
- [x] **BB-06** (Q1) Con `accuracyRate: null`:
  - en el **perfil**, el dato de acierto muestra "—" y debajo "Insuficiente para calcular" (en vez de "Todavía sin tesis resueltas", que ya no es cierto con 1 a 4 resueltas);
  - en la **tarjeta y el detalle de una tesis**, junto al autor, donde iría "68 % de aciertos", va una píldora gris "Analista nuevo", sin color de tramo (PO, 2026-12-06; antes, "Insuficiente para calcular" en texto suelto);
  - en las tarjetas de posts, las listas de personas y la vista previa al pasar el mouse, no se muestra nada, como hoy.

## Cuenta

- [x] **BB-07** **Un solo pedido al registrarse** (P-037): `POST /users` manda `displayName` y se quita el `PATCH` que lo guardaba después (`d00bde2`). `422 DISPLAY_NAME_TOO_LONG` se dice bajo su campo.

## Tesis

- [x] **BB-08** **Borradores de tesis reales** (P-038): se guardan y se leen con la forma del backend. Publicar desde un borrador manda `draftId` en `POST /theses` y no hace el `DELETE` de después. Un borrador que ya no existe (`404` con `draftId`, borrado desde otro dispositivo) no frena la publicación: se publica sin él, como los posts (`specs/backend-answer-1020`).
- [x] **BB-09** (Q2) **Tope de 10 tesis por día:** el `429 RATE_LIMITED` al publicar se dice en el editor, sin perder lo escrito: "Llegaste al máximo de 10 tesis por día. Vas a poder publicar de nuevo {cuándo}", con la hora de `retryAfter` en el formato del idioma. Sin `retryAfter`, el mensaje sin la hora.
- [x] **BB-10** **"¿Se cumple?"** (P-043) contra el backend real: `409 THESIS_CLOSED` deja la tesis como cerrada con los conteos congelados y `409 CONTENT_DELETED` se trata como en los votos. `403 OWN_THESIS` no debería pasar (el autor no ve los botones); si pasa, el error genérico.
- [x] **BB-11** **Número de la tesis** (P-047): con `authorSequence: null` (las del sistema), la tesis se ve sin número.

## Grupos

- [x] **BB-12** **Límites de un grupo** (P-048): `422 INVALID_SLUG` y `422 VALIDATION_ERROR` con `error.field` se dicen bajo el campo que nombra `field`, al crear y al editar un grupo, sin perder lo escrito. Sin `field` conocido, el error general del formulario.
- [x] **BB-13** (Q3) **P-049:** se crea un grupo de prueba en `dev` desde el front, con descripción, reglas y sitio, y se anota el body del `POST` y lo que guardó el backend. Si la descripción se pierde, el body va a `proposals.md` para el backend; si no, P-049 sale como resuelto. **2026-11-29:** no se reprodujo (`#p049-test-group` en `dev`); sale de `proposals.md`.

## "Tus intereses" (P-051 a P-053)

- [x] **BB-14** **Una página por sección** (P-051): Grupos se pide con `mine=true&type=SYSTEM_GEO,SYSTEM_CATEGORY,USER_PUBLIC` y Activos con `mine=true&type=SYSTEM_ASSET`, cada uno con su página de 20. Personas sale de `following`, con su estrella de `isFavorite` y en el orden del backend. Se deja de recorrer hasta 5 páginas de `mine=true`.
- [x] **BB-15** **Sugeridos** (P-052): con sesión, de `GET /onboarding/suggestions?communities=8&users=0`; sin sesión, de `GET /communities?sort=members`, sin canales personales. Cada fila con su `topPost`, como hoy.
- [x] **BB-16** **Precios de los activos en un pedido** (P-053): los mosaicos de Activos toman precio y variación de un solo `GET /assets?symbols=…`, en vez de un `GET /assets/{symbol}` por activo. Un activo que no viene se ve sin precio.

  La columna se ve igual que hoy (`specs/interests-refresh`, `specs/sidebar-fill`, `specs/sidebar-more`, `specs/guest-sidebar`); cambia de dónde salen los datos.

## Slugs de los activos

- [x] **BB-17** Los fixtures y los tests usan los slugs nuevos de las comunidades de activo (`btc`, `brk-b`). Las páginas y las menciones siguen con el **símbolo** en la URL (`/asset/BRK.B`), y el slug se sigue tomando de `linkedCommunity.slug`.

## Contrato y propuestas

- [x] **BB-18** `pnpm api:smoke` cubre lo adoptado que se lee sin sesión (`top-assets`, los campos nuevos de una tesis, `GET /assets?symbols=`, `GET /communities?sort=members`, el slug viejo `BTC` que responde `btc`), y su resultado queda anotado en `proposals.md`.
- [ ] **BB-19** (Q4) Lo que necesita sesión se prueba a mano contra `dev` con una cuenta de prueba y se anota en `proposals.md`: un username ocupado en otra capitalización; guardar un borrador de tesis y publicarlo con `draftId`; publicar desde el formulario una tesis sin claim ni razonamiento; responder, cambiar y quitar "¿Se cumple?"; `following` propio con favoritos y `onboarding/suggestions?users=0`.
- [x] **BB-20** El snapshot (`docs/references/api/`) suma lo adoptado:
  - E01: `GET /usernames/{username}`, usernames sin mayúsculas, `displayName` en `POST /users`, `ageConfirmed` = 18 años o más, borrado lógico de la cuenta y `onboarding/suggestions`;
  - E02: límites de un grupo con `error.field`, `type` con varios valores, `sort=members`, `isFavorite` en `following`;
  - E11: borradores de tesis, `draftId`, claim y razonamiento opcionales, tope diario, `agreement`, `authorSequence`, campos del activo y del `creator`, `top-assets`, `/updates` como `{ items }` (nuestro snapshot estaba mal) y su límite de 2000;
  - E12: el acierto desde 5 resueltas y las canceladas en el cálculo;
  - E14: `GET /assets?symbols=`;
  - E05: el `title: null` y `thesis` de `GET /users/{userId}/comments`.
- [x] **BB-21** `proposals.md` queda con lo pendiente: P-031 (aceptado, MVP-208, ahora también entre los argumentos de una tesis), P-032 (backlog), P-046 (plan pago), P-026, P-023, P-014, P-028 a P-030, y P-049 si no se resolvió. Suma lo que el backend dejó abierto: cuánto dura el bloqueo de un username borrado, borrar la cuenta en Auth desde la app, la contraseña de 8 y la recuperación en Supabase (avisan ellos), y el texto de los Términos (Q5).

## Calidad

- [x] **BB-22** Mobile first a 360 px, axe sin violaciones en claro y oscuro, textos nuevos en en, es y pt, presupuesto de JS dentro de 241 KB. **2026-11-29:** `pnpm test:e2e` en verde (mobile y desktop), con el presupuesto y axe.

## Fuera de alcance

- **Avisar el tope de tesis antes de llegar** (Q2): mejora para cuando haya notificaciones.
- Anuncios entre los argumentos de una tesis (P-039, punto 3): con P-031, en el spec de anuncios.
- El texto de los Términos para "18 años o más" (Q5).
- La contraseña de 8 y la recuperación (P-033, P-050): configuración de Supabase; el front ya pide 8 (`PASSWORD_MIN`).
- Borrar la cuenta desde la app (P-036): cuando haya spec.
- P-034 (Explore vacío con sesión): lo corrigió el backend, el front no cambia.
