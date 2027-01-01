# Adoptar la respuesta del backend del 2026-12-30 — Tasks

> **Estado:** aprobado con los requirements (Juan, 2026-12-31).
> **Jira:** historia MVP-690; la tarea N es la subtarea MVP-(690+N): de MVP-691 (tarea 1) a MVP-700 (tarea 10).

| #   | Tarea                                                                                                                | Criterios            | Test                                                                                                            | Tamaño | Depende | Estado          |
| --- | -------------------------------------------------------------------------------------------------------------------- | -------------------- | --------------------------------------------------------------------------------------------------------------- | ------ | ------- | --------------- |
| 0   | Jira: historia con una subtarea por tarea                                                                            | —                    | —                                                                                                               | S      | —       | Hecha (MVP-690) |
| 1   | Guardar la respuesta del backend; notas en E01 y E07                                                                 | BR-13                | Manual                                                                                                          | S      | —       | Hecha           |
| 2   | `deleted` en los esquemas y los mocks de una cuenta borrada                                                          | BR-01, BR-06         | `fixtures.test.ts`, `content.test.ts`                                                                           | S      | —       | Hecha           |
| 3   | El autor borrado en posts, encuestas, tesis y comentarios                                                            | BR-02                | `mappers.test.ts`, `comments-api.test.ts`, los tests de la cabecera de la tarjeta y del comentario              | M      | 2       | Hecha           |
| 4   | Sacar las cuentas borradas de las listas de personas                                                                 | BR-03                | `members-api.test.ts`, `follow-api.test.ts`, `interests-api.test.ts`, búsqueda                                  | S      | 2       | Hecha (MVP-694) |
| 5   | Avisos: el actor borrado y `GROUP_OWNERSHIP_RECEIVED`, con su preferencia                                            | BR-04, BR-07 a BR-09 | `to-notification.test.ts`, `notifications-api.test.ts`, `preferences-api.test.ts`, `notification-rows.test.tsx` | M      | 2       | Hecha (MVP-695) |
| 6   | El perfil de una cuenta borrada da 404                                                                               | BR-05                | El test de la ruta del perfil, `e2e/profile*.spec.ts`                                                           | S      | 2       | Hecha (MVP-696) |
| 7   | `onboardingAnsweredAt` contra el backend real                                                                        | BR-10                | `handlers.test.ts`                                                                                              | S      | —       | Hecha (MVP-697) |
| 8   | La dirección de desarrollo: `.env.example`, `API_SMOKE_BASE_URL`, `api-integration.md`; T-13 de `launch-0104`; smoke | BR-11, BR-12         | `pnpm api:smoke`                                                                                                | S      | 2       | Hecha (MVP-698) |
| 9   | e2e con la cuenta borrada, peso y `ui-reviewer`                                                                      | BR-15                | e2e de avisos, feed, detalle y perfil; `e2e/performance.spec.ts`                                                | S      | 3 a 6   | Hecha (MVP-699) |
| 10  | `proposals.md` y nuestra respuesta (`respuesta-2026-12-30.md`)                                                       | BR-14                | Manual                                                                                                          | S      | 1 a 9   | Hecha (MVP-700) |

## Notas

- **Lo que importa para el 04/01 son las tareas 2 a 6:** sin ellas, una cuenta borrada se ve como `del_…` en producción. Van primero; la 7 y la 8 pueden ir en paralelo.
- **Las tareas 3 a 6 no dependen entre sí,** solo de la 2.
- **Los textos en es y pt** (tareas 3 y 5) los propone el asistente: `TODO(i18n)` hasta que los apruebe el PO.

## Cierre (2027-01-01)

- **E2E completo** contra el build, rebaseado sobre `develop`: 1126 pasaron. Los 11 que fallaron (tesis en mobile, login y recuperar la contraseña) eran timeouts con la máquina cargada; corridos de nuevo, sin reintentos, pasaron los 76 de esos archivos.
- **`ui-reviewer`**: sin bloqueantes. Se sumó `showsChannel` (`lib/authors.ts`, con test) para la regla de las imágenes para compartir. Quedan como mejoras: "Recently viewed" guarda "Deleted account" ya traducido, como guarda las demás etiquetas, y no hay e2e del canal personal de una cuenta borrada, porque el mock no tiene uno (sumarlo movería los conteos de muchos tests); `channelName` lo cubre en unitarios.
