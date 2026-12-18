# Adoptar los cambios de notificaciones del 2026-12-17 — Tasks

> **Estado:** borrador, 2026-12-18. Jira: historia MVP-502; las subtareas se crean al aprobar.

| #   | Tarea                                                                                                        | Criterios     | Test                                                        | Tamaño | Depende | Estado    |
| --- | ------------------------------------------------------------------------------------------------------------ | ------------- | ----------------------------------------------------------- | ------ | ------- | --------- |
| 0   | Avisarle al backend que puede desplegar el § 1 (Juan, por el canal de siempre). No espera a la spec          | —             | —                                                           | S      | —       | Pendiente |
| 1   | Contrato: `THESIS_VOTE` en la unión y en `NOTIFICATION_PREFERENCE_TYPES`; comentario de `CONTENT_MILESTONE`  | TV-01         | `notifications-api.test.ts`                                 | S      | —       | Pendiente |
| 2   | Dominio, mapper y fila: kind `thesisVote`, link, `milestone` con `votes`, trofeo y textos en en, es y pt     | TV-02 a TV-04 | `to-notification.test.ts`, `notification-rows.test.tsx`     | M      | 1       | Pendiente |
| 3   | Preferencias: `BACKEND_TYPE`, el grupo "Tesis", los textos del interruptor y la explicación de "Hitos"       | TV-05 a TV-07 | `preferences-api.test.ts`, `notification-settings.test.tsx` | S      | 1       | Pendiente |
| 4   | Mocks: dos avisos `THESIS_VOTE` y los 7 tipos de preferencias en el orden del backend; `src/mocks/README.md` | TV-08         | `fixtures.test.ts`, `notification-preferences.test.ts`      | S      | 1       | Pendiente |
| 5   | e2e de notificaciones (fila y preferencias, mobile y desktop, axe) y peso                                    | TV-11, TV-12  | `e2e/notifications.spec.ts`, `e2e/performance.spec.ts`      | S      | 2 a 4   | Pendiente |
| 6   | Snapshot de E07 y `notifications.md`; respuesta al backend (`respuesta-2026-12-17.md`); `ui-reviewer`        | TV-09, TV-10  | Manual                                                      | S      | 5       | Pendiente |

## Notas

- **La tarea 0 no es de código:** el front ya no usa los dos tipos desde el 16/12, y el backend quiere desplegar antes de la beta interna del 21/12.
- **Las tareas 2, 3 y 4 no dependen entre sí,** solo de la 1.
- **Los textos en es y pt** (tareas 2 y 3) los propone el asistente: `TODO(i18n)` hasta que los apruebe el PO.
- **La respuesta (tarea 6) necesita Q5, Q6 y Q7 decididas.** Si el PO decide distinto de la recomendación, se cambia solo el documento: ninguna de las tres toca código en esta spec.
