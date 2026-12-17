# Adoptar la respuesta del backend del 2026-12-15 — Requirements

> **Estado:** aprobado por el PO el 2026-12-16 ("apruebo con las recomendaciones"), con las recomendaciones de Q1 a Q4. **Implementado el 2026-12-17.** Queda BA-12 a medias: el snapshot de E07 se reemplaza cuando el backend mande el contrato nuevo (por ahora lleva una nota).
> **Fuente:** `docs/references/api/responses/2026-12-15-backend.md`. La primera parte responde P-060, P-062, P-063, P-064 y P-065, y la segunda cambia los tipos de notificación. Lo verificamos contra `dev` el 2026-12-16 sin sesión: la búsqueda ya manda `description` y `viewerMembership`, y `GET /interests?locale=pt` responde en portugués. P-062 y P-063 ya se adoptaron en `specs/rate-limit-ip`.

## Objetivo

Adoptar lo que el backend implementó para la búsqueda y el onboarding, y sacar del front los dos tipos de notificación que el backend va a quitar. Así puede desplegar ese cambio sin romper nada. Al final se le responde lo que pidió.

## Qué dice el backend, en corto

| Punto                                                                  | Estado                                 | Qué cambia para el front                                                                                       |
| ---------------------------------------------------------------------- | -------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| P-060 `viewerMembership` en los grupos de `GET /search`                | Implementado                           | Deja de ser opcional en el esquema                                                                             |
| P-064 `description` en los grupos de `GET /search`                     | Implementado                           | Deja de ser opcional en el esquema                                                                             |
| P-065 temas en el idioma pedido                                        | Implementado: `GET /interests?locale=` | Se pide con el idioma de la página                                                                             |
| Se quitan `THESIS_UPDATE` y `FOLLOWED_THESIS_RESOLVED`                 | Decidido, sin desplegar                | Salen de la campana, las preferencias, los mocks y el contrato. Hasta el despliegue, la API los sigue mandando |
| No se construyen `THESIS_CANCELLED`, `REPORT_RESOLVED` y `POLL_CLOSED` | Decidido                               | Nada: el front no tenía nada de ninguno                                                                        |
| Siete tipos nuevos, sin API (`THESIS_VOTE`, `MOD_MAIL`…)               | Para diseñar                           | Nada por ahora: un tipo desconocido ya se ignora                                                               |
| `DIRECT_MESSAGE` y `MESSAGE_REQUEST` no van a la campana               | Decidido                               | Nada: el front no tiene mensajes                                                                               |

## Preguntas

| #   | Pregunta                                                                                  | Recomendación                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| --- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Q1  | ¿Sacamos los dos tipos ya, antes de que el backend despliegue?                            | **Sí.** El backend lo pide así (§ 1) para desplegar sin romper nada: mientras tanto la API los sigue mandando y el front los ignora como a cualquier tipo desconocido, sin reportarlos.                                                                                                                                                                                                                                                                                                                                        |
| Q2  | ¿Las filas de preferencias salen del `GET`?                                               | **Sí, de lo que manda el backend que el front sabe nombrar**, en el orden del front. Hoy la lista está fija y un tipo que no llega se muestra prendido (MVP-211). Así, cuando el backend saque los dos tipos, sus filas desaparecen solas. Un tipo nuevo que el front todavía no conoce no se muestra: no tendría nombre ni explicación en los tres idiomas. Un grupo que se queda sin filas no se muestra.                                                                                                                    |
| Q3  | ¿Qué nombre de tema vale, el del backend o el nuestro?                                    | **El del backend**, una sola fuente para la web y la app. Se borra nuestra traducción por `slug` (`onboarding.topics`). Hay tres diferencias, que se le mandan al backend para que decida (§ 5 de su respuesta): en es, `crypto` "Crypto" (nosotros "Cripto") y `forex` "Forex" (nosotros "Divisas"); en pt, `forex` "Forex" (nosotros "Câmbio"). En pt, `meme-stocks` dice "Ações meme" y nosotros "Meme stocks": el suyo está mejor. Si un tema nuevo llega sin traducir, se ve en español hasta que el backend lo traduzca. |
| Q4  | ¿Respondemos ya el punto 5 del backend, los datos que harían falta para los tipos nuevos? | **Sí, en la misma respuesta.** Que cada tipo traiga `target` con a dónde lleva, como los de hoy (A2). En `MOD_MAIL` y `MOD_REVIEW_REQUEST`, el `slug` de la comunidad para armar el link. En `USER_RECOGNITION`, el tipo de logro y su número, sin texto armado: el front lo traduce. No se diseña nada de esos tipos en esta spec.                                                                                                                                                                                            |

## User stories

- Como persona que busca un grupo, quiero ver de qué se trata y si ya soy miembro, con los datos reales, para elegir sin abrirlo.
- Como persona que arranca el onboarding en inglés o portugués, quiero los temas en mi idioma, también los nuevos.
- Como persona que configura sus avisos, quiero ver solo los tipos que de verdad existen.

## Criterios de aceptación

### Búsqueda (P-060, P-064)

- [x] **BA-01** En el esquema de `GET /search`, cada grupo trae `description` y `viewerMembership` como obligatorios: string o `null`, y una membresía o `null`. Se borran los comentarios de "proposal", y el mock sigue igual.
- [x] **BA-02** Contra `dev` (`API_MOCKS=missing` o `false`), los grupos de los resultados muestran su descripción y "Unirse" según la membresía real (`specs/search-groups`).

### Temas (P-065, Q3)

- [x] **BA-03** `GET /interests` se pide con `?locale=` del idioma de la página (`en`, `es` o `pt`). Las sugerencias siguen mandando el `slug`.
- [x] **BA-04** El chip muestra el `name` del backend. Se borra `onboarding.topics` de los tres archivos de mensajes y su uso en `topic-chips.tsx`.
- [x] **BA-05** El mock responde en el idioma pedido, con los nombres del backend (tabla de su respuesta, § 5), y en español sin `locale`.

### Los dos tipos que se van (Q1)

- [x] **BA-06** La campana ya no conoce `THESIS_UPDATE` ni `FOLLOWED_THESIS_RESOLVED`. Salen del esquema del contrato, del mapper (`to-notification.ts`), de las filas (texto e ícono) y de los mensajes en los tres idiomas. Si la API todavía los manda, se ignoran sin reporte a Sentry, como cualquier tipo desconocido (NC-08).
- [x] **BA-07** Los mocks de notificaciones y de preferencias ya no los devuelven, y las preferencias traen 6 tipos.
- [x] **BA-08** Las actualizaciones de una tesis no cambian: se siguen publicando y mostrando en la tesis. Solo dejan de avisar.

### Preferencias desde el `GET` (Q2)

- [x] **BA-09** Las filas son los tipos que manda el backend y que el front sabe nombrar, en el orden del front. Un tipo conocido que no llega no se muestra, y uno desconocido tampoco. Un grupo vacío no se muestra.
- [x] **BA-10** Un `PATCH` con un tipo que el backend ya no acepta (`422`) muestra el error de siempre y deja el interruptor como estaba.

### Documentación

- [x] **BA-11** `proposals.md`: P-060, P-064 y P-065 salen y pasan a "adoptadas", igual que las anteriores.
- [x] **BA-12** El snapshot de E07 (`docs/references/api/E07-notificaciones-y-mensajeria.md`) se actualiza cuando el backend mande el contrato con los dos tipos fuera. Mientras tanto, una nota dice que se van.
- [x] **BA-13** Una respuesta al backend (`docs/references/api/respuesta-2026-12-15.md`) contesta sus cinco pedidos:
  - los headers ya salen en dev, si `API_FRONT_KEY` está cargada en el Vercel de dev (`specs/rate-limit-ip`, tarea 7);
  - las tres diferencias de nombres de temas (Q3);
  - no dependíamos de los dos tipos en ningún otro lugar;
  - ya los sacamos;
  - los datos para los tipos nuevos (Q4).

### Calidad

- [x] **BA-14** `pnpm api:smoke` pasa contra `dev` con el esquema de búsqueda obligatorio y con `GET /interests?locale=`.
- [x] **BA-15** Los e2e de notificaciones, preferencias, búsqueda y onboarding pasan en mobile y desktop. El peso de las páginas no crece (`e2e/performance.spec.ts`): se borran mensajes y código, nada se suma.

## Fuera de alcance

- Los siete tipos nuevos, y que `CONTENT_MILESTONE` deje de traer tesis cuando exista `THESIS_VOTE`. Se adoptan cuando tengan API.
- Los valores por defecto de los mails (§ 5 de la segunda parte): no cambia la API ni la vista, que muestra solo "En la app".
- Que el aviso de una encuesta lleve a su página (`specs/notifications-center` Q5). Depende de `specs/poll-create`, que todavía no está en develop.
- `API_FRONT_KEY` en Vercel (`specs/rate-limit-ip`, tarea 7).

## Dependencias

- El contrato de E07 del backend con los dos tipos fuera, para BA-12. El archivo que llegó con la respuesta es la épica de producto (E7 v2.3), no el contrato de la API.
- El aviso del backend cuando despliegue el cambio de tipos: hasta entonces, BA-09 se prueba con los mocks.
