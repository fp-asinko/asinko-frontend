# Columna izquierda: Recursos (el pie del sitio) — Tasks

Rama: `feature/sidebar-resources-footer`, desde `feature/sidebar-sections-reddit` (todavía no está en `develop`; se mergean juntas, en orden).

- [x] **T-01 (S)** `SiteFooter` a `components/organisms/site-footer/` como contenido de sección; mensajes a `siteFooter.*` en en/es/pt, con el título; tests. → RS-02, RS-07
- [x] **T-02 (S)** La cookie guarda lo distinto del estado inicial: `RememberedCollapsible` y `toggleRemembered`; tests. → RS-03
- [x] **T-03 (M)** Recursos al final de la columna (con sesión, sin ella y en el panel del teléfono), dentro del bloque de abajo; sacar el pie de `RightColumn` y `SubmitAside`; tests. → RS-01, RS-04, RS-05, RS-06
- [x] **T-04 (M)** E2E `sidebar-resources.spec.ts`, ajustar `right-column.spec.ts`; medir el presupuesto; anotar en `seo.md` y `conventions.md`. → RS-01 a RS-08
- [x] **T-05 (S)** Filas con ícono en tres bloques y el link al cuestionario (en/es/pt); tests unitarios y e2e. → RS-09 a RS-11

- [x] **T-06 (M)** Revisión 2: `ResourceRows` a la izquierda y `SiteFooter` en el pie de la columna derecha desde el shell; tests unitarios y e2e; medir el presupuesto; `conventions.md`. → RS-12 a RS-16

| Criterio | Test                                                                        |
| -------- | --------------------------------------------------------------------------- |
| RS-01    | `interests-sections.test.tsx`, e2e                                          |
| RS-02    | `site-footer.test.tsx`, e2e ("Próximamente", versión)                       |
| RS-03    | `remembered-collapsible.test.tsx`, `sidebar-closed.test.ts`, e2e (recargar) |
| RS-04    | e2e (abierta, las listas ceden filas sin cortar)                            |
| RS-05    | e2e (tablet y panel del teléfono)                                           |
| RS-06    | `right-column.test.tsx`, e2e                                                |
| RS-07    | e2e (axe), test de claves de i18n                                           |
| RS-08    | `performance.spec.ts`                                                       |
| RS-12    | `resource-rows.test.tsx`, e2e                                               |
| RS-13    | `app-shell.test.tsx`, e2e (`right-column.spec.ts`)                          |
| RS-14    | `site-footer.test.tsx`, e2e ("Próximamente" sin cortarse)                   |
| RS-16    | `site-footer.test.tsx` (copyright y versión en un renglón)                  |
| RS-15    | e2e (tablet sin la versión)                                                 |
