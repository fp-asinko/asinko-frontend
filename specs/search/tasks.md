# Búsqueda — Tasks

> **Estado:** aprobado por el PO el 2026-12-06 ("si"). En Jira, MVP-359 a MVP-370, bajo MVP-145 (una subtarea por fila, en orden).

| #   | Tarea                                                                                                                     | Criterios                    | Test                                                                                | Tamaño | Depende     | Estado    |
| --- | ------------------------------------------------------------------------------------------------------------------------- | ---------------------------- | ----------------------------------------------------------------------------------- | ------ | ----------- | --------- |
| 1   | Contrato de MVP-193: snapshot `E04`, `contract/search.ts`, menciones con `@` al día, mock completo y smoke                | SR-26                        | `fixtures.test.ts`, `handlers.test.ts`, `mentions-api` tests, `api:smoke`           | M      | —           | Hecho     |
| 2   | `search-api` (vista previa, páginas, Todo, activo por símbolo), mappers y `searchParamsSchema`; `searchContent` del feed  | SR-18, SR-19, SR-23 a SR-25  | `search-api.test.ts`, `search-params.schema.test.ts`, `feed-api.test.ts`            | M      | 1           | Hecho     |
| 3   | `search-path` (tres segmentos), `prefix` y `recents` (puros)                                                              | SR-09, SR-14 a SR-17         | `search-path.test.ts`, `prefix.test.ts`, `recents.test.ts`                          | S      | —           | Hecho     |
| 4   | `SearchLauncher` en la barra de arriba y la inferior (sin `ComingSoon`), import diferido; **medir el presupuesto**        | SR-01, SR-05, SR-28          | `search-launcher.test.tsx`, `site-header`/`bottom-nav` tests, `performance.spec.ts` | S      | 3           | Hecho     |
| 5   | `preview-search.action` y `SearchPanel`: combobox, secciones, "en posts", debounce, carrera, prefijos, Enter, `aria-live` | SR-02 a SR-04, SR-06 a SR-13 | `preview-search.action.test.ts`, `search-panel.test.tsx`                            | L      | 2, 4        | Hecho     |
| 6   | Recientes en el panel: guardar, X, "Borrar historial", vacío                                                              | SR-14 a SR-16                | `search-panel.test.tsx`                                                             | S      | 5           | Hecho     |
| 7   | `SearchDialog` de mobile: pantalla completa, Volver, Atrás del sistema, foco                                              | SR-05                        | `search-dialog.test.tsx`                                                            | M      | 5           | Hecho     |
| 8   | Página de resultados: tres carpetas, H1, pestañas, Todo, listas, "Cargar más", vacíos, errores, metadata                  | SR-17, SR-18, SR-20 a SR-22  | `search-page`, `search-tabs`, `hit-rows`, `load-more-*` tests                       | L      | 2, 3        | Hecho     |
| 9   | Resultados de un activo: tarjeta, mercados si es ambiguo, contenido relacionado                                           | SR-19                        | `asset-results.test.tsx`                                                            | M      | 8           | Hecho     |
| 10  | Textos en los tres idiomas y `CLIENT_NAMESPACES`                                                                          | SR-03, SR-15, SR-22          | El test de claves de `messages/` y el de namespaces de cliente                      | S      | 5, 8        | Hecho     |
| 11  | e2e mobile y desktop, tres idiomas, axe, 360 px, presupuesto con la página nueva                                          | SR-27 a SR-29                | `e2e/search.spec.ts`, `e2e/performance.spec.ts`                                     | M      | 6, 7, 9, 10 | Hecho     |
| 12  | `ui-reviewer`, guías (`seo.md` con la medición, `api-integration.md` si cambia algo) y cerrar MVP-145                     | —                            | Manual                                                                              | S      | 11          | Pendiente |

## Notas

- La tarea 4 mide antes de seguir (design § 4). Si alguna ruta pasa los 241 KB, se frena y se le pregunta al PO. Pasó (perfil 241,2): el PO subió el tope a 242 KB el 2026-12-07.
- Rama: `feature/search-page`, desde `develop`, en su propio worktree (`asinko-web-search`).
