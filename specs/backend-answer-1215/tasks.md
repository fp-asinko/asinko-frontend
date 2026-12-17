# Adoptar la respuesta del backend del 2026-12-15 — Tasks

> **Estado:** aprobado por el PO el 2026-12-16. Sin subtareas en Jira todavía.

| #   | Tarea                                                                                             | Criterios     | Test                                                                                                     | Tamaño | Depende | Estado    |
| --- | ------------------------------------------------------------------------------------------------- | ------------- | -------------------------------------------------------------------------------------------------------- | ------ | ------- | --------- |
| 1   | Búsqueda: `description` y `viewerMembership` obligatorios; comentarios de mocks                   | BA-01, BA-02  | `search.test.ts`, `fixtures.test.ts`                                                                     | S      | —       | Hecha     |
| 2   | Temas: `?locale=` en `getTopics`, el chip con `name`, borrar `onboarding.topics`; mock por idioma | BA-03 a BA-05 | `onboarding-api.test.ts`, `topic-chips.test.tsx`, `onboarding.test.ts`                                   | M      | —       | Hecha     |
| 3   | Sacar `THESIS_UPDATE` y `FOLLOWED_THESIS_RESOLVED`: contrato, mapper, filas, mensajes y mocks     | BA-06 a BA-08 | `notifications-api.test.ts`, `to-notification.test.ts`, `notification-rows.test.tsx`, `fixtures.test.ts` | M      | —       | Hecha     |
| 4   | Preferencias desde el `GET`: `Preferences` parcial, grupos sin filas fuera, `422`                 | BA-09, BA-10  | `preferences-api.test.ts`, `notification-settings.test.tsx`                                              | S      | 3       | Hecha     |
| 5   | `pnpm api:smoke` contra `dev`; e2e de notificaciones, preferencias, búsqueda y onboarding; peso   | BA-14, BA-15  | `api:smoke`, e2e, `e2e/performance.spec.ts`                                                              | S      | 1 a 4   | Hecha     |
| 6   | `proposals.md`, nota en el snapshot de E07 y respuesta al backend; `ui-reviewer`                  | BA-11 a BA-13 | Manual                                                                                                   | S      | 5       | Pendiente |

## Notas

- **T1 (2026-12-16):** con la membresía siempre presente, se fue el caso "el backend no dice" (`undefined`, sin "Unirse"). Contra `dev`, los 80 grupos de 10 búsquedas (con y sin `type=community`) traen `description` y `viewerMembership`; `pnpm api:smoke`, 17 de 17.
- **T2 (2026-12-16):** el mock copia los nombres de `dev` en los tres idiomas y su orden alfabético; con un `locale` desconocido, en español, como `dev` (probado con `fr`). Los tests de los componentes ahora usan el nombre que manda el backend para la página en inglés. e2e de onboarding, búsqueda y peso: 84 de 84.
- **T3 (2026-12-16):** los dos tipos salen del contrato, del mapper, de las filas, de los mensajes, de los mocks y de los tests. Un test nuevo verifica que, si `dev` todavía los manda, se ignoran sin reporte. El grupo Tesis de las preferencias queda con una sola fila; el panel muestra 27 avisos en vez de 29 y las preferencias, 6 interruptores. Mientras tanto, un tipo que el backend no manda sigue prendido: eso lo cambia T4. Tests: 2820 unitarios y 102 e2e (notificaciones, menú del perfil, peso).
- **T4 (2026-12-16):** un tipo conocido que el backend no manda ya no se muestra prendido: no se muestra. El esqueleto de carga sigue dibujando todas las filas conocidas (design § 4). Tests nuevos: un grupo sin filas no aparece, y un `422` vuelve el interruptor atrás. 362 unitarios y 77 e2e (notificaciones y peso).
- **T5 (2026-12-17):** `pnpm api:smoke` contra `dev`, 17/17. e2e de notificaciones (con las preferencias), búsqueda, onboarding y peso, contra el build de producción: 127 pasan (las 39 salteadas son los pesos en mobile, que se miden solo en desktop). El peso no cambió: el Home 239,7 KB, un grupo 242,6, el perfil 242,9, ajustes 240,1, la búsqueda 238,5 y `/onboarding` 228,0.

- **Las tareas 1 a 3 no dependen entre sí:** se pueden hacer en cualquier orden.
- **El snapshot de E07 (BA-12) no bloquea:** se copia cuando el backend mande el contrato nuevo.
- **Hasta que el backend despliegue**, BA-09 se ve en `dev` con 8 filas menos las 2 que el front ya no conoce: el resultado es el mismo que después del despliegue.
