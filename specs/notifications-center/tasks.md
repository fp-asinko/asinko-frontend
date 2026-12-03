# Centro de notificaciones — Tasks

> **Estado:** aprobado por el PO el 2026-12-03. En Jira, bajo MVP-146.

| #   | Tarea                                                                                  | Criterios                   | Test                                                                      | Tamaño | Depende | Estado                          |
| --- | -------------------------------------------------------------------------------------- | --------------------------- | ------------------------------------------------------------------------- | ------ | ------- | ------------------------------- |
| 1   | Alivianar el perfil: al menos 0,6 KB                                                   | NC-20                       | `e2e/performance.spec.ts`                                                 | M      | —       | Hecho                           |
| 2   | Verificar los dos puntos abiertos del diseño (el `#` en el 308 y la action al navegar) | NC-12, NC-13                | Los cubre el e2e de la 8                                                  | S      | —       | Hecho                           |
| 3   | Contrato, `E07`, P-056, P-057, mocks y fixtures                                        | NC-17, NC-18                | `fixtures.test.ts`                                                        | M      | —       | Hecho                           |
| 4   | `notifications-api` y `to-notification`                                                | NC-06, NC-08, NC-12         | Unitarios: cada tipo y destino, desconocido, mal formado, con y sin P-056 | M      | 3       | Hecho                           |
| 5   | Actions                                                                                | NC-13 a NC-15               | Unitarios: input inválido, sin sesión, `userId` de la sesión              | S      | 4       | Hecho                           |
| 6   | Página, filas, filtro, vacíos y carga de más                                           | NC-05 a NC-11, NC-16        | Unitarios por componente                                                  | L      | 4, 5    | Hecho                           |
| 7   | Campana, número y Route Handler                                                        | NC-01 a NC-04               | `site-header`, `bottom-nav`, `unread-badge` y el handler                  | M      | 1, 4    | Hecho                           |
| 8   | e2e mobile y desktop, tres idiomas, axe, presupuesto                                   | NC-01 a NC-14, NC-19, NC-20 | `e2e/notifications.spec.ts`, `e2e/performance.spec.ts`                    | M      | 6, 7    | Hecho                           |
| 9   | Prueba contra `dev` con dos cuentas; `api:smoke`; guías y `ui-reviewer`                | NC-21                       | Manual                                                                    | M      | 8       | Falta la prueba con dos cuentas |
