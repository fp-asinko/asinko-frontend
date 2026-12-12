# Grupos en la búsqueda — Tasks

> **Estado:** aprobado por el PO el 2026-12-12 ("si"). En Jira, MVP-415 a MVP-420, bajo MVP-414 (una subtarea por fila, en orden).

| #   | Tarea                                                                                                                                         | Criterios                    | Test                                                                     | Tamaño | Depende | Estado |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------- | ------------------------------------------------------------------------ | ------ | ------- | ------ |
| 1   | P-064 en `proposals.md`; `description` opcional en `searchCommunitySchema`; el mock de `/search` la manda desde los fixtures                  | R-06, R-07                   | `fixtures.test.ts`, `search.test.ts` (mocks)                             | S      | —       | Hecho  |
| 2   | `GroupHit.description` y `toGroupHit` (recorte, vacío → `null`, sin el campo → `null`)                                                        | R-04, R-07                   | `search-api.test.ts`                                                     | S      | 1       | Hecho  |
| 3   | `GroupResult` con las variantes `full` y `compact`: avatar, `#slug`, descripción en texto plano, miembros y nombre, "Unirse" aparte           | R-01, R-02, R-04, R-05, R-09 | `group-result.test.tsx`                                                  | M      | 2       | Hecho  |
| 4   | Usarlo: `HitItems` (`groupVariant`), pestaña Grupos y su "Cargar más" (`full`), Todo debajo de `lg` y `SearchAside` (`compact`)               | R-01 a R-03                  | `hit-list.test.tsx`, `search-page.test.ts`, `load-more-hits.action` test | S      | 3       | Hecho  |
| 5   | e2e: descripción en Grupos, cortada en Todo (mobile) y en la columna (desktop), "Unirse" y foco, axe en claro y oscuro; peso de JS sin cambio | R-09, R-10                   | `e2e/search.spec.ts`, `e2e/performance.spec.ts`                          | S      | 4       | Hecho  |
| 6   | Revisión de UI (`ui-reviewer`) a 360 px y desktop, y cierre: estados del spec, Engram y Jira                                                  | R-09, R-10                   | —                                                                        | S      | 5       | Hecho  |

## Revisión de UI (T-6, 2026-12-12)

`ui-reviewer`: un bloqueante y cuatro mejoras, todos aplicados.

- **Bloqueante:** la línea de meta lleva el nombre del grupo, que escribe un usuario, sin cortar: un nombre largo sin espacios ensanchaba la fila. Ahora `wrap-anywhere`, con test unitario y e2e a 360 px.
- El hover lo elige quien pone la fila (`onSurface` en la columna derecha, gris de píldora sobre `bg-surface`); en Todo, `bg-surface` como las demás filas.
- La pestaña Grupos tiene su propio esqueleto (avatar de 48 px y tres líneas) para no mover la página al cargar.
- El esqueleto de la columna derecha pasó de `h-64` a `h-96`: la tarjeta mide entre 217 y 575 px según la búsqueda (medido con los mocks).

## Criterios → tests

| Criterio | Test                                                                                |
| -------- | ----------------------------------------------------------------------------------- |
| R-01     | `group-result.test.tsx` (`full`), `hit-list.test.tsx`, e2e Grupos                   |
| R-02     | `group-result.test.tsx` (`compact`), e2e columna derecha (desktop)                  |
| R-03     | `search-page.test.ts` / e2e Todo (mobile)                                           |
| R-04     | `group-result.test.tsx` (sin descripción), `search-api.test.ts` (espacios → `null`) |
| R-05     | `group-result.test.tsx` (`https://…` y `**…**` quedan como texto)                   |
| R-06     | Revisión de `proposals.md` (no se testea)                                           |
| R-07     | `search-api.test.ts` (respuesta sin el campo), `fixtures.test.ts`, `search.test.ts` |
| R-08     | Al implementarla el backend: `pnpm api:smoke` (fuera de este spec)                  |
| R-09     | `group-result.test.tsx` (dos paradas, nombre accesible), e2e con axe                |
| R-10     | `messages` sin claves nuevas (el test de claves), `e2e/performance.spec.ts`         |
