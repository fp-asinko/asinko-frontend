# Beta — Tasks

> Una tarea por fila; cada una con sus tests. Complejidad: S, M, L.

- [x] **T-01** (S) "beta {version}" al lado del logo: prop `version` en `SiteHeader` desde el layout,
      clave `common.beta` en los tres idiomas. Test de `site-header` (BT-01, BT-02, BT-04, BT-05).
- [x] **T-02** (S) `src/lib/bug-report.ts` con `bugReportHref` y su test: destinatario, asunto, las
      dos preguntas, el bloque en inglés, la ruta sin query (BT-12 a BT-14).
- [x] **T-03** (S) "Report a bug" en el menú "⋯", con y sin sesión, y en su panel de mobile. Textos
      `bugReport.*`. Test de `more-menu` (BT-12).
- [x] **T-04** (M) La bienvenida: organismo `beta-welcome/` (stub + ventana diferida), la cookie, el
      layout que la renderiza sin la cookie, la espera si hay otra ventana o es `/onboarding`.
      Textos `betaWelcome.*`. Tests del stub y de la ventana (BT-06 a BT-10).
- [x] **T-05** (M) e2e: la cookie en todos los contextos de Playwright y `e2e/beta.spec.ts` (§ 4).
      Corre la suite entera para ver que nada más se traba.
- [x] **T-06** (S) Presupuesto de JS con y sin la cookie (BT-11, § 5); anotar en `seo.md` si cambia.
      Pasar el `ui-reviewer`.

### Revisión 2

- [x] **T-07** (S) `src/lib/email/send-email.ts` con su test, y `RESEND_API_KEY` y `BUG_REPORT_FROM`
      en `env.ts` y `.env.example` (BT-20, BT-21).
- [x] **T-08** (M) Feature `bug-report`: esquema, mail en texto plano y la action, con sus tests
      (BT-14, BT-15, BT-18, BT-19, BT-20).
- [x] **T-09** (M) La página: `bug-report-path.ts`, las dos carpetas, `BugReportPage` y el form
      diferido, textos `bugReport.*` en los tres idiomas. Tests del form y del path (BT-13, BT-14,
      BT-16, BT-17, BT-22).
- [x] **T-10** (S) Los menús y la bienvenida linkean a la página con `from`; se sacan `bugReportHref`,
      `useBugReportHref` y la `version` de los menús. Tests de los menús y la bienvenida (BT-12).
- [x] **T-11** (M) e2e del formulario, presupuesto de JS de la ruta nueva, `ui-reviewer`, y
      `libraries.md` / `api-integration.md` con Resend por `fetch`.

### Revisión 3

- [x] **T-12** (M) La tarjeta de cabecera con su ilustración, el form por pasos con contador y barra
      de acciones, y la columna derecha con los tips (`@right/report-bug` y `@right/reportar-bug`).
      Textos `bugReport.tips.*`. Tests de la cabecera, los tips y el form; e2e y presupuesto de la
      ruta (BT-23 a BT-25).

### Revisión 4

- [x] **T-13** (S) La bienvenida con cabecera (logo y píldora) y tres puntos con ícono; textos
      `betaWelcome.*Title` y los detalles más cortos. Test de la ventana (BT-26).

## Criterios → tests

| Criterio             | Test                                                                                                                              |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| BT-01 a BT-05        | `site-header.test.tsx`, `e2e/beta.spec.ts`                                                                                        |
| BT-06 a BT-10        | `beta-welcome.test.tsx`, `e2e/beta.spec.ts`                                                                                       |
| BT-11                | `e2e/performance.spec.ts`                                                                                                         |
| BT-12                | `more-menu.test.tsx`, `profile-menu.test.tsx`, `beta-welcome.test.tsx`, `e2e/beta.spec.ts`                                        |
| BT-13, BT-18         | `bug-report-path.test.ts`, `bug-report.schema.test.ts`, `e2e/beta.spec.ts`                                                        |
| BT-14 a BT-17, BT-19 | `send-bug-report.action.test.ts`, `bug-report-email.test.ts`, `bug-report-form.test.tsx`, `e2e/beta.spec.ts`                      |
| BT-20, BT-21         | `send-email.test.ts`, `env.test.ts`                                                                                               |
| BT-22                | `bug-report-form.test.tsx`, `e2e/beta.spec.ts`, `e2e/performance.spec.ts`                                                         |
| BT-23 a BT-25        | `bug-report-hero.test.tsx`, `bug-report-tips.test.tsx`, `bug-report-form.test.tsx`, `e2e/beta.spec.ts`, `e2e/performance.spec.ts` |
| BT-26                | `beta-welcome.test.tsx`, `e2e/beta.spec.ts`                                                                                       |
