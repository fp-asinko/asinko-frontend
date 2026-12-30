# Columna izquierda: Recientes, Moderación y secciones que se recuerdan — Tasks

Rama: `feature/sidebar-sections-reddit`, desde `feature/sidebar-priority-fill` (todavía no está en `develop`; se mergean juntas, en orden).

- [x] **T-01 (S)** Moderación: `InterestsSections` separa los moderados; textos en/es/pt; tests. → SS-06, SS-07
- [x] **T-02 (M)** Secciones que se recuerdan: `RememberedCollapsible`, `SidebarSection` con `id` y `defaultOpen`, la cookie leída en `InterestsSidebar`; tests. → SS-08, SS-09
- [x] **T-03 (M)** `src/lib/recent-places.ts` (esquema, `parseRecent`, `addRecent`) y `RecordPlace` en las páginas de grupo y activo; tests. → SS-02, SS-04
- [x] **T-04 (M)** Recientes en la columna: `RecentList` (servidor), `RecentLive` y la lista diferida; textos; tests. → SS-01, SS-03, SS-05
- [x] **T-05 (S)** `data-fit-priority` en `watchColumn`, mínimos y topes de las listas nuevas; tests. → SS-10
- [x] **T-06 (M)** E2E `sidebar-sections.spec.ts`, medir el mínimo de la columna (SS-11) y el presupuesto (SS-13); anotar en el design, `seo.md` y `specs/sidebar-priority`. → SS-01 a SS-13
- [x] **T-07 (S)** Filas compactas: Grupos, Moderación y Recientes en una línea, menos espacio entre filas y secciones; tests de `group-list`, `recent-list` e `interests-sections`; volver a medir el mínimo de la columna. → SS-14

| Criterio     | Test                                                                         |
| ------------ | ---------------------------------------------------------------------------- |
| SS-01, SS-03 | `recent-live.test.tsx`, e2e (navegar sin recargar y recargar)                |
| SS-02, SS-04 | `recent-places.test.ts`, `record-place.test.tsx`, e2e                        |
| SS-05        | `interests-sections.test.tsx`                                                |
| SS-06, SS-07 | `interests-sections.test.tsx`, e2e (Moderación arriba, sin repetir)          |
| SS-08, SS-09 | `remembered-collapsible.test.tsx`, `interests-sections.test.tsx`, e2e        |
| SS-10        | `watch-column.test.tsx`, `column-fit.test.ts`                                |
| SS-11        | e2e (mínimo medido a 800 px)                                                 |
| SS-12        | e2e (axe), `recent-places.test.ts` (cookie inválida), test de claves de i18n |
| SS-13        | `performance.spec.ts`                                                        |
| SS-14        | `group-list.test.tsx`, `recent-list.test.tsx`, `interests-sections.test.tsx` |

- [x] **T-SS15 (S)** Recientes al final, antes de Recursos (con sesión y en el panel del teléfono); tests unitarios y e2e. → SS-15
- [x] **T-SS16 (S)** Sin ítems, la sección no se dibuja (servidor) ni se ve (navegador, `:empty`); sacar los estados vacíos de la columna y sus textos; tests. → SS-16
