# Adoptar la respuesta del backend del 2026-12-23 — Tasks

> **Estado:** implementada (2026-12-23), aprobada con las recomendaciones (Juan, 2026-12-23).
> **Jira:** historia MVP-546; la tarea N es la subtarea MVP-(546+N): de MVP-547 (tarea 1) a MVP-554 (tarea 8).

| #   | Tarea                                                                                                               | Criterios           | Test                                                                                         | Tamaño | Depende | Estado          |
| --- | ------------------------------------------------------------------------------------------------------------------- | ------------------- | -------------------------------------------------------------------------------------------- | ------ | ------- | --------------- |
| 0   | Jira: historia con una subtarea por tarea                                                                           | —                   | —                                                                                            | S      | —       | Hecha (MVP-546) |
| 1   | Guardar la respuesta y el E07 nuevo; `notifications.md`; notas en E01, E02 y E05                                    | BA-09, BA-18        | Manual                                                                                       | S      | —       | Hecha           |
| 2   | `best`: correr `pnpm api:smoke`, corregir el comentario de `comments-api.ts`                                        | BA-01               | `contract.smoke.ts`                                                                          | S      | —       | Hecha           |
| 3   | Mención en un comentario sin los campos del padre: esquema opcional y link desde `target`                           | BA-08               | `notifications-api.test.ts`, `to-notification.test.ts`                                       | S      | —       | Hecha           |
| 4   | Slug en CamelCase: esquema, `slugify`, alternativas, textos, mock y e2e de crear grupo                              | BA-02 a BA-07       | `create-group.schema.test.ts`, `slugify.test.ts`, `e2e/community-create.spec.ts`             | M      | —       | Hecha           |
| 5   | Widgets: `updatedAt` / `ifUpdatedAt`, el conflicto y sus errores, el mock con `409`, el smoke y `implemented: true` | BA-10 a BA-14       | `widgets-api.test.ts`, `widgets.action.test.ts`, editor, `contract.smoke.ts`, e2e de widgets | M      | —       | Hecha           |
| 6   | Sacar Reddit del modal de cuenta, y su marca y textos si quedan sin uso                                             | BA-15               | `social-logins.test.tsx`, `e2e/auth*.spec.ts`                                                | S      | —       | Hecha           |
| 7   | e2e y peso de las rutas tocadas; `ui-reviewer`                                                                      | BA-20               | e2e, `e2e/performance.spec.ts`                                                               | S      | 3 a 6   | Hecha           |
| 8   | `proposals.md`; nuestra respuesta (`respuesta-2026-12-23.md`); la sección en `onboarding-necesidades.md`            | BA-16, BA-17, BA-19 | Manual                                                                                       | S      | 2 a 7   | Hecha           |

## Notas

- **Las tareas 1 a 6 no dependen entre sí.** La 5 es la única que habla con el backend real para algo nuevo: el smoke va antes de prender `implemented`.
- **La respuesta (tarea 8) va al final:** le dice al backend que saque la regla vieja del slug solo cuando el formulario nuevo esté en `develop`.
- **Los textos en es y pt** (tareas 4 y 5) los propone el asistente: `TODO(i18n)` hasta que los apruebe el PO.
