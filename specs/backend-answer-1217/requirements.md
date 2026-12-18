# Adoptar los cambios de notificaciones del 2026-12-17 — Requirements

> **Estado:** aprobado por el PO el 2026-12-18 ("apruebo con las recomendaciones"), con las recomendaciones de Q1 a Q7.
> **Jira:** MVP-502.
> **Fuente:** `docs/references/api/responses/2026-12-17-backend.md` (el documento `cambios-notificaciones-2026-12-17.md` del backend), que sigue a su respuesta del 15/12 (`specs/backend-answer-1215`). El cambio de tipos está en una rama de la API sin desplegar: lo despliegan cuando les confirmemos que el front ya no usa los dos tipos quitados.

## Objetivo

Sumar a la campana y a las preferencias el aviso nuevo `THESIS_VOTE`, y responderle al backend lo que pide: que ya puede desplegar y qué decidimos en sus dos preguntas abiertas.

## Qué dice el backend, en corto

| §   | Punto                                                                | Estado en el front                                                                                              |
| --- | -------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| 1   | Se quitan `THESIS_UPDATE` y `FOLLOWED_THESIS_RESOLVED`               | **Hecho** en `develop` desde el 16/12 (`specs/backend-answer-1215` T3 y T4). Solo falta avisarles               |
| 2   | Nuevo `THESIS_VOTE`: escalones de votos de una tesis                 | Falta. Mientras tanto no se rompe nada: la campana ignora un tipo desconocido y las preferencias no lo muestran |
| 2   | `CONTENT_MILESTONE` ya no trae tesis                                 | Se mantiene el caso `thesis` para los avisos que ya existen, como piden                                         |
| 3   | Los mensajes directos no van a la campana                            | Nada: el front no tiene mensajes directos (MVP-200)                                                             |
| 4.1 | Pedidos de mensaje: ¿un interruptor propio? ¿Cómo se cuentan?        | Decisión de producto (Q5, Q6)                                                                                   |
| 4.2 | Mails al momento o en resumen: ¿una elección general o una por tipo? | Decisión de producto (Q7)                                                                                       |

## Preguntas

| #   | Pregunta                                                                           | Recomendación                                                                                                                                                                                                                                                                                                                                                                                                       |
| --- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Q1  | ¿Qué dice el aviso?                                                                | **Como los de tesis que ya tenemos, con el número en negrita:** "Your $BTC thesis reached **5 votes**" / "Tu tesis de $BTC llegó a **5 votos**" / "Sua tese de $BTC chegou a **5 votos**". Sin activo, "Tu tesis llegó a **5 votos**": el claim ya se ve debajo, como en todo aviso con `target`, y repetirlo entre comillas lo duplica. Neutro, como pide el backend: no dice si los votos van a favor o en contra |
| Q2  | ¿Qué ícono lleva?                                                                  | **El trofeo de los hitos** (`TrophyIcon`): es el mismo tipo de logro, un escalón alcanzado. Uno nuevo haría pensar que es otra cosa                                                                                                                                                                                                                                                                                 |
| Q3  | ¿En qué grupo de las preferencias va su interruptor?                               | **En "Tesis"**, después de "Resultado de tus tesis": es sobre tus tesis. Nombre: "Votos en tus tesis"; explicación: "Cuando una tesis tuya llega a un número de votos"                                                                                                                                                                                                                                              |
| Q4  | La explicación de "Hitos" dice "tus posts, tesis o comentarios". ¿Se corrige?      | **Sí:** "Cuando tus posts, encuestas o comentarios llegan a un número de votos". Las tesis ya no generan hitos, y las encuestas sí (`POLL_VOTES`)                                                                                                                                                                                                                                                                   |
| Q5  | Pedidos de mensaje (§ 4.1, pregunta 1): ¿un interruptor propio (A) o el mismo (B)? | **A, un interruptor propio** (`MESSAGE_REQUEST`), como recomienda el backend: es por donde entran el spam y las estafas, y es lo primero que alguien quiere apagar sin apagar todo                                                                                                                                                                                                                                  |
| Q6  | Pedidos de mensaje (§ 4.1, pregunta 2): ¿suman en el número del ícono de mensajes? | **Se decide en la spec de mensajes directos** (MVP-200), que todavía no existe. Se les responde que no vamos a sumar `messages` y `requests` sin avisarles antes                                                                                                                                                                                                                                                    |
| Q7  | Mails (§ 4.2): ¿una elección general (A) o una por tipo (B)?                       | **A para el MVP**, como recomienda el backend: no rompe el contrato y la página queda más simple. A su pregunta de si el diseño ya muestra la frecuencia: no. Nuestra página de preferencias muestra solo "En la app" (`specs/notification-settings` Q1); el mail llega con MVP-147                                                                                                                                 |

## User stories

- Como autor de una tesis, quiero enterarme cuando la comunidad la vota, para saber que mi tesis se está leyendo.
- Como persona que configura sus avisos, quiero poder apagar los avisos de votos de mis tesis sin apagar el resultado.

## Criterios de aceptación

### El aviso (Q1, Q2)

- [x] **TV-01** El contrato conoce `THESIS_VOTE`, con su `payload` (`threshold`, `metric: "VOTES"`, `contentType: "thesis"` y `contentId`), `actor: null` y `target` con la tesis. Uno que no cumple la forma se descarta y se reporta, como cualquier aviso roto (`keepValidItems`).
- [x] **TV-02** La fila dice "Your $BTC thesis reached **5 votes**", con el trofeo, o "Your thesis reached **5 votes**" sin activo. Debajo va el claim de la tesis. Singular con 1 ("1 vote"). En los tres idiomas.
- [x] **TV-03** La fila lleva a la página de la tesis. Si la tesis ya no existe (`target: null`), no lleva a ningún lado, como los otros avisos sobre un contenido.
- [x] **TV-04** Un `CONTENT_MILESTONE` de una tesis sigue mostrándose como hoy ("Your thesis reached 5 upvotes").

### Preferencias (Q3, Q4)

- [x] **TV-05** Si el `GET` de preferencias trae `THESIS_VOTE`, se ve el interruptor "Votes on your theses" en el grupo "Tesis", después de "Your theses' results". Prenderlo o apagarlo manda el `PATCH` con `THESIS_VOTE`, como los demás.
- [x] **TV-06** Si no lo trae (el backend todavía no desplegó), no se ve: no cambia nada de lo que hay hoy (`specs/backend-answer-1215` BA-09).
- [x] **TV-07** La explicación de "Milestones" nombra posts, encuestas y comentarios, no tesis, en los tres idiomas.

### Mocks

- [x] **TV-08** El mock de la campana trae dos avisos `THESIS_VOTE`, uno con activo y uno sin él, y el de preferencias, los 7 tipos en el orden del backend.

### Documentación y respuesta

- [x] **TV-09** El snapshot de E07 (`docs/references/api/E07-notificaciones-y-mensajeria.md`) y `docs/references/api/notifications.md` suman `THESIS_VOTE` y sacan las notas de "se van" de los dos tipos quitados, si el backend ya desplegó.
- [x] **TV-10** Una respuesta al backend (`docs/references/api/respuesta-2026-12-17.md`) les dice:
  - que el front ya no usa los dos tipos quitados y pueden desplegar;
  - que `THESIS_VOTE` entra con esta spec, y que hasta entonces se ignora;
  - lo que decidimos en Q5, Q6 y Q7.

### Calidad

- [x] **TV-11** Los e2e de notificaciones (panel y preferencias) pasan en mobile y desktop, con axe, y verifican la fila nueva y su interruptor.
- [x] **TV-12** El peso de las páginas queda dentro de los 243 KB (`e2e/performance.spec.ts`). Ver el riesgo en `design.md § 5`.

## Fuera de alcance

- Los otros tipos nuevos (`MOD_MAIL`, `USER_RECOGNITION`…): todavía no tienen API.
- Mostrar o elegir el mail en las preferencias, y la frecuencia (Q7): llegan con MVP-147.
- Los pedidos de mensaje en la página de preferencias (Q5): llegan con los mensajes directos (MVP-200).
- Que el aviso de una encuesta lleve a su página (`specs/notifications-center` Q5): sigue esperando a `specs/poll-create`.

## Dependencias

- El contrato de E07 actualizado del backend (`api/E07-notificaciones-y-mensajeria.md`), para TV-09. Mientras no llegue, el esquema sigue la forma del documento del 17/12.
- El despliegue del backend en `dev`, para probar TV-05 contra datos reales. Hasta entonces se prueba con los mocks.
- **Antes de esta spec, y sin esperarla:** avisarle al backend que puede desplegar el § 1. Ya está hecho en el front, y lo quieren antes de la beta interna del 21/12.
