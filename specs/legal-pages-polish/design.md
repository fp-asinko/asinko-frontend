# Páginas legales más fáciles de leer — Design

> **Spec:** `legal-pages-polish` · **Estado:** ✅ aprobado (Juan, 2027-01-01), con Q1 cerrado · Jira MVP-718 a MVP-721 (bajo MVP-674)

## Estado actual

- `LegalPage` (`features/legal/components/legal-page.tsx`) dibuja todo el archivo con `LegalMarkdown`: el `# Título` como `h1` y "Effective date: …" como un párrafo más.
- `@right` no tiene ruta para las legales: cae en `default.tsx`, que es solo el pie (`specs/launch-0104` design § 1.1).
- El `html` ya tiene `scroll-padding-top` con el alto de la barra superior (`globals.css`): un `#ancla` no queda tapado sin hacer nada más.

## DLP-1. La columna derecha (LP-01, LP-02)

Una ruta por página en el slot, que reexporta la del Home:

```
src/app/[locale]/@right/{terms,privacy,rules,cookies,risk}/page.tsx
  export { default } from '../page'
```

- Son las mismas rutas sin traducir que las páginas (LA-01), así que no van en `pathnames`.
- Reexportar y no copiar: la columna sigue siendo una sola (LP-01). Si un día el Home cambia la suya, las legales la siguen. Si se quiere que dejen de seguirla, cada archivo pasa a tener la suya.
- `RightColumn` ya se oculta por debajo de `xl` (LP-02): nada que hacer.
- **Peso:** las legales miden hoy 188,2 KB; el Home, con esta misma columna, 202,2. Se espera que las legales queden cerca del Home, debajo de 207. Se mide en T-04.

## DLP-2. Partir el texto (LP-03, LP-04, LP-08, LP-09)

Un módulo puro, `features/legal/lib/legal-sections.ts`, sin React:

```ts
/** The text's first two lines as the header, and the rest. */
export function splitLegal(markdown: string): { title: string; dateLine: string; body: string }

/** A stable id from a section's title: "9. Your rights" → "your-rights". */
export function sectionId(title: string): string

/** The `##` sections of a text, in order: { id, title }. */
export function legalSections(body: string): { id: string; title: string }[]
```

- `splitLegal` espera `# Título`, una línea en blanco y `Effective date: …` (así empiezan los cinco archivos; lo verifica `legal-content.test.ts`). Si un archivo nuevo no empieza así, lanza: es un bug nuestro, no del usuario.
- `sectionId`: saca el número del principio (`9. `), pasa a minúsculas, saca los acentos con `fold` (`lib/text/fold.ts`) y cambia todo lo que no es letra o número por `-`. Dos secciones con el mismo id rompen `legal-content.test.ts`.
- `LegalMarkdown` le pone el `id` a cada `h2` con el mismo `sectionId`, sobre el texto del nodo. Así el índice y los títulos nunca se separan.
- La fecha se reemplaza antes de partir (`withDate`), como hoy.

## DLP-3. Los componentes (LP-03 a LP-10)

Todos de servidor y sincrónicos (`useTranslations`, así se prueban con Vitest), en `features/legal/components/`, salvo el desplegable, que usa el `Collapsible` de shadcn:

| Componente    | Qué dibuja                                                                                                                                     |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `LegalHeader` | `h1` (`type-page-title`) y la fecha (`type-meta text-muted-foreground`), con `border-b pb-4`. En inglés (`lang="en"`).                         |
| `LegalNav`    | `<nav aria-label>` con una lista de píldoras (`Link` de `@/i18n/navigation`), `flex flex-wrap gap-2`, `min-h-8 rounded-full px-3 type-action`. |
| `LegalToc`    | `Collapsible` cerrado: el disparador "On this page" con el chevron, y una `<ol lang="en">` de links `#id`.                                     |
| `LegalPage`   | Arma todo: cabecera, píldoras, el aviso (solo `es` y `pt`), el índice y el cuerpo con `LegalMarkdown`.                                         |

- El `<article lang="en">` envuelve todo. Las píldoras, el aviso y el índice van en un bloque con `lang` del idioma de la URL; la lista del índice vuelve a `lang="en"`.
- El aviso es un `<p className="type-meta text-muted-foreground">`, sin ícono ni rol: no es un error ni cambia.
- Los textos los pasa el servidor por props (`getTranslations`): el `Collapsible` no necesita un namespace en `CLIENT_NAMESPACES`.

## DLP-4. Los textos nuevos

En `messages/{en,es,pt}.json`, namespace `legal`:

| Clave         | en              | es                                             | pt                                               |
| ------------- | --------------- | ---------------------------------------------- | ------------------------------------------------ |
| `documents`   | Legal documents | Documentos legales                             | Documentos legais                                |
| `onThisPage`  | On this page    | En esta página                                 | Nesta página                                     |
| `englishOnly` | —               | Este documento está disponible solo en inglés. | Este documento está disponível apenas em inglês. |

`englishOnly` existe en `en` (el test de claves lo pide) con el texto en inglés, aunque nunca se muestre.

Los nombres de las píldoras son los del pie (`siteFooter.links`): los mismos en todo el sitio.

## DLP-5. Accesibilidad

- Un solo `h1`; las secciones siguen siendo `h2` (los de `###`, `h3`).
- La píldora actual tiene `aria-current="page"` y sigue siendo un link a la misma página: así las cinco se recorren igual con el teclado.
- El índice: el disparador es un botón con `aria-expanded` (Base UI). Los links tienen el nombre de la sección.
- Contraste: `bg-muted` con `text-foreground` y `bg-primary` con `text-primary-foreground`, los de todas las píldoras.

## DLP-6. Cambios a otros specs

- `specs/community-widgets` CW-02: "En las demás páginas no aparecen, salvo las legales (`specs/legal-pages-polish` LP-01)".
- `specs/launch-0104` design § 1.1: las legales pasan a tener columna derecha propia.
- `@right/default.tsx`: el comentario que dice que las tarjetas del Home son solo del Home suma la excepción.
