# Páginas legales más fáciles de leer — Tasks

> **Spec:** `legal-pages-polish` · **Estado:** ✅ aprobado (Juan, 2027-01-01), con Q1 cerrado · Jira MVP-718 a MVP-721 (bajo MVP-674)
> Cada tarea lleva sus tests (`testing.md`) y deja el gate verde (`format:check`, `lint`, `typecheck`, `test:coverage`).

## Orden

```
T-01 ── T-02 ── T-03 ── T-04
```

## Tareas

- [x] **T-01 (S)** Partir el texto (DLP-2):
  - `lib/legal-sections.ts` (`splitLegal`, `sectionId`, `legalSections`);
  - el `id` de cada `h2` en `LegalMarkdown`;
  - Tests: `legal-sections.test.ts` (los cinco archivos se parten, el número y los acentos en el id, un archivo mal armado lanza), `legal-content.test.ts` (ids sin repetir en cada archivo), `legal-markdown.test.tsx` (cada `h2` con su id).
  - → LP-04, LP-09
- [ ] **T-02 (M)** La cabecera, las píldoras, el aviso y el índice (DLP-3, DLP-4):
  - `LegalHeader`, `LegalNav`, `LegalToc` y `LegalPage` armándolos; los textos en en, es y pt;
  - Tests: `legal-header.test.tsx`, `legal-nav.test.tsx` (cinco links, la actual con `aria-current`), `legal-toc.test.tsx` (cerrado, se abre, un link por sección con `#id`), `legal-page.test.tsx` (un solo `h1`, el aviso en es y pt y no en en).
  - → LP-03, LP-05 a LP-08, LP-10
- [ ] **T-03 (S)** La columna derecha (DLP-1, DLP-6):
  - las cinco rutas de `@right`;
  - CW-02, `launch-0104` design § 1.1 y el comentario de `@right/default.tsx`.
  - → LP-01, LP-02
- [ ] **T-04 (M)** e2e, peso y revisión:
  - `e2e/legal-pages.spec.ts`: la columna en desktop y no en mobile, las píldoras llevan al otro documento, el índice abre y su link baja a la sección sin quedar tapada, `#your-rights` directo, el aviso en `/es`, axe en las cinco (mobile y desktop);
  - las cinco rutas en `e2e/performance.spec.ts`, con el peso medido anotado en `seo.md`;
  - `ui-reviewer` sobre los componentes nuevos.
  - → LP-11, LP-12

## Criterios → tests

| Criterio      | Test                                                 |
| ------------- | ---------------------------------------------------- |
| LP-01, LP-02  | `e2e/legal-pages.spec.ts` (columna)                  |
| LP-03, LP-04  | `legal-header.test.tsx`, `legal-sections.test.ts`    |
| LP-05, LP-06  | `legal-nav.test.tsx`, e2e (píldoras, 360 px)         |
| LP-07         | `legal-page.test.tsx`, e2e (`/es`)                   |
| LP-08 a LP-10 | `legal-toc.test.tsx`, `legal-markdown.test.tsx`, e2e |
| LP-11         | los tests de `launch-0104` siguen verdes             |
| LP-12         | e2e (axe), `performance.spec.ts`                     |
