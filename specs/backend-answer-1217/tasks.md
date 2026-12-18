# Adoptar los cambios de notificaciones del 2026-12-17 — Tasks

> **Estado:** aprobado por el PO el 2026-12-18. Jira: historia MVP-502; las tareas 0 a 6 son MVP-503 a MVP-509, en orden.

| #   | Tarea                                                                                                        | Criterios     | Test                                                        | Tamaño | Depende | Estado    |
| --- | ------------------------------------------------------------------------------------------------------------ | ------------- | ----------------------------------------------------------- | ------ | ------- | --------- |
| 0   | Avisarle al backend que puede desplegar el § 1 (Juan, por el canal de siempre). No espera a la spec          | —             | —                                                           | S      | —       | Pendiente |
| 1   | Contrato: `THESIS_VOTE` en la unión y en `NOTIFICATION_PREFERENCE_TYPES`; comentario de `CONTENT_MILESTONE`  | TV-01         | `notifications-api.test.ts`                                 | S      | —       | Hecha     |
| 2   | Dominio, mapper y fila: kind `thesisVote`, link, `milestone` con `votes`, trofeo y textos en en, es y pt     | TV-02 a TV-04 | `to-notification.test.ts`, `notification-rows.test.tsx`     | M      | 1       | Hecha     |
| 3   | Preferencias: `BACKEND_TYPE`, el grupo "Tesis", los textos del interruptor y la explicación de "Hitos"       | TV-05 a TV-07 | `preferences-api.test.ts`, `notification-settings.test.tsx` | S      | 1       | Hecha     |
| 4   | Mocks: dos avisos `THESIS_VOTE` y los 7 tipos de preferencias en el orden del backend; `src/mocks/README.md` | TV-08         | `fixtures.test.ts`, `notification-preferences.test.ts`      | S      | 1       | Hecha     |
| 5   | e2e de notificaciones (fila y preferencias, mobile y desktop, axe) y peso                                    | TV-11, TV-12  | `e2e/notifications.spec.ts`, `e2e/performance.spec.ts`      | S      | 2 a 4   | Hecha     |
| 6   | Snapshot de E07 y `notifications.md`; respuesta al backend (`respuesta-2026-12-17.md`); `ui-reviewer`        | TV-09, TV-10  | Manual                                                      | S      | 5       | Pendiente |

## Notas

- **La tarea 0 no es de código:** el front ya no usa los dos tipos desde el 16/12, y el backend quiere desplegar antes de la beta interna del 21/12.
- **Las tareas 2, 3 y 4 no dependen entre sí,** solo de la 1.
- **T1, T2 y T4 (2026-12-18), en un solo commit:** con `THESIS_VOTE` en el contrato, el `switch` de `kindOf` deja de compilar sin su caso (T2), y el mock de preferencias pide el tipo en `DEFAULTS` y el de la campana, un ejemplo de cada tipo conocido (T4). Separadas, ningún commit compilaba ni pasaba los tests. El paso de un hito y el de los votos de una tesis salen de una sola función (`milestoneOf`), y la fila usa el trofeo. El mock de la campana trae 2 avisos más (uno sin leer: quedan 6) y el de preferencias, los 7 tipos en el orden del backend. El e2e (T5) ajusta sus cuentas.
- **T3 (2026-12-18):** "Votes on your theses" va en el grupo Tesis, después del resultado, y se guarda con `THESIS_VOTE`. Si el `GET` no lo trae, no aparece (como hoy en `dev`, hasta el despliegue). "Milestones" ahora dice posts, encuestas o comentarios. El esqueleto de carga dibuja la fila nueva: con el backend sin desplegar, la página sube una fila al llegar (design § 3). 396 tests de notificaciones, mocks, i18n y app.
- **T5 (2026-12-18):** dos tests nuevos: la fila de los votos de una tesis, con y sin activo, lleva a la tesis (TV-02, TV-03, con axe), y el interruptor "Votes on your theses" se apaga y queda apagado al volver (TV-05). Las cuentas suben: 6 sin leer, 29 filas tras "Load more" y 7 interruptores a 360 px. Notificaciones, peso y menú del perfil: 106 pasan y 36 se saltean (el peso solo corre en desktop). El peso no cambia: Home 239,7 KB, un grupo 242,6, el perfil 242,9, ajustes 240,1 (TV-12).
- **Los textos en es y pt** (tareas 2 y 3) los propone el asistente: `TODO(i18n)` hasta que los apruebe el PO.
- **La respuesta (tarea 6) necesita Q5, Q6 y Q7 decididas.** Si el PO decide distinto de la recomendación, se cambia solo el documento: ninguna de las tres toca código en esta spec.
