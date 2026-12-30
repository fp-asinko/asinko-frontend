# La columna izquierda reparte su alto con prioridad para los grupos — Tasks

Rama: `feature/sidebar-priority-fill`, desde `develop`.

- [x] **T-01 (S)** Sugeridos vacío no se dibuja, con y sin sesión; con error, sí. Test en `interests-sections.test.tsx`. → SP-01, SP-02
- [x] **T-02 (S)** `fitCounts` en `src/lib/column-fit.ts` y su test. → SP-03, SP-04, SP-05
- [x] **T-03 (M)** `ColumnFit` (molécula cliente) y su test; las tres listas con `data-fit-*`, `data-cut`, los topes 10 / 6 / 8 y los escalones solo sin `data-fitted`; `InterestsSections` lo monta. → SP-03 a SP-08
- [x] **T-04 (S)** Presupuesto: medir con `performance.spec.ts`. Si pasa el tope, juntar `FitList` con `ColumnFit` (design § 5) y medir de nuevo; si igual pasa, parar y llevarlo al PO. → SP-10
- [x] **T-05 (M)** ~~Fixtures del demo con más grupos~~ (_al implementar:_ el e2e copia filas en la página; sumar membresías al demo movía decenas de tests); e2e `sidebar-priority.spec.ts`; ajustar `sidebar-fill.spec.ts` y `sidebar-more.spec.ts`; axe en claro y oscuro; actualizar `specs/sidebar-fill` (nota de que SP revisa SF-02 y SF-03) y `seo.md` con lo medido. → SP-01 a SP-09

| Criterio     | Test                                                                                                                           |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| SP-01, SP-02 | `interests-sections.test.tsx`, e2e (sin Sugeridos, las listas crecen)                                                          |
| SP-03, SP-04 | `column-fit.test.ts`, e2e (ventana alta y baja)                                                                                |
| SP-05        | `column-fit.test.ts`, e2e (sin scroll ni ítems a medias)                                                                       |
| SP-06        | e2e (cambiar el alto sin recargar, listas que cambian, "more" abierto)                                                         |
| SP-07        | `watch-column.test.tsx` (sin contenedor de tamaño), e2e `sidebar-more.spec.ts` (panel del teléfono)                            |
| SP-08        | `group-list.test.tsx`, `people-list.test.tsx`, `asset-list.test.tsx` (escalones sin `data-fitted`); e2e `sidebar-fill.spec.ts` |
| SP-09        | e2e (axe, Tab no llega a lo escondido)                                                                                         |
| SP-10        | `performance.spec.ts`                                                                                                          |

- [x] **T-SP11 (S)** `watchColumn` reparte en cada cuadro mientras una sección cambia de alto (`transitionrun` → `requestAnimationFrame` → `transitionend`) y funde lo que entra a la vista; tests en `watch-column.test.tsx`. → SP-11
