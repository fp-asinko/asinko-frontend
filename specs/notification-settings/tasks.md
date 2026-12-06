# Preferencias de notificaciones — Tasks

> **Estado:** aprobado por el PO el 2026-12-06 ("si"). En Jira, MVP-351 a MVP-358, bajo MVP-212 (una subtarea por fila, en orden).

| #   | Tarea                                                                    | Criterios           | Test                                                   | Tamaño | Depende | Estado |
| --- | ------------------------------------------------------------------------ | ------------------- | ------------------------------------------------------ | ------ | ------- | ------ |
| 1   | P-058 en `proposals.md`, esquemas del contrato, mock y fixtures          | NS-04, NS-11        | `fixtures.test.ts`                                     | M      | —       | Hecho  |
| 2   | `preferences-api` y las dos actions                                      | NS-04, NS-10        | `preferences-api.test.ts`, tests de las actions        | M      | 1       | Hecho  |
| 3   | `Switch` de shadcn y `NotificationSettings`: grupos, filas, carga, error | NS-02, NS-03, NS-06 | `notification-settings.test.tsx`                       | M      | 2       |        |
| 4   | Guardar al tocar: al instante, `disabled`, toast, volver atrás si falla  | NS-07 a NS-09       | `notification-settings.test.tsx`                       | S      | 3       |        |
| 5   | Las dos vistas del panel: engranaje, Volver, títulos y foco              | NS-01, NS-05        | `notifications-sheet.test.tsx`                         | S      | 3       |        |
| 6   | Textos en los tres idiomas                                               | NS-03               | El test de claves de `messages/`                       | S      | 3       |        |
| 7   | e2e mobile y desktop, tres idiomas, axe, 360 px, presupuesto             | NS-12, NS-13        | `e2e/notifications.spec.ts`, `e2e/performance.spec.ts` | M      | 4, 5, 6 |        |
| 8   | Pasar P-058 a MVP-211; `ui-reviewer` y guías                             | NS-11               | Manual                                                 | S      | 7       |        |
