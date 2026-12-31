# Beta — Tasks

> Una tarea por fila; cada una con sus tests. Complejidad: S, M, L.

- [x] **T-01** (S) "beta {version}" al lado del logo: prop `version` en `SiteHeader` desde el layout,
      clave `common.beta` en los tres idiomas. Test de `site-header` (BT-01, BT-02, BT-04, BT-05).
- [x] **T-02** (S) `src/lib/bug-report.ts` con `bugReportHref` y su test: destinatario, asunto, las
      dos preguntas, el bloque en inglés, la ruta sin query (BT-12 a BT-14).
- [x] **T-03** (S) "Report a bug" en el menú "⋯", con y sin sesión, y en su panel de mobile. Textos
      `bugReport.*`. Test de `more-menu` (BT-12).
- [ ] **T-04** (M) La bienvenida: organismo `beta-welcome/` (stub + ventana diferida), la cookie, el
      layout que la renderiza sin la cookie, la espera si hay otra ventana o es `/onboarding`.
      Textos `betaWelcome.*`. Tests del stub y de la ventana (BT-06 a BT-10).
- [ ] **T-05** (M) e2e: la cookie en todos los contextos de Playwright y `e2e/beta.spec.ts` (§ 4).
      Corre la suite entera para ver que nada más se traba.
- [ ] **T-06** (S) Presupuesto de JS con y sin la cookie (BT-11, § 5); anotar en `seo.md` si cambia.
      Pasar el `ui-reviewer`.

## Criterios → tests

| Criterio      | Test                                                           |
| ------------- | -------------------------------------------------------------- |
| BT-01 a BT-05 | `site-header.test.tsx`, `e2e/beta.spec.ts`                     |
| BT-06 a BT-10 | `beta-welcome.test.tsx`, `e2e/beta.spec.ts`                    |
| BT-11         | `e2e/performance.spec.ts`                                      |
| BT-12 a BT-14 | `bug-report.test.ts`, `more-menu.test.tsx`, `e2e/beta.spec.ts` |
