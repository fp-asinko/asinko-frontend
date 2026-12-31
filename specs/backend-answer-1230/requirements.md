# Adoptar la respuesta del backend del 2026-12-30 — Requirements

> **Estado:** aprobada con las recomendaciones (Juan, 2026-12-31).
> **Jira:** MVP-690 (historia); subtareas MVP-691 a MVP-700, una por tarea (1 a 10).
> **Fuente:** `respuesta-backend-2026-12-30.md` del backend. Responde a `para-backend-2026-12-30.md` con sus ocho archivos (P-072 a P-079), a `para-euge-2026-12-30.md` y a `para-euge-2026-12-30-lo-que-falta.md`. Se guarda en `docs/references/api/responses/2026-12-30-backend.md`. P-076 y P-074 están en `dev` y en producción desde el 30/12.

## Objetivo

Que la web no muestre mal una cuenta borrada antes de abrir el 04/01, conectar lo que el backend ya construyó para la web (P-074 y el aviso nuevo), cerrar el pendiente de `launch-0104` que esperaba la dirección de desarrollo, y contestarle al backend lo que pregunta.

## Qué dice el backend, en corto

| #   | Punto                                                                           | Estado en la web                                                                                                                                                                |
| --- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| § 1 | Borrar la cuenta (P-076): `deleted: true \| false` en toda persona que llega    | **No lo lee.** Una cuenta borrada llega con el username `del_…`: la web lo mostraría como nombre, con link a un perfil que no existe. Antes el `actor` de un aviso venía `null` |
| § 2 | Aviso nuevo `GROUP_OWNERSHIP_RECEIVED`, y un octavo tipo en las preferencias    | No rompe: la web ignora los tipos que no conoce (NC-08) y las preferencias muestran solo los suyos. Faltan sus textos y su link                                                 |
| § 2 | `deletion-preview` y `newOwners` al borrar                                      | No aplica: borrar la cuenta solo existe en la app                                                                                                                               |
| § 3 | `onboardingAnsweredAt` (P-074), como lo propusimos                              | Ya se usa, contra el mock de la propuesta. Falta apagar el mock y pasar P-074 al contrato                                                                                       |
| § 4 | Dominio y proyectos de Supabase de la app                                       | No aplica a la web                                                                                                                                                              |
| § 5 | P-072, P-073, P-075, P-077, P-078 y P-079, para después de abrir                | Siguen mockeadas o sin construir. Nada cambia                                                                                                                                   |
| § 6 | La dirección de desarrollo: `https://asinko-app-web-git-dev-asinko1.vercel.app` | La espera T-13 de `launch-0104` (LA-72)                                                                                                                                         |
| § 7 | La plantilla del correo de confirmación, cargada en producción                  | Ya se puede probar contra producción (LA-47, T-15 de `launch-0104`): fuera de esta spec                                                                                         |
| § 7 | "Data provided by Twelve Data" cerca de los precios                             | Hace falta recién con el plan pago (P-046): fuera de esta spec                                                                                                                  |
| —   | Pedido: confirmar qué está en producción                                        | Todo: la beta tiene la 0.4.0, con la confirmación del correo, el flag de Google, el idioma y el banner                                                                          |

## Preguntas

| #   | Pregunta                                                                                             | Recomendación                                                                                                                                                                                                                                                                                            |
| --- | ---------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Q1  | ¿Cómo se muestra el autor de un post, una encuesta, una tesis o un comentario de una cuenta borrada? | **"Deleted account", sin foto ni link.** Es el texto que ya usan los mensajes directos (`directMessages.inbox.deleted`) y lo que prometen los Términos § 15 ("shown as coming from a deleted account"). Sin tarjeta al pasar el mouse ni "Unirse"                                                        |
| Q2  | ¿Y en las listas de personas (seguidores, seguidos, miembros, búsqueda, sugerencias)?                | **No se muestran.** Una fila sin nombre ni link no sirve para nada. Los números que da el backend (seguidores, miembros) no se tocan                                                                                                                                                                     |
| Q3  | ¿Y en un aviso?                                                                                      | **"Deleted account" en lugar del nombre, sin foto.** Si el aviso lleva a un contenido, sigue llevando. Un "te siguió" de una cuenta borrada no lleva a ningún lado. Entre los otros nombres de un aviso agrupado, una cuenta borrada no se nombra: cuenta en el número                                   |
| Q4  | ¿Qué pasa si alguien abre `/user/del_…`?                                                             | **404**, como un perfil que no existe. Si el backend devuelve la cuenta con `status: DELETED`, la web da 404 igual                                                                                                                                                                                       |
| Q5  | Los textos del aviso nuevo                                                                           | en: "You now run {communityName}. The person who ran it deleted their account." es: "Ahora administras {communityName}: quien lo administraba borró su cuenta." pt: "Agora você administra {communityName}: quem administrava excluiu a conta." Lleva al grupo. `TODO(i18n)` hasta que los apruebe el PO |
| Q6  | Su nombre en las preferencias de avisos                                                              | en: "Groups handed to you"; es: "Grupos que te pasan"; pt: "Grupos que passam para você". `TODO(i18n)`                                                                                                                                                                                                   |

## User stories

- Como lector, quiero que lo publicado por una cuenta borrada diga "Deleted account", para no ver un nombre raro ni abrir un perfil que no existe.
- Como persona que recibe un grupo, quiero un aviso que me diga que ahora lo administro y me lleve a él.
- Como dev, quiero probar contra el backend de desarrollo sin tocar producción.

## Criterios de aceptación

### Cuentas borradas (§ 1, Q1 a Q4)

- [x] **BR-01** Los esquemas de toda persona que llega del backend leen `deleted` (opcional: sin el campo, `false`). Son el autor o creador de posts, encuestas, tesis y comentarios; las listas de personas; y el `actor` y los `actors` de un aviso.
- [x] **BR-02** Un post, una encuesta, una tesis o un comentario de una cuenta borrada muestra "Deleted account", sin foto (el lugar neutro de siempre), sin link y sin tarjeta al pasar el mouse (Q1). El contenido se ve igual. Su `del_…` no aparece en ningún lado: ni en el texto, ni en un `href`, ni en el nombre accesible.
- [x] **BR-03** En las listas de personas (seguidores, seguidos, miembros, búsqueda, sugerencias del onboarding y de la columna) una cuenta borrada no aparece (Q2).
- [ ] **BR-04** En un aviso, una cuenta borrada se nombra "Deleted account" y sin foto. El aviso lleva al contenido si tiene uno; un `NEW_FOLLOWER` de una cuenta borrada no lleva a ningún lado. En un aviso agrupado, las cuentas borradas no se nombran entre los otros (Q3).
- [ ] **BR-05** `/user/del_…` da 404, igual que una cuenta con `status: DELETED` (Q4).
- [x] **BR-06** Los mocks tienen una cuenta borrada, con un post, un comentario, un seguidor y un aviso, con la forma de producción (`del_…` y `deleted: true`). `fixtures.test.ts` la valida.

### El aviso nuevo (§ 2, Q5, Q6)

- [ ] **BR-07** `GROUP_OWNERSHIP_RECEIVED` se muestra con el texto de Q5 y lleva a la página del grupo (`communitySlug`). Sin `actor` y sin `target`, con el ícono de un grupo.
- [ ] **BR-08** Las preferencias de avisos muestran el tipo nuevo con el nombre de Q6 y se puede prender y apagar, como los otros siete.
- [ ] **BR-09** El mock de avisos tiene uno de este tipo, y el de preferencias manda los ocho.

### `onboardingAnsweredAt` (§ 3)

- [ ] **BR-10** `onboardingAnsweredAt` se lee del backend real. Con `API_MOCKS=true` sigue el mock. P-074 pasa a "Adoptado por el front" en `proposals.md`.

### El backend de desarrollo (§ 6, LA-72)

- [ ] **BR-11** `api-integration.md`, el default de `API_SMOKE_BASE_URL` y `.env.example` usan `https://asinko-app-web-git-dev-asinko1.vercel.app` para desarrollo. Dicen que `asinko-app-web.vercel.app` es producción, y que la API y Supabase tienen que ser del mismo ambiente (el de desarrollo es el proyecto que empieza con `hqarefes`). T-13 de `launch-0104` queda hecha.
- [ ] **BR-12** `pnpm api:smoke` pasa contra desarrollo, con `deleted` en los autores. El resultado se anota en `proposals.md`.

### Documentación y respuesta

- [x] **BR-13** El snapshot del contrato suma `deleted`, `GROUP_OWNERSHIP_RECEIVED` y `onboardingAnsweredAt`. Donde el backend no mandó su versión nueva de un documento, una nota dice qué cambió según esta respuesta.
- [ ] **BR-14** Una respuesta al backend (`docs/references/api/respuesta-2026-12-30.md`) les dice:
  - que en producción ya está todo lo del punto 2 de su tabla, en la 0.4.0;
  - que la web lee `deleted`, conectó P-074 y muestra el aviso nuevo, con los textos de Q5 y Q6;
  - que la web no tiene la pantalla de borrar la cuenta: los puntos 0, 2b, 6, 7 y 8 de su tabla, y las rutas del § 6, se contestan desde la app.

### Calidad

- [ ] **BR-15** Los e2e de avisos, feed, detalle de post y perfil pasan en mobile y desktop, con axe, y cubren una cuenta borrada. El peso de JS queda dentro de los 207 KB.

## Fuera de alcance

- Borrar la cuenta y elegir a quién pasa cada grupo (§ 2): la web no tiene esa pantalla. Si llega, tiene su propia spec, con el link para borrar sin la app que pide Google Play.
- La prueba del registro contra producción (§ 7): es T-15 de `launch-0104`.
- "Data provided by Twelve Data" (§ 7): con el plan pago de precios.
- Pasar la web de `dub1` a `fra1` (§ 7): opcional, se cambia en el panel de Vercel y no toca el repo.
- Las menciones `@del_…` dentro de un texto: el backend resuelve las menciones como `entities`. Si una apunta a una cuenta borrada, se ve como hoy una mención a una cuenta que no existe.
- Todo lo de la app: la dirección de la APK, `redirectTo`, los proyectos de Supabase por build y las tres rutas mal escritas.

## Dependencias

- Ninguna bloquea: el backend ya manda todo en `dev` y en producción.
- La aprobación del PO de los textos de Q5 y Q6, que no frena el merge (`TODO(i18n)`).
